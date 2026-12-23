// Nhân vật giấy: sáu hạng lính (thân có khớp vai, hông), hai vị thần, ba món sính lễ, đạn và phép.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, crossCard, layeredCard, prismFold } from 'papercraft/lib/paperkit-3d.js';
import { C } from './shared.js';
import { kit, sun, waveArt, rockArt } from './pieces.js';

const { shade, mix, drawnPiece, fillLeaf, draw2: D } = P2;
const PI = Math.PI, T = 0.05, GAP = 0.03, SIDE = -PI / 2;

const eyes = (g, ink, y, dx = 0.13, r = 0.05, c = '#22150d') => { g.fillStyle = ink(c, 'print'); D.ell(g, -dx, y, r, r * 1.25); D.ell(g, dx, y, r, r * 1.25); };
const limb = (w, h, c, tip, tipC) => (k) => drawnPiece((g, ink) => { g.fillStyle = ink(shade(c, k)); D.rect(g, -w / 2, 0.1, w, h - 0.1, w * 0.4); g.fillStyle = ink(shade(tipC, k)); D.rect(g, -w * 0.62, 0, w * 1.24, tip, w * 0.4); }, { w: w * 1.7, h: h + 0.05, name: 'chi' });
const SKIN = '#dba878', HAIR = '#2c211b';

const face = (skin, extra) => drawnPiece((g, ink) => {
  g.fillStyle = ink(HAIR); D.ell(g, 0, 0.46, 0.44, 0.42); g.fillStyle = ink(skin); D.ell(g, 0, 0.38, 0.38, 0.38);
  eyes(g, ink, 0.42, 0.14, 0.055); g.fillStyle = ink('#c8694a', 'print'); D.ell(g, -0.24, 0.28, 0.07, 0.05); D.ell(g, 0.24, 0.28, 0.07, 0.05); g.fillStyle = ink('#8c3524', 'print'); D.rect(g, -0.07, 0.17, 0.14, 0.035);
  if (extra) extra(g, ink);
}, { w: 0.95, h: 0.95, name: 'mặt' });
const headSide = (skin) => drawnPiece((g, ink) => { g.fillStyle = ink(shade(skin, -0.05)); D.ell(g, 0.04, 0.38, 0.35, 0.37); g.fillStyle = ink('#59402f'); D.ell(g, -0.2, 0.46, 0.19, 0.3); g.fillStyle = ink('#fff6e2', 'print'); D.ell(g, 0.22, 0.42, 0.08, 0.09); g.fillStyle = ink('#2a1d16', 'print'); D.ell(g, 0.25, 0.42, 0.045, 0.055); }, { w: 0.9, h: 0.9, name: 'đầu bên' });

