use crate::map::*;
use crate::motion::*;

pub const TICK: f32 = 1.0 / 30.0;
pub const MATCH_TIME: f32 = 360.0;
const OVER_TIME: f32 = 12.0;
const RESPAWN: f32 = 5.0;

pub const SON: u8 = 0;
pub const THUY: u8 = 1;
pub const DRAW: u8 = 2;

/// Ba hạng lính, mỗi phe một hình hài: cận chiến, đánh xa, hộ pháp.
#[derive(Clone, Copy)]
pub struct Stats {
    pub hp: f32,
    pub speed: f32,
    pub dmg: f32,
    pub range: f32,
    /// cos của nửa góc chém.
    pub arc: f32,
    pub cd: f32,
    pub skill_cd: f32,
}
pub const STATS: [Stats; 3] = [
    Stats { hp: 130.0, speed: 10.6, dmg: 21.0, range: 4.8, arc: 0.45, cd: 0.5, skill_cd: 9.0 },
    Stats { hp: 92.0, speed: 10.8, dmg: 15.0, range: 21.0, arc: 0.0, cd: 0.62, skill_cd: 8.0 },
    Stats { hp: 185.0, speed: 9.2, dmg: 31.0, range: 4.4, arc: 0.15, cd: 0.95, skill_cd: 9.0 },
];

// --- loại đạn, vùng, sự kiện (dùng chung số hiệu với web/src/shared.js) ---
pub const P_ARROW: u8 = 0;
pub const P_ORB: u8 = 1;
pub const P_BOULDER: u8 = 2;
pub const P_WAVE: u8 = 3;
pub const Z_WALL: u8 = 0;
pub const Z_WHIRL: u8 = 1;

pub const E_HIT: u8 = 1; // a = nạn nhân, b = kẻ đánh (255 = không ai), v = sát thương
pub const E_DEATH: u8 = 2; // a = nạn nhân, b = kẻ hạ
pub const E_DRUM: u8 = 3; // a = trống, b = phe
pub const E_GIFT_SPAWN: u8 = 4; // a = loại
pub const E_GIFT_TAKE: u8 = 5; // a = người lấy
pub const E_GIFT_DONE: u8 = 6; // a = phe, b = loại
pub const E_MIRACLE: u8 = 7; // a = phe
pub const E_OVER: u8 = 8; // a = phe thắng
pub const E_START: u8 = 9;

pub const NOBODY: u8 = 255;

#[derive(Clone)]
pub struct Unit {
    pub team: u8,
    pub class: u8,
    pub next_class: u8,
    pub human: bool,
    pub name: String,
    pub m: Motion,
    pub face: f32,
    pub hp: f32,
    pub respawn: f32,
    pub atk_cd: f32,
    pub skill_cd: f32,
    pub slow_t: f32,
    pub shell_t: f32,
    pub safe_t: f32,
    pub since_hit: f32,
    pub queue: std::collections::VecDeque<Input>,
    pub input: Input,
    pub ack: u16,
    pub atk_n: u8,
    pub skill_n: u8,
    pub dash_n: u8,
    pub kills: u8,
    pub deaths: u8,
    pub score: u16,
    pub(crate) brain: crate::bot::Brain,
}

impl Unit {
    pub fn alive(&self) -> bool { self.respawn <= 0.0 }
    pub fn stats(&self) -> &'static Stats { &STATS[self.class as usize] }
}

#[derive(Clone)]
pub struct Proj {
    pub id: u16,
    pub kind: u8,
    pub team: u8,
    pub owner: u8,
    pub x: f32,
    pub z: f32,
    pub vx: f32,
    pub vz: f32,
    pub life: f32,
    pub dmg: f32,
    pub r: f32,
    hit: u32,
}

