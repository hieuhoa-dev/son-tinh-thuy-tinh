/* PHIẾU GIẤY (papercraft spec)
   ĐỀ      truyền thuyết Sơn Tinh – Thủy Tinh; đồng bằng sông Đà dưới chân núi Tản, thời Đông Sơn; giữa trận lụt
   CHẤT    giấy điệp óng sò, mực in khắc gỗ Đông Hồ; đất ấm bên trái, nước chàm bên phải
   MÀU     đất #d8cb9b/#b9bd83, son #b8432b, hòe #dba63d, lá chàm #5f7d4a; nước #a9cbc4 > #7fb0b4 > #568ea0 > #3f7490
   SÁNG    ngày: nắng ấm từ trái-trước, cao ~45 độ; bóng nâu hổ phách trên đất
   ỐNG KÍNH fov 28, cúi 48 độ; dải nét rộng hơn mẫu gốc vì phải nhìn rõ trận đánh
   CƠ CHẾ  mép nước tới đâu, mảnh "đất khô" gập xuống và mảnh "nước" bật lên tới đó
   CẤM     không để cảnh cao lẫn vào lòng sân (|z| < 26), chỉ khóm thấp và đá cản thật */
import * as THREE from 'three';
import { paperTextures, paperMaterial, paperLights, enableSoftShadows, fitShadow, PaperPost, PAPER_LIGHT, FlapSpring, windSway, cloneMaterial, setPrintScale } from 'papercraft/lib/paperkit-3d.js';
import { rng, shade, rgba, roughen, neutralTooth } from 'papercraft/lib/paperkit-2d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { ALTARS, C, DRUMS, DRUM_R, ROCKS, lineAt } from './shared.js';
import { kit, scatterKinds, tanVien, drum, flag, altar, rock, sun } from './pieces.js';
import { god } from './figures.js';

export const QUALITY = {
  high: { dpr: 1.5, shadow: 4096, samples: [12, 18], post: { taps: 30 }, print: 1 },
  medium: { dpr: 1, shadow: 2048, samples: [8, 12], post: { taps: 16, sharpen: 0.25 }, print: 0.8 },
  low: { dpr: 0.85, shadow: 1024, samples: [5, 8], post: null, print: 0.6 },
};

const GW = 210, GD = 120, WATER_Y = 0.22;
const LINE_GLSL = /* glsl */`uniform float uLine; uniform float uT; varying vec2 vWP;
float edgeOf( float z ) { return uLine + 2.4 * sin( z * 0.21 + 1.3 ) + 1.1 * sin( z * 0.53 + 0.4 ) + 0.3 * sin( z * 1.7 + uT * 0.9 ) + 0.16 * sin( z * 4.3 - uT * 1.3 ); }`;

/** Rất nhiều bản của một mảnh giấy vẽ một lượt; mỗi bản có bản lề riêng. */
class Stamp {
  constructor(scene, template, n, { cast = true, dynamic = false } = {}) {
    this.t = template; this.n = 0; this.poses = new Map(); this.parts = [];
    template.updateMatrixWorld(true);
    template.traverse((m) => { if (m.isMesh) this.parts.push(m); });
    this.inst = this.parts.map((m) => {
      const I = new THREE.InstancedMesh(m.geometry, [].concat(m.material).map(cloneMaterial), n);
      I.castShadow = cast; I.receiveShadow = true; I.frustumCulled = false; I.count = 0;
      if (dynamic) I.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(I); return I;
    });
  }
  /** Ma trận từng tấm trong khuôn khi mở tới mức p (nửa cánh xoay theo nếp gấp mẹ). */
  pose(p) {
    const k = p >= 1 ? 1 : Math.round(Math.max(0, p) * 40) / 40;
    let L = this.poses.get(k);
    if (!L) {
      this.t.traverse((o) => { if (o.userData.follow) o.userData.follow(k); }); this.t.updateMatrixWorld(true);
      this.poses.set(k, L = this.parts.map((m) => m.matrixWorld.clone()));
    }
    return L;
  }
  add() { const i = this.n++; for (const I of this.inst) I.count = this.n; return i; }
  set(i, M, p) { const L = this.pose(p); this.inst.forEach((I, k) => { I.setMatrixAt(i, _m.multiplyMatrices(M, L[k])); I.instanceMatrix.needsUpdate = true; }); }
}
const _m = new THREE.Matrix4(), _M = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const FLAT = -Math.PI / 2 + 0.01;
const place = (x, y, z, yaw, tilt, s) => _M.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(tilt, yaw, 0, 'YXZ')), _s.setScalar(s));