/** Sáu bản vẽ. torso/head/hat: [mặt trước, mặt bên, màu lưng]; arm/leg: hàm (độ đậm) -> mảnh. */
const SPECS = [
  [ // --- quân Sơn Tinh: người Lạc Việt, mũ lông chim, khố, đồ đồng ---
    () => ({
      torso: [drawnPiece((g, ink) => { g.fillStyle = ink(SKIN); D.rect(g, -0.4, 0.2, 0.8, 1.08, 0.24); g.fillStyle = ink(C.son); D.poly(g, [[-0.42, 1.2], [-0.12, 1.26], [0.44, 0.56], [0.42, 0.3]]); g.fillStyle = ink(C.hoe); D.rect(g, -0.44, 0.28, 0.88, 0.2, 0.05); g.fillStyle = ink(C.son); D.poly(g, [[-0.4, 0.3], [0.4, 0.3], [0.3, 0], [-0.3, 0]]); g.fillStyle = ink(C.dong); D.ell(g, 0, 1.12, 0.14, 0.14); }, { w: 1, h: 1.3, name: 'thân' }), C.son, shade(SKIN, -0.1)],
      head: [face(SKIN), headSide(SKIN), HAIR],
      hat: (k) => drawnPiece((g, ink) => { for (let i = 0; i < 7; i++) { g.fillStyle = ink(shade(i % 2 ? C.hoe : '#efe0b8', k)); fillLeaf(g, 0, 0.05, 1.15 - Math.abs(i - 3) * 0.08, PI / 2 + (i - 3) * 0.3, 0.17); g.fillStyle = ink(shade(C.son, k)); const a = PI / 2 + (i - 3) * 0.3, l = 0.82 - Math.abs(i - 3) * 0.05; D.ell(g, Math.cos(a) * l, 0.05 + Math.sin(a) * l, 0.085, 0.085); } g.fillStyle = ink(shade(C.son, k)); D.rect(g, -0.4, 0, 0.8, 0.2, 0.06); }, { w: 2.1, h: 1.3, name: 'mũ lông' }),
      arm: limb(0.21, 0.8, SKIN, 0.18, C.dong), leg: limb(0.24, 0.98, SKIN, 0.14, C.vo),
      right: drawnPiece((g, ink) => { g.fillStyle = ink(C.vo); D.rect(g, -0.065, 0, 0.13, 3.2, 0.04); g.fillStyle = ink('#d0ac55'); fillLeaf(g, 0, 2.95, 0.95, PI / 2, 0.24); g.fillStyle = ink(C.son); D.ell(g, 0, 2.95, 0.17, 0.14); }, { w: 0.8, h: 4, name: 'giáo' }), rightY: -1.35,
      shield: drawnPiece((g, ink) => { g.fillStyle = ink(C.vo); D.ell(g, 0, 0.7, 0.55, 0.7); g.fillStyle = ink(C.son); D.ell(g, 0, 0.7, 0.45, 0.6); g.fillStyle = ink(C.hoe); sun(g, 0, 0.7, 0.36, 10); }, { w: 1.2, h: 1.45, name: 'khiên' }),
    }),
    () => ({
      torso: [drawnPiece((g, ink) => { g.fillStyle = ink('#5b7a48'); D.rect(g, -0.42, 0, 0.84, 1.28, 0.2); g.fillStyle = ink('#d9c48e'); D.poly(g, [[-0.24, 1.28], [0.24, 1.28], [0, 0.85]]); g.fillStyle = ink(C.vo); D.poly(g, [[0.42, 1.2], [0.24, 1.28], [-0.42, 0.42], [-0.42, 0.25]]); D.rect(g, -0.44, 0.3, 0.88, 0.15, 0.04); g.fillStyle = ink(C.hoe, 'print'); D.rect(g, -0.42, 0.04, 0.84, 0.08); }, { w: 1, h: 1.3, name: 'thân' }), '#4d6a3d', '#4d6a3d'],
      head: [face(SKIN), headSide(SKIN), HAIR],
      hat: (k) => drawnPiece((g, ink) => { g.fillStyle = ink(shade('#e3c77f', k)); D.poly(g, [[-0.92, 0], [0.92, 0], [0.06, 0.72], [-0.06, 0.72]]); g.fillStyle = ink(shade('#c9a458', k), 'print'); D.rect(g, -0.75, 0.13, 1.5, 0.05); D.rect(g, -0.5, 0.32, 1, 0.05); D.rect(g, -0.28, 0.5, 0.56, 0.05); }, { w: 1.95, h: 0.75, name: 'nón lá' }),
      arm: limb(0.21, 0.8, '#5b7a48', 0.18, SKIN), leg: limb(0.23, 0.98, '#7b5b3a', 0.16, C.vo),
      left: drawnPiece((g, ink) => { g.fillStyle = ink(C.vo); g.beginPath(); g.ellipse(-0.5, 1.2, 0.95, 1.2, 0, -PI / 2, PI / 2); g.ellipse(-0.5, 1.2, 0.76, 1.06, 0, PI / 2, -PI / 2, true); g.fill(); g.fillStyle = ink('#efe3c4'); D.rect(g, -0.54, 0.04, 0.07, 2.32); g.fillStyle = ink(C.son); D.rect(g, 0.24, 1.0, 0.22, 0.4, 0.05); }, { w: 1.9, h: 2.45, name: 'cung' }), leftY: -1.95,
      back: drawnPiece((g, ink) => { g.fillStyle = ink(C.son); for (const x of [-0.16, 0, 0.16]) fillLeaf(g, x, 0.85, 0.55, PI / 2 + x, 0.2); g.fillStyle = ink(C.vo); D.rect(g, -0.24, 0, 0.48, 1.0, 0.08); g.fillStyle = ink(C.hoe, 'print'); D.rect(g, -0.24, 0.7, 0.48, 0.1); }, { w: 0.8, h: 1.45, name: 'ống tên' }),
    }),
    () => ({
      scale: 1.2,
      torso: [drawnPiece((g, ink) => { g.fillStyle = ink('#c98f5f'); D.rect(g, -0.62, 0.1, 1.24, 1.24, 0.34); g.fillStyle = ink('#6f4a2c'); D.poly(g, [[-0.62, 1.2], [-0.25, 1.34], [-0.2, 0.3], [-0.62, 0.3]]); D.poly(g, [[0.62, 1.2], [0.25, 1.34], [0.2, 0.3], [0.62, 0.3]]); g.fillStyle = ink(C.than); D.rect(g, -0.64, 0.16, 1.28, 0.3, 0.06); g.fillStyle = ink(C.hoe); D.ell(g, 0, 0.31, 0.2, 0.17); g.fillStyle = ink(C.son); D.poly(g, [[-0.5, 0.18], [0.5, 0.18], [0.36, 0], [-0.36, 0]]); }, { w: 1.4, h: 1.4, name: 'thân' }), '#6f4a2c', '#6f4a2c'],
      head: [face('#c98f5f', (g, ink) => { g.fillStyle = ink(HAIR); g.beginPath(); g.ellipse(0, 0.2, 0.33, 0.22, 0, PI, 2 * PI); g.fill(); }), headSide('#c98f5f'), HAIR],
      hat: (k) => drawnPiece((g, ink) => { g.fillStyle = ink(shade(HAIR, k)); D.ell(g, 0, 0.42, 0.2, 0.2); D.rect(g, -0.32, 0, 0.64, 0.3, 0.14); g.fillStyle = ink(shade(C.son, k)); D.rect(g, -0.43, 0, 0.86, 0.17, 0.05); }, { w: 1, h: 0.65, name: 'khăn' }),
      arm: limb(0.3, 0.9, '#c98f5f', 0.24, C.dong), leg: limb(0.3, 0.92, '#5a4632', 0.18, C.than),
      right: drawnPiece((g, ink) => { g.fillStyle = ink(C.vo); D.rect(g, -0.09, 0, 0.18, 2.5, 0.05); g.fillStyle = ink('#c79e48'); g.beginPath(); g.moveTo(-0.1, 1.75); g.quadraticCurveTo(0.45, 1.75, 0.98, 1.35); g.quadraticCurveTo(1.25, 2.0, 0.98, 2.6); g.quadraticCurveTo(0.45, 2.25, -0.1, 2.25); g.closePath(); g.fill(); g.fillStyle = ink('#ecd48c'); D.poly(g, [[0.93, 1.45], [1.12, 2], [0.93, 2.5], [0.8, 2]]); g.fillStyle = ink(C.son); D.rect(g, -0.14, 1.7, 0.28, 0.6, 0.05); }, { w: 2.6, h: 2.7, name: 'rìu đồng' }), rightY: -1.5,
    }),
  ],
  [ // --- quân Thủy Tinh: binh tôm tướng cua ---
    () => ({
      torso: [drawnPiece((g, ink) => { for (let i = 0; i < 4; i++) { g.fillStyle = ink(shade(C.lam, i % 2 ? 0.16 : -0.04)); D.rect(g, -0.42 + i * 0.02, 0.02 + i * 0.3, 0.84 - i * 0.04, 0.42, 0.16); } g.fillStyle = ink('#efe0bd'); D.rect(g, -0.17, 0.1, 0.34, 1.05, 0.15); g.fillStyle = ink(C.sanho, 'print'); for (let i = 0; i < 4; i++) D.rect(g, -0.17, 0.25 + i * 0.24, 0.34, 0.05); }, { w: 1, h: 1.4, name: 'thân tôm' }), C.lam, shade(C.lam, -0.1)],
      head: [drawnPiece((g, ink) => { g.fillStyle = ink(shade(C.lam, 0.1)); D.ell(g, 0, 0.42, 0.44, 0.42); g.fillStyle = ink('#a9d2c8'); D.ell(g, 0, 0.3, 0.3, 0.27); g.fillStyle = ink('#f6ecd2'); D.ell(g, -0.3, 0.56, 0.16, 0.16); D.ell(g, 0.3, 0.56, 0.16, 0.16); eyes(g, ink, 0.56, 0.3, 0.075); g.fillStyle = ink(C.sanho, 'print'); D.rect(g, -0.1, 0.18, 0.2, 0.05); }, { w: 1.1, h: 0.95, name: 'mặt tôm' }), drawnPiece((g, ink) => { g.fillStyle = ink(C.lam); D.ell(g, -0.04, 0.42, 0.4, 0.4); }, { w: 0.95, h: 0.9 }), shade(C.lam, -0.05)],
      hat: (k) => drawnPiece((g, ink) => { g.fillStyle = ink(shade(C.sanho, k)); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.1, 0.1); g.quadraticCurveTo(s * 0.55, 1.5, s * 1.25, 1.35); g.quadraticCurveTo(s * 0.7, 1.25, s * 0.3, 0.1); g.fill(); } D.poly(g, [[-0.24, 0], [0.24, 0], [0.05, 0.95], [-0.05, 0.95]]); g.fillStyle = ink(shade(C.lam, k)); D.rect(g, -0.42, 0, 0.84, 0.22, 0.1); }, { w: 2.7, h: 1.6, name: 'râu tôm' }),
      arm: limb(0.2, 0.82, C.lam, 0.24, C.sanho), leg: limb(0.2, 0.98, shade(C.lam, -0.2), 0.16, C.sanho),
      right: drawnPiece((g, ink) => { g.fillStyle = ink('#c9b27a'); D.rect(g, -0.07, 0, 0.14, 3, 0.04); D.rect(g, -0.36, 2.85, 0.72, 0.14, 0.05); g.fillStyle = ink('#efe0b0'); for (const x of [-0.32, 0, 0.32]) D.poly(g, [[x - 0.08, 2.9], [x + 0.08, 2.9], [x, x ? 3.6 : 3.9]]); g.fillStyle = ink(C.cham); D.ell(g, 0, 2.7, 0.15, 0.15); }, { w: 0.95, h: 4, name: 'đinh ba' }), rightY: -1.3,
      back: drawnPiece((g, ink) => { g.fillStyle = ink(C.sanho); for (const a of [-0.5, 0, 0.5]) fillLeaf(g, 0, 0.78, 0.7, -PI / 2 + a, 0.26); g.fillStyle = ink(shade(C.lam, -0.1)); D.rect(g, -0.28, 0.45, 0.56, 0.5, 0.14); }, { w: 1.6, h: 1.1, name: 'đuôi' }), backY: 0.45,
    }),
    () => ({
      torso: [drawnPiece((g, ink) => { const c = '#6a5a94'; g.fillStyle = ink(shade(c, -0.15)); for (let i = 0; i < 5; i++) D.rect(g, -0.5 + i * 0.2, 0, 0.19, 0.6, 0.09); g.fillStyle = ink(c); D.rect(g, -0.42, 0.35, 0.84, 0.92, 0.24); g.fillStyle = ink('#efe0bd'); D.poly(g, [[-0.28, 1.27], [0.28, 1.27], [0, 0.92]]); g.fillStyle = ink(C.ngoc); D.rect(g, -0.44, 0.48, 0.88, 0.15, 0.05); D.ell(g, 0, 0.86, 0.1, 0.1); }, { w: 1.1, h: 1.3, name: 'thân mực' }), '#5a4b80', '#5a4b80'],
      head: [drawnPiece((g, ink) => { g.fillStyle = ink('#8b7ab4'); D.ell(g, 0, 0.4, 0.46, 0.4); g.fillStyle = ink('#f6ecd2'); D.ell(g, -0.21, 0.44, 0.19, 0.2); D.ell(g, 0.21, 0.44, 0.19, 0.2); eyes(g, ink, 0.43, 0.19, 0.09, '#1d2440'); g.fillStyle = ink('#d58ba0', 'print'); D.ell(g, 0, 0.17, 0.07, 0.05); }, { w: 1.05, h: 0.9, name: 'mặt mực' }), drawnPiece((g, ink) => { g.fillStyle = ink('#7a69a4'); D.ell(g, -0.03, 0.4, 0.38, 0.38); }, { w: 0.9, h: 0.85 }), '#6a5a94'],
      hat: (k) => drawnPiece((g, ink) => { const c = shade('#6a5a94', k); g.fillStyle = ink(shade(c, 0.12)); D.poly(g, [[0, 1.45], [0.75, 0.78], [0.2, 0.62], [-0.2, 0.62], [-0.75, 0.78]]); g.fillStyle = ink(c); g.beginPath(); g.moveTo(-0.45, 0); g.quadraticCurveTo(-0.48, 0.95, 0, 1.5); g.quadraticCurveTo(0.48, 0.95, 0.45, 0); g.fill(); g.fillStyle = ink(shade(C.ngoc, k)); for (const [x, y, q] of [[-0.18, 0.35, 0.09], [0.14, 0.58, 0.08], [0.2, 0.22, 0.07], [-0.05, 0.85, 0.06]]) D.ell(g, x, y, q, q); }, { w: 1.7, h: 1.55, name: 'mũ mực' }),
      arm: limb(0.19, 0.84, '#8b7ab4', 0.16, '#d9a9b4'), leg: limb(0.2, 0.96, '#5a4b80', 0.14, '#8b7ab4'),
      right: drawnPiece((g, ink) => { g.fillStyle = ink('#c9b27a'); D.rect(g, -0.07, 0, 0.14, 2.5, 0.04); g.fillStyle = ink(C.sanho); fillLeaf(g, 0, 2.2, 0.8, 0.9, 0.24); fillLeaf(g, 0, 2.2, 0.8, PI - 0.9, 0.24); g.fillStyle = ink('#f4ecd8'); D.ell(g, 0, 2.75, 0.3, 0.3); g.fillStyle = ink('#bcdcd6'); D.ell(g, -0.05, 2.8, 0.17, 0.17); }, { w: 1.3, h: 3.1, name: 'gậy ngọc' }), rightY: -1.25,
    }),
    () => ({
      scale: 1.12, armX: 0.98,
      torso: [drawnPiece((g, ink) => { const c = '#35628c'; g.fillStyle = ink(shade(c, -0.18)); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) D.poly(g, [[s * 0.6, 0.35 + i * 0.3], [s * 0.98, 0.18 + i * 0.32], [s * 0.94, 0.06 + i * 0.32], [s * 0.5, 0.2 + i * 0.3]]); g.fillStyle = ink(c); D.ell(g, 0, 0.75, 0.9, 0.68); g.fillStyle = ink(shade(c, 0.18)); D.ell(g, 0, 0.88, 0.66, 0.45); g.fillStyle = ink(C.sanho); sun(g, 0, 0.86, 0.33, 8); g.fillStyle = ink('#efe0bd'); D.rect(g, -0.45, 0.1, 0.9, 0.22, 0.1); }, { w: 2.1, h: 1.5, name: 'mai cua' }), '#2f567c', '#2f567c'],
      head: [drawnPiece((g, ink) => { g.fillStyle = ink('#4c7ba6'); D.ell(g, 0, 0.34, 0.46, 0.34); g.fillStyle = ink('#f6ecd2'); D.rect(g, -0.26, 0.1, 0.52, 0.16, 0.06); g.fillStyle = ink('#22384f', 'print'); D.rect(g, -0.01, 0.1, 0.02, 0.16); eyes(g, ink, 0.42, 0.18, 0.06); }, { w: 1.05, h: 0.75, name: 'mặt cua' }), drawnPiece((g, ink) => { g.fillStyle = ink('#3f6b95'); D.ell(g, -0.02, 0.34, 0.38, 0.33); }, { w: 0.9, h: 0.75 }), '#35628c'],
      hat: (k) => drawnPiece((g, ink) => { g.fillStyle = ink(shade('#35628c', k)); D.rect(g, -0.44, 0, 0.88, 0.22, 0.1); D.rect(g, -0.32, 0.1, 0.12, 0.55); D.rect(g, 0.2, 0.1, 0.12, 0.55); g.fillStyle = ink('#f6ecd2'); D.ell(g, -0.26, 0.72, 0.18, 0.18); D.ell(g, 0.26, 0.72, 0.18, 0.18); g.fillStyle = ink('#1d2a38', 'print'); D.ell(g, -0.26, 0.72, 0.09, 0.09); D.ell(g, 0.26, 0.72, 0.09, 0.09); g.fillStyle = ink(shade(C.hoe, k)); D.poly(g, [[-0.13, 0.15], [0.13, 0.15], [0, 0.6]]); }, { w: 1.1, h: 0.95, name: 'mắt cua' }),
      arm: (k) => drawnPiece((g, ink) => { const c = shade(C.sanho, k); g.fillStyle = ink(shade(c, -0.12)); D.rect(g, -0.13, 0.75, 0.26, 0.65, 0.1); g.fillStyle = ink(c); D.ell(g, 0, 0.58, 0.44, 0.36); D.poly(g, [[-0.42, 0.55], [-0.1, 0.4], [-0.12, 0], [-0.36, 0.15]]); D.poly(g, [[0.42, 0.55], [0.1, 0.4], [0.14, 0.04], [0.36, 0.18]]); g.fillStyle = ink('#f3d9b8', 'print'); for (const [x, y] of [[-0.2, 0.68], [0.05, 0.74], [0.22, 0.6]]) D.ell(g, x, y, 0.05, 0.05); }, { w: 1.05, h: 1.45, name: 'càng' }),
      leg: limb(0.24, 0.9, '#2f567c', 0.16, C.sanho),
    }),
  ],
];