#[derive(Clone)]
pub struct Zone {
    pub id: u16,
    pub kind: u8,
    pub team: u8,
    pub owner: u8,
    pub x: f32,
    pub z: f32,
    pub ang: f32,
    pub life: f32,
    pub hp: f32,
}
pub const WALL_HALF: f32 = 4.2;
const WALL_R: f32 = 0.7;
pub const WHIRL_R: f32 = 4.6;

#[derive(Clone, Copy, Default)]
pub struct Drum {
    /// +1 = Sơn Tinh, -1 = Thủy Tinh.
    pub own: f32,
    pub holder: i8,
}

#[derive(Clone, Copy, PartialEq)]
pub enum GiftState { Waiting(f32), Ground, Carried(u8) }

#[derive(Clone, Copy)]
pub struct Gift {
    pub state: GiftState,
    pub kind: u8,
    pub x: f32,
    pub z: f32,
    pub idle: f32,
}

#[derive(Clone, Copy)]
pub struct Event { pub kind: u8, pub a: u8, pub b: u8, pub v: u8, pub x: f32, pub z: f32 }

pub struct Game {
    pub tick: u32,
    pub time_left: f32,
    pub over: Option<(u8, f32)>,
    pub line: f32,
    /// Phần dâng/lùi đang dồn lại (sính lễ, thần uy), chảy dần vào `line` để mắt kịp thấy.
    pub surge: f32,
    pub miracle: [bool; 2],
    pub drums: [Drum; 3],
    pub gift: Gift,
    pub gifts_done: [u8; 2],
    pub team_kills: [u16; 2],
    pub units: Vec<Unit>,
    pub projs: Vec<Proj>,
    pub zones: Vec<Zone>,
    pub events: Vec<Event>,
    pub roster_version: u32,
    /// 0 = dễ, 1 = vừa, 2 = khó.
    pub difficulty: u8,
    next_id: u16,
    pub(crate) rng: Rng,
}

#[derive(Clone)]
pub struct Rng(pub u64);
impl Rng {
    pub fn f(&mut self) -> f32 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        (self.0 >> 40) as f32 / (1u64 << 24) as f32
    }
    pub fn signed(&mut self) -> f32 { self.f() * 2.0 - 1.0 }
}

const BOT_NAMES: [[&str; 8]; 2] = [
    ["Cao Sơn", "Quý Minh", "Lạc Thổ", "Đá Chông", "Ba Vì", "Lim Già", "Tre Đằng", "Gỗ Mun"],
    ["Tôm Hùm", "Cá Kình", "Ba Ba", "Mực Ống", "Thuồng Luồng", "Sóng Dữ", "Cá Chép", "Rong Rêu"],
];

impl Game {
    pub fn new(per_team: u8, seed: u64, difficulty: u8) -> Self {
        let per_team = per_team.clamp(1, 8);
        let mut g = Game {
            tick: 0, time_left: MATCH_TIME, over: None, line: 0.0, surge: 0.0, miracle: [false; 2],
            drums: [Drum::default(); 3],
            gift: Gift { state: GiftState::Waiting(18.0), kind: 0, x: 0.0, z: 0.0, idle: 0.0 },
            gifts_done: [0; 2], team_kills: [0; 2],
            units: vec![], projs: vec![], zones: vec![], events: vec![],
            roster_version: 1, difficulty: difficulty.min(2), next_id: 1,
            rng: Rng(seed.wrapping_mul(0x9E37_79B9_7F4A_7C15) | 1),
        };
        for i in 0..per_team * 2 {
            let team = i % 2;
            let k = (i / 2) as usize;
            g.units.push(Unit {
                team, class: (k % 3) as u8, next_class: (k % 3) as u8, human: false,
                name: BOT_NAMES[team as usize][k].into(),
                m: Motion::default(), face: 0.0, hp: 1.0, respawn: 0.0, atk_cd: 0.0, skill_cd: 0.0,
                slow_t: 0.0, shell_t: 0.0, safe_t: 0.0, since_hit: 9.0,
                queue: Default::default(), input: Input::default(), ack: 0,
                atk_n: 0, skill_n: 0, dash_n: 0, kills: 0, deaths: 0, score: 0,
                brain: Default::default(),
            });
        }
        g.reset();
        g
    }

