// Các mảnh giấy của thế giới: mỗi hàm trả về [đường cắt, hàm in] hoặc một khối đã ghép (Object3D).
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, crossCard, layeredCard, boxFold, prismFold } from 'papercraft/lib/paperkit-3d.js';
import { C } from './shared.js';

const { shape, rng, shade, mix, drawnPiece, fillLeaf, draw2: D } = P2;
const PI = Math.PI;

export function kit(paper, ppu = 34) {
  const o = (seed, x = {}) => ({ paper, seed, pxPerUnit: ppu, thickness: 0.08, edgeWidth: 0.07, ...x });
  const card = ([pts, paint], seed, x) => makeCard(pts, { paint, ...o(seed, x) });
  const cross = ([pts, paint], seed, x) => crossCard(pts, { paint, ...o(seed, x) });
  return { o, card, cross };
}

// ---------- phía núi ----------
const cau = (r) => drawnPiece((g, ink) => {                 // cây cau
  g.fillStyle = ink('#a3835a'); D.poly(g, [[-0.26, 0], [0.26, 0], [0.16, 6.2], [-0.16, 6.2]]);
  g.fillStyle = ink('#6e5236', 'print'); for (let y = 0.6; y < 6; y += 0.62) D.rect(g, -0.25, y, 0.5, 0.1);
  for (let k = 0; k < 9; k++) {
    const a = PI * (0.04 + 0.92 * k / 8), c = k % 2 ? '#5d7b41' : '#7d9450';
    g.fillStyle = ink(c); fillLeaf(g, 0, 6, 2.5, a - 0.12, 0.2); g.fillStyle = ink(shade(c, 0.16)); fillLeaf(g, Math.cos(a) * 0.3, 6 + Math.sin(a) * 0.3, 1.7, a, 0.1);
  }
  g.fillStyle = ink(C.son); for (const [x, y] of [[-0.35, 5.75], [0, 5.6], [0.35, 5.75], [-0.18, 5.4], [0.2, 5.4]]) D.ell(g, x, y, 0.2, 0.22);
}, { w: 5.6, h: 8.8, res: 40, name: 'cau' });

const chuoi = (r) => drawnPiece((g, ink) => {               // bụi chuối
  g.fillStyle = ink('#9a8a52'); D.poly(g, [[-0.5, 0], [0.5, 0], [0.28, 2.6], [-0.28, 2.6]]);
  const L = [[2.75, 3.1, '#54743f'], [0.4, 3.1, '#54743f'], [2.3, 3.5, '#6f8d47'], [0.85, 3.5, '#6f8d47'], [1.57, 3.5, '#8aa354']];
  for (const [a, l, c] of L) {
    g.fillStyle = ink(c); fillLeaf(g, 0, 2, l, a, 0.27);
    g.fillStyle = ink(mix(c, '#f1e6b8', 0.5)); fillLeaf(g, Math.cos(a) * 0.4, 2 + Math.sin(a) * 0.4, l * 0.8, a, 0.045);
  }
  g.fillStyle = ink(C.hoe); D.ell(g, 0.45, 1.95, 0.42, 0.3, 0.5); g.fillStyle = ink('#8a2f3a'); D.ell(g, 0.72, 1.45, 0.24, 0.36);
}, { w: 6.6, h: 5.8, res: 40, name: 'chuối' });

const tre = (r) => drawnPiece((g, ink) => {                 // bụi tre
  for (let k = 0; k < 7; k++) {
    const x = -1 + k * 0.33, lean = (k - 3) * 0.3, h = 5.6 + (k % 3) * 0.8, c = k % 2 ? '#8b9a4c' : '#6d8443';
    g.fillStyle = ink(c); D.poly(g, [[x - 0.15, 0], [x + 0.15, 0], [x + lean + 0.1, h], [x + lean - 0.1, h]]);
    g.fillStyle = ink('#4d5f30', 'print'); for (let y = 0.8; y < h; y += 0.9) D.rect(g, x + lean * y / h - 0.16, y, 0.32, 0.07);
  }
  D.ell(g, 0, 0.15, 1.3, 0.16);
  for (let k = 0; k < 40; k++) {
    const x = (r() - 0.5) * 3.6, y = 3 + r() * 3.6; g.fillStyle = ink(['#5a7a3f', '#7f9849', '#a3ae5a'][k % 3]);
    fillLeaf(g, x, y, 1.0 + r() * 0.4, (r() < 0.5 ? PI : 0) + (r() - 0.6) * 1.1, 0.2);
  }
}, { w: 6.4, h: 8, res: 40, name: 'tre' });