const ext = (pts) => P2.bbox(pts);
/** Dựng khuôn một hạng lính. Mỗi bộ phận là chữ T: tấm mặt trước, tấm mặt bên đứng ngay sau. Mặt quay về +z. */
function buildDoll(paper, spec, seed) {
  const g = new THREE.Group(), body = new THREE.Group(); body.name = 'body'; g.add(body);
  const card = ([pts, paint], z, { x = 0, y = 0, ry = 0, parent = body, back = 'mirror' } = {}) => {
    const m = makeCard(pts, { paint, paper, thickness: T, edgeWidth: 0.045, pxPerUnit: 58, seed: seed++, back, folds: [] });
    m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m;
  };
  const plain = (c) => (P) => { P.gradient(shade(c, 0.08), shade(c, -0.12)); P.innerShade(shade(c, -0.5), { alpha: 0.3, blurPx: 8 }); };
  const behind = (pts, z0) => z0 - T / 2 - GAP - ext(pts).x1;
  const slab = (c, w, h) => drawnPiece((q, ink) => { q.fillStyle = ink(shade(c, -0.08)); D.rect(q, -w / 2, 0, w, h, w * 0.3); }, { w: w + 0.06, h: h + 0.05 });

  const [front, sideC, backC] = spec.torso, bb = ext(front[0]), y0 = 0.78;
  card(front, 0, { y: y0, back: plain(backC) });
  const s = slab(sideC, 0.42, bb.y1 * 0.92); card(s, behind(s[0], 0), { y: y0 + 0.04, ry: SIDE });
  const headY = y0 + bb.y1 - 0.18, [hf, hs, hb] = spec.head;
  card(hf, 0.08, { y: headY, back: plain(hb) }); card(hs, behind(hs[0], 0.08), { y: headY - 0.01, ry: SIDE });
  const hatY = headY + ext(hf[0]).y1 * 0.72, h1 = spec.hat(0), h2 = spec.hat(-0.08);
  card(h1, 0.16, { y: hatY });
  // mũ nhìn nghiêng: nằm giữa đầu, hơi thấp hơn
  const m = card(h2, -0.26, { y: hatY - 0.02, ry: SIDE }); m.scale.x = 0.62;

  const joint = (name, x, y, z) => { const j = new THREE.Group(); j.name = name; j.position.set(x, y, z); body.add(j); return j; };
  const limbs = (j, make, len) => { const a = make(0), b = make(-0.1); card(a, 0, { y: -len, parent: j }); card(b, behind(b[0], 0), { y: -len, parent: j, ry: SIDE }); };
  const legLen = ext(spec.leg(0)[0]).y1 - 0.02, lw = ext(spec.leg(0)[0]).x1, armP = spec.arm(0), aw = ext(armP[0]).x1, armLen = ext(armP[0]).y1 - 0.04;
  const hip = Math.max(lw + 0.04, bb.x1 * 0.42);
  for (const k of [-1, 1]) limbs(joint(k < 0 ? 'legL' : 'legR', k * hip, legLen, -0.16), spec.leg, legLen);
  const ax = spec.armX ?? bb.x1 + aw + 0.02;
  const [aL, aR] = [-1, 1].map((k) => { const j = joint(k < 0 ? 'armL' : 'armR', k * ax, y0 + bb.y1 * 0.92, 0); limbs(j, spec.arm, armLen); return j; });
  const held = (piece, j, y) => { const w = new THREE.Group(); w.name = 'held'; w.position.set(0, y ?? -1.2, 0.2); j.add(w); card(piece, 0, { parent: w }); card(piece, -0.001, { parent: w, ry: SIDE }).scale.multiplyScalar(0.985); };
  if (spec.right) held(spec.right, aR, spec.rightY);
  if (spec.left) held(spec.left, aL, spec.leftY);
  if (spec.shield) card(spec.shield, 0.2, { parent: aL, y: -1.15, x: -0.12 });
  if (spec.back) card(spec.back, -0.62, { y: spec.backY ?? 1.1 });
  g.scale.setScalar(1.46 * (spec.scale ?? 1));
  return g;
}

