//! Đo cân bằng: cargo run --release -p sttt-core --example balance [độ khó] [quân mỗi phe]
use sttt_core::*;

type Sum = ([u32; 3], [[u32; 3]; 2], [[u32; 3]; 2], [u32; 16]);

fn run(seeds: impl Iterator<Item = u64>, per: u8, diff: u8) -> Sum {
    let mut s: Sum = Default::default();
    for seed in seeds {
        let mut g = Game::new(per, seed, diff);
        while g.over.is_none() {
            g.events.clear();
            g.step();
            for e in &g.events {
                s.3[e.kind as usize] += 1;
                let Some(u) = g.units.get(e.b as usize) else { continue };
                if e.kind == E_HIT { s.1[u.team as usize][u.class as usize] += e.v as u32; }
                if e.kind == E_DEATH { s.2[u.team as usize][u.class as usize] += 1; }
            }
        }
        s.0[g.over.unwrap().0 as usize] += 1;
    }
    s
}

fn main() {
    let a: Vec<u8> = std::env::args().skip(1).filter_map(|v| v.parse().ok()).collect();
    let (diff, per) = (*a.first().unwrap_or(&1), *a.get(1).unwrap_or(&5));
    let (n, threads) = (400u64, 4u64);
    let parts: Vec<Sum> = std::thread::scope(|sc| {
        let h: Vec<_> = (0..threads).map(|t| sc.spawn(move || run((0..n / threads).map(|k| 1 + t + k * threads), per, diff))).collect();
        h.into_iter().map(|h| h.join().unwrap()).collect()
    });
    let mut s: Sum = Default::default();
    for p in parts {
        for i in 0..3 { s.0[i] += p.0[i]; for t in 0..2 { s.1[t][i] += p.1[t][i]; s.2[t][i] += p.2[t][i]; } }
        for i in 0..16 { s.3[i] += p.3[i]; }
    }
    let avg = |v: u32| (v as f32 / n as f32 * 10.0).round() / 10.0;
    println!("độ khó {diff}, {per}v{per}: Sơn/Thủy/hòa {:?} | sát thương {:?} | hạ {:?}", s.0, s.1.map(|t| t.map(avg)), s.2.map(|t| t.map(avg)));
    println!("  trống {} | lễ hiện {} nhận {} | thần uy {}", avg(s.3[3]), avg(s.3[4]), avg(s.3[6]), avg(s.3[7]));
}
