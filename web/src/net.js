// Hai đường vào cùng một ván chơi: WebSocket tới server Rust, hoặc chính lõi Rust đó chạy bằng WASM trong trang.
import { TICK } from './shared.js';

class Reader {
  constructor(buf) { this.v = buf instanceof DataView ? buf : new DataView(buf); this.o = 0; }
  u8() { return this.v.getUint8(this.o++); }
  i8() { return this.v.getInt8(this.o++); }
  u16() { this.o += 2; return this.v.getUint16(this.o - 2, true); }
  u32() { this.o += 4; return this.v.getUint32(this.o - 4, true); }
  f32() { this.o += 4; return this.v.getFloat32(this.o - 4, true); }
  pos() { this.o += 2; return this.v.getInt16(this.o - 2, true) / 200; }
  ang() { return this.u16() / 65535 * Math.PI * 2; }
}

/** Đọc bản tin của core/src/wire.rs. */
export function readSnapshot(view) {
  const r = new Reader(view); r.u8();
  const s = { tick: r.u32(), winner: r.u8(), time: r.f32(), line: r.f32() };
  const mir = r.u8(); s.miracle = [!!(mir & 1), !!(mir & 2)];
  s.drums = Array.from({ length: 3 }, () => ({ own: r.i8() / 100, holder: r.i8() }));
  s.gift = { state: r.u8(), kind: r.u8(), carrier: r.u8(), x: r.pos(), z: r.pos() };
  s.gifts = [r.u8(), r.u8()]; s.kills = [r.u16(), r.u16()];
  s.units = Array.from({ length: r.u8() }, (_, id) => {
    const f = r.u8();
    return { id, team: f & 1, cls: (f >> 1) & 3, human: !!(f & 8), alive: !!(f & 16), shell: !!(f & 32), slow: !!(f & 64), safe: !!(f & 128),
      x: r.pos(), z: r.pos(), face: r.ang(), hp: r.u8() / 255, respawn: r.u8() / 20, atk: r.u8(), skill: r.u8(), dash: r.u8(), kills: r.u8(), deaths: r.u8(), score: r.u16() };
  });
  s.projs = Array.from({ length: r.u8() }, () => { const id = r.u16(), k = r.u8(); return { id, kind: k & 15, team: k >> 4, x: r.pos(), z: r.pos(), ang: r.ang() }; });
  s.zones = Array.from({ length: r.u8() }, () => { const id = r.u16(), k = r.u8(); return { id, kind: k & 15, team: k >> 4, x: r.pos(), z: r.pos(), ang: r.ang(), life: r.u8() / 20 }; });
  s.events = Array.from({ length: r.u8() }, () => ({ kind: r.u8(), a: r.u8(), b: r.u8(), v: r.u8(), x: r.pos(), z: r.pos() }));
  const id = r.u8();
  s.you = id === 255 ? null : { id, ack: r.u16(), m: Array.from({ length: 10 }, () => r.f32()), atkCd: r.f32(), skillCd: r.f32(), next: r.u8() };
  return s;
}

export function readRoster(view) {
  const r = new Reader(view); r.u8();
  const dec = new TextDecoder();
  return Array.from({ length: r.u8() }, () => { const n = r.u8(); r.o += n; return dec.decode(new Uint8Array(view.buffer, view.byteOffset + r.o - n, n)); });
}

const clamp7 = (v) => Math.max(-127, Math.min(127, Math.round(v * 127)));
export function packInput(dv, o, i) {
  dv.setUint16(o, i.seq, true); dv.setInt8(o + 2, clamp7(i.mx)); dv.setInt8(o + 3, clamp7(i.mz));
  dv.setInt8(o + 4, clamp7(i.ax)); dv.setInt8(o + 5, clamp7(i.az)); dv.setUint8(o + 6, i.buttons);
}

