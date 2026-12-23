//! Lõi trò chơi Sơn Tinh – Thủy Tinh.
//!
//! Chạy y hệt nhau ở hai nơi: trong server (nhiều người chơi) và trong trình duyệt qua WASM (đánh với máy).
//! Trục x: núi Tản ở x âm, biển ở x dương. Mép nước nằm quanh `line`; line tăng = Sơn Tinh lấn biển.

mod bot;
mod game;
pub mod map;
mod motion;
mod wire;

pub use game::*;
pub use motion::{Input, Motion, MoveCtx, ATTACK, DASH, SKILL};