    /// Ván mới, giữ nguyên người chơi.
    pub fn reset(&mut self) {
        self.time_left = MATCH_TIME;
        self.over = None;
        self.line = 0.0;
        self.surge = 0.0;
        self.miracle = [false; 2];
        self.drums = [Drum::default(); 3];
        self.gift.state = GiftState::Waiting(18.0);
        self.gifts_done = [0; 2];
        self.team_kills = [0; 2];
        self.projs.clear();
        self.zones.clear();
        for i in 0..self.units.len() {
            let u = &mut self.units[i];
            u.kills = 0;
            u.deaths = 0;
            u.score = 0;
            self.spawn(i);
        }
        self.event(E_START, 0, 0, 0, 0.0, 0.0);
    }

    fn spawn(&mut self, i: usize) {
        let n = self.units.len() as f32 / 2.0;
        let u = &mut self.units[i];
        if u.class != u.next_class { u.class = u.next_class; self.roster_version += 1; }
        let side = if u.team == SON { -1.0 } else { 1.0 };
        let k = (i / 2) as f32 - (n - 1.0) / 2.0;
        let dash_cd = 0.0;
        u.m = Motion { x: side * 54.0, z: k * 5.0 + 3.0, dash_cd, ..Default::default() };
        u.face = if u.team == SON { 0.0 } else { std::f32::consts::PI };
        u.hp = u.stats().hp;
        u.respawn = 0.0;
        u.atk_cd = 0.0;
        u.skill_cd = 0.0;
        u.slow_t = 0.0;
        u.shell_t = 0.0;
        u.safe_t = 2.0;
        u.since_hit = 9.0;
    }

    /// Người thật vào thế chỗ một bot. `team` None = bên ít người hơn.
    pub fn join(&mut self, team: Option<u8>, class: u8, name: &str) -> Option<u8> {
        let humans = |t: u8| self.units.iter().filter(|u| u.human && u.team == t).count();
        let want = team.filter(|t| *t < 2).unwrap_or(if humans(SON) <= humans(THUY) { SON } else { THUY });
        let free = |t: u8| self.units.iter().position(|u| !u.human && u.team == t);
        let i = free(want).or_else(|| free(1 - want))?;
        let u = &mut self.units[i];
        u.human = true;
        u.name = clean_name(name);
        u.class = class.min(2);
        u.next_class = u.class;
        u.queue.clear();
        u.input = Input::default();
        u.ack = 0;
        u.kills = 0;
        u.deaths = 0;
        u.score = 0;
        if let GiftState::Carried(c) = self.gift.state { if c as usize == i { self.gift.state = GiftState::Ground; } }
        self.spawn(i);
        self.roster_version += 1;
        Some(i as u8)
    }

    /// Người thật rời trận: bot tiếp quản đúng chỗ đó.
    pub fn leave(&mut self, id: u8) {
        if let Some(u) = self.units.get_mut(id as usize) {
            u.human = false;
            u.name = BOT_NAMES[u.team as usize][id as usize / 2].into();
            u.queue.clear();
            u.input = Input::default();
            self.roster_version += 1;
        }
    }

    pub fn humans(&self) -> usize { self.units.iter().filter(|u| u.human).count() }

    /// Đổi hạng lính, có hiệu lực ở lần hồi sinh sau.
    pub fn set_class(&mut self, id: u8, class: u8) {
        if let Some(u) = self.units.get_mut(id as usize) { u.next_class = class.min(2); }
    }

    pub fn push_input(&mut self, id: u8, input: Input) {
        if let Some(u) = self.units.get_mut(id as usize) {
            // mạng dồn cục: bỏ bớt lệnh cũ để không tụt lại phía sau
            while u.queue.len() >= 5 { u.queue.pop_front(); }
            u.queue.push_back(input.sanitized());
        }
    }