/** Lõi Rust trong trang. Hai bản độc lập: một chạy ván, một chỉ để dự đoán chuyển động. */
export class Core {
  static async load() {
    let bytes = globalThis.STTT_WASM;   // bản đóng gói một trang nhúng sẵn base64
    if (typeof bytes === 'string') bytes = Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0));
    else bytes = await (await fetch('game.wasm')).arrayBuffer();
    Core.module = await WebAssembly.compile(bytes);
  }
  static async make() { const c = new Core(); c.x = (await WebAssembly.instantiate(Core.module, {})).exports; return c; }
  view(len = 4096) { const p = this.x.buf(); return new DataView(this.x.memory.buffer, p, len); }
  predict(m, input, ctx) {
    const v = this.view(64);
    for (let k = 0; k < 10; k++) v.setFloat32(k * 4, m[k], true);
    packInput(v, 40, input);
    this.x.predict(ctx.team, ctx.cls, ctx.line, ctx.slow ? 1 : 0, ctx.carrying ? 1 : 0);
    return Array.from({ length: 10 }, (_, k) => v.getFloat32(k * 4, true));
  }
}

/** Ván tại chỗ. on: { snapshot, roster } */
export class LocalGame {
  static async start({ size = 5, difficulty = 1, seed = (Math.random() * 1e9) | 0, player = null }, on) {
    const g = new LocalGame(); g.on = on; g.core = await Core.make(); g.kind = 'local'; g.delay = 0.04;
    g.core.x.new_game(size, seed, difficulty);
    if (player) {
      const n = new TextEncoder().encode(player.name), v = g.core.view();
      new Uint8Array(v.buffer, v.byteOffset, n.length).set(n);
      g.you = g.core.x.join(player.team, player.cls, n.length);
    }
    return g;
  }
  send(input) { packInput(this.core.view(), 0, input); this.core.x.input(); }
  step() {
    const x = this.core.x;
    if (x.roster_version() !== this.rv) { this.rv = x.roster_version(); const n = x.roster(); this.on.roster(readRoster(this.core.view(n))); }
    const n = x.tick(); this.on.snapshot(readSnapshot(this.core.view(n)));
  }
  setClass(c) { this.core.x.set_class(c); }
  close() {}
}

/** Ván trên server. */
export class RemoteGame {
  static start({ url, room = '', size = 5, player }, on) {
    const g = new RemoteGame(); g.on = on; g.kind = 'remote'; g.delay = 0.11; g.ping = 0;
    const q = new URLSearchParams({ room, size, class: player.cls, name: player.name, team: player.team });
    const ws = g.ws = new WebSocket(`${url}?${q}`); ws.binaryType = 'arraybuffer';
    return new Promise((ok, fail) => {
      const t = setTimeout(() => { fail(new Error('Máy chủ không trả lời.')); ws.close(); }, 8000);
      ws.onerror = () => { clearTimeout(t); fail(new Error('Không kết nối được máy chủ.')); };
      ws.onclose = () => { clearTimeout(t); fail(new Error('Máy chủ đã ngắt kết nối.')); if (g.you != null && !g.closed) on.lost(); };
      ws.onmessage = ({ data }) => {
        if (typeof data === 'string') {
          clearTimeout(t);
          const h = JSON.parse(data);
          if (h.error) { fail(new Error('Phòng này đã đủ người. Thử mã khác nhé.')); return; }
          g.you = h.you; g.room = h.room; ok(g);
          g.pinger = setInterval(() => { const b = new DataView(new ArrayBuffer(9)); b.setUint8(0, 5); b.setFloat64(1, performance.now()); g.raw(b); }, 1000);
          return;
        }
        const v = new DataView(data), k = v.getUint8(0);
        if (k === 1) on.snapshot(readSnapshot(v)); else if (k === 3) on.roster(readRoster(v));
        else if (k === 5) g.ping = performance.now() - v.getFloat64(1);
      };
    });
  }
  raw(dv) { if (this.ws.readyState === 1) this.ws.send(dv.buffer); }
  send(input) { const b = new DataView(new ArrayBuffer(8)); b.setUint8(0, 1); packInput(b, 1, input); this.raw(b); }
  step() {}
  setClass(c) { const b = new DataView(new ArrayBuffer(2)); b.setUint8(0, 4); b.setUint8(1, c); this.raw(b); }
  close() { this.closed = true; clearInterval(this.pinger); this.ws.close(); }
}
export { TICK };