const lua = (r, ripe) => drawnPiece((g, ink) => {           // khóm lúa
  for (let k = 0; k < 9; k++) {
    const a = PI / 2 + (k - 4) * 0.17, l = 1.25 + (k % 3) * 0.18; g.fillStyle = ink(ripe ? ['#b79a45', '#cfae52', '#94853f'][k % 3] : ['#7f9a4d', '#97ad58', '#64833f'][k % 3]);
    fillLeaf(g, (k - 4) * 0.13, 0, l, a, 0.12);
    if (ripe && k % 2) { g.fillStyle = ink('#e2bd57'); for (let j = 0; j < 3; j++) D.ell(g, (k - 4) * 0.13 + Math.cos(a) * (l - j * 0.18), Math.sin(a) * (l - j * 0.18), 0.09, 0.12); }
  }
  g.fillStyle = ink('#77803f'); D.rect(g, -0.65, 0, 1.3, 0.16, 0.05);
}, { w: 2.8, h: 1.8, name: 'lúa' });

const hoa = (r) => drawnPiece((g, ink) => {                 // khóm hoa thấp
  for (let k = 0; k < 7; k++) { g.fillStyle = ink(k % 2 ? '#6c8a48' : '#50703c'); fillLeaf(g, (k - 3) * 0.18, 0, 0.95, PI / 2 + (k - 3) * 0.24, 0.2); }
  for (const [x, y, c] of [[-0.52, 0.66, C.son], [0.02, 0.92, C.hoe], [0.52, 0.64, '#e9d9b4']]) { g.fillStyle = ink(c); for (let j = 0; j < 5; j++) D.ell(g, x + Math.cos(j * 1.257) * 0.17, y + Math.sin(j * 1.257) * 0.17, 0.14, 0.14); g.fillStyle = ink('#5e3520'); D.ell(g, x, y, 0.09, 0.09); }
  g.fillStyle = ink('#50703c'); D.rect(g, -0.7, 0, 1.4, 0.2, 0.08);
}, { w: 2.6, h: 1.5, name: 'hoa' });

const paintBush = (c, dots) => (P) => {
  P.gradient(shade(c, 0.12), shade(c, -0.16));
  const n = Math.round(P.box.w * P.box.h * 1.5);
  for (const k of [-0.18, 0.08, 0.24]) P.layer((g) => { g.fillStyle = shade(c, k); for (let i = 0; i < n; i++) fillLeaf(g, P.box.x0 + P.r() * P.box.w, P.r() * P.box.h * 0.9, 0.75, PI * (0.2 + 0.6 * P.r()), 0.3); }, shade(c, k), { depth: 0.8 });
  if (dots) P.layer((g) => { g.fillStyle = dots; for (let i = 0; i < 9; i++) D.ell(g, P.box.x0 + P.box.w * (0.12 + 0.76 * P.r()), P.box.h * (0.15 + 0.55 * P.r()), 0.17, 0.17); }, dots);
};