export class World {
  constructor(canvas, quality) {
    this.q = QUALITY[quality]; this.canvas = canvas; this.time = 0; this.line = 0; this.shake = 0; this.flaps = [];
    setPrintScale(this.q.print);
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !this.q.post, alpha: true, powerPreference: 'high-performance' });
    this.dprMax = Math.min(devicePixelRatio || 1, this.q.dpr); this.dpr = this.dprMax;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.BasicShadowMap;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#cfc394');
    this.camera = new THREE.PerspectiveCamera(28, 16 / 9, 8, 400);
    this.paper = paperTextures(r, { color: '#f8f1e2', unitsPerTile: 6 });
    this.target = new THREE.Vector3(0, 0, 0); this.lights = paperLights(this.scene, {
      key: '#ffdeb6', keyIntensity: 3.0, keyDir: [-0.8, 0.95, 0.55], fill: '#ecdcc8', fillIntensity: 1.15, ground: '#cbb78f', skyIntensity: 0.7,
      shadowExtent: 46, mapSize: this.q.shadow, distance: 110 });
    PAPER_LIGHT.leak.value.set('#8f623a');
    enableSoftShadows(this.lights.key, { softness: 0.24, maxPenumbra: 1.3, blockerSamples: this.q.samples[0], filterSamples: this.q.samples[1] });
    this.uniforms = { uLine: { value: 0 }, uT: { value: 0 } };
    if (this.q.post) this.post = new PaperPost(r, this.scene, this.camera, { focusBand: 0.52, ramp: 0.4, maxBlur: 11, exposure: 0.84, tint: [1.02, 0.99, 0.985], saturation: 1.02, contrast: 1.14, greenDesat: 0.12, aoTint: '#55361c', haze: '#d9cfae', hazeStart: 48, hazeEnd: 120, hazeAmount: 0.3, highlightBoost: 0.1, ...this.q.post });
    else { r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; }
  }

  /** Dựng cảnh theo từng chặng để thanh tiến trình kịp chạy. */
  async build(progress) {
    const steps = [() => this.ground(), () => this.water(), () => this.scatter(), () => this.landmarks(), () => this.alive()];
    for (let i = 0; i < steps.length; i++) { progress(i / steps.length); await new Promise((f) => setTimeout(f, 0)); steps[i](); }
    this.resize(); progress(1);
  }

  patch(mat, key, after) {
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (s, r) => {
      prev(s, r); Object.assign(s.uniforms, this.uniforms);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = ( modelMatrix * vec4( position, 1.0 ) ).xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + LINE_GLSL).replace('#include <map_fragment>', '#include <map_fragment>\n' + after);
    };
    mat.customProgramCacheKey = () => key; return mat;
  }

  ground() {
    const ppu = 17 * (this.q.print >= 1 ? 1.15 : this.q.print), W = Math.round(GW * ppu), H = Math.round(GD * ppu), r = rng(42);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.fillStyle = '#d8cb9b'; g.fillRect(0, 0, W, H);
    g.setTransform(ppu, 0, 0, ppu, W / 2, H / 2);   // toạ độ sân: x, z
    const blob = (x, z, rx, rz, n = 26, j = 0.16) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = 1 + (r() - 0.5) * 2 * j; p.push([x + Math.cos(a) * rx * k, z + Math.sin(a) * rz * k]); } return p; };
    const fill = (p, col, a = 1) => { g.globalAlpha = a; g.fillStyle = col; g.beginPath(); p.forEach(([x, z], i) => { const [x2, z2] = p[(i + 1) % p.length]; const mx = (x + x2) / 2, mz = (z + z2) / 2; i ? g.quadraticCurveTo(x, z, mx, mz) : g.moveTo(mx, mz); }); const [a0, b0] = p[0], [a1, b1] = p[1]; g.quadraticCurveTo(a0, b0, (a0 + a1) / 2, (b0 + b1) / 2); g.fill(); g.globalAlpha = 1; };
    const torn = (p, col, rim = '#f3ead0') => { g.save(); g.shadowColor = 'rgba(80,50,20,.32)'; g.shadowBlur = 0.35 * ppu; g.shadowOffsetX = 0.12 * ppu; g.shadowOffsetY = 0.16 * ppu; g.lineJoin = 'round'; g.strokeStyle = rim; g.lineWidth = 0.5; g.fillStyle = rim; g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.closePath(); g.fill(); g.stroke(); g.restore(); g.fillStyle = col; g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.closePath(); g.fill(); };
    for (let i = 0; i < 90; i++) fill(blob((r() - 0.5) * GW, (r() - 0.5) * GD, 4 + r() * 11, 3 + r() * 6), ['#c5c184', '#e3d8ae', '#b9bd83', '#d2bd86'][i % 4], 0.3);
    // ruộng bậc thang: từng tờ giấy xé xếp lên nhau
    const fields = [[-50, -34, 15, 8], [-20, -36, 13, 7], [14, -35, 15, 7], [48, -35, 14, 8], [-44, 33, 15, 7], [-10, 34, 15, 6], [26, 34, 14, 7], [54, 32, 10, 7], [-46, 6, 9, 7], [46, 6, 9, 7], [-14, 22, 8, 3.4], [15, -21, 8, 3.2], [-15, -21, 6, 3], [16, 22, 7, 3]];
    fields.forEach(([x, z, rx, rz], i) => { for (let k = 0; k < 4; k++) { const col = i % 3 === 1 ? ['#c9aa57', '#d6ba69', '#e0c97f', '#cfb260'][k] : ['#9daa68', '#adb874', '#bfc686', '#a7b36d'][k]; torn(roughen(blob(x + k * 0.5, z - k * 0.3, rx * (1 - k * 0.22), rz * (1 - k * 0.22), 34, 0.05), r, { amp: 0.16, keepBase: false }), col); } g.strokeStyle = rgba('#5f7a3f', 0.35); g.lineWidth = 0.09; for (let j = 0; j < 70; j++) { const a = r() * 6.28, q = Math.sqrt(r()) * 0.9, X = x + Math.cos(a) * rx * q, Z = z + Math.sin(a) * rz * q; g.beginPath(); g.moveTo(X, Z); g.lineTo(X - 0.14, Z - 0.5); g.moveTo(X, Z); g.lineTo(X + 0.16, Z - 0.46); g.stroke(); } });
    // đường đất nối hai căn cứ qua ba trống
    const path = (pts, w) => { const line = (col, lw, seed) => { const q = rng(seed); g.strokeStyle = col; g.lineCap = g.lineJoin = 'round'; for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1.2); for (let k = 0; k < n; k++) { const a = k / n, b = (k + 1) / n, s = (t) => { const u = t * t * (3 - 2 * t); return [x0 + (x1 - x0) * t, z0 + (z1 - z0) * u]; }; g.lineWidth = lw * (0.9 + q() * 0.22); const [ax, az] = s(a), [bx, bz] = s(b); g.beginPath(); g.moveTo(ax, az); g.lineTo(bx, bz); g.stroke(); } } }; line('#f0e6c9', w + 0.8, 5); line('#c79f68', w, 6); line('#d3b07c', w * 0.62, 7); };
    path([[-56, 2], [-43, -5], [-24, 9], [0, -4], [24, 9], [43, -5], [56, 2]], 3.4); path([[-43, -12], [-22, -12], [0, -19], [22, -12], [43, -12]], 2.2); path([[-24, 9], [0, 19], [24, 9]], 2.2);
    // nền trống đồng, bàn thờ, bãi lễ
    const ring = (x, z, R, cols) => cols.forEach(([k, col]) => { g.save(); g.shadowColor = 'rgba(80,50,20,.3)'; g.shadowBlur = 0.2 * ppu; g.shadowOffsetY = 0.1 * ppu; g.fillStyle = col; g.beginPath(); g.arc(x, z, R * k, 0, 7); g.fill(); g.restore(); });
    for (const [x, z] of DRUMS) { ring(x, z, DRUM_R, [[1, '#f0e4c2'], [0.95, '#c69458'], [0.86, '#e2c78d'], [0.7, '#cfa566'], [0.62, '#ead6a4']]); g.fillStyle = '#9c6236'; sun(g, x, z, 3.5, 16); g.fillStyle = '#a8703f'; for (let k = 0; k < 36; k++) { const a = k / 36 * 6.283; g.beginPath(); g.arc(x + Math.cos(a) * 5.42, z + Math.sin(a) * 5.42, 0.17, 0, 7); g.fill(); } }
    ALTARS.forEach(([x, z], t) => { ring(x, z, 4.2, [[1, '#f0e4c2'], [0.93, t ? C.lam : C.son], [0.84, '#e6cf98'], [0.66, t ? '#8fbdb5' : '#d58a5c']]); g.fillStyle = '#e6cf98'; sun(g, x, z, 2.6, 12); });
    for (const z of [-19, 19]) { ring(0, z, 2.6, [[1, '#f0e4c2'], [0.86, C.hoe], [0.7, '#f0dca4']]); g.fillStyle = C.son; sun(g, 0, z, 1.5, 10); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(this.paper.sheet, 'repeat'); g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.35; g.fillStyle = g.createPattern(neutralTooth(), 'repeat'); g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const nrm = this.paper.normalMap.clone(); nrm.repeat.set(GW / 6, GD / 6); nrm.needsUpdate = true;
    // đất sát mép nước sẫm lại: tờ nước nằm đè lên đất
    const mat = this.patch(paperMaterial({ map: tex, normalMap: nrm, normalScale: 0.35 }), 'sttt-ground', `
      float gd = edgeOf( vWP.y ) - vWP.x;
      diffuseColor.rgb *= mix( vec3( 0.55, 0.48, 0.42 ), vec3( 1.0 ), smoothstep( -0.05, 0.55, gd ) );
      diffuseColor.rgb *= mix( vec3( 0.84, 0.82, 0.8 ), vec3( 1.0 ), smoothstep( 1.4, 3.6 + 0.5 * sin( vWP.y * 1.1 ), gd ) );`);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(GW, GD).rotateX(-Math.PI / 2), mat); m.receiveShadow = true; this.scene.add(m);
    const far = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), paperMaterial({ color: '#cfc394' })); far.position.y = -0.4; this.scene.add(far);
  }

  water() {
    // ô vảy sóng thủy ba, chỉ giữ sắc độ; màu do từng lớp nước quyết định
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, S, S);
    const n = 6, w = S / n; for (let row = 0; row <= n * 2 + 2; row++) for (let i = -1; i <= n; i++) { const x = (i + (row % 2) * 0.5 + 0.5) * w, y = row * w / 2; g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 5; g.shadowOffsetY = -2; for (const [k, v] of [[0.5, '#d2d2d2'], [0.44, '#a9a9a9'], [0.33, '#c4c4c4'], [0.2, '#a4a4a4']]) { g.fillStyle = v; g.beginPath(); g.arc(x, y, w * k, 0, 7); g.fill(); g.shadowColor = 'rgba(0,0,0,0)'; } g.restore(); }
    const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(GW / 15, GD / 15); tex.anisotropy = 8;
    const nrm = this.paper.normalMap.clone(); nrm.repeat.set(GW / 6, GD / 6); nrm.needsUpdate = true;
    const mat = this.patch(paperMaterial({ map: tex, normalMap: nrm, normalScale: 0.4 }), 'sttt-water', `
      float wd = vWP.x - edgeOf( vWP.y ); if ( wd < 0.0 ) discard;
      float tone = 0.72 + 0.42 * smoothstep( 0.2, 0.75, diffuseColor.r );
      float e1 = 2.6 + 0.7 * sin( vWP.y * 0.62 + uT * 0.35 ), e2 = 8.0 + 1.3 * sin( vWP.y * 0.33 - uT * 0.22 ), e3 = 18.0 + 2.2 * sin( vWP.y * 0.19 + uT * 0.15 );
      vec3 wc = vec3( 0.42, 0.63, 0.6 );
      wc = wd > e1 ? vec3( 0.235, 0.47, 0.49 ) : wc; wc = wd > e2 ? vec3( 0.12, 0.315, 0.375 ) : wc; wc = wd > e3 ? vec3( 0.066, 0.21, 0.3 ) : wc;
      float near = min( min( abs( wd - e1 + 0.16 ), abs( wd - e2 + 0.18 ) ), abs( wd - e3 + 0.2 ) );
      wc = mix( vec3( 0.8, 0.84, 0.74 ), wc, smoothstep( 0.12, 0.17, near ) );
      float sh = 1.0; sh *= 1.0 - 0.45 * step( e1, wd ) * smoothstep( 0.9, 0.0, wd - e1 ); sh *= 1.0 - 0.45 * step( e2, wd ) * smoothstep( 1.0, 0.0, wd - e2 ); sh *= 1.0 - 0.45 * step( e3, wd ) * smoothstep( 1.1, 0.0, wd - e3 );
      float foam = smoothstep( 0.62, 0.5, wd + 0.12 * sin( vWP.y * 6.0 ) );
      diffuseColor.rgb = mix( wc * tone * sh, vec3( 0.9, 0.86, 0.74 ), foam );`);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(GW, GD).rotateX(-Math.PI / 2), mat); m.position.y = WATER_Y; m.receiveShadow = true; this.scene.add(m);
  }

  scatter() {
    const kinds = scatterKinds(this.paper), r = rng(2024), S = this.stamps = {}; this.pieces = [];
    for (const [k, d] of Object.entries(kinds)) S[k] = d.t.map((t) => new Stamp(this.scene, t, 90, { cast: !d.low || this.q.print >= 1 }));
    const put = (k, x, z, s = 1, yaw = (r() - 0.5) * 0.45) => { const d = kinds[k], v = (r() * d.t.length) | 0, st = S[k][v]; this.pieces.push({ st, i: st.add(), x, z, s: s * (0.88 + r() * 0.24), yaw, side: d.side, sway: d.sway ?? 0, size: d.size, rest: (r() - 0.5) * 0.06, ph: r() * 6, spring: new FlapSpring({ p: 0, size: d.size }), up: false, dirty: true, key: this.pieces.length }); };
    const clear = (x, z, m) => ROCKS.every(([a, b, q]) => Math.hypot(a - x, b - z) > q + m) && DRUMS.every(([a, b]) => Math.hypot(a - x, b - z) > DRUM_R + m) && ALTARS.every(([a, b]) => Math.hypot(a - x, b - z) > 4 + m) && Math.hypot(x, Math.abs(z) - 19) > 2.6 + m;
    const pick = (a) => a[(r() * a.length) | 0];
    // hậu cảnh và tiền cảnh: mỗi chỗ có một mảnh đất và một mảnh nước thay phiên nhau
    for (let x = -78; x <= 78; x += 7.4) for (const [z, big] of [[-45, 1], [-36.5, 0], [-30, 0]]) {
      const X = x + (r() - 0.5) * 3 + (z === -36.5 ? 3.5 : 0), Z = z + (r() - 0.5) * 2;
      if (Math.abs(X) > 47 && z === -30) continue;   // chừa chỗ cho hai vị thần
      put(big ? pick(['doi', 'doi', 'tre']) : z === -30 ? pick(['nha', 'bui', 'chuoi', 'bui', 'cau']) : pick(['cau', 'tre', 'chuoi', 'nha', 'cau']), X, Z, big ? 1.25 : 1);
      put(big ? 'songTo' : z === -30 ? pick(['song', 'sanho', 'ca', 'song']) : pick(['sanho', 'rong', 'songTo', 'song']), X + 2.2, Z + 1.4, big ? 1.3 : 1);
      if (!big) { put(pick(['bui', 'lua', 'hoa', 'trau']), X + 3, Z + 2.2, 1); put(pick(['sen', 'gon', 'rong']), X - 2, Z + 2, 1.1); }
    }
    for (let x = -70; x <= 70; x += 6.2) for (const z of [29.5, 36]) {
      const X = x + (r() - 0.5) * 3, Z = z + (r() - 0.5) * 2;
      put(z < 30 ? pick(['bui', 'lua', 'hoa', 'bui', 'trau']) : pick(['bui', 'chuoi', 'bui']), X, Z, 0.95); put(z < 30 ? pick(['sen', 'gon', 'ca']) : pick(['song', 'rong', 'sanho']), X + 1.6, Z + 0.8, 0.9);
    }
    // lòng sân: khóm thấp mọc theo đám
    for (let n = 0, tries = 0; n < 46 && tries < 900; tries++) {
      const x = (r() - 0.5) * 112, z = (r() - 0.5) * 48; if (!clear(x, z, 1.2)) continue; n++;
      for (let k = 0; k < 3; k++) { const a = r() * 6.3, X = x + Math.cos(a) * 1.7, Z = z + Math.sin(a) * 1.1; put(k ? 'lua' : 'hoa', X, Z, 0.8); put(k ? 'gon' : 'sen', X + 0.7, Z + 0.4, 0.8); }
    }
    // bọt sóng dựng dọc mép nước và hàng núi/sóng khi thần ra tay
    this.foam = { st: new Stamp(this.scene, S.gon[0].t, 40, { dynamic: true }), n: 34 }; for (let i = 0; i < this.foam.n; i++) this.foam.st.add();
    this.surges = [S.doi[1], S.songTo[0]].map((s) => { const st = new Stamp(this.scene, s.t, 9, { dynamic: true }); return { st, list: Array.from({ length: 9 }, (_, i) => ({ i: st.add(), spring: new FlapSpring({ p: 0, size: 0.8 }), z: -28 + i * 7 })), t: 99 }; });
    for (const s of this.surges) for (const e of s.list) s.st.set(e.i, place(0, -50, 0, 0, 0, 0.001), 1);
    const K = kit(this.paper); ROCKS.forEach(([x, z, q], i) => { const g = rock(K, 40 + i, q); g.position.set(x, 0, z); this.scene.add(g); });
  }

  landmarks() {
    const add = (o, x, z, s = 1, y = 0) => { o.position.set(x, y, z); o.scale.setScalar(s); this.scene.add(o); return o; };
    add(tanVien(this.paper), -66, -41, 1.15);
    this.gods = [add(god(this.paper, 0), -56, -28, 1), add(god(this.paper, 1), 56, -28, 1)];
    const d0 = drum(this.paper), f0 = [flag(this.paper, 0), flag(this.paper, 1)];
    this.drums = DRUMS.map(([x, z]) => {
      const d = add(d0.clone(true), x, z), flags = [0, 1].map((t) => ({ m: add(f0[t].clone(), x + (t ? 0.3 : -0.3), z - 2.6), spring: new FlapSpring({ p: 0, size: 0.6 }) }));
      const arc = new THREE.Mesh(new THREE.RingGeometry(5.05, 5.75, 72, 1, Math.PI / 2, Math.PI * 2).rotateX(-Math.PI / 2), paperMaterial({ color: C.son, map: this.paper.map })); arc.receiveShadow = true; add(arc, x, z, 1, WATER_Y + 0.06);
      return { d, flags, arc, own: 0, beat: 9 };
    });
    this.altars = ALTARS.map(([x, z], t) => add(altar(this.paper, t), x, z));
  }

  alive() {
    this.life = createLife({ scene: this.scene, camera: this.camera, heroHeight: 3.6, seed: 5, box: { w: 24, d: 20, h: 6 } });
    this.life.fallers({ count: 16, colors: ['#dba63d', '#b8432b', '#8aa354', '#efe3c4'] });
    this.life.flock({ size: 7 });
  }

  flood(line, instant = false) {
    for (const p of this.pieces) {
      const d = p.x - lineAt(line, p.z);
      const up = p.side === 1 ? d > (p.up ? 1.2 : 2.4) : d < (p.up ? -0.8 : -2.2);   // hai ngưỡng khác nhau để không chập chờn
      if (instant) { p.up = up; p.spring.reset(up ? 1 : 0); p.dirty = true; } else if (up !== p.up) { p.up = up; p.spring.set(up ? 1 : 0); p.dirty = true; if (Math.abs(p.x - this.target.x) < 34) this.flaps.push({ size: p.size, up, pan: (p.x - this.target.x) / 30, distance: Math.hypot(p.x - this.target.x, p.z - this.target.z) * 0.28 }); }
    }
  }

  /** Thần ra tay: cả dãy núi (hoặc sóng) bật lên dọc mép nước. */
  miracle(team) { const s = this.surges[team]; s.t = 0; for (const e of s.list) e.spring.reset(0); this.shake = 1; this.godT = [this.godT?.[0] ?? 9, this.godT?.[1] ?? 9]; this.godT[team] = 0; }

  update(dt, state) {
    this.time += dt; const t = this.time; this.uniforms.uT.value = t;
    if (state) { this.line = state.line; }
    this.uniforms.uLine.value = this.line; this.flood(this.line, !this.settled); this.settled = true;
    const cx = this.target.x;
    for (const p of this.pieces) {
      const near = Math.abs(p.x - cx) < 46, moving = !p.spring.atRest;
      if (moving) p.spring.step(dt);
      if (!moving && !p.dirty && !(near && p.sway && p.spring.p > 0.5)) continue;
      p.dirty = moving;
      const q = p.spring.p, sway = p.sway && near ? windSway(t, p.x, p.z, { amp: p.sway, phase: p.ph, heroHeight: 3.6 }) : 0;
      if (q <= 0 && !moving) { p.st.set(p.i, place(p.x, -30, p.z, 0, 0, 0.001), 1); continue; }
      const y = p.side ? -0.35 + 0.5 * Math.min(1, q * 2) : 0.01;
      p.st.set(p.i, place(p.x, y, p.z, p.yaw, FLAT + (p.rest - FLAT) * q - sway * Math.min(1, q), p.s), Math.min(1, q));
    }
    for (let i = 0; i < this.foam.n; i++) { const z = -48 + i * 2.75, b = Math.sin(t * 1.6 + i * 2.1); this.foam.st.set(i, place(lineAt(this.line, z) + 1.0 + b * 0.35, 0.05 + b * 0.07, z, Math.sin(i * 7) * 0.4, 0.05 * b, 0.95 + 0.25 * Math.sin(i * 3.7)), 1); }
    for (const [team, s] of this.surges.entries()) {
      if (s.t > 6) continue; s.t += dt;
      for (const [k, e] of s.list.entries()) { e.spring.set(s.t > 0.12 * k && s.t < 3.4 + 0.08 * k ? 1 : 0); e.spring.step(dt); const q = e.spring.p; s.st.set(e.i, q <= 0 ? place(0, -50, 0, 0, 0, 0.001) : place(lineAt(this.line, e.z) + (team ? 4 : -4), 0.02, e.z, (k % 2 - 0.5) * 0.3, FLAT * (1 - q), 1.15), Math.min(1, q)); }
    }
    this.gods?.forEach((g, i) => { const k = this.godT ? (this.godT[i] += dt / 2) : 9; g.rotation.x = Math.sin(t * 0.7 + i) * 0.012 - (k < 3 ? Math.sin(k * 7) * Math.exp(-k * 1.6) * 0.3 : 0); });
    this.drums?.forEach((d, i) => {
      const own = state ? state.drums[i].own : 0, holder = state ? state.drums[i].holder : 0;
      d.own += (own - d.own) * Math.min(1, dt * 10); d.beat += dt;
      const k = Math.abs(d.own); d.arc.visible = k > 0.02; d.arc.geometry.setDrawRange(0, Math.round(k * 72) * 6); d.arc.material.color.set(d.own > 0 ? C.son : C.cham);
      d.flags.forEach((f, team) => { f.spring.set((team ? holder < 0 : holder > 0) ? 1 : 0); f.spring.step(dt); const q = f.spring.p; f.m.visible = q > 0.001; f.m.rotation.x = FLAT * (1 - q); f.m.rotation.y = 0.12 * Math.sin(t * 1.7 + i); });
      d.d.rotation.z = d.beat < 1 ? Math.sin(d.beat * 30) * 0.05 * (1 - d.beat) : 0;
    });
    this.life?.update(dt, this.target);
  }

  look(x, z, dt, snap) {
    const k = snap ? 1 : 1 - Math.exp(-dt * 5.5), T = this.target;
    T.x += (x - T.x) * k; T.z += (z - T.z) * k; T.y = 0.8;
    this.shake = Math.max(0, this.shake - dt * 0.45); const a = this.shake * this.shake * 0.7, t = this.time * 38;
    const portrait = Math.max(1, 1.35 / this.camera.aspect), W = this.wide, dist = (W ? 118 : this.dist ?? 64) * Math.min(W ? 2.4 : 1.75, portrait), pitch = W ? 0.4 : 0.84; if (W) T.y = 7;
    this.camera.position.set(T.x + Math.sin(t) * a, T.y + Math.sin(pitch) * dist + Math.sin(t * 1.3) * a, T.z + Math.cos(pitch) * dist);
    this.camera.lookAt(T.x + Math.sin(t) * a, T.y, T.z); this.camera.updateMatrixWorld(); fitShadow(this.lights, _p.set(T.x, 0, T.z - 4));
  }

  resize() {
    const w = innerWidth, h = innerHeight; this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    if (this.post) { this.post.setSize(w, h); this.post.bandScale = Math.min(1.6, Math.max(1, (16 / 9) / this.camera.aspect * 0.8)); }
  }
  /** Máy đuối thì giảm độ phân giải, khỏe lại thì trả về. */
  adapt(fps) { const next = fps < 42 ? this.dpr * 0.88 : fps > 57 ? this.dpr * 1.06 : this.dpr, v = Math.min(this.dprMax, Math.max(0.5, next)); if (Math.abs(v - this.dpr) > 0.02) { this.dpr = v; this.resize(); } }
  render(focus) { if (this.post) { this.post.focus.copy(focus ?? this.target); this.post.render(this.time); } else this.renderer.render(this.scene, this.camera); }
}
export { Stamp, place, shade, WATER_Y };