/** Bản sao dùng chung hình và mực in của khuôn; giữ sẵn các khớp để cử động. */
export class Doll {
  static templates = [];
  static build(paper, team, cls) { (Doll.templates[team] ??= [])[cls] = buildDoll(paper, SPECS[team][cls](), 200 + team * 100 + cls * 30); }
  constructor(team, cls) {
    this.root = new THREE.Group(); this.model = Doll.templates[team][cls].clone(true); this.root.add(this.model); this.team = team; this.cls = cls;
    const j = (n) => this.model.getObjectByName(n);
    Object.assign(this, { body: j('body'), legL: j('legL'), legR: j('legR'), armL: j('armL'), armR: j('armR'), walk: 0, gait: 0, atkT: 9, skillT: 9, dashT: 9, fall: 0, yaw: 0, hitT: 9, spin: 0 });
  }
  /** moved: quãng đường vừa đi; mọi cử động chỉ là xoay quanh nếp gấp. */
  update(dt, { moved, face, alive, shell }, t) {
    this.atkT += dt; this.skillT += dt; this.dashT += dt; this.hitT += dt;
    const sp = moved / Math.max(dt, 1e-3);
    this.gait += (Math.min(1, sp / 7) - this.gait) * Math.min(1, dt * 12); this.walk += moved * 1.15;
    const s = Math.sin(this.walk) * 0.75 * this.gait;
    this.legL.rotation.x = s; this.legR.rotation.x = -s; this.armL.rotation.x = -s * 0.7;
    const pop = (x, d) => (x < d ? Math.sin(Math.PI * Math.pow(x / d, 0.55)) : 0);
    const a = pop(this.atkT, 0.34), k = pop(this.skillT, 0.55);
    if (this.cls === 1) { this.armR.rotation.x = s * 0.4 - a * 1.5 - k * 2.4; this.armL.rotation.x = this.team === 0 ? -0.9 - a * 0.7 - k * 1.2 : -s * 0.7 - k * 2.2; }
    else if (this.cls === 0) { this.armR.rotation.x = s * 0.4 - a * 1.55 - k * 2.6; this.armL.rotation.x += -k * 1.8; }
    else { this.armR.rotation.x = s * 0.5 - a * 2.6 - k * 2.4; this.armL.rotation.x += this.team ? -a * 2.2 - k * 2 : -k * 2.4; }
    let d = Math.PI / 2 - face - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, dt * 18);
    this.spin = shell ? this.spin + dt * 13 : 0;
    this.root.rotation.y = this.yaw - 0.6 * Math.sin(this.yaw) + this.spin;   // luôn hé mặt trước về phía máy quay
    // ngã: gập ngửa ra trang giấy; hồi sinh: bật dậy, hơi quá đà
    const target = alive ? 0 : 1; this.vf = ((this.vf ?? 0) + ((target - this.fall) * 130 - (this.vf ?? 0) * (alive ? 13 : 20)) * dt); this.fall += this.vf * dt;
    const dash = pop(this.dashT, 0.3), flinch = pop(this.hitT, 0.22);
    this.model.rotation.x = -this.fall * 1.5 + this.gait * 0.1 + dash * 0.5 + a * 0.16 - flinch * 0.24;
    this.body.position.y = Math.abs(Math.cos(this.walk)) * 0.06 * this.gait + Math.sin(t * 2 + this.yaw) * 0.012;
  }
}