/** Dãy núi: các cánh cong xếp lớp, nhạt dần ra trước, vân mây kiểu tranh khắc. */
function hill(K, seed, w, h, col, n = 4, peaks = 1) {
  const r = rng(seed);
  const layers = Array.from({ length: n }, (_, k) => {
    const s = 1 - k * 0.17, W = w * (1 - k * 0.06), pts = [[W / 2, 0]];
    for (let i = 0; i <= 60; i++) {
      const u = 1 - i / 60; let y = 0;
      for (let p = 0; p < peaks; p++) { const c = peaks === 1 ? 0.5 + (k % 2 ? 0.07 : -0.05) : 0.2 + 0.3 * p + (k % 2 ? 0.05 : 0), a = peaks === 1 ? 1 : [0.78, 1, 0.7][p]; y = Math.max(y, a * Math.exp(-Math.pow(Math.abs(u - c) / (peaks === 1 ? 0.26 : 0.15), 1.7))); }
      pts.push([(u - 0.5) * W, Math.max(0.25, h * s * y * (1 + 0.03 * Math.sin(u * 40 + k)) + 0.2)]);
    }
    pts.push([-W / 2, 0]);
    const c = shade(col, -0.2 + k * 0.13);
    return { z: k * 0.6, pts, paint: (P) => {
      P.gradient(shade(c, 0.14), shade(c, -0.12));
      for (let j = 1; j < 4; j++) P.layer((g) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * (1 - j * 0.05), y * (1 - j * 0.2)) : g.moveTo(x, y))); g.closePath(); g.fill(); }, shade(c, j % 2 ? 0.1 : -0.07), { depth: 1.4, rim: j === 1 ? 0.6 : 0 });
      const t = shade(mix(c, C.lacham, 0.6), -0.1);
      P.layer((g) => { g.fillStyle = t; for (let i = 0; i < w * 1.4; i++) { const x = (r() - 0.5) * W * 0.85, y = r() * h * 0.2; D.poly(g, [[x - 0.4, y], [x + 0.4, y], [x, y + 1.15]]); } }, t);
    } };
  });
  return layeredCard(layers, K.o(seed, { pxPerUnit: w > 20 ? 18 : 26 }));
}

const thatch = (c) => (P) => { P.fill(c); const rows = 6, h = P.box.h / rows; for (let i = 0; i < rows; i++) P.layer((g) => { const y = P.box.y0 + i * h; g.beginPath(); g.moveTo(P.box.x0 - 1, y + h * 1.7); g.lineTo(P.box.x1 + 1, y + h * 1.7); for (let x = P.box.x1 + 0.2; x > P.box.x0 - 0.4; x -= 0.34) { g.lineTo(x, y + 0.1); g.lineTo(x - 0.17, y - 0.08); } g.closePath(); g.fill(); }, shade(c, (i % 2 ? 0.1 : -0.06) + P.r() * 0.05), { depth: 0.9 }); };

/** Nhà sàn mái cao, chân cột hở, hoa văn mặt trời trên vách. */
function nhaSan(K, seed, roof = '#b88a45') {
  const w = 6, wallH = 3.6;
  const holes = [[-2.55, -1.1], [-0.75, 0.75], [1.1, 2.55]].map(([a, b]) => [[a, 0.12], [b, 0.12], [b, 1.15], [a, 1.15]]);
  const g = boxFold({ w, d: 4.4, wallH, roofH: 3.1, overhang: 0.75, paper: K.o(0).paper, seed, print: { pxPerUnit: 30 }, holes: { front: holes },
    paints: {
      roof: thatch(roof),
      gable: (P) => { P.fill('#a9794a'); P.marks('stripe', { color: '#7d5530', alpha: 0.5, size: 0.06 }); P.draw((q) => { q.fillStyle = '#4a321f'; q.fillRect(P.box.x0 + 0.5, 0, P.box.w - 1, 1.2); }); P.layer((q) => D.rect(q, P.box.x0 - 1, 1.2, P.box.w + 2, 0.3), C.vo); },
      front: (P) => {
        P.fill('#b98a55'); P.draw((q) => { q.fillStyle = '#5b3d25'; q.fillRect(-4, 0, 8, 1.25); });
        P.layer((q) => { for (let x = -2.9; x < 3; x += 0.42) D.rect(q, x, 1.45, 0.36, 2.2); }, '#c79a62', { depth: 0.6 });
        P.layer((q) => D.rect(q, -4, 1.2, 8, 0.32), C.vo);
        P.layer((q) => D.rect(q, -0.7, 1.5, 1.4, 1.75), '#4a2d1b'); P.layer((q) => D.poly(q, [[-0.7, 3.25], [0.7, 3.25], [0.7, 2.2], [0.35, 2.75], [-0.7, 2.85]]), C.son);
        for (const x of [-1.85, 1.85]) { P.layer((q) => D.ell(q, x, 2.45, 0.6, 0.6), C.hoe); P.layer((q) => sun(q, x, 2.45, 0.42, 8), C.son, { depth: 0.5 }); }
      } } });
  for (const s of [-1, 1]) {   // hai sừng gỗ bắt chéo nơi đầu nóc
    const m = K.card(drawnPiece((q, ink) => { q.fillStyle = ink(C.vo); D.poly(q, [[-0.15, 0], [0.15, 0], [0.75, 1.3], [0.5, 1.35]]); D.poly(q, [[-0.15, 0], [0.15, 0], [-0.5, 1.35], [-0.75, 1.3]]); }, { w: 1.7, h: 1.4, name: 'nóc' }), seed + 40);
    m.position.set(s * 3.2, -0.1, 0); m.rotation.y = 0.5 * s; g.userData.ridge.add(m);
  }
  return g;
}
export function sun(g, x, y, r, n) { for (let k = 0; k < n; k++) { const a = k / n * PI * 2; D.poly(g, [[x + Math.cos(a - 0.22) * r * 0.45, y + Math.sin(a - 0.22) * r * 0.45], [x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a + 0.22) * r * 0.45, y + Math.sin(a + 0.22) * r * 0.45]]); } D.ell(g, x, y, r * 0.42, r * 0.42); }

