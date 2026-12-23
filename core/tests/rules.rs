use sttt_core::*;

fn play(seed: u64, per_team: u8, diff: u8) -> (Game, u8, f32) {
    let mut g = Game::new(per_team, seed, diff);
    for _ in 0..(MATCH_TIME * 30.0) as usize + 60 {
        g.step();
        g.events.clear();
        for u in &g.units {
            assert!(u.m.x.is_finite() && u.m.z.is_finite());
            assert!(u.m.x.abs() <= map::HALF_X + 0.6 && u.m.z.abs() <= map::HALF_Z + 0.6);
        }
        if let Some((w, _)) = g.over { let t = g.time_left; return (g, w, MATCH_TIME - t); }
    }
    panic!("ván không kết thúc");
}

#[test]
fn bots_finish_and_sides_are_balanced() {
    // 200 ván chia cho 4 luồng
    let parts: Vec<_> = std::thread::scope(|sc| {
        let h: Vec<_> = (0..4u64).map(|t| sc.spawn(move || {
            let (mut wins, mut kills, mut gifts) = ([0u32; 3], 0u32, 0u32);
            for k in 0..50 {
                let (g, w, _) = play(1 + t + k * 4, 5, 1);
                wins[w as usize] += 1;
                kills += (g.team_kills[0] + g.team_kills[1]) as u32;
                gifts += (g.gifts_done[0] + g.gifts_done[1]) as u32;
            }
            (wins, kills, gifts)
        })).collect();
        h.into_iter().map(|h| h.join().unwrap()).collect()
    });
    let son: u32 = parts.iter().map(|p| p.0[0]).sum();
    let kills: u32 = parts.iter().map(|p| p.1).sum();
    let gifts: u32 = parts.iter().map(|p| p.2).sum();
    let rate = son as f32 / 200.0;
    assert!((0.38..0.62).contains(&rate), "lệch phe: Sơn Tinh thắng {rate}");
    assert!(kills > 200 * 15 && gifts > 200 * 2);
}

#[test]
fn join_replaces_a_bot_and_leave_gives_it_back() {
    let mut g = Game::new(2, 1, 1);
    let a = g.join(Some(THUY), 2, "An\u{7}").unwrap();
    assert_eq!((g.units[a as usize].team, g.units[a as usize].name.as_str()), (THUY, "An"));
    let b = g.join(None, 0, "").unwrap();
    assert_eq!(g.units[b as usize].team, SON);
    // phe đầy thì chuyển sang phe kia, cả hai đầy thì từ chối
    g.join(Some(THUY), 0, "c").unwrap();
    let d = g.join(Some(THUY), 0, "d").unwrap();
    assert_eq!(g.units[d as usize].team, SON);
    assert!(g.join(None, 0, "e").is_none());
    g.leave(a);
    assert_eq!(g.humans(), 3);
    assert!(g.join(Some(THUY), 1, "f").is_some());
}

fn duel(team: u8, class: u8) -> (Game, usize, usize) {
    let mut g = Game::new(1, 3, 1);
    let i = g.join(Some(team), class, "a").unwrap() as usize;
    let j = g.join(Some(1 - team), 2, "b").unwrap() as usize;
    for u in &mut g.units { u.safe_t = 0.0; }
    g.units[i].m.x = 0.0; g.units[i].m.z = -20.0;
    g.units[j].m.x = 4.0; g.units[j].m.z = -20.0;
    g.gift.state = GiftState::Waiting(99.0);
    (g, i, j)
}

#[test]
fn every_attack_and_skill_hurts_or_blocks() {
    for team in [SON, THUY] {
        for class in 0..3 {
            for button in [ATTACK, SKILL] {
                let (mut g, i, j) = duel(team, class);
                if (team, class, button) == (THUY, 1, SKILL) { g.units[j].m.x = 11.0; }
                let hp = g.units[j].hp;
                for s in 0..20 {
                    g.push_input(i as u8, Input { seq: s, ax: 1.0, buttons: button, ..Default::default() });
                    g.step();
                }
                if (team, class, button) == (SON, 0, SKILL) {
                    assert_eq!(g.zones.len(), 1);
                    assert!(g.units[j].m.x > 5.0, "tường phải đẩy địch ra");
                } else {
                    assert!(g.units[j].hp < hp, "phe {team} hạng {class} nút {button}");
                }
                assert_eq!(g.units[i].ack, 19);
            }
        }
    }
}

#[test]
fn wall_stops_arrows() {
    let (mut g, i, j) = duel(THUY, 1);
    // j là Sơn Tinh: dựng lũy về phía i rồi đứng sau
    g.units[j].class = 0;
    g.units[j].m.x = 12.0;
    g.push_input(j as u8, Input { ax: -1.0, buttons: SKILL, ..Default::default() });
    g.step();
    g.push_input(j as u8, Input::default());
    let hp = g.units[j].hp;
    for _ in 0..60 {
        g.push_input(i as u8, Input { ax: 1.0, buttons: ATTACK, ..Default::default() });
        g.step();
    }
    assert!(g.units[j].hp >= hp);
}

#[test]
fn gift_pushes_water_and_miracle_fires_once() {
    let (mut g, i, _) = duel(SON, 0);
    g.gift = Gift { state: GiftState::Carried(i as u8), kind: 0, x: 0.0, z: 0.0, idle: 0.0 };
    let (ax, az) = map::ALTARS[0];
    g.units[i].m.x = ax; g.units[i].m.z = az;
    for _ in 0..60 { g.step(); }
    assert!(g.line > 6.5 && g.gifts_done[0] == 1);
    g.line = -28.0;
    g.step();
    assert!(g.miracle[0]);
    for _ in 0..90 { g.step(); }
    assert!(g.line > -15.0);
    g.line = -47.0;
    g.step();
    assert_eq!(g.over.unwrap().0, THUY);
    for _ in 0..13 * 30 { g.step(); }
    assert!(g.over.is_none() && g.line == 0.0);
}

#[test]
fn garbage_input_is_harmless() {
    let mut g = Game::new(1, 1, 1);
    let i = g.join(None, 9, "x").unwrap();
    for _ in 0..50 { g.push_input(i, Input { mx: f32::NAN, mz: 1e9, ax: f32::INFINITY, az: -3.0, buttons: 255, seq: 1 }); g.step(); }
    assert!(g.units[i as usize].m.x.is_finite());
    assert!(Input::decode(&[1, 2, 3]).is_none());
    let mut out = vec![];
    g.snapshot(Some(200), &mut out);
    assert_eq!(*out.last().unwrap(), NOBODY);
}