/** Ảnh một tấm giấy bất kỳ (thần hiện lên khi ra oai). */
export function still(renderer, obj, h) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 0.8, 1, 200), o = obj.clone(true);
  o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); scene.add(o, new THREE.HemisphereLight('#fff4e0', '#b39a78', 1.5)); const l = new THREE.DirectionalLight('#ffe2bd', 2.4); l.position.set(-4, 6, 8); scene.add(l);
  cam.position.set(0, h * 0.55, h * 3.1); cam.lookAt(0, h * 0.5, 0); renderer.render(scene, cam); return renderer.domElement.toDataURL('image/png');
}

/** Chân dung cho màn chọn quân. */
export function portrait(renderer, team, cls) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 0.86, 1, 60), d = new Doll(team, cls);
  scene.add(d.root, new THREE.HemisphereLight('#fff4e0', '#b39a78', 1.5)); const l = new THREE.DirectionalLight('#ffe2bd', 2.4); l.position.set(-4, 6, 8); scene.add(l);
  d.armR.rotation.x = -0.35; d.legL.rotation.x = 0.25; d.legR.rotation.x = -0.25; d.root.rotation.y = team ? -0.4 : 0.4;
  cam.position.set(0, 4.8, 19); cam.lookAt(0, 3.05, 0); renderer.render(scene, cam);
  return renderer.domElement.toDataURL('image/png');
}