const trau = () => drawnPiece((g, ink) => {                 // con trâu
  const b = '#5d5450';
  g.fillStyle = ink(shade(b, -0.15)); for (const x of [-0.95, 0.6]) D.rect(g, x, 0, 0.32, 1, 0.08);
  g.fillStyle = ink(b); D.ell(g, 0, 1.25, 1.45, 0.72); D.rect(g, -1.25, 0, 0.34, 1.1, 0.08); D.rect(g, 0.88, 0, 0.34, 1.1, 0.08);
  g.fillStyle = ink(shade(b, 0.1)); D.ell(g, 1.55, 1.45, 0.52, 0.4, -0.3);
  g.fillStyle = ink('#e6d6ae'); g.beginPath(); g.moveTo(1.35, 1.75); g.quadraticCurveTo(0.7, 2.1, 0.75, 2.5); g.quadraticCurveTo(1.0, 2.05, 1.7, 1.85); g.fill();
  g.fillStyle = ink('#1d1512', 'print'); D.ell(g, 1.6, 1.55, 0.06, 0.06); g.fillStyle = ink('#c8b7a0', 'print'); D.ell(g, 1.95, 1.33, 0.1, 0.13);
  g.fillStyle = ink(shade(b, -0.2)); D.rect(g, -1.5, 0.6, 0.12, 0.9);
}, { w: 4.3, h: 2.7, name: 'trâu' });

