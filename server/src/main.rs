//! Server nhiều người chơi: phục vụ trang web và làm trọng tài các phòng qua WebSocket.
//!
//! Biến môi trường: PORT (mặc định 8080), WEB_DIR (mặc định "web").

mod room;

use axum::{
    extract::{ws::{Message, WebSocket, WebSocketUpgrade}, Query, State},
    http::{header, HeaderValue},
    response::Response,
    routing::get,
    Json, Router,
};
use futures_util::{SinkExt, StreamExt};
use room::{Cmd, Lobby};
use serde::Deserialize;
use std::{sync::Arc, time::Duration};
use tokio::sync::mpsc;
use tower_http::{compression::CompressionLayer, services::ServeDir, set_header::SetResponseHeaderLayer};

#[derive(Deserialize, Default)]
struct JoinQuery {
    /// Mã phòng riêng; bỏ trống = ghép nhanh.
    #[serde(default)]
    room: String,
    team: Option<u8>,
    #[serde(default)]
    class: u8,
    #[serde(default)]
    name: String,
    /// Số quân mỗi phe, chỉ người mở phòng quyết định.
    size: Option<u8>,
}

fn app(web: &str) -> Router {
    Router::new()
        .fallback_service(ServeDir::new(web))
        .layer(CompressionLayer::new())
        .layer(SetResponseHeaderLayer::if_not_present(header::CACHE_CONTROL, HeaderValue::from_static("no-cache")))
        .route("/ws", get(ws))
        .route("/api/status", get(status))
        .with_state(Arc::new(Lobby::default()))
}

async fn status(State(lobby): State<Arc<Lobby>>) -> Json<serde_json::Value> {
    let (rooms, players) = lobby.counts();
    Json(serde_json::json!({ "game": "son-tinh-thuy-tinh", "rooms": rooms, "players": players }))
}

async fn ws(up: WebSocketUpgrade, Query(q): Query<JoinQuery>, State(lobby): State<Arc<Lobby>>) -> Response {
    up.max_message_size(256).max_frame_size(256).on_upgrade(move |s| client(s, q, lobby))
}

async fn client(socket: WebSocket, q: JoinQuery, lobby: Arc<Lobby>) {
    let (mut sink, mut stream) = socket.split();
    // hàng đợi có hạn: máy khách quá chậm thì bị ngắt chứ không làm phình bộ nhớ
    let (tx, mut rx) = mpsc::channel::<Message>(64);
    let Some(seat) = lobby.join(&q.room, q.team, q.class, &q.name, q.size, tx.clone()).await else {
        let _ = sink.send(Message::Text(r#"{"error":"full"}"#.into())).await;
        let _ = sink.close().await;
        return;
    };
    let hello = serde_json::json!({ "you": seat.id, "room": seat.code }).to_string();
    let writer = tokio::spawn(async move {
        if sink.send(Message::Text(hello.into())).await.is_err() { return; }
        while let Some(m) = rx.recv().await {
            if sink.send(m).await.is_err() { break; }
        }
        let _ = sink.close().await;
    });
    // 30 giây im lặng coi như mất kết nối (trang gửi lệnh 30 lần mỗi giây)
    while let Ok(Some(Ok(msg))) = tokio::time::timeout(Duration::from_secs(30), stream.next()).await {
        match msg {
            Message::Binary(b) => match b.first() {
                Some(1) => if let Some(i) = sttt_core::Input::decode(&b[1..]) { let _ = seat.room.send(Cmd::Input(seat.id, i)).await; },
                Some(4) if b.len() == 2 => { let _ = seat.room.send(Cmd::Class(seat.id, b[1])).await; }
                Some(5) if b.len() <= 16 => { let _ = tx.try_send(Message::Binary(b)); }
                _ => {}
            },
            Message::Close(_) => break,
            _ => {}
        }
        if writer.is_finished() { break; }
    }
    let _ = seat.room.send(Cmd::Leave(seat.id)).await;
    writer.abort();
}

#[tokio::main]
async fn main() {
    let port: u16 = std::env::var("PORT").ok().and_then(|p| p.parse().ok()).unwrap_or(8080);
    let web = std::env::var("WEB_DIR").unwrap_or_else(|_| "web".into());
    let listener = tokio::net::TcpListener::bind(("0.0.0.0", port)).await.expect("không mở được cổng");
    println!("Sơn Tinh – Thủy Tinh: http://localhost:{port}");
    axum::serve(listener, app(&web)).with_graceful_shutdown(async { let _ = tokio::signal::ctrl_c().await; }).await.unwrap();
}

#[cfg(test)]
mod tests;