    pub(crate) fn event(&mut self, kind: u8, a: u8, b: u8, v: u8, x: f32, z: f32) {
        if self.events.len() < 200 { self.events.push(Event { kind, a, b, v, x, z }); }
    }

    pub fn step(&mut self) {
        let dt = TICK;
        self.tick += 1;
        if let Some((_, t)) = &mut self.over {
            *t -= dt;
            if *t <= 0.0 { self.reset(); }
            for u in &mut self.units { u.input = take_input(u); u.ack = u.input.seq; }
            return;
        }
        self.time_left -= dt;

        for i in 0..self.units.len() {
            if self.units[i].human {
                let u = &mut self.units[i];
                u.input = take_input(u);
                u.ack = u.input.seq;
            } else if self.units[i].alive() {
                self.units[i].input = self.think(i, dt);
            }
        }
        // đảo thứ tự mỗi nhịp để không phe nào luôn được ra đòn trước
        for k in 0..self.units.len() {
            let i = if self.tick % 2 == 0 { k } else { self.units.len() - 1 - k };
            self.step_unit(i, dt);
        }
        self.separate();
        self.step_projs(dt);
        self.step_zones(dt);
        self.step_drums(dt);
        self.step_gift(dt);
        self.step_line(dt);
    }

    fn step_unit(&mut self, i: usize, dt: f32) {
        let line = self.line;
        let carrying = self.gift.state == GiftState::Carried(i as u8);
        let u = &mut self.units[i];
        if !u.alive() {
            u.respawn -= dt;
            if u.respawn <= 0.0 { self.spawn(i); }
            return;
        }
        u.atk_cd = (u.atk_cd - dt).max(0.0);
        u.skill_cd = (u.skill_cd - dt).max(0.0);
        u.slow_t = (u.slow_t - dt).max(0.0);
        u.shell_t = (u.shell_t - dt).max(0.0);
        u.safe_t = (u.safe_t - dt).max(0.0);
        u.since_hit += dt;
        let inp = u.input;
        let ctx = MoveCtx { team: u.team, speed: u.stats().speed, line, slowed: u.slow_t > 0.0, carrying };
        if u.m.step(&inp, &ctx, dt) { u.dash_n = u.dash_n.wrapping_add(1); }
        if inp.ax * inp.ax + inp.az * inp.az > 0.01 { u.face = inp.az.atan2(inp.ax); }
        else if inp.mx * inp.mx + inp.mz * inp.mz > 0.01 { u.face = inp.mz.atan2(inp.mx); }
        if u.since_hit > 4.0 {
            let rate = if at_home(u.team, u.m.x, u.m.z, line) { 14.0 } else { 5.0 };
            u.hp = (u.hp + rate * dt).min(u.stats().hp);
        }
        let team = u.team;
        // tường đất chặn địch
        for z in self.zones.iter().filter(|z| z.kind == Z_WALL && z.team != team) {
            let (cx, cz) = wall_closest(z, u.m.x, u.m.z);
            push_out(&mut u.m.x, &mut u.m.z, cx, cz, WALL_R + UNIT_R);
        }
        let trespass = if team == SON { u.m.x > SPAWN_X } else { u.m.x < -SPAWN_X };
        if trespass { self.damage(i, NOBODY, 45.0 * dt, 0.0, 0.0); }
        if !self.units[i].alive() { return; }
        if self.units[i].shell_t > 0.0 && self.tick % 9 == 0 {
            let (x, z) = (self.units[i].m.x, self.units[i].m.z);
            self.area_hit(i as u8, x, z, 4.2, 9.0, 8.0);
        }
        if inp.buttons & ATTACK != 0 && self.units[i].atk_cd <= 0.0 { self.attack(i); }
        if inp.buttons & SKILL != 0 && self.units[i].skill_cd <= 0.0 { self.skill(i); }
    }