// ---------- phía nước ----------
/** Ngọn sóng cuộn kiểu thủy ba: thân cong, đầu ngọn cuốn, mép bọt. */
export const waveArt = (w, h, col, crests = 3) => drawnPiece((g, ink) => {
  const cw = w / crests;
  g.fillStyle = ink(shade(col, -0.12)); D.rect(g, -w / 2 + 0.1, 0, w - 0.2, h * 0.36, 0.1);
  for (let k = 0; k < crests; k++) {
    const x = -w / 2 + cw * (k + 0.46), s = h * (1 - 0.18 * Math.abs(k - (crests - 1) / 2));
    const curl = (q) => { g.beginPath(); g.moveTo(x - cw * 0.44 * q, 0); g.bezierCurveTo(x - cw * 0.42 * q, s * 0.7 * q, x - cw * 0.1, s * 0.98 * q, x + cw * 0.2 * q, s * 0.94 * q); g.bezierCurveTo(x + cw * 0.5 * q, s * 0.86 * q, x + cw * 0.5 * q, s * 0.5 * q, x + cw * 0.26 * q, s * 0.52 * q); g.bezierCurveTo(x + cw * 0.36 * q, s * 0.68 * q, x + cw * 0.12 * q, s * 0.72 * q, x + cw * 0.08 * q, s * 0.52 * q); g.bezierCurveTo(x + cw * 0.04, s * 0.3 * q, x + cw * 0.3 * q, s * 0.12, x + cw * 0.46 * q, 0); g.closePath(); g.fill(); };
    g.fillStyle = ink('#f3ead2'); curl(1); g.fillStyle = ink(col); curl(0.86); g.fillStyle = ink(shade(col, 0.2)); curl(0.62); g.fillStyle = ink(shade(col, -0.18)); curl(0.36);
  }
}, { w: w + 0.6, h: h * 1.04, res: 50, name: 'sóng' });
const waves = (K, seed, w, h, col) => layeredCard([[1, 0], [0.82, 0.55], [0.6, 1.1]].map(([s, z], k) => { const [pts, paint] = waveArt(w * (1 - k * 0.05), h * s, shade(col, -0.1 + k * 0.15), 3 + (k % 2)); return { pts: pts.map(([x, y]) => [x + (k % 2 ? 0.4 : -0.2), y]), paint, z }; }), K.o(seed, { back: 'mirror' }));

const sen = () => drawnPiece((g, ink) => {                  // sen
  g.fillStyle = ink('#54866f'); D.ell(g, -0.75, 0.42, 0.85, 0.36); D.ell(g, 0.8, 0.36, 0.75, 0.32); g.fillStyle = ink('#79a784'); D.ell(g, -0.75, 0.46, 0.55, 0.2); D.ell(g, 0.8, 0.4, 0.46, 0.17);
  g.fillStyle = ink('#54866f'); D.rect(g, -0.1, 0, 0.2, 1);
  for (const [a, c] of [[2.6, '#d9837f'], [0.54, '#d9837f'], [2.1, '#e79f97'], [1.04, '#e79f97'], [1.57, '#f3c4b5']]) { g.fillStyle = ink(c); fillLeaf(g, 0, 0.75, 1.0, a, 0.32); }
  g.fillStyle = ink(C.hoe); D.ell(g, 0, 0.92, 0.2, 0.13);
}, { w: 3.4, h: 1.95, name: 'sen' });

const sanho = (c) => drawnPiece((g, ink) => {               // san hô
  const br = (x, y, a, l, w, d) => { const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l; g.fillStyle = ink(d % 2 ? shade(c, 0.12) : c); D.poly(g, [[x + Math.sin(a) * w, y - Math.cos(a) * w], [x1 + Math.sin(a) * w * 0.75, y1 - Math.cos(a) * w * 0.75], [x1 - Math.sin(a) * w * 0.75, y1 + Math.cos(a) * w * 0.75], [x - Math.sin(a) * w, y + Math.cos(a) * w]]); D.ell(g, x1, y1, w * 0.95, w * 0.95); if (d < 3) { br(x1, y1, a + 0.5, l * 0.74, w * 0.78, d + 1); br(x1, y1, a - 0.45, l * 0.78, w * 0.78, d + 1); } else { g.fillStyle = ink('#f6dcc0'); D.ell(g, x1, y1, w * 0.55, w * 0.55); } };
  br(0, 0, PI / 2, 1.5, 0.32, 0); br(-0.2, 0.3, 2.3, 1.1, 0.24, 1); br(0.2, 0.3, 0.85, 1.1, 0.24, 1); g.fillStyle = ink(shade(c, -0.15)); D.ell(g, 0, 0.27, 0.9, 0.24);
}, { w: 8, h: 6, res: 40, name: 'san hô' });

