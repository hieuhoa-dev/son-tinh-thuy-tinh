//! Bản tin nhị phân (little-endian). Bên đọc: web/src/net.js.

use crate::game::*;
use crate::motion::Input;

struct W<'a>(&'a mut Vec<u8>);
impl W<'_> {
    fn u8(&mut self, v: u8) { self.0.push(v); }
    fn u16(&mut self, v: u16) { self.0.extend(v.to_le_bytes()); }
    fn u32(&mut self, v: u32) { self.0.extend(v.to_le_bytes()); }
    fn f32(&mut self, v: f32) { self.0.extend(v.to_le_bytes()); }
    /// Toạ độ: 1/200 đơn vị.
    fn pos(&mut self, v: f32) { self.0.extend(((v * 200.0).clamp(-32767.0, 32767.0) as i16).to_le_bytes()); }
    fn ang(&mut self, v: f32) { self.u16((v.rem_euclid(std::f32::consts::TAU) / std::f32::consts::TAU * 65535.0) as u16); }
}

pub const MSG_SNAPSHOT: u8 = 1;
pub const MSG_ROSTER: u8 = 3;

impl Game {
    /// `you`: thêm phần riêng của người nhận (vị trí chính xác để dự đoán, hồi chiêu).
    pub fn snapshot(&self, you: Option<u8>, out: &mut Vec<u8>) {
        out.clear();
        let mut w = W(out);
        w.u8(MSG_SNAPSHOT);
        w.u32(self.tick);
        let (winner, t) = self.over.map_or((255, self.time_left), |(wi, t)| (wi, t));
        w.u8(winner);
        w.f32(t);
        w.f32(self.line);
        w.u8(self.miracle[0] as u8 | (self.miracle[1] as u8) << 1);
        for d in &self.drums {
            w.u8((d.own * 100.0) as i8 as u8);
            w.u8(d.holder as u8);
        }
        let (gs, gc) = match self.gift.state { GiftState::Waiting(_) => (0, NOBODY), GiftState::Ground => (1, NOBODY), GiftState::Carried(c) => (2, c) };
        w.u8(gs);
        w.u8(self.gift.kind);
        w.u8(gc);
        w.pos(self.gift.x);
        w.pos(self.gift.z);
        w.u8(self.gifts_done[0]);
        w.u8(self.gifts_done[1]);
        w.u16(self.team_kills[0]);
        w.u16(self.team_kills[1]);
        w.u8(self.units.len() as u8);
        for u in &self.units {
            w.u8(u.team | u.class << 1 | (u.human as u8) << 3 | (u.alive() as u8) << 4
                | ((u.shell_t > 0.0) as u8) << 5 | ((u.slow_t > 0.0) as u8) << 6 | ((u.safe_t > 0.0) as u8) << 7);
            w.pos(u.m.x);
            w.pos(u.m.z);
            w.ang(u.face);
            w.u8((u.hp / u.stats().hp * 255.0).ceil().clamp(0.0, 255.0) as u8);
            w.u8((u.respawn * 20.0).clamp(0.0, 255.0) as u8);
            w.u8(u.atk_n);
            w.u8(u.skill_n);
            w.u8(u.dash_n);
            w.u8(u.kills);
            w.u8(u.deaths);
            w.u16(u.score);
        }
        w.u8(self.projs.len().min(255) as u8);
        for p in self.projs.iter().take(255) {
            w.u16(p.id);
            w.u8(p.kind | p.team << 4);
            w.pos(p.x);
            w.pos(p.z);
            w.ang(p.vz.atan2(p.vx));
        }
        w.u8(self.zones.len().min(255) as u8);
        for z in self.zones.iter().take(255) {
            w.u16(z.id);
            w.u8(z.kind | z.team << 4);
            w.pos(z.x);
            w.pos(z.z);
            w.ang(z.ang);
            w.u8((z.life * 20.0).min(255.0) as u8);
        }
        w.u8(self.events.len() as u8);
        for e in &self.events {
            w.u8(e.kind);
            w.u8(e.a);
            w.u8(e.b);
            w.u8(e.v);
            w.pos(e.x);
            w.pos(e.z);
        }
        match you.and_then(|i| self.units.get(i as usize).map(|u| (i, u))) {
            None => w.u8(NOBODY),
            Some((i, u)) => {
                w.u8(i);
                w.u16(u.ack);
                for v in [u.m.x, u.m.z, u.m.vx, u.m.vz, u.m.kx, u.m.kz, u.m.dash_t, u.m.dash_cd, u.m.dx, u.m.dz, u.atk_cd, u.skill_cd] { w.f32(v); }
                w.u8(u.next_class);
            }
        }
    }

    pub fn roster(&self, out: &mut Vec<u8>) {
        out.clear();
        out.push(MSG_ROSTER);
        out.push(self.units.len() as u8);
        for u in &self.units {
            out.push(u.name.len() as u8);
            out.extend(u.name.as_bytes());
        }
    }
}

impl Input {
    /// 7 byte: seq u16, mx, mz, ax, az (i8/127), nút bấm.
    pub fn decode(b: &[u8]) -> Option<Input> {
        if b.len() < 7 { return None; }
        let f = |v: u8| v as i8 as f32 / 127.0;
        Some(Input { seq: u16::from_le_bytes([b[0], b[1]]), mx: f(b[2]), mz: f(b[3]), ax: f(b[4]), az: f(b[5]), buttons: b[6] }.sanitized())
    }
}