// ---------- thần ----------
export function god(paper, team) {
  const K = kit(paper, 26), S = '#d9a472';
  if (!team) return layeredCard([
    { z: 0, ...pp(drawnPiece((g, ink) => { g.fillStyle = ink('#6e4a2b'); D.poly(g, [[-4, 0], [4, 0], [2.6, 9.4], [-2.6, 9.4]]); g.fillStyle = ink('#8a9a5c'); for (let i = 0; i < 9; i++) fillLeaf(g, -3 + i * 0.75, 0, 3.4, PI / 2 + (i - 4) * 0.07, 0.2); g.fillStyle = ink(S); D.poly(g, [[-2.2, 9], [-3.1, 8.4], [-3.5, 13.4], [-2.5, 13.5]]); D.poly(g, [[2.2, 9], [3.1, 8.4], [3.5, 13.4], [2.5, 13.5]]); }, { w: 8.6, h: 14, res: 30, name: 'Sơn Tinh lưng' })) },
    { z: 0.5, ...pp(drawnPiece((g, ink) => {
      g.fillStyle = ink(C.son); D.poly(g, [[-2.9, 0], [2.9, 0], [2.2, 6], [-2.2, 6]]); g.fillStyle = ink(C.hoe); D.rect(g, -2.8, 0.5, 5.6, 0.5); D.rect(g, -2.2, 5.2, 4.4, 0.9, 0.2);
      g.fillStyle = ink(S); D.rect(g, -2.1, 5.8, 4.2, 3.9, 1); g.fillStyle = ink('#8a5a30'); D.poly(g, [[-2.2, 9.4], [-0.7, 9.7], [2.1, 6.4], [2.1, 5.8]]); g.fillStyle = ink(C.dong); D.ell(g, 0, 8.5, 0.8, 0.8); g.fillStyle = ink('#f0dc98'); sun(g, 0, 8.5, 0.62, 10);
      g.fillStyle = ink(HAIR); D.ell(g, 0, 10.9, 1.5, 1.5); g.fillStyle = ink(S); D.ell(g, 0, 10.7, 1.2, 1.25); g.fillStyle = ink(HAIR); g.beginPath(); g.ellipse(0, 10.1, 1.05, 0.95, 0, PI, 2 * PI); g.fill();
      g.fillStyle = ink('#241710', 'print'); D.ell(g, -0.45, 10.9, 0.13, 0.17); D.ell(g, 0.45, 10.9, 0.13, 0.17); D.rect(g, -0.75, 11.2, 0.55, 0.13); D.rect(g, 0.2, 11.2, 0.55, 0.13);
      for (let i = 0; i < 9; i++) { g.fillStyle = ink(i % 2 ? C.hoe : '#efe0b8'); fillLeaf(g, 0, 11.6, 2.6, PI / 2 + (i - 4) * 0.27, 0.16); } g.fillStyle = ink(C.son); D.rect(g, -1.3, 11.5, 2.6, 0.55, 0.15);
    }, { w: 6.4, h: 14.6, res: 30, name: 'Sơn Tinh' })) },
    { z: 1, ...pp(drawnPiece((g, ink) => { g.fillStyle = ink('#7c8f63'); D.poly(g, [[-4.2, 13.2], [4.2, 13.2], [2.8, 15.6], [1.7, 14.9], [0, 17.8], [-1.8, 15.1], [-2.9, 16]]); g.fillStyle = ink('#a5ad75'); D.poly(g, [[-3.2, 13.5], [2.8, 13.5], [0, 16.6]]); g.fillStyle = ink('#f1e6c6'); D.poly(g, [[-0.55, 16.9], [0.55, 16.9], [0, 17.75]]); g.fillStyle = ink('#5f7d4a'); for (let i = 0; i < 9; i++) D.poly(g, [[-3.8 + i * 0.85, 13.2], [-3.1 + i * 0.85, 13.2], [-3.45 + i * 0.85, 14.4]]); }, { w: 8.8, h: 18, res: 30, name: 'trái núi' })) },
  ], K.o(500));
  return layeredCard([
    { z: 0, ...pp(waveArt(12, 8.4, '#3b6d92', 3)) },
    { z: 0.6, ...pp(drawnPiece((g, ink) => {
      const s = '#7fb3ad'; g.fillStyle = ink('#c9b27a'); D.rect(g, 3.0, 1, 0.34, 13.2); D.rect(g, 1.9, 13.6, 2.55, 0.4, 0.1); g.fillStyle = ink('#efe0b0'); for (const x of [2.05, 3.17, 4.28]) D.poly(g, [[x - 0.26, 13.8], [x + 0.26, 13.8], [x, 16.3]]);
      g.fillStyle = ink(s); D.poly(g, [[1.6, 9], [2.0, 7.7], [3.7, 8.6], [3.4, 9.5]]); D.poly(g, [[-1.6, 9.2], [-2.1, 8], [-3.6, 10.2], [-3.0, 10.9]]);
      g.fillStyle = ink(C.cham); D.poly(g, [[-3.2, 0], [3.0, 0], [2.0, 9.6], [-2.0, 9.6]]); g.fillStyle = ink('#3f6fa0'); for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) D.ell(g, -1.9 + i * 0.95 + (r % 2) * 0.4, 5.2 + r * 0.95, 0.52, 0.52);
      g.fillStyle = ink(C.sanho); D.rect(g, -2.4, 3.9, 4.8, 0.75, 0.2);
      g.fillStyle = ink('#24406a'); D.ell(g, 0, 11, 1.6, 1.6); g.fillStyle = ink(s); D.ell(g, 0, 10.9, 1.2, 1.25);
      g.fillStyle = ink('#e9efe2'); for (let i = 0; i < 5; i++) fillLeaf(g, -0.8 + i * 0.4, 10.3, 2.9 - Math.abs(i - 2) * 0.5, -PI / 2 + (i - 2) * 0.13, 0.2);
      g.fillStyle = ink('#132338', 'print'); D.ell(g, -0.45, 11.1, 0.13, 0.17); D.ell(g, 0.45, 11.1, 0.13, 0.17); D.poly(g, [[-0.85, 11.55], [-0.2, 11.3], [-0.2, 11.42], [-0.85, 11.7]]); D.poly(g, [[0.85, 11.55], [0.2, 11.3], [0.2, 11.42], [0.85, 11.7]]);
      g.fillStyle = ink(C.sanho); for (const k of [-1, 1]) { fillLeaf(g, k * 0.9, 11.9, 2.4, PI / 2 - k * 0.6, 0.14); fillLeaf(g, k * 1.3, 12.7, 1.3, PI / 2 - k * 1.3, 0.16); } g.fillStyle = ink(C.hoe); D.poly(g, [[-1.3, 11.8], [1.3, 11.8], [1.45, 13], [0.7, 12.4], [0, 13.5], [-0.7, 12.4], [-1.45, 13]]);
    }, { w: 9.4, h: 16.6, res: 30, name: 'Thủy Tinh' })) },
    { z: 1.3, ...pp(waveArt(11, 4.6, '#5f9fab', 4)) },
  ], K.o(520));
}
const pp = ([pts, paint]) => ({ pts, paint });

