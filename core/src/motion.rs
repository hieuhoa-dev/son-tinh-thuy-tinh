//! Di chuyển: phần duy nhất trình duyệt cần chạy trước server (client-side prediction),
//! nên tách riêng, thuần hàm và không đụng tới trạng thái khác.

use crate::map::*;

pub const ATTACK: u8 = 1;
pub const SKILL: u8 = 2;
pub const DASH: u8 = 4;

pub const DASH_CD: f32 = 2.6;
const DASH_TIME: f32 = 0.2;
const DASH_SPEED: f32 = 34.0;

#[derive(Clone, Copy, Default, Debug)]
pub struct Input {
    pub seq: u16,
    pub mx: f32,
    pub mz: f32,
    pub ax: f32,
    pub az: f32,
    pub buttons: u8,
}

impl Input {
    /// Dữ liệu từ mạng: ép về miền hợp lệ.
    pub fn sanitized(mut self) -> Self {
        for v in [&mut self.mx, &mut self.mz, &mut self.ax, &mut self.az] {
            if !v.is_finite() { *v = 0.0; }
        }
        let l = (self.mx * self.mx + self.mz * self.mz).sqrt();
        if l > 1.0 { self.mx /= l; self.mz /= l; }
        self
    }
}

#[derive(Clone, Copy, Default, Debug)]
pub struct Motion {
    pub x: f32,
    pub z: f32,
    pub vx: f32,
    pub vz: f32,
    /// Vận tốc bị hất văng, tắt dần.
    pub kx: f32,
    pub kz: f32,
    pub dash_t: f32,
    pub dash_cd: f32,
    pub dx: f32,
    pub dz: f32,
}

pub struct MoveCtx {
    pub team: u8,
    pub speed: f32,
    pub line: f32,
    pub slowed: bool,
    pub carrying: bool,
}

impl Motion {
    /// Tiến một bước. Trả về true nếu vừa bắt đầu lướt.
    pub fn step(&mut self, i: &Input, c: &MoveCtx, dt: f32) -> bool {
        self.dash_cd = (self.dash_cd - dt).max(0.0);
        let moving = i.mx * i.mx + i.mz * i.mz > 0.01;
        let mut dashed = false;
        if i.buttons & DASH != 0 && self.dash_cd <= 0.0 && moving && !c.carrying {
            let l = (i.mx * i.mx + i.mz * i.mz).sqrt();
            self.dx = i.mx / l;
            self.dz = i.mz / l;
            self.dash_t = DASH_TIME;
            self.dash_cd = DASH_CD;
            dashed = true;
        }
        if self.dash_t > 0.0 {
            self.dash_t -= dt;
            self.vx = self.dx * DASH_SPEED;
            self.vz = self.dz * DASH_SPEED;
            if self.dash_t <= 0.0 { self.vx *= 0.3; self.vz *= 0.3; }
        } else {
            let mut sp = c.speed * terrain(c.team, self.x, self.z, c.line);
            if c.slowed { sp *= 0.5; }
            if c.carrying { sp *= 0.8; }
            let k = 1.0 - (-14.0 * dt).exp();
            self.vx += (i.mx * sp - self.vx) * k;
            self.vz += (i.mz * sp - self.vz) * k;
        }
        self.x += (self.vx + self.kx) * dt;
        self.z += (self.vz + self.kz) * dt;
        let d = (-7.0 * dt).exp();
        self.kx *= d;
        self.kz *= d;
        for (ox, oz, r) in ROCKS { push_out(&mut self.x, &mut self.z, ox, oz, r + UNIT_R); }
        self.x = self.x.clamp(-HALF_X, HALF_X);
        self.z = self.z.clamp(-HALF_Z, HALF_Z);
        dashed
    }
}

/// Sân nhà nhanh hơn, sân khách chậm hơn.
pub fn terrain(team: u8, x: f32, z: f32, line: f32) -> f32 {
    if at_home(team, x, z, line) { 1.12 } else { 0.9 }
}

pub fn at_home(team: u8, x: f32, z: f32, line: f32) -> bool {
    (x < line_at(line, z)) == (team == 0)
}

pub fn push_out(x: &mut f32, z: &mut f32, ox: f32, oz: f32, r: f32) {
    let (dx, dz) = (*x - ox, *z - oz);
    let d2 = dx * dx + dz * dz;
    if d2 < r * r {
        let d = d2.sqrt();
        let (nx, nz) = if d > 1e-3 { (dx / d, dz / d) } else { (0.0, 1.0) };
        *x = ox + nx * r;
        *z = oz + nz * r;
    }
}
