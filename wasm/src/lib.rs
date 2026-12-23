//! Cửa sổ C-ABI cho trình duyệt: chạy cả ván đánh với máy, và dự đoán chuyển động khi chơi mạng.
//! Trao đổi qua một vùng đệm chung: JS ghi vào `buf()`, hoặc đọc `len` byte mà hàm trả về.

use std::cell::RefCell;
use sttt_core::*;

struct State { game: Option<Game>, you: Option<u8>, buf: Vec<u8> }
thread_local! {
    static S: RefCell<State> = const { RefCell::new(State { game: None, you: None, buf: Vec::new() }) };
}

fn with<T>(f: impl FnOnce(&mut State) -> T) -> T { S.with(|s| f(&mut s.borrow_mut())) }

/// Vùng đệm ít nhất 4 KB. Gọi lại sau mỗi lần dùng vì địa chỉ có thể đổi.
#[no_mangle]
pub extern "C" fn buf() -> *mut u8 {
    with(|s| { if s.buf.len() < 4096 { s.buf.resize(4096, 0); } s.buf.as_mut_ptr() })
}

#[no_mangle]
pub extern "C" fn new_game(per_team: u8, seed: u32, difficulty: u8) {
    with(|s| { s.game = Some(Game::new(per_team, seed as u64, difficulty)); s.you = None; });
}

/// Tên (UTF-8) nằm sẵn trong đệm. Trả về số hiệu, 255 nếu hết chỗ.
#[no_mangle]
pub extern "C" fn join(team: u8, class: u8, name_len: usize) -> u8 {
    with(|s| {
        let name = String::from_utf8_lossy(&s.buf[..name_len.min(s.buf.len())]).into_owned();
        s.you = s.game.as_mut().and_then(|g| g.join(Some(team), class, &name));
        s.you.unwrap_or(NOBODY)
    })
}

#[no_mangle]
pub extern "C" fn set_class(class: u8) {
    with(|s| if let (Some(g), Some(i)) = (&mut s.game, s.you) { g.set_class(i, class) });
}

/// 7 byte lệnh nằm trong đệm (cùng khuôn với bản tin gửi server).
#[no_mangle]
pub extern "C" fn input() {
    with(|s| if let (Some(g), Some(i), Some(inp)) = (&mut s.game, s.you, Input::decode(&s.buf)) { g.push_input(i, inp) });
}

/// Tiến một nhịp 1/30 giây, trả về độ dài bản tin trong đệm.
#[no_mangle]
pub extern "C" fn tick() -> usize {
    with(|s| {
        let Some(g) = &mut s.game else { return 0 };
        g.step();
        g.snapshot(s.you, &mut s.buf);
        g.events.clear();
        s.buf.len()
    })
}

#[no_mangle]
pub extern "C" fn roster() -> usize {
    with(|s| { let Some(g) = &s.game else { return 0 }; g.roster(&mut s.buf); s.buf.len() })
}

#[no_mangle]
pub extern "C" fn roster_version() -> u32 { with(|s| s.game.as_ref().map_or(0, |g| g.roster_version)) }

/// Dự đoán: đệm chứa 10 f32 trạng thái `Motion`, rồi 7 byte lệnh; kết quả ghi đè 10 f32 đầu.
#[no_mangle]
pub extern "C" fn predict(team: u8, class: u8, line: f32, slowed: u8, carrying: u8) {
    with(|s| {
        let f = |k: usize| f32::from_le_bytes(s.buf[k * 4..k * 4 + 4].try_into().unwrap());
        let mut m = Motion { x: f(0), z: f(1), vx: f(2), vz: f(3), kx: f(4), kz: f(5), dash_t: f(6), dash_cd: f(7), dx: f(8), dz: f(9) };
        let Some(inp) = Input::decode(&s.buf[40..47]) else { return };
        let speed = STATS[class.min(2) as usize].speed;
        m.step(&inp, &MoveCtx { team, speed, line, slowed: slowed != 0, carrying: carrying != 0 }, TICK);
        for (k, v) in [m.x, m.z, m.vx, m.vz, m.kx, m.kz, m.dash_t, m.dash_cd, m.dx, m.dz].into_iter().enumerate() {
            s.buf[k * 4..k * 4 + 4].copy_from_slice(&v.to_le_bytes());
        }
    });
}
