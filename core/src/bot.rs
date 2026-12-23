//! Bot: chọn mục tiêu (sính lễ, trống đồng, địch gần) rồi điều khiển qua đúng `Input` như người thật.

use crate::game::*;
use crate::map::*;
use crate::motion::*;

#[derive(Clone, Default)]
pub struct Brain {
    drum: usize,
    rethink: f32,
    strafe: f32,
    aim_err: f32,
    stuck_t: f32,
    dodge_t: f32,
    last: (f32, f32),
    /// Đã thấy địch bao lâu: bot dễ phản xạ chậm hơn.
    notice: f32,
}

impl Game {
    pub(crate) fn think(&mut self, i: usize, dt: f32) -> Input {
        let (r1, r2, r3) = (self.rng.f(), self.rng.signed(), self.rng.signed());
        let me = self.units[i].clone();
        let mut b = me.brain.clone();
        let role = i / 2;
        let skill = self.difficulty as f32 / 2.0;
        let (x, z) = (me.m.x, me.m.z);
        let dist = |ax: f32, az: f32| (ax - x).hypot(az - z);

        b.rethink -= dt;
        if b.rethink <= 0.0 {
            b.rethink = 0.7 + r1 * 0.8;
            b.strafe = if r2 > 0.0 { 1.0 } else { -1.0 };
            b.aim_err = r3 * (0.24 - 0.17 * skill);
            let mine = if me.team == SON { 1 } else { -1 };
            let mut best = f32::MAX;
            for (k, (dx, dz)) in DRUMS.iter().enumerate() {
                let d = self.drums[k];
                let friends = self.units.iter().enumerate()
                    .filter(|(j, u)| *j != i && u.team == me.team && u.alive() && !u.human && u.brain.drum == k).count();
                let mut cost = dist(*dx, *dz) + friends as f32 * 13.0 + r1 * 6.0;
                if d.holder == mine && d.own.abs() > 0.95 { cost += 32.0; }
                if cost < best { best = cost; b.drum = k; }
            }
        }

        let foe = self.units.iter().enumerate()
            .filter(|(_, u)| u.team != me.team && u.alive() && u.safe_t <= 0.0)
            .map(|(j, u)| (j, dist(u.m.x, u.m.z)))
            .min_by(|a, b| a.1.total_cmp(&b.1));

        // --- đi đâu ---
        let (dx, dz) = DRUMS[b.drum];
        // đứng lệch quanh trống, không chen nhau
        let ring = role as f32 * 1.9;
        let mut goal = (dx + ring.cos() * 3.4, dz + ring.sin() * 3.4);
        let mut stop = 0.8;
        let mut hunt = None;
        let carrying = self.gift.state == GiftState::Carried(i as u8);
        match self.gift.state {
            GiftState::Carried(c) if c as usize == i => { goal = ALTARS[me.team as usize]; stop = 0.0; }
            GiftState::Carried(c) => {
                let u = &self.units[c as usize];
                if u.team != me.team && (role < 2 || dist(u.m.x, u.m.z) < 20.0) { hunt = Some(c as usize); }
                else if u.team == me.team && role == 1 { goal = (u.m.x + 2.5, u.m.z + 2.0); }
            }
            GiftState::Ground => if role == 0 || (role == 3 && r1 < 0.98) || dist(self.gift.x, self.gift.z) < 14.0 {
                goal = (self.gift.x, self.gift.z);
                stop = 0.0;
            },
            _ => {}
        }
        if let Some(h) = hunt { goal = (self.units[h].m.x, self.units[h].m.z); stop = 1.0; }

        let mut inp = Input::default();
        let s = me.stats();
        let sight = if me.class == 1 { s.range - 1.0 } else { 12.0 };
        let target = hunt.filter(|h| dist(self.units[*h].m.x, self.units[*h].m.z) < sight).map(|h| (h, dist(self.units[h].m.x, self.units[h].m.z)))
            .or(foe.filter(|f| f.1 < sight));
        let mut go = (goal.0 - x, goal.1 - z);
        let far = go.0.hypot(go.1);
        if far < stop { go = (0.0, 0.0); }

        if let Some((j, d)) = target {
            b.notice += dt;
            let v = &self.units[j];
            // đón đầu với đạn bay
            let lead = if me.class == 1 { d / 34.0 * (0.3 + 0.7 * skill) } else { 0.0 };
            let (tx, tz) = (v.m.x + v.m.vx * lead - x, v.m.z + v.m.vz * lead - z);
            let a = tz.atan2(tx) + b.aim_err;
            inp.ax = a.cos();
            inp.az = a.sin();
            let ready = b.notice > 0.45 - 0.3 * skill;
            let reach = if me.class == 1 { s.range - 2.0 } else { s.range - 0.4 };
            if ready && d < reach && r1 < 0.5 + 0.25 * self.difficulty as f32 { inp.buttons |= ATTACK; }
            let skill_range = match (me.team, me.class) { (THUY, 1) => 14.0, (_, 1) => 17.0, (SON, 0) => 8.0, (THUY, 2) => 4.5, _ => 14.0 };
            if ready && d < skill_range && r1 < 0.03 + 0.05 * skill { inp.buttons |= SKILL; }
            let hurt = me.hp < s.hp * (0.22 + 0.1 * skill);
            let (ux, uz) = (tx / d.max(0.1), tz / d.max(0.1));
            if !carrying {
                if hurt && self.units.iter().filter(|u| u.team == me.team && u.alive()).count() > 1 {
                    let home = if me.team == SON { -1.0 } else { 1.0 };
                    go = (home, -uz * 0.6);
                    if r1 < 0.06 { inp.buttons |= DASH; }
                } else if me.class == 1 {
                    let want = if d < 10.0 { -1.0 } else if d > 16.0 { 0.8 } else { 0.0 };
                    if far < 8.0 || d < 11.0 { go = (ux * want - uz * b.strafe * 0.7, uz * want + ux * b.strafe * 0.7); }
                } else if d < 12.0 && stop > 0.0 {
                    go = if d > s.range * 0.7 { (ux, uz) } else { (-uz * b.strafe * 0.6, ux * b.strafe * 0.6) };
                    if d > 6.0 && r1 < 0.015 + 0.02 * skill { inp.buttons |= DASH; }
                }
            }
        } else { b.notice = 0.0; }

        // --- kẹt đá, kẹt tường thì lách ngang ---
        let moved = (x - b.last.0).hypot(z - b.last.1);
        b.last = (x, z);
        let l = go.0.hypot(go.1);
        if l > 0.01 {
            let (mut gx, mut gz) = (go.0 / l, go.1 / l);
            if moved < 0.08 { b.stuck_t += dt; } else { b.stuck_t = 0.0; }
            if b.stuck_t > 0.25 { b.dodge_t = 0.6; b.stuck_t = 0.0; b.strafe = -b.strafe; }
            for (ox, oz, r) in ROCKS {
                let (rx, rz) = (ox - x, oz - z);
                let ahead = rx * gx + rz * gz;
                let side = rx * -gz + rz * gx;
                if ahead > 0.0 && ahead < r + 4.0 && ahead < l && side.abs() < r + 1.2 {
                    let turn = if side > 0.0 { -1.0 } else { 1.0 };
                    let (nx, nz) = (gx - gz * turn, gz + gx * turn);
                    let n = nx.hypot(nz);
                    gx = nx / n;
                    gz = nz / n;
                    break;
                }
            }
            if b.dodge_t > 0.0 {
                b.dodge_t -= dt;
                (gx, gz) = (-gz * b.strafe + gx * 0.3, gx * b.strafe + gz * 0.3);
            }
            inp.mx = gx;
            inp.mz = gz;
        } else { b.stuck_t = 0.0; }
        // không lao vào vùng hồi sinh của địch
        let deep = if me.team == SON { x > SPAWN_X - 3.0 } else { x < -SPAWN_X + 3.0 };
        if deep { inp.mx = if me.team == SON { -1.0 } else { 1.0 }; }
        self.units[i].brain = b;
        inp.sanitized()
    }
}
