# Sơn Tinh Thủy Tinh

![Màn chọn phe: ba hạng quân Sơn Tinh bên trái, ba hạng quân Thủy Tinh bên phải](docs/menu.jpg)

Game hành động nhiều người trên trình duyệt. Bạn là một người lính của **Sơn Tinh** hoặc **Thủy Tinh**, đánh nhau trên một cuốn sách giấy nổi: nước tràn tới đâu, làng gập xuống và sóng bật lên tới đó.

Luật chơi, máy (bot) và server viết bằng Rust. Trang web là HTML + three.js, dựng cảnh bằng bộ [papercraft](https://github.com/xikhar/papercraft).

## Hình trong game

| Quân Sơn Tinh | Quân Thủy Tinh |
|---|---|
| ![Lính Giáo của Sơn Tinh đánh ở mép nước, quân Thủy Tinh đang dắt voi chín ngà](docs/son-tinh.jpg) | ![Lính Tôm của Thủy Tinh giữ trống đồng phía biển](docs/thuy-tinh.jpg) |
| **Thần ra oai** | **Trên điện thoại** |
| ![Sơn Tinh nâng núi hiện lên, đẩy lùi mực nước](docs/than-uy.jpg) | ![Màn hình cảm ứng với cần điều khiển và nút chiêu](docs/dien-thoai.jpg) |

## Chạy

Cần Rust (cài qua rustup).

```bash
./build.sh
```

```bash
./target/release/son-tinh-thuy-tinh
```

Mở `http://localhost:8080`. Máy khác cùng mạng mở `http://<IP máy bạn>:8080`. Hoặc dùng Docker:

```bash
docker build -t son-tinh-thuy-tinh .
```

```bash
docker run --rm --init -p 8080:8080 son-tinh-thuy-tinh
```

Biến môi trường: `PORT` (mặc định 8080), `WEB_DIR` (mặc định `web`). Đưa lên mạng công cộng thì đặt sau một proxy HTTPS có hỗ trợ WebSocket.

## Cách chơi

- Hai phe đẩy qua lại **mực nước**. Nước tới chân núi thì Thủy Tinh thắng; đất lấn hết biển thì Sơn Tinh thắng. Hết 6 phút, phe lấn được nhiều hơn thắng.
- **Trống đồng**: ba điểm chiếm. Giữ nhiều trống hơn thì mực nước nghiêng về phía có lợi cho mình.
- **Sính lễ**: voi chín ngà, gà chín cựa, ngựa chín hồng mao. Dắt về bàn thờ phe mình để đẩy mạnh một nhịp.
- **Thần ra oai**: phe sắp thua được thần cứu, mỗi ván một lần.
- Quân núi nhanh trên đất, quân nước nhanh dưới nước.

| | Cận chiến | Đánh xa | Hộ pháp |
|---|---|---|---|
| Sơn Tinh | Lính Giáo (dựng lũy) | Cung Thủ (mưa tên) | Lực Sĩ (đá lăn) |
| Thủy Tinh | Lính Tôm (sóng thần) | Lính Mực (xoáy nước) | Tướng Cua (mai cứng) |

| Việc | Chuột + phím | Chỉ phím | Cảm ứng |
|---|---|---|---|
| Đi | WASD | Mũi tên | Cần bên trái |
| Đánh | Chuột trái | J | Nút Đánh |
| Ra chiêu | Chuột phải, E | K | Nút chiêu |
| Lướt | Space | L | Nút Lướt |

Tab xem điểm, Esc mở bảng tạm dừng.

- **Đánh với máy**: cả ván chạy ngay trong trình duyệt (WASM), không cần server.
- **Ghép trận nhanh**: vào phòng công khai còn chỗ. **Vào phòng**: những người nhập cùng mã sẽ gặp nhau. Chỗ trống do máy đánh thay; người vào thì máy nhường chỗ.

## Mã nguồn

| Thư mục | Nội dung |
|---|---|
| `core/` | Luật chơi, bản đồ, máy đánh, định dạng gói tin. Không phụ thuộc thư viện nào. |
| `server/` | axum + WebSocket. Server quyết định mọi thứ, 30 nhịp mỗi giây. |
| `wasm/` | Đưa `core` sang trình duyệt: chạy ván với máy và đoán trước bước đi khi chơi mạng. |
| `web/` | Giao diện, cảnh giấy, âm thanh. Không cần bước đóng gói. |

Số liệu cân bằng (sát thương, tốc độ, hồi chiêu) nằm trong `core/src/game.rs`. Sau khi sửa, cho máy đấu máy để xem tỉ lệ thắng:

```bash
cargo run --release -p sttt-core --example balance
```

```bash
cargo test --workspace
```

## Ghi công

papercraft (MIT) và three.js (MIT), giấy phép kèm trong `web/papercraft` và `web/vendor`. Phông Phudu và Be Vietnam Pro (OFL), giấy phép trong `web/fonts`.