// ---------- sính lễ ----------
export function gift(paper, kind) {
  const K = kit(paper, 60);
  const art = [
    (k) => drawnPiece((g, ink) => { const c = shade('#8f8a86', k); g.fillStyle = ink(shade(c, -0.14)); D.rect(g, -0.85, 0, 0.48, 1, 0.1); D.rect(g, 0.35, 0, 0.48, 1, 0.1); g.fillStyle = ink(c); D.ell(g, -0.15, 1.5, 1.4, 0.92); D.rect(g, -1.35, 0, 0.5, 1.2, 0.1); D.rect(g, 0.75, 0, 0.5, 1.2, 0.1);
      D.ell(g, 1.25, 2, 0.72, 0.7); g.beginPath(); g.moveTo(1.6, 2.2); g.quadraticCurveTo(2.35, 1.7, 2.1, 0.5); g.lineTo(1.8, 0.55); g.quadraticCurveTo(1.95, 1.3, 1.35, 1.5); g.fill(); g.fillStyle = ink('#f6ecd2'); for (let i = 0; i < 9; i++) { const y = 1.36 + i * 0.075, x = 1.6 + (i % 3) * 0.05; D.poly(g, [[x, y], [x + 0.06, y + 0.12], [x + 0.75 - i * 0.02, y + 0.3]]); }
      g.fillStyle = ink(shade(c, 0.12)); D.ell(g, 0.85, 1.95, 0.42, 0.55); g.fillStyle = ink(C.son); D.poly(g, [[-0.95, 2.42], [0.55, 2.42], [0.65, 1.35], [-1.05, 1.35]]); g.fillStyle = ink(C.hoe); sun(g, -0.2, 1.9, 0.36, 8); g.fillStyle = ink('#1d1512', 'print'); D.ell(g, 1.48, 2.2, 0.07, 0.08); }, { w: 5, h: 2.8, name: 'voi' }),
    (k) => drawnPiece((g, ink) => { for (let i = 0; i < 5; i++) { g.fillStyle = ink(shade(['#2f5a52', C.son, '#3a6f5c', C.hoe, '#2f5a52'][i], k)); fillLeaf(g, -0.4, 1.3, 1.9, PI * 0.98 - i * 0.24, 0.17); } g.fillStyle = ink(C.hoe); for (const x of [-0.15, 0.3]) { D.rect(g, x, 0, 0.13, 0.8); for (let i = 0; i < 4; i++) D.poly(g, [[x, 0.1 + i * 0.14], [x, 0.2 + i * 0.14], [x - 0.3, 0.24 + i * 0.14]]); } g.fillStyle = ink(shade('#b5502f', k)); D.ell(g, 0, 1.25, 0.88, 0.66); g.fillStyle = ink(shade(C.hoe, k)); D.poly(g, [[0.2, 1.2], [0.85, 1.35], [0.98, 2.35], [0.5, 2.4]]); g.fillStyle = ink(shade('#2f5a52', k)); fillLeaf(g, 0.4, 1.35, 1.15, PI * 0.94, 0.3); g.fillStyle = ink(C.son); D.ell(g, 0.62, 2.72, 0.16, 0.2); D.ell(g, 0.82, 2.78, 0.16, 0.2); D.ell(g, 1.02, 2.3, 0.12, 0.2); g.fillStyle = ink(shade(C.hoe, k)); D.ell(g, 0.78, 2.45, 0.3, 0.28); g.fillStyle = ink('#e8902f'); D.poly(g, [[1.0, 2.55], [1.0, 2.33], [1.4, 2.42]]); g.fillStyle = ink('#1d1512', 'print'); D.ell(g, 0.86, 2.52, 0.06, 0.06); }, { w: 5, h: 3.2, name: 'gà' }),
    (k) => drawnPiece((g, ink) => { const c = shade('#ead9b6', k); g.fillStyle = ink(shade(c, -0.15)); D.rect(g, -0.75, 0, 0.26, 1.2, 0.06); D.rect(g, 0.6, 0, 0.26, 1.2, 0.06); g.fillStyle = ink(c); D.ell(g, 0, 1.55, 1.2, 0.58); D.rect(g, -1.12, 0, 0.28, 1.4, 0.06); D.rect(g, 0.85, 0, 0.28, 1.4, 0.06); D.poly(g, [[0.55, 1.5], [1.1, 1.4], [1.62, 2.65], [1.1, 2.9]]); D.ell(g, 1.6, 2.72, 0.52, 0.27, -0.5); D.poly(g, [[1.15, 2.8], [1.35, 2.85], [1.25, 3.2]]); g.fillStyle = ink(C.son); for (let i = 0; i < 9; i++) fillLeaf(g, 0.5 + i * 0.085, 1.75 + i * 0.14, 0.62, PI * 0.88, 0.28); for (const a of [2.9, 3.3, 3.7]) fillLeaf(g, -1.0, 1.75, 1.15, a, 0.18); g.fillStyle = ink(shade(C.cham, 0.1)); D.rect(g, -0.45, 1.6, 0.8, 0.52, 0.1); g.fillStyle = ink(C.hoe); D.rect(g, -0.45, 1.6, 0.8, 0.12); g.fillStyle = ink('#1d1512', 'print'); D.ell(g, 1.58, 2.82, 0.06, 0.06); }, { w: 4.8, h: 3.3, name: 'ngựa' }),
  ][kind];
  const g = new THREE.Group(); [-0.12, 0.12].forEach((k, i) => { const m = K.card(art(k), 600 + kind * 7 + i, { back: 'mirror' }); m.position.z = i * 0.42; m.scale.multiplyScalar(i ? 1 : 0.97); g.add(m); });
  return g;
}

