//! Bản đồ: đối xứng qua x = 0 để hai phe công bằng.

pub const HALF_X: f32 = 58.0;
pub const HALF_Z: f32 = 25.0;
/// Mép nước chạm mốc này là thắng.
pub const WIN_LINE: f32 = 46.0;
/// Vùng hồi sinh: kẻ địch bước vào bị thần phạt.
pub const SPAWN_X: f32 = 49.0;
pub const UNIT_R: f32 = 1.0;

/// Ba trống đồng (điểm chiếm).
pub const DRUMS: [(f32, f32); 3] = [(-24.0, 9.0), (0.0, -4.0), (24.0, 9.0)];
pub const DRUM_R: f32 = 6.0;

/// Bàn thờ dâng sính lễ của mỗi phe.
pub const ALTARS: [(f32, f32); 2] = [(-43.0, -12.0), (43.0, -12.0)];
pub const ALTAR_R: f32 = 4.0;

pub const GIFT_SPOTS: [(f32, f32); 2] = [(0.0, -19.0), (0.0, 19.0)];

/// Vật cản tròn (x, z, bán kính): đá và thân trống.
pub const ROCKS: [(f32, f32, f32); 14] = [
    (-24.0, 9.0, 1.7), (0.0, -4.0, 1.7), (24.0, 9.0, 1.7),
    (-12.0, -13.0, 2.4), (12.0, -13.0, 2.4),
    (-12.0, 13.0, 2.4), (12.0, 13.0, 2.4),
    (-34.0, -1.0, 2.8), (34.0, -1.0, 2.8),
    (-35.0, 18.0, 2.2), (35.0, 18.0, 2.2),
    (-23.0, -18.0, 2.2), (23.0, -18.0, 2.2),
    (0.0, 9.5, 2.4),
];

/// Mép nước tại vĩ tuyến z. Giữ khớp với `lineAt` trong web/src/shared.js.
pub fn line_at(line: f32, z: f32) -> f32 {
    line + 2.4 * (z * 0.21 + 1.3).sin() + 1.1 * (z * 0.53 + 0.4).sin()
}