const rong = (r) => drawnPiece((g, ink) => {                // rong biển
  for (let k = 0; k < 7; k++) { const x = (k - 3) * 0.34, h = 3.2 + (k * 1.7 % 1.6); g.fillStyle = ink(['#3f7f72', '#5a9a80', '#2f6669'][k % 3]); g.beginPath(); g.moveTo(x - 0.2, 0); for (let i = 0; i <= 14; i++) { const y = i / 14 * h; g.lineTo(x + Math.sin(y * 1.9 + k) * 0.28 - 0.22 * (1 - i / 16), y); } for (let i = 14; i >= 0; i--) { const y = i / 14 * h; g.lineTo(x + Math.sin(y * 1.9 + k) * 0.28 + 0.22 * (1 - i / 16), y); } g.fill(); }
  g.fillStyle = ink('#2f6669'); D.ell(g, 0, 0.23, 1.35, 0.2);
}, { w: 4, h: 5.6, res: 50, name: 'rong' });

export const caChep = () => drawnPiece((g, ink) => {        // cá chép vượt sóng
  g.fillStyle = ink(C.sanho); D.poly(g, [[-1.0, 1.1], [-2.0, 1.95], [-1.75, 1.1], [-1.95, 0.35]]); D.poly(g, [[-0.6, 1.5], [0.2, 2.2], [0.75, 1.5]]);
  g.fillStyle = ink('#e6a24a'); D.ell(g, 0, 1.1, 1.45, 0.66); g.fillStyle = ink('#f2d9a6'); D.ell(g, 0.2, 0.82, 1.0, 0.33);
  g.fillStyle = ink(C.sanho); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) D.ell(g, -0.75 + i * 0.44 + j * 0.2, 1.14 + j * 0.24, 0.2, 0.16);
  g.fillStyle = ink('#f7ecd0'); D.ell(g, 0.92, 1.26, 0.2, 0.2); g.fillStyle = ink('#20303c', 'print'); D.ell(g, 0.96, 1.26, 0.1, 0.1);
  g.fillStyle = ink(waveBlue); D.ell(g, 0, 0.26, 1.7, 0.26); D.ell(g, -0.7, 0.34, 0.5, 0.36); D.ell(g, 0.5, 0.36, 0.6, 0.34);
}, { w: 4.4, h: 2.4, name: 'cá chép' });
const waveBlue = '#5f9fab';

export const rockArt = (w, h, c, seed) => { const r = rng(seed); const pts = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * PI; pts.push([Math.cos(a) * w / 2 * (0.94 + r() * 0.1), i % 16 ? Math.pow(Math.sin(a), 0.62) * h * (0.86 + r() * 0.16) : 0]); } return [pts, (P) => {
  P.gradient(shade(c, 0.18), shade(c, -0.14));
  P.layer([[w * 0.05, h * 1.1], [w * 0.6, h * 1.1], [w * 0.6, -0.2], [-w * 0.08, -0.2], [w * 0.14, h * 0.5]], shade(c, -0.2)); P.layer([[-w * 0.6, h * 0.42], [-w * 0.18, h * 0.6], [-w * 0.05, -0.2], [-w * 0.6, -0.2]], shade(c, 0.05));
  P.layer((g) => { g.fillStyle = '#7d9150'; for (let i = 0; i < 7; i++) D.ell(g, (r() - 0.5) * w * 0.8, h * (0.62 + r() * 0.35), 0.45, 0.22); }, '#7d9150');
}]; };
/** Tảng đá cản đường: ba bốn tấm chồng nhau, đọc được từ mọi phía. */
export function rock(K, seed, r) {
  const g = layeredCard([], K.o(seed)), c = '#a08f78';
  for (const [dx, dz, s, k] of [[-0.25, -0.75, 1, -0.1], [0.3, -0.1, 0.9, 0], [-0.3, 0.6, 0.7, 0.1]]) { const m = K.card(rockArt(r * 2.1 * s, r * 1.45 * s, shade(c, k), seed + k * 10 + 3), seed); m.position.set(dx * r, 0, dz * r); g.add(m); }
  const m = K.card(rockArt(r * 1.5, r * 1.15, shade(c, -0.14), seed + 7), seed); m.rotation.y = -PI / 2; g.add(m);
  return g;
}