    fn attack(&mut self, i: usize) {
        let u = &mut self.units[i];
        let s = u.stats();
        u.atk_cd = s.cd;
        u.atk_n = u.atk_n.wrapping_add(1);
        u.safe_t = 0.0;
        let (team, class, x, z, face) = (u.team, u.class, u.m.x, u.m.z, u.face);
        let (fx, fz) = (face.cos(), face.sin());
        if class == 1 {
            let kind = if team == SON { P_ARROW } else { P_ORB };
            self.shoot(i as u8, kind, face, 34.0, s.range, s.dmg, 0.5);
            return;
        }
        for j in 0..self.units.len() {
            let v = &self.units[j];
            if v.team == team || !v.alive() { continue; }
            let (dx, dz) = (v.m.x - x, v.m.z - z);
            let d = (dx * dx + dz * dz).sqrt();
            if d > s.range + UNIT_R * 0.5 { continue; }
            if d < 1.6 || (dx * fx + dz * fz) / d > s.arc {
                let k = if class == 2 { 20.0 } else { 9.0 };
                self.damage(j, i as u8, s.dmg, fx * k, fz * k);
            }
        }
        let reach = s.range;
        for w in self.zones.iter_mut().filter(|w| w.kind == Z_WALL && w.team != team) {
            let (cx, cz) = wall_closest(w, x, z);
            if (cx - x).hypot(cz - z) < reach { w.hp -= s.dmg; }
        }
    }

    fn skill(&mut self, i: usize) {
        let u = &mut self.units[i];
        u.skill_cd = u.stats().skill_cd;
        u.skill_n = u.skill_n.wrapping_add(1);
        u.safe_t = 0.0;
        let (team, class, x, z, face) = (u.team, u.class, u.m.x, u.m.z, u.face);
        let (fx, fz) = (face.cos(), face.sin());
        match (team, class) {
            // Dựng lũy: tường đất chặn địch và đạn
            (SON, 0) => {
                let (wx, wz) = (x + fx * 3.6, z + fz * 3.6);
                self.zone(Z_WALL, i as u8, wx, wz, face + std::f32::consts::FRAC_PI_2, 6.0, 110.0);
                // đất trồi lên hất văng kẻ đứng trên
                self.area_hit(i as u8, wx, wz, 4.6, 24.0, 16.0);
            }
            // Mưa tên
            (SON, 1) => for k in -2..=2 { self.shoot(i as u8, P_ARROW, face + k as f32 * 0.15, 36.0, 24.0, 19.0, 0.6); },
            // Đá lăn
            (SON, _) => self.shoot(i as u8, P_BOULDER, face, 19.0, 27.0, 38.0, 1.8),
            // Sóng thần
            (_, 0) => self.shoot(i as u8, P_WAVE, face, 21.0, 20.0, 20.0, 2.8),
            // Xoáy nước
            (_, 1) => self.zone(Z_WHIRL, i as u8, x + fx * 11.0, z + fz * 11.0, 0.0, 4.0, 1.0),
            // Mai cứng: giảm đòn, xoay càng
            _ => self.units[i].shell_t = 3.2,
        }
    }

    fn id(&mut self) -> u16 { self.next_id = self.next_id.wrapping_add(1); self.next_id }

    fn shoot(&mut self, owner: u8, kind: u8, ang: f32, speed: f32, range: f32, dmg: f32, r: f32) {
        let id = self.id();
        let u = &self.units[owner as usize];
        let (c, s) = (ang.cos(), ang.sin());
        self.projs.push(Proj {
            id, kind, team: u.team, owner, x: u.m.x + c * 1.4, z: u.m.z + s * 1.4,
            vx: c * speed, vz: s * speed, life: range / speed, dmg, r, hit: 0,
        });
    }

