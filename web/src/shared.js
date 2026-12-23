// Hằng số khớp với core/src (map.rs, game.rs). Đổi bên Rust thì đổi ở đây.
export const TICK = 1 / 30;
export const HALF_X = 58, HALF_Z = 25, WIN_LINE = 46;
export const DRUMS = [[-24, 9], [0, -4], [24, 9]], DRUM_R = 6;
export const ALTARS = [[-43, -12], [43, -12]], ALTAR_R = 4;
export const ROCKS = [[-12, -13, 2.4], [12, -13, 2.4], [-12, 13, 2.4], [12, 13, 2.4], [-34, -1, 2.8], [34, -1, 2.8],
  [-35, 18, 2.2], [35, 18, 2.2], [-23, -18, 2.2], [23, -18, 2.2], [0, 9.5, 2.4]];
export const lineAt = (line, z) => line + 2.4 * Math.sin(z * 0.21 + 1.3) + 1.1 * Math.sin(z * 0.53 + 0.4);

export const SON = 0, THUY = 1;
export const ATTACK = 1, SKILL = 2, DASH = 4;
export const E = { HIT: 1, DEATH: 2, DRUM: 3, GIFT_SPAWN: 4, GIFT_TAKE: 5, GIFT_DONE: 6, MIRACLE: 7, OVER: 8, START: 9 };
export const P = { ARROW: 0, ORB: 1, BOULDER: 2, WAVE: 3 };
export const Z = { WALL: 0, WHIRL: 1 };

export const TEAMS = ['Sơn Tinh', 'Thủy Tinh'];
export const GIFTS = ['Voi chín ngà', 'Gà chín cựa', 'Ngựa chín hồng mao'];
export const CLASSES = [
  [{ name: 'Lính Giáo', role: 'Cận chiến', skill: 'Dựng lũy', desc: 'Dựng bức lũy đất chặn địch và tên đạn' },
    { name: 'Cung Thủ', role: 'Đánh xa', skill: 'Mưa tên', desc: 'Bắn xòe năm mũi tên' },
    { name: 'Lực Sĩ', role: 'Hộ pháp', skill: 'Đá lăn', desc: 'Lăn tảng đá xuyên qua đội hình địch' }],
  [{ name: 'Lính Tôm', role: 'Cận chiến', skill: 'Sóng thần', desc: 'Đẩy con sóng hất văng quân địch' },
    { name: 'Lính Mực', role: 'Đánh xa', skill: 'Xoáy nước', desc: 'Tạo xoáy hút và làm chậm' },
    { name: 'Tướng Cua', role: 'Hộ pháp', skill: 'Mai cứng', desc: 'Giảm đòn và xoay càng quanh mình' }],
];
export const STATS = [{ cd: 0.5, skill: 9 }, { cd: 0.62, skill: 8 }, { cd: 0.95, skill: 9 }];

// Bảng màu lấy từ tranh Đông Hồ: giấy điệp, đỏ son, vàng hòe, lá chàm, than tre
export const C = {
  diep: '#efe3c4', son: '#b8432b', hoe: '#dba63d', lacham: '#5f7d4a', than: '#33271f', vo: '#7a4f2e', dat: '#b98a56',
  cham: '#2b4a75', lam: '#2f7d88', ngoc: '#7fb5b0', sanho: '#dd7257', dong: '#8f7a3e',
};