/** Mọi loại mảnh rải trên bản đồ: side 0 = dựng khi đất khô, 1 = dựng khi ngập nước. low = thấp, được phép ở lòng sân. */
export function scatterKinds(paper) {
  const K = kit(paper), r = rng(77);
  const v = (n, f) => Array.from({ length: n }, (_, i) => f(i * 31 + 5, i));
  return {
    cau: { side: 0, sway: 1.1, size: 0.7, t: v(2, (s) => K.cross(cau(r), s)) },
    chuoi: { side: 0, sway: 1.2, size: 0.5, t: v(2, (s) => K.cross(chuoi(r), s)) },
    tre: { side: 0, sway: 1.5, size: 0.7, t: v(2, (s) => K.cross(tre(r), s)) },
    bui: { side: 0, sway: 0.5, size: 0.3, t: v(3, (s, i) => layeredCard([{ pts: shape.mound(r, { w: 5, h: 2.1, lobes: 6 }), paint: paintBush(['#56733f', '#7b8c43', '#4c7257'][i]) }, { pts: shape.mound(r, { w: 3.6, h: 1.4, lobes: 5 }), paint: paintBush(['#7d9650', '#a3a553', '#719170'][i], [C.son, '#efe0b5', C.hoe][i]), z: 0.5 }], K.o(s))) },
    doi: { side: 0, size: 0.8, t: v(3, (s, i) => hill(K, s, 11 + i * 2, 6 + i, ['#8f9b62', '#a08c5c', '#7c9270'][i])) },
    nha: { side: 0, size: 0.8, t: v(2, (s, i) => nhaSan(K, s, ['#b88a45', '#a5713f'][i])) },
    trau: { side: 0, size: 0.3, t: [K.card(trau(), 9, { back: 'mirror' })] },
    lua: { side: 0, low: 1, sway: 2, size: 0.12, t: v(2, (s, i) => K.card(lua(r, i), s, { back: 'mirror' })) },
    hoa: { side: 0, low: 1, sway: 1.4, size: 0.12, t: [K.card(hoa(r), 4, { back: 'mirror' })] },
    song: { side: 1, sway: 1.8, size: 0.4, t: v(3, (s, i) => waves(K, s, 6 + i, 2.6 + i * 0.5, ['#4f8fa3', '#3c7490', '#6aa7a9'][i])) },
    songTo: { side: 1, sway: 1.2, size: 0.8, t: v(2, (s, i) => waves(K, s, 11, 5.6 + i, ['#3f7894', '#325f86'][i])) },
    sanho: { side: 1, sway: 0.5, size: 0.5, t: v(2, (s, i) => K.cross(sanho([C.sanho, '#c9a0a8'][i]), s)) },
    rong: { side: 1, sway: 2.6, size: 0.5, t: [K.cross(rong(r), 8)] },
    ca: { side: 1, sway: 3, size: 0.3, t: [K.card(caChep(), 6, { back: 'mirror' })] },
    sen: { side: 1, low: 1, sway: 1.5, size: 0.12, t: [K.card(sen(), 3, { back: 'mirror' })] },
    gon: { side: 1, low: 1, sway: 3, size: 0.12, t: v(2, (s, i) => K.card(waveArt(2.6, 0.85, ['#5e9fae', '#4b88a0'][i], 3), s, { back: 'mirror' })) },
  };
}

export const tanVien = (paper) => hill(kit(paper), 900, 34, 19, '#7f8f68', 5, 3);