    #[allow(clippy::too_many_arguments)]
    fn zone(&mut self, kind: u8, owner: u8, x: f32, z: f32, ang: f32, life: f32, hp: f32) {
        let id = self.id();
        let team = self.units[owner as usize].team;
        self.zones.push(Zone { id, kind, team, owner, x: x.clamp(-HALF_X, HALF_X), z: z.clamp(-HALF_Z, HALF_Z), ang, life, hp });
    }

    fn area_hit(&mut self, owner: u8, x: f32, z: f32, r: f32, dmg: f32, knock: f32) {
        let team = self.units[owner as usize].team;
        for j in 0..self.units.len() {
            let v = &self.units[j];
            if v.team == team || !v.alive() { continue; }
            let (dx, dz) = (v.m.x - x, v.m.z - z);
            let d = dx.hypot(dz).max(0.1);
            if d < r { self.damage(j, owner, dmg, dx / d * knock, dz / d * knock); }
        }
    }

    fn damage(&mut self, j: usize, by: u8, amount: f32, kx: f32, kz: f32) {
        let u = &mut self.units[j];
        if !u.alive() || u.safe_t > 0.0 { return; }
        let mut amount = amount;
        if u.shell_t > 0.0 { amount *= 0.3; } else {
            u.m.kx += kx;
            u.m.kz += kz;
        }
        u.hp -= amount;
        u.since_hit = 0.0;
        let (x, z, team) = (u.m.x, u.m.z, u.team);
        if by != NOBODY { self.event(E_HIT, j as u8, by, amount.round().min(255.0) as u8, x, z); }
        if self.units[j].hp > 0.0 { return; }
        let u = &mut self.units[j];
        u.hp = 0.0;
        u.respawn = RESPAWN;
        u.deaths = u.deaths.saturating_add(1);
        u.queue.truncate(1);
        if self.gift.state == GiftState::Carried(j as u8) {
            self.gift.state = GiftState::Ground;
            self.gift.idle = 0.0;
        }
        self.team_kills[1 - team as usize] += 1;
        self.surge += if team == THUY { 0.5 } else { -0.5 };
        if by != NOBODY {
            let k = &mut self.units[by as usize];
            k.kills = k.kills.saturating_add(1);
            k.score += 10;
        }
        self.event(E_DEATH, j as u8, by, 0, x, z);
    }

    fn separate(&mut self) {
        for i in 0..self.units.len() {
            for j in i + 1..self.units.len() {
                if !self.units[i].alive() || !self.units[j].alive() { continue; }
                let (a, b) = (self.units[i].m, self.units[j].m);
                let (dx, dz) = (b.x - a.x, b.z - a.z);
                let d = dx.hypot(dz);
                let min = UNIT_R * 1.8;
                if d < min {
                    let (nx, nz) = if d > 0.01 { (dx / d, dz / d) } else { (0.0, 1.0) };
                    let p = (min - d) * 0.25;
                    self.units[i].m.x -= nx * p;
                    self.units[i].m.z -= nz * p;
                    self.units[j].m.x += nx * p;
                    self.units[j].m.z += nz * p;
                }
            }
        }
        // chen lấn, tường đẩy và xoáy hút đều không được đưa ai ra khỏi sân
        for u in &mut self.units {
            u.m.x = u.m.x.clamp(-HALF_X, HALF_X);
            u.m.z = u.m.z.clamp(-HALF_Z, HALF_Z);
        }
    }