// ---------- đạn và phép ----------
export function effectPieces(paper) {
  const K = kit(paper, 60);
  const flat = (m) => { const g = new THREE.Group(); m.rotation.x = -PI / 2; g.add(m); return g; };   // nằm ngang, +x là hướng bay
  const arrowArt = drawnPiece((g, ink) => { g.fillStyle = ink(C.vo); D.rect(g, -1.1, 0.27, 2, 0.12); g.fillStyle = ink('#d8b45c'); D.poly(g, [[0.8, 0.05], [1.45, 0.33], [0.8, 0.6]]); g.fillStyle = ink(C.son); D.poly(g, [[-1.35, 0.02], [-0.65, 0.27], [-0.65, 0.39], [-1.35, 0.64], [-1.1, 0.33]]); }, { w: 3, h: 0.7, name: 'tên' });
  const arrow = new THREE.Group(); { const a = K.card(arrowArt, 700, { folds: [], back: 'mirror' }); a.position.z = 0.33; const h = flat(a); const b = K.card(arrowArt, 700, { folds: [], back: 'mirror' }); b.position.y = -0.33; arrow.add(h, b); }
  const ball = (r, paint, n = 3) => { const g = new THREE.Group(), pts = P2.shape.ngon(18, r); for (let i = 0; i < n; i++) { const m = makeCard(pts, { paint, ...K.o(710 + i, { folds: [], back: 'mirror', contact: null }) }); m.rotation.set(i === 2 ? PI / 2 : 0, i === 1 ? PI / 2 : 0, 0); g.add(m); } return g; };
  const orb = ball(0.55, (P) => { P.fill('#3f86a3'); P.layer((g) => D.ell(g, 0, 0, 0.42, 0.42), '#7fc0c4', { depth: 0.6 }); P.layer((g) => D.ell(g, -0.12, 0.12, 0.2, 0.2), '#eef3e2', { depth: 0.6 }); });
  const boulder = ball(1.8, (P) => { P.gradient('#b39e80', '#7e6c56'); P.layer([[0, 2], [2, 2], [2, -2], [-0.3, -2], [0.4, 0]], '#8c7a62'); P.layer([[-2, 0.4], [-0.6, 0.7], [-0.2, -2], [-2, -2]], '#a8947a'); P.layer((g) => { g.fillStyle = '#7d9150'; for (const [x, y] of [[-0.8, 1.1], [0.5, 0.9], [0.9, -0.6]]) D.ell(g, x, y, 0.42, 0.26); }, '#7d9150'); });
  const wave = layeredCard([[3, -0.5, '#3f7894'], [2.3, 0.1, '#5a9cad'], [1.5, 0.7, '#8cc0bb']].map(([h, z, c]) => ({ z, ...pp(waveArt(6.6, h, c, 3)) })), K.o(730, { back: 'mirror' }));
  const whirl = flat(makeCard(P2.shape.ngon(40, 4.6), { ...K.o(740, { folds: [], back: false, contact: null, pxPerUnit: 40 }), paint: (P) => { P.fill('#2f6480'); for (const [c, o] of [['#4f93a6', 0], ['#8cc3bf', 0.7], ['#f1ead2', 1.3]]) P.layer((g) => { g.fillStyle = c; for (let a = 0; a < 3; a++) { g.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40, t = u * 5 + a * 2.094 + o, r = 4.5 * (1 - u * 0.93); g.lineTo(Math.cos(t) * r, Math.sin(t) * r); } for (let i = 40; i >= 0; i--) { const u = i / 40, t = u * 5 + a * 2.094 + o + 0.34, r = 4.5 * (1 - u * 0.93); g.lineTo(Math.cos(t) * r, Math.sin(t) * r); } g.fill(); } }, c, { depth: 0.8 }); } }));
  const earth = (P) => { P.gradient('#b98d5a', '#8b6238'); for (let i = 0; i < 3; i++) P.layer((g) => { g.fillStyle = i % 2 ? '#a67a49' : '#c79c66'; for (let x = P.box.x0 - 0.5 + (i % 2) * 0.6; x < P.box.x1; x += 1.25) D.rect(g, x, 0.1 + i * 0.68, 1.14, 0.58, 0.12); }, '#a67a49'); P.layer((g) => { g.fillStyle = '#6f8c48'; for (let x = P.box.x0; x < P.box.x1 + 0.3; x += 0.5) fillLeaf(g, x, 1.9, 0.6, PI / 2 + (P.r() - 0.5), 0.28); }, '#6f8c48'); };
  const wall = prismFold([[-4.2, 0.65], [4.2, 0.65], [4.2, -0.65], [-4.2, -0.65]], { h: 2.4, roof: 'flat', center: true, paper, seed: 750, print: { pxPerUnit: 34 }, paints: { wall: earth, roof: (P) => { P.fill('#8da35c'); P.marks('leaf', { color: '#5f7d42', alpha: 0.7, size: 0.2 }); } } });
  return { proj: [arrow, orb, boulder, wave], zone: [wall, whirl] };
}
export { crossCard, rockArt, mix };
