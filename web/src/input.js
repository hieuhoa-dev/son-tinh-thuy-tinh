// Bàn phím + chuột, chỉ bàn phím, hoặc cảm ứng: tất cả thành cùng một lệnh.
import { ATTACK, DASH, SKILL } from './shared.js';

const KEYS = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', KeyJ: 'atk', KeyK: 'skill', KeyE: 'skill', KeyL: 'dash', Space: 'dash', ShiftLeft: 'dash' };

export class Controls {
  constructor(canvas, el) {
    this.down = new Set(); this.taps = 0; this.mouse = null; this.auto = false; this.stick = { x: 0, y: 0 }; this.enabled = false; this.mouseBtn = 0;
    addEventListener('keydown', (e) => { const k = KEYS[e.code]; if (!k || !this.enabled || e.target.tagName === 'INPUT') return; e.preventDefault(); if (!e.repeat) { this.down.add(k); this.tap(k); } if (e.code === 'KeyJ') this.auto = true; });
    addEventListener('keyup', (e) => { const k = KEYS[e.code]; if (k) this.down.delete(k); });
    addEventListener('blur', () => this.release());
    canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { this.mouse = [e.clientX, e.clientY]; this.auto = false; } });
    canvas.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || !this.enabled) return; this.mouse = [e.clientX, e.clientY]; this.auto = false; if (e.button === 0) { this.mouseBtn |= ATTACK; this.taps |= ATTACK; } if (e.button === 2) this.taps |= SKILL; });
    addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse' && e.button === 0) this.mouseBtn = 0; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    // cần điều khiển: chạm đâu ở nửa trái, tâm nằm ở đó
    const { zone, base, knob } = el; let id = null, ox = 0, oy = 0;
    zone.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; zone.setPointerCapture(id); ox = e.clientX; oy = e.clientY; base.style.cssText = `left:${ox}px;top:${oy}px;opacity:1`; this.auto = true; });
    zone.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; let x = e.clientX - ox, y = e.clientY - oy; const l = Math.hypot(x, y), m = 52; if (l > m) { x *= m / l; y *= m / l; } knob.style.transform = `translate(${x}px,${y}px)`; this.stick = l < 10 ? { x: 0, y: 0 } : { x: x / m, y: y / m }; });
    const end = (e) => { if (e.pointerId !== id) return; id = null; this.stick = { x: 0, y: 0 }; knob.style.transform = ''; base.style.cssText = ''; };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
    for (const [b, k] of el.buttons) { b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (e.pointerType !== 'mouse') this.auto = true; this.down.add(k); this.tap(k); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => this.down.delete(k)); }
  }
  tap(k) { this.taps |= { atk: ATTACK, skill: SKILL, dash: DASH }[k] ?? 0; }   // bấm nhanh hơn một nhịp vẫn được tính
  release() { this.down.clear(); this.taps = 0; this.mouseBtn = 0; this.stick = { x: 0, y: 0 }; }
  /** aim(mouse|null) trả về hướng [x, z]. */
  read(aim) {
    const h = (k) => (this.down.has(k) ? 1 : 0); let mx = h('r') - h('l') + this.stick.x, mz = h('d') - h('u') + this.stick.y; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    const buttons = this.taps | this.mouseBtn | (h('atk') && ATTACK) | (h('skill') && SKILL) | (h('dash') && DASH); this.taps = 0;
    const [ax, az] = aim(this.auto ? null : this.mouse, buttons);
    return { mx, mz, ax, az, buttons };
  }
}
