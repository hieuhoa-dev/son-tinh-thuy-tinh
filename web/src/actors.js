// Người, đạn, phép và sính lễ trên sân: đọc trạng thái đã nội suy, điều khiển mô hình giấy.
import * as THREE from 'three';
import { paperMaterial, FlapSpring } from 'papercraft/lib/paperkit-3d.js';
import { C, P, Z, lineAt } from './shared.js';
import { Doll, effectPieces, gift } from './figures.js';
import { WATER_Y } from './world.js';

const lerp = (a, b, k) => a + (b - a) * k;
const lerpAng = (a, b, k) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + d * k; };

export class Actors {
  constructor(world, paper) {
    this.w = world; this.scene = world.scene; this.dolls = []; this.fx = effectPieces(paper); this.pool = new Map(); this.live = new Map();
    this.gifts = [0, 1, 2].map((k) => { const g = gift(paper, k); g.visible = false; this.scene.add(g); return g; });
    this.gpos = new THREE.Vector3(); this.bits = [];
    this.ringGeo = new THREE.RingGeometry(1.25, 1.55, 40).rotateX(-Math.PI / 2);
    this.ringMat = [C.son, C.cham, '#f0c651'].map((c) => paperMaterial({ color: c, map: paper.map }));
    // mảnh vụn giấy khi trúng đòn
    const n = 90, geo = new THREE.PlaneGeometry(0.34, 0.24); this.shred = new THREE.InstancedMesh(geo, paperMaterial({ side: THREE.DoubleSide }), n);
    this.shred.frustumCulled = false; this.shred.castShadow = false; this.shred.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.scene.add(this.shred);
    this.shreds = Array.from({ length: n }, (_, i) => { this.shred.setColorAt(i, new THREE.Color('#fff')); return { t: 9, x: 0, y: -20, z: 0, vx: 0, vy: 0, vz: 0, r: Math.random() * 6 }; }); this.si = 0; this.o = new THREE.Object3D();
  }
  burst(x, z, colors, n = 8, speed = 6) { for (let i = 0; i < n; i++) { const k = this.si++ % this.shreds.length, s = this.shreds[k], a = Math.random() * 6.28, v = speed * (0.4 + Math.random()); Object.assign(s, { t: 0, x, y: 2, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 5 + Math.random() * 5 }); this.shred.setColorAt(k, _c.set(colors[i % colors.length])); } this.shred.instanceColor.needsUpdate = true; }

  doll(u) {
    let d = this.dolls[u.id];
    if (!d || d.team !== u.team || d.cls !== u.cls) {
      if (d) this.scene.remove(d.root, d.ring);
      d = this.dolls[u.id] = new Doll(u.team, u.cls); d.ring = new THREE.Mesh(this.ringGeo, this.ringMat[u.team]); d.ring.receiveShadow = true; this.scene.add(d.root, d.ring);
      d.x = u.x; d.z = u.z; d.atk = u.atk; d.skill = u.skill; d.dash = u.dash; d.yaw = Math.PI / 2 - u.face;
    }
    return d;
  }
  clear() { for (const d of this.dolls) if (d) this.scene.remove(d.root, d.ring); this.dolls = []; for (const e of this.live.values()) this.release(e); this.live.clear(); for (const g of this.gifts) g.visible = false; }