/** Trống đồng Đông Sơn: thân gấp 12 cạnh, mặt in sao nhiều cánh và vành hoa văn. */
export function drum(paper) {
  const R = 1.75, b = C.dong, light = '#d9bd6d';
  return prismFold(shape.ngon(12, R), { h: 1.7, roof: 'flat', center: true, paper, seed: 60, print: { pxPerUnit: 70 }, paints: {
    wall: (P) => { P.gradient(shade(b, 0.12), shade(b, -0.2)); P.layer((g) => D.rect(g, P.box.x0 - 1, 1.3, 9, 0.25), light, { depth: 0.5 }); P.layer((g) => D.rect(g, P.box.x0 - 1, 0.12, 9, 0.16), light, { depth: 0.5 }); P.layer((g) => D.poly(g, [[P.box.x0 + 0.2, 0.45], [P.box.x1 - 0.2, 0.45], [(P.box.x0 + P.box.x1) / 2, 1.1]]), shade(b, -0.25), { depth: 0.5 }); },
    roof: (P) => { const x = (P.box.x0 + P.box.x1) / 2, y = (P.box.y0 + P.box.y1) / 2; P.fill(shade(b, -0.12));
      for (const [q, c] of [[1.62, light], [1.45, b], [1.2, light], [1.1, shade(b, -0.25)], [0.82, b]]) P.layer((g) => D.ell(g, x, y, q, q), c, { depth: 0.5 });
      P.layer((g) => { for (let k = 0; k < 18; k++) { const a = k / 18 * PI * 2; D.ell(g, x + Math.cos(a) * 1.32, y + Math.sin(a) * 1.32, 0.07, 0.07); } }, C.than, { depth: 0.2 }); P.layer((g) => { for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2; g.save(); g.translate(x + Math.cos(a) * 0.96, y + Math.sin(a) * 0.96); g.rotate(a); D.poly(g, [[0, 0.22], [0.1, 0], [0, -0.22], [-0.08, 0]]); g.restore(); } }, light, { depth: 0.3 });
      P.layer((g) => sun(g, x, y, 0.76, 14), '#f0dc98', { depth: 0.6 }); } } });
}

export function flag(paper, team) {
  const K = kit(paper, 60), c = team ? C.cham : C.son, k = team ? C.ngoc : C.hoe;
  return K.card(drawnPiece((g, ink) => {
    g.fillStyle = ink(C.vo); D.rect(g, -0.1, 0, 0.2, 5.4, 0.06);
    g.fillStyle = ink(shade(c, -0.15)); D.poly(g, [[0, 5.2], [2.5, 4.9], [2.1, 4.5], [2.6, 4.1], [2.1, 3.7], [2.5, 3.2], [0, 2.9]]);
    g.fillStyle = ink(c); D.poly(g, [[0, 5], [2.0, 4.75], [2.0, 3.4], [0, 3.1]]); g.fillStyle = ink(k); if (team) { for (let i = 0; i < 3; i++) D.ell(g, 0.5 + i * 0.45, 4.05, 0.28, 0.28); } else sun(g, 0.98, 4.05, 0.52, 8);
    g.fillStyle = ink(C.hoe); D.ell(g, 0, 5.4, 0.18, 0.18);
  }, { w: 5.4, h: 5.7, name: 'cờ' }), 70 + team, { back: 'mirror' });
}

/** Bàn thờ dâng lễ: bệ hai bậc và lọng che. */
export function altar(paper, team) {
  const K = kit(paper, 44), c = team ? C.lam : C.son;
  const g = prismFold(shape.ngon(8, 2), { h: 0.7, roof: 'flat', center: true, paper, seed: 80 + team, print: { pxPerUnit: 44 }, paints: { wall: (P) => { P.fill(shade(c, -0.1)); P.layer((q) => D.rect(q, P.box.x0 - 1, 0.42, 9, 0.14), C.hoe); }, roof: (P) => { P.fill('#d8c08a'); const x = (P.box.x0 + P.box.x1) / 2, y = (P.box.y0 + P.box.y1) / 2; P.layer((q) => D.ell(q, x, y, 1.45, 1.45), c); P.layer((q) => sun(q, x, y, 1.15, 12), C.hoe); } } });
  const p = K.cross(drawnPiece((q, ink) => { q.fillStyle = ink(C.vo); D.rect(q, -0.08, 0, 0.16, 3.6); q.fillStyle = ink(c); D.poly(q, [[-1.3, 3.1], [1.3, 3.1], [0.4, 4], [-0.4, 4]]); q.fillStyle = ink(C.hoe); for (let i = 0; i < 6; i++) D.ell(q, -1.1 + i * 0.44, 3.05, 0.2, 0.2); D.ell(q, 0, 4.05, 0.2, 0.2); }, { w: 2.9, h: 4.4, name: 'lọng' }), 84);
  p.position.set(0, 0.7, -1.1); g.add(p); return g;
}
