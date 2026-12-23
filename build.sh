#!/usr/bin/env bash
# Biên dịch lõi Rust sang WASM cho trang web, rồi biên dịch server.
set -euo pipefail
cd "$(dirname "$0")"
rustup target add wasm32-unknown-unknown >/dev/null 2>&1 || true
cargo build --release -p sttt-wasm --target wasm32-unknown-unknown
cp target/wasm32-unknown-unknown/release/sttt_wasm.wasm web/game.wasm
cargo build --release -p sttt-server
echo "Xong. Chạy: ./target/release/son-tinh-thuy-tinh rồi mở http://localhost:8080"