  /** view: { units, projs, zones, gift } đã nội suy; me: số hiệu của mình hoặc null. */
  update(dt, view, me, t, on) {
    view.units.forEach((u) => {
      const d = this.doll(u), jumped = Math.hypot(u.x - d.x, u.z - d.z) > 8, moved = jumped ? 0 : Math.hypot(u.x - d.x, u.z - d.z);
      if (u.atk !== d.atk) { d.atk = u.atk; d.atkT = 0; on.attack?.(u); }
      if (u.skill !== d.skill) { d.skill = u.skill; d.skillT = 0; on.skill?.(u); }
      if (u.dash !== d.dash) { d.dash = u.dash; d.dashT = 0; }
      const w0 = d.walk; d.x = u.x; d.z = u.z; d.update(dt, { moved, face: u.face, alive: u.alive, shell: u.shell }, t);
      if (u.id === me && Math.floor(w0 / Math.PI) !== Math.floor(d.walk / Math.PI)) on.step?.(u);
      const wet = u.x > lineAt(this.w.line, u.z); d.root.position.set(u.x, 0, u.z); d.root.visible = u.alive || u.respawn > 3.2;
      d.ring.visible = u.alive; d.ring.position.set(u.x, (wet ? WATER_Y : 0) + 0.05, u.z); d.ring.material = this.ringMat[u.id === me ? 2 : u.team];
      if (u.safe) d.ring.material = this.ringMat[Math.sin(t * 14) > 0 ? 2 : u.team];
    });
    const seen = new Set();
    for (const p of view.projs) { const k = 'p' + p.id; seen.add(k); const e = this.live.get(k) ?? this.take(k, 'proj', p.kind); e.t += dt; const o = e.o; o.position.set(p.x, p.kind === P.BOULDER ? 1.75 : p.kind === P.WAVE ? 0.05 : 2.1, p.z);
      if (p.kind === P.WAVE) { o.rotation.set(0, 0, 0); this.yawWave(o, p.ang); const q = Math.min(1, e.t * 6); o.rotation.x = -(1 - q) * 1.5; o.position.y += Math.sin(t * 14) * 0.12; }
      else if (p.kind === P.BOULDER) { o.rotation.set(0, -p.ang, 0); o.rotateZ(-e.t * 10); }
      else { o.rotation.set(0, -p.ang, 0); if (p.kind === P.ORB) o.rotateX(e.t * 9); } }
    for (const z of view.zones) { const k = 'z' + z.id; seen.add(k); const e = this.live.get(k) ?? this.take(k, 'zone', z.kind); e.t += dt; const o = e.o;
      if (z.kind === Z.WALL) { e.s.set(z.life > 0.35 ? 1 : 0); e.s.step(dt); o.position.set(z.x, 0, z.z); o.rotation.set(0, -z.ang, 0); const q = Math.max(0.02, e.s.p); o.userData.follow?.(Math.min(1, q)); o.position.y = -2.5 * (1 - Math.min(1, q)); }
      else { o.position.set(z.x, WATER_Y + 0.12, z.z); o.rotation.y = e.t * 3.2; const q = Math.min(1, e.t * 5, z.life * 4); o.scale.setScalar(Math.max(0.01, q)); } }
    for (const [k, e] of this.live) if (!seen.has(k)) { if (e.kind === 'projBoulder') this.burst(e.o.position.x, e.o.position.z, ['#a08f78', '#7e6c56'], 6, 5); this.release(e); this.live.delete(k); }

    const g = view.gift;
    this.gifts.forEach((m, k) => {
      m.visible = g.state > 0 && g.kind === k; if (!m.visible) return;
      const c = g.state === 2 && view.units[g.carrier]; let x = g.x, z = g.z;
      if (c) { x = c.x - Math.cos(c.face) * 2.6; z = c.z - Math.sin(c.face) * 2.6 - 0.4; }
      const dx = x - this.gpos.x, dz = z - this.gpos.z, far = Math.hypot(dx, dz); if (far > 12) this.gpos.set(x, 0, z); else { const q = 1 - Math.exp(-dt * 8); this.gpos.x += dx * q; this.gpos.z += dz * q; }
      if (Math.abs(dx) > 0.15) m.userData.dir = Math.sign(dx); const run = c ? Math.min(1, far) : 0;
      m.position.set(this.gpos.x, 0.05 + Math.abs(Math.sin(t * 9)) * 0.45 * run + (c ? 0 : Math.abs(Math.sin(t * 2.2)) * 0.25), this.gpos.z); m.rotation.set(-0.05, (m.userData.dir ?? 1) < 0 ? Math.PI + 0.2 : -0.2, Math.sin(t * 9) * 0.08 * run); m.scale.setScalar(1.15);
    });
    this.shreds.forEach((s, i) => { if (s.t > 2) { this.o.position.y = -20; this.o.scale.setScalar(0.001); } else { s.t += dt; s.vy -= 16 * dt; s.x += s.vx * dt; s.z += s.vz * dt; s.y = Math.max(0.3, s.y + s.vy * dt); if (s.y <= 0.3) { s.vx *= 0.8; s.vz *= 0.8; } this.o.position.set(s.x, s.y, s.z); this.o.rotation.set(s.r + (s.y > 0.3 ? s.t * 7 : 1.57 - s.r), s.r * 2, 0); this.o.scale.setScalar(Math.min(1, (2 - s.t) * 3)); } this.o.updateMatrix(); this.shred.setMatrixAt(i, this.o.matrix); });
    this.shred.instanceMatrix.needsUpdate = true;
  }
  /** Con sóng in một mặt, luôn quay mặt in về phía máy quay. */
  yawWave(o, ang) { let y = Math.PI / 2 - ang; if (Math.cos(y) < 0) y += Math.PI; o.rotation.order = 'YXZ'; o.rotation.y = y; }
  take(k, type, kind) {
    const key = type + kind, free = this.pool.get(key)?.pop(); let e = free;
    if (!e) { const o = this.fx[type][kind].clone(true); if (this.fx[type][kind].userData.follow) o.userData = {}; e = { o, key, kind: key === 'proj2' ? 'projBoulder' : key, s: new FlapSpring({ p: 0, size: 0.5 }) }; }
    e.t = 0; e.s.reset(0); this.scene.add(e.o); this.live.set(k, e); return e;
  }
  release(e) { this.scene.remove(e.o); const a = this.pool.get(e.key) ?? []; a.push(e); this.pool.set(e.key, a); }
}
const _c = new THREE.Color();

/** Trộn hai bản tin kề nhau. */
export function blend(a, b, k) {
  const map = (A, B) => { const m = new Map(A.map((v) => [v.id, v])); return B.map((v) => { const u = m.get(v.id); return u ? { ...v, x: lerp(u.x, v.x, k), z: lerp(u.z, v.z, k) } : v; }); };
  return { ...b, line: lerp(a.line, b.line, k), projs: map(a.projs, b.projs), zones: b.zones,
    units: b.units.map((v, i) => { const u = a.units[i]; return !u || Math.hypot(u.x - v.x, u.z - v.z) > 8 ? { ...v } : { ...v, x: lerp(u.x, v.x, k), z: lerp(u.z, v.z, k), face: lerpAng(u.face, v.face, k) }; }) };
}