    fn step_projs(&mut self, dt: f32) {
        let mut projs = std::mem::take(&mut self.projs);
        projs.retain_mut(|p| {
            p.life -= dt;
            p.x += p.vx * dt;
            p.z += p.vz * dt;
            if p.life <= 0.0 || p.x.abs() > HALF_X + 2.0 || p.z.abs() > HALF_Z + 2.0 { return false; }
            let heavy = p.kind >= P_BOULDER;
            if p.kind != P_WAVE && ROCKS.iter().any(|(x, z, r)| (x - p.x).hypot(z - p.z) < r + p.r * 0.4) { return false; }
            for w in self.zones.iter_mut().filter(|w| w.kind == Z_WALL && w.team != p.team) {
                let (cx, cz) = wall_closest(w, p.x, p.z);
                if (cx - p.x).hypot(cz - p.z) < WALL_R + p.r {
                    w.hp -= p.dmg * if heavy { 3.0 } else { 1.0 };
                    return false;
                }
            }
            let sp = p.vx.hypot(p.vz);
            let (dx, dz) = (p.vx / sp, p.vz / sp);
            for j in 0..self.units.len() {
                let u = &self.units[j];
                if u.team == p.team || !u.alive() || p.hit & (1 << j) != 0 { continue; }
                let (ux, uz) = (u.m.x - p.x, u.m.z - p.z);
                // sóng là một dải ngang: rộng 2r, mỏng theo hướng đi
                let touch = if p.kind == P_WAVE {
                    (ux * dx + uz * dz).abs() < 1.6 && (ux * -dz + uz * dx).abs() < p.r + 1.0
                } else { ux.hypot(uz) < p.r + UNIT_R };
                if touch {
                    p.hit |= 1 << j;
                    let k = match p.kind { P_WAVE => 26.0, P_BOULDER => 30.0, _ => 5.0 };
                    self.damage(j, p.owner, p.dmg, dx * k, dz * k);
                    if !heavy { return false; }
                }
            }
            true
        });
        self.projs.append(&mut projs);
    }

    fn step_zones(&mut self, dt: f32) {
        for z in &mut self.zones { z.life -= dt; }
        self.zones.retain(|z| z.life > 0.0 && z.hp > 0.0);
        let pulse = self.tick % 12 == 0;
        for k in 0..self.zones.len() {
            let z = self.zones[k].clone();
            if z.kind != Z_WHIRL { continue; }
            for j in 0..self.units.len() {
                let u = &mut self.units[j];
                if u.team == z.team || !u.alive() { continue; }
                let (dx, dz) = (z.x - u.m.x, z.z - u.m.z);
                let d = dx.hypot(dz);
                if d < WHIRL_R {
                    u.slow_t = 0.15;
                    if d > 0.6 && u.shell_t <= 0.0 { u.m.x += dx / d * 2.0 * dt; u.m.z += dz / d * 2.0 * dt; }
                    if pulse { self.damage(j, z.owner, 4.0, 0.0, 0.0); }
                }
            }
        }
    }

    fn step_drums(&mut self, dt: f32) {
        for (k, (x, z)) in DRUMS.iter().enumerate() {
            let mut n = [0i32; 2];
            for u in self.units.iter().filter(|u| u.alive()) {
                if (u.m.x - x).hypot(u.m.z - z) < DRUM_R { n[u.team as usize] += 1; }
            }
            let push = (n[0] - n[1]).clamp(-3, 3) as f32;
            if push == 0.0 { continue; }
            let d = &mut self.drums[k];
            d.own = (d.own + push.signum() * (0.16 + 0.08 * push.abs()) * dt).clamp(-1.0, 1.0);
            if d.holder != 0 && d.own * (d.holder as f32) <= 0.0 { d.holder = 0; }
            let side = if d.own >= 1.0 { 1 } else if d.own <= -1.0 { -1 } else { 0 };
            if side != 0 && d.holder != side {
                d.holder = side;
                let team = if side > 0 { SON } else { THUY };
                for u in self.units.iter_mut().filter(|u| u.alive() && u.team == team) {
                    if (u.m.x - x).hypot(u.m.z - z) < DRUM_R { u.score += 15; }
                }
                self.event(E_DRUM, k as u8, team, 0, *x, *z);
            }
        }
    }

