use super::*;
use tokio_tungstenite::{connect_async, tungstenite::Message as M, MaybeTlsStream, WebSocketStream};

type Ws = WebSocketStream<MaybeTlsStream<tokio::net::TcpStream>>;

async fn start() -> u16 {
    let l = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let p = l.local_addr().unwrap().port();
    tokio::spawn(async move { axum::serve(l, app("../web")).await.unwrap() });
    p
}

async fn enter(port: u16, q: &str) -> (Ws, serde_json::Value) {
    let (mut ws, _) = connect_async(format!("ws://127.0.0.1:{port}/ws?{q}")).await.unwrap();
    let M::Text(t) = ws.next().await.unwrap().unwrap() else { panic!("chờ lời chào") };
    (ws, serde_json::from_str(&t).unwrap())
}

/// Đọc tới bản tin có mã `kind`.
async fn next(ws: &mut Ws, kind: u8) -> Vec<u8> {
    loop {
        if let M::Binary(b) = ws.next().await.unwrap().unwrap() { if b[0] == kind { return b.to_vec(); } }
    }
}

#[tokio::test]
async fn two_players_share_a_room_and_see_each_other_move() {
    let port = start().await;
    let (mut a, ha) = enter(port, "room=ab1&team=0&class=0&name=An&size=2").await;
    let (mut b, hb) = enter(port, "room=AB1&team=1&class=1&name=B%C3%ACnh").await;
    assert_eq!((ha["room"].as_str(), hb["room"].as_str()), (Some("AB1"), Some("AB1")));
    let (ia, ib) = (ha["you"].as_u64().unwrap() as usize, hb["you"].as_u64().unwrap() as usize);
    assert_ne!(ia, ib);
    let roster = next(&mut b, 3).await;
    let text = String::from_utf8_lossy(&roster).into_owned();
    assert!(text.contains("An") && text.contains("Bình"));

    // x của A nhìn từ B: đầu bản tin 35 byte, mỗi lính 16 byte, x ở byte 1
    let x_of = |s: &[u8]| { let o = 35 + ia * 16; assert_eq!(s[34], 4); i16::from_le_bytes([s[o + 1], s[o + 2]]) as f32 / 200.0 };
    let x0 = x_of(&next(&mut b, 1).await);
    for s in 0..30u16 {
        let q = s.to_le_bytes();
        a.send(M::Binary(vec![1, q[0], q[1], 127, 0, 0, 0, 0].into())).await.unwrap();
        next(&mut a, 1).await;
    }
    let mut x1 = x0;
    for _ in 0..40 { x1 = x_of(&next(&mut b, 1).await); }
    assert!(x1 > x0 + 4.0, "{x0} -> {x1}");

    // B rời đi, bot thế chỗ và tên đổi
    b.close(None).await.unwrap();
    loop {
        let r = next(&mut a, 3).await;
        if !String::from_utf8_lossy(&r).contains("Bình") { break; }
    }
}

#[tokio::test]
async fn full_private_room_is_refused_and_quick_match_opens_new_rooms() {
    let port = start().await;
    let _x = enter(port, "room=z&size=1").await;
    let _y = enter(port, "room=z&size=1").await;
    assert_eq!(enter(port, "room=z").await.1["error"], "full");
    let mut keep = vec![];
    let mut rooms = std::collections::HashMap::new();
    for _ in 0..13 {
        let (ws, h) = enter(port, "").await;
        *rooms.entry(h["room"].as_str().unwrap().to_string()).or_insert(0) += 1;
        keep.push(ws);
    }
    let mut n: Vec<_> = rooms.values().copied().collect();
    n.sort();
    assert_eq!(n, [3, 10]);
}

#[tokio::test]
async fn junk_does_not_kill_the_room() {
    let port = start().await;
    let (mut a, _) = enter(port, "room=q&team=9&class=200").await;
    for m in [vec![], vec![1], vec![4], vec![4, 250], vec![9; 40], vec![1, 0, 0, 128, 128, 128, 128, 255]] {
        a.send(M::Binary(m.into())).await.unwrap();
    }
    a.send(M::Text("xin chào".into())).await.unwrap();
    for _ in 0..20 { next(&mut a, 1).await; }
}
