//! Phòng chơi: mỗi phòng một tác vụ giữ `Game`, nhận lệnh qua kênh và phát bản tin 30 lần mỗi giây.

use axum::extract::ws::Message;
use std::{collections::HashMap, sync::{atomic::{AtomicUsize, Ordering}, Arc, Mutex}, time::Duration};
use sttt_core::{Game, Input, TICK};
use tokio::{sync::{mpsc, oneshot}, time::MissedTickBehavior};

const MAX_ROOMS: usize = 200;
/// Phòng trống bao lâu thì dẹp.
const EMPTY_TICKS: u32 = 15 * 30;

pub enum Cmd {
    Join { team: Option<u8>, class: u8, name: String, tx: mpsc::Sender<Message>, reply: oneshot::Sender<Option<u8>> },
    Input(u8, Input),
    Class(u8, u8),
    Leave(u8),
}

pub struct Seat { pub id: u8, pub code: String, pub room: mpsc::Sender<Cmd> }

#[derive(Clone)]
struct Room { tx: mpsc::Sender<Cmd>, humans: Arc<AtomicUsize>, public: bool }

#[derive(Default)]
pub struct Lobby { rooms: Mutex<HashMap<String, Room>>, serial: AtomicUsize }

impl Lobby {
    pub fn counts(&self) -> (usize, usize) {
        let r = self.rooms.lock().unwrap();
        (r.len(), r.values().map(|r| r.humans.load(Ordering::Relaxed)).sum())
    }

    pub async fn join(self: &Arc<Self>, code: &str, team: Option<u8>, class: u8, name: &str, size: Option<u8>, tx: mpsc::Sender<Message>) -> Option<Seat> {
        let code: String = code.chars().filter(char::is_ascii_alphanumeric).take(8).collect::<String>().to_uppercase();
        let mut tried: Vec<String> = vec![];
        // phòng có thể vừa đầy hoặc vừa dẹp giữa chừng: thử phòng khác vài lần
        for _ in 0..8 {
            let (code, room) = if code.is_empty() { self.public(&tried)? } else { (code.clone(), self.named(&code, size)?) };
            let (reply, got) = oneshot::channel();
            let cmd = Cmd::Join { team, class, name: name.into(), tx: tx.clone(), reply };
            if room.tx.send(cmd).await.is_ok() {
                match got.await {
                    Ok(Some(id)) => return Some(Seat { id, code, room: room.tx }),
                    Ok(None) if !room.public => return None,
                    _ => {}
                }
            }
            tried.push(code);
        }
        None
    }

    fn public(self: &Arc<Self>, skip: &[String]) -> Option<(String, Room)> {
        let mut rooms = self.rooms.lock().unwrap();
        // dồn người vào phòng đông nhất còn chỗ để gặp nhau
        let best = rooms.iter()
            .filter(|(k, r)| r.public && !skip.contains(k) && r.humans.load(Ordering::Relaxed) < 10)
            .max_by_key(|(_, r)| r.humans.load(Ordering::Relaxed))
            .map(|(k, r)| (k.clone(), r.clone()));
        if best.is_some() { return best; }
        // có dấu gạch nên không trùng được với mã phòng riêng
        let code = format!("SAN-{}", self.serial.fetch_add(1, Ordering::Relaxed) + 1);
        let room = self.open(&mut rooms, &code, true, 5)?;
        Some((code, room))
    }

    fn named(self: &Arc<Self>, code: &str, size: Option<u8>) -> Option<Room> {
        let mut rooms = self.rooms.lock().unwrap();
        if let Some(r) = rooms.get(code) { return Some(r.clone()); }
        self.open(&mut rooms, code, false, size.unwrap_or(5))
    }

    fn open(self: &Arc<Self>, rooms: &mut HashMap<String, Room>, code: &str, public: bool, size: u8) -> Option<Room> {
        if rooms.len() >= MAX_ROOMS { return None; }
        let (tx, rx) = mpsc::channel(512);
        let room = Room { tx, humans: Default::default(), public };
        rooms.insert(code.into(), room.clone());
        let seed = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(1, |d| d.as_nanos() as u64);
        let (lobby, code, humans) = (self.clone(), code.to_string(), room.humans.clone());
        tokio::spawn(async move {
            run(Game::new(size, seed, 1), rx, humans).await;
            lobby.rooms.lock().unwrap().remove(&code);
        });
        Some(room)
    }
}

async fn run(mut game: Game, mut rx: mpsc::Receiver<Cmd>, humans: Arc<AtomicUsize>) {
    let mut clock = tokio::time::interval(Duration::from_secs_f32(TICK));
    clock.set_missed_tick_behavior(MissedTickBehavior::Skip);
    let mut out: Vec<Option<mpsc::Sender<Message>>> = vec![None; game.units.len()];
    let (mut buf, mut roster_sent, mut empty) = (Vec::new(), 0, 0);
    loop {
        clock.tick().await;
        while let Ok(cmd) = rx.try_recv() {
            match cmd {
                Cmd::Join { team, class, name, tx, reply } => {
                    let id = game.join(team, class, &name);
                    if let Some(i) = id { out[i as usize] = Some(tx); roster_sent = 0; }
                    // người chơi bỏ đi trước khi nhận được chỗ
                    if reply.send(id).is_err() { if let Some(i) = id { game.leave(i); out[i as usize] = None; } }
                }
                Cmd::Input(i, inp) => game.push_input(i, inp),
                Cmd::Class(i, c) => game.set_class(i, c),
                Cmd::Leave(i) => if out[i as usize].take().is_some() { game.leave(i); },
            }
        }
        game.step();
        if roster_sent != game.roster_version {
            game.roster(&mut buf);
            let m = Message::Binary(buf.clone().into());
            for tx in out.iter().flatten() { let _ = tx.try_send(m.clone()); }
            roster_sent = game.roster_version;
        }
        for (i, slot) in out.iter_mut().enumerate() {
            let Some(tx) = slot else { continue };
            game.snapshot(Some(i as u8), &mut buf);
            // hàng đợi đầy (chậm hơn 2 giây) hoặc đã đóng: trả chỗ cho bot
            if tx.try_send(Message::Binary(buf.clone().into())).is_err() {
                *slot = None;
                game.leave(i as u8);
            }
        }
        game.events.clear();
        let n = game.humans();
        humans.store(n, Ordering::Relaxed);
        empty = if n == 0 { empty + 1 } else { 0 };
        if empty > EMPTY_TICKS { return; }
    }
}