    fn step_gift(&mut self, dt: f32) {
        match self.gift.state {
            GiftState::Waiting(t) if t > dt => self.gift.state = GiftState::Waiting(t - dt),
            GiftState::Waiting(_) => {
                let (x, z) = GIFT_SPOTS[(self.rng.f() * 2.0) as usize % 2];
                let kind = (self.rng.f() * 3.0) as u8 % 3;
                self.gift = Gift { state: GiftState::Ground, kind, x, z, idle: 0.0 };
                self.event(E_GIFT_SPAWN, kind, 0, 0, x, z);
            }
            GiftState::Ground => {
                self.gift.idle += dt;
                // rơi lâu không ai nhặt thì về lại giữa trận
                if self.gift.idle > 25.0 { self.gift.state = GiftState::Waiting(4.0); return; }
                let (gx, gz) = (self.gift.x, self.gift.z);
                let best = self.units.iter().enumerate()
                    .filter(|(_, u)| u.alive())
                    .map(|(i, u)| (i, (u.m.x - gx).hypot(u.m.z - gz)))
                    .filter(|(_, d)| *d < 2.4)
                    .min_by(|a, b| a.1.total_cmp(&b.1));
                if let Some((i, _)) = best {
                    self.gift.state = GiftState::Carried(i as u8);
                    self.event(E_GIFT_TAKE, i as u8, self.gift.kind, 0, gx, gz);
                }
            }
            GiftState::Carried(c) => {
                let u = &mut self.units[c as usize];
                self.gift.x = u.m.x;
                self.gift.z = u.m.z;
                let (ax, az) = ALTARS[u.team as usize];
                if (u.m.x - ax).hypot(u.m.z - az) < ALTAR_R {
                    u.score += 30;
                    let team = u.team;
                    self.gifts_done[team as usize] += 1;
                    self.surge += if team == SON { 7.0 } else { -7.0 };
                    self.gift.state = GiftState::Waiting(24.0);
                    self.event(E_GIFT_DONE, team, self.gift.kind, 0, ax, az);
                }
            }
        }
    }

    fn step_line(&mut self, dt: f32) {
        let held: i32 = self.drums.iter().map(|d| d.holder as i32).sum();
        self.line += held as f32 * 0.2 * dt;
        let flow = self.surge.clamp(-6.5 * dt, 6.5 * dt);
        self.line += flow;
        self.surge -= flow;
        // Thần uy: mỗi phe một lần khi bị dồn tới gần cùng. "Nước dâng bao nhiêu, núi cao bấy nhiêu."
        for team in [SON, THUY] {
            let losing = if team == SON { -self.line } else { self.line };
            if losing > 27.0 && !self.miracle[team as usize] {
                self.miracle[team as usize] = true;
                self.surge = if team == SON { 14.0 } else { -14.0 };
                self.event(E_MIRACLE, team, 0, 0, self.line, 0.0);
            }
        }
        let winner = if self.line >= WIN_LINE { Some(SON) }
            else if self.line <= -WIN_LINE { Some(THUY) }
            else if self.time_left <= 0.0 {
                Some(if self.line > 0.5 { SON } else if self.line < -0.5 { THUY } else { DRAW })
            } else { None };
        if let Some(w) = winner {
            self.time_left = self.time_left.max(0.0);
            self.over = Some((w, OVER_TIME));
            self.event(E_OVER, w, 0, 0, 0.0, 0.0);
        }
    }
}

/// Mỗi nhịp dùng một lệnh; mất gói thì giữ hướng đi cũ.
fn take_input(u: &mut Unit) -> Input { u.queue.pop_front().unwrap_or(u.input) }

pub(crate) fn wall_closest(w: &Zone, x: f32, z: f32) -> (f32, f32) {
    let (c, s) = (w.ang.cos(), w.ang.sin());
    let t = ((x - w.x) * c + (z - w.z) * s).clamp(-WALL_HALF, WALL_HALF);
    (w.x + c * t, w.z + s * t)
}

pub fn clean_name(s: &str) -> String {
    let t: String = s.chars().filter(|c| !c.is_control()).take(16).collect();
    let t = t.trim();
    if t.is_empty() { "Lính mới".into() } else { t.into() }
}
