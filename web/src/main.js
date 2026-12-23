import * as THREE from 'three';
import { CLASSES, E, STATS, TEAMS, TICK, ATTACK, SKILL, lineAt } from './shared.js';
import { Core, LocalGame, RemoteGame } from './net.js';
import { World } from './world.js';
import { Doll, portrait, still } from './figures.js';
import { Actors, blend } from './actors.js';
import { Hud } from './hud.js';
import { Sound } from './audio.js';
import { Controls } from './input.js';

const $ = (id) => document.getElementById(id);
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('sttt-' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('sttt-' + k, JSON.stringify(v)); } catch { /* trình duyệt chặn lưu */ } } };
const params = new URLSearchParams(location.search), touch = matchMedia('(pointer: coarse)').matches;
const quality = ['high', 'medium', 'low'].find((q) => q === params.get('q')) ?? store.get('quality', touch ? 'low' : 'medium');
const pref = store.get('pick', { team: 0, cls: 0, name: '', size: 5, difficulty: 1 });

let world, actors, hud, sound, controls, predictor, game = null, playing = false;
let snaps = [], offset = null, me = null, last = null;                    // bản tin, lệch giờ server, phần riêng của mình
let pred = null, prevPred = null, pending = [], seq = 0, acc = 0, err = { x: 0, z: 0 };
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v3 = new THREE.Vector3(), focus = new THREE.Vector3();

/** Trận tại máy chạy theo giờ khung hình (dừng được); trận mạng theo giờ thật. */
const clockOf = () => (game.kind === 'local' ? clock : performance.now() / 1000);

const handlers = {
  roster: (n) => { hud.names = n; },
  snapshot: (s) => {
    const now = clockOf() - (game.kind === 'local' ? acc : 0), t = s.tick * TICK; s.t = t;
    // giờ server ước lượng theo gói đến sớm nhất, trôi rất chậm để bám lệch đồng hồ
    const o = now - t; offset = offset === null || Math.abs(o - offset) > 1 ? o : o < offset ? o : offset + (o - offset) * 0.004;
    snaps.push(s); while (snaps.length > 40) snaps.shift();
    last = s; me = s.you;
    for (const e of s.events) onEvent(e, s);
    reconcile(s); hud.bar(s, playing ? me : null);
  },
  lost: () => { leave(); $('note').textContent = 'Mất kết nối tới máy chủ. Vào lại hoặc đánh với máy nhé.'; },
};

function onEvent(e, s) {
  if (e.kind === E.MIRACLE) world.miracle(e.a);
  if (e.kind === E.DRUM) world.drums[e.a].beat = 0;
  if (!playing) { if (e.kind === E.HIT || e.kind === E.DEATH) actors.burst(e.x, e.z, ['#efe3c4', '#dba63d'], 4, 5); return; }
  hud.event(e, s, me, sound, actors);
  if (e.kind === E.OVER) {
    const mine = s.units[me.id].team, draw = e.a === 2; $('result-title').textContent = draw ? 'Hòa! Nước và núi ngang nhau' : e.a === 0 ? 'Sơn Tinh giữ được đất' : 'Nước ngập tới chân núi Tản'; $('result-sub').textContent = draw ? 'Hẹn năm sau lại đánh' : e.a === mine ? 'Phe bạn thắng. Ván mới sắp bắt đầu.' : `${TEAMS[e.a]} thắng. Ván mới sắp bắt đầu.`;
    $('result').className = draw ? '' : 't' + e.a; hud.board(s, me); $('board').hidden = false; $('result').hidden = false; document.body.classList.add('over'); sound.end(e.a === mine);
  }
  if (e.kind === E.START) { document.body.classList.remove('over'); $('result').hidden = true; $('board').hidden = true; hud.say('Vào trận!', 't' + s.units[me.id].team, s.units[me.id].team ? 'Dâng nước tới chân núi Tản' : 'Đắp đất lấn nước ra biển'); }
}

const ctxOf = (s) => { const u = s.units[me.id]; return { team: u.team, cls: u.cls, line: s.line, slow: u.slow, carrying: s.gift.state === 2 && s.gift.carrier === me.id }; };
/** Lấy trạng thái server làm gốc, chạy lại các lệnh nó chưa thấy; chỗ lệch được vuốt dần. */
function reconcile(s) {
  if (!me || !s.units[me.id].alive || s.winner !== 255) { pred = prevPred = null; pending = []; return; }
  pending = pending.filter((i) => ((i.seq - me.ack) & 0xffff) < 0x8000 && i.seq !== me.ack);
  const c = ctxOf(s); let m = me.m, before = m; for (const i of pending) { before = m; m = predictor.predict(m, i, c); }
  if (pred) { const dx = pred[0] - m[0], dz = pred[1] - m[1]; if (Math.hypot(dx, dz) > 0.02) { if (Math.hypot(dx, dz) < 6) { err.x += dx; err.z += dz; } else err = { x: 0, z: 0 }; prevPred = pending.length ? before : m; pred = m; } } else { pred = prevPred = m; err = { x: 0, z: 0 }; }
}

function aim(mouse, buttons) {
  const p = pred ?? [0, 0];
  if (mouse) { ray.setFromCamera(v3.set(mouse[0] / innerWidth * 2 - 1, 1 - mouse[1] / innerHeight * 2, 0), world.camera); const h = ray.ray.intersectPlane(plane, new THREE.Vector3()); if (h) { const x = h.x - p[0], z = h.z - p[1] + 1, l = Math.hypot(x, z) || 1; return [x / l, z / l]; } }
  // không có chuột: tự ngắm địch gần nhất khi ra đòn
  if (buttons & (ATTACK | SKILL) && last && me) { const u = last.units[me.id]; let best = null, d = u.cls === 1 ? 22 : 9; for (const v of last.units) { if (v.team === u.team || !v.alive) continue; const q = Math.hypot(v.x - p[0], v.z - p[1]); if (q < d) { d = q; best = v; } } if (best) return [(best.x - p[0]) / d, (best.z - p[1]) / d]; }
  return [0, 0];
}

function tick() {
  if (playing && me) { const i = controls.read(aim); i.seq = seq = (seq + 1) & 0xffff; game.send(i); if (pred && last) { pending.push(i); if (pending.length > 60) pending.shift(); prevPred = pred; pred = predictor.predict(pred, i, ctxOf(last)); } }
  game?.step();
}

function currentView(now) {
  if (!snaps.length) return null; const t = now - offset - game.delay; let k = snaps.length - 1; while (k > 0 && snaps[k].t > t) k--;
  const a = snaps[k], b = snaps[Math.min(k + 1, snaps.length - 1)], f = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 1, v = blend(a, b, f);
  if (playing && me && pred && prevPred) { const u = v.units[me.id], q = Math.min(1, acc / TICK); u.x = prevPred[0] + (pred[0] - prevPred[0]) * q + err.x; u.z = prevPred[1] + (pred[1] - prevPred[1]) * q + err.z; const [ax, az] = aim(controls.auto ? null : controls.mouse, controls.down.has('atk') ? ATTACK : 0); if (ax || az) u.face = Math.atan2(az, ax); else if (Math.hypot(pred[2], pred[3]) > 1) u.face = Math.atan2(pred[3], pred[2]); }
  return v;
}
const project = (x, y, z) => { v3.set(x, y, z).project(world.camera); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight, v3.z < 1 && Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1]; };

const on = {
  attack: (u) => { if (playing && near(u)) sound.swing(u.id === me?.id ? 1 : 0.4); }, skill: (u) => { if (playing && near(u)) sound.skill(u.team); if (u.team === 0 && (u.cls === 2 || u.cls === 0) && playing && near(u)) world.shake = Math.max(world.shake, 0.35); },
  step: (u) => sound.paper.step({ surface: u.x > lineAt(world.line, u.z) ? 'grass' : 'wood', foot: (on.f = !on.f) ? 1 : 0 }),
};
const near = (u) => Math.hypot(u.x - world.target.x, u.z - world.target.z) < 32;

let prev = 0, clock = 0, frames = 0, since = 0;
function advance(dt) {
  acc += dt; clock += dt; let n = 0; while (acc >= TICK && n++ < 5) { acc -= TICK; tick(); } if (acc > TICK) acc = 0;
  const d = Math.exp(-dt * 10); err.x *= d; err.z *= d;
  const view = currentView(clockOf());
  if (view) {
    world.update(dt, view); actors.update(dt, view, playing ? me?.id : null, clock, on);
    const u = playing && me && view.units[me.id];
    world.wide = !u || view.winner !== 255;
    if (u && !world.wide) { const x = Math.max(-43, Math.min(43, u.x + (u.team ? -4 : 4))), z = Math.max(-13, Math.min(11, u.z - 1)); world.look(x, z, dt, cam.snap); cam.snap = false; focus.set(u.x, 1.5, u.z); }
    else { world.look(Math.sin(clock * 0.12) * 5, -10, dt, cam.snap); cam.snap = false; focus.set(0, 0, -14); }
    if (playing) { hud.draw(dt, view, me, project); hud.map(view, me); if (!$('board').hidden && last) hud.board(last, me); }
  }
  if (sound.ctx) for (const f of world.flaps) sound.paper.flap(f); world.flaps.length = 0;
}
const cam = { snap: true };
function loop(ms) {
  requestAnimationFrame(loop); if (loop.held) return; const real = (ms - prev) / 1000; prev = ms; const dt = Math.min(game?.kind === 'remote' ? 0.15 : 0.05, Math.max(0, real)); if ($('pause').hidden || game?.kind !== 'local') advance(dt); world.render(focus);
  frames++; since += real; if (since > 1.5) { const fps = frames / since; if (real < 0.5 && !params.has('fixed')) world.adapt(fps); $('ping').textContent = game?.kind === 'remote' ? `${Math.round(game.ping)} ms · ${Math.round(fps)} hình/s` : `${Math.round(fps)} hình/s`; frames = since = 0; }
}

function reset() { game?.close(); game = null; snaps = []; offset = null; me = last = pred = prevPred = null; pending = []; acc = 0; err = { x: 0, z: 0 }; actors.clear(); world.settled = false; cam.snap = true; hud.g.clearRect(0, 0, innerWidth, innerHeight); }
async function attract() { reset(); playing = false; game = await LocalGame.start({ size: 5, difficulty: 1 }, handlers); for (let i = 0; i < 240; i++) game.core.x.tick(); }

async function start(remote) {
  const name = $('name').value.trim() || 'Lính mới'; Object.assign(pref, { name, size: +$('size').value, difficulty: +$('difficulty').value }); store.set('pick', pref); sound.unlock(); $('note').textContent = '';
  const player = { team: pref.team, cls: pref.cls, name }; let g;
  if (remote !== false) {
    $('note').textContent = 'Đang vào phòng…'; document.body.classList.add('busy'); const buf = [], hold = { roster: (n) => buf.push(['roster', n]), snapshot: (s) => buf.push(['snapshot', s]), lost: handlers.lost };
    try { g = await RemoteGame.start({ url: location.origin.replace(/^http/, 'ws') + '/ws', room: remote, size: pref.size, player }, hold); } catch (e) { $('note').textContent = e.message; return; } finally { document.body.classList.remove('busy'); }
    reset(); g.on = handlers; Object.assign(hold, handlers); game = g; playing = true; for (const [k, v] of buf) handlers[k](v); $('room').textContent = 'Phòng ' + g.room;
  } else { reset(); playing = true; game = await LocalGame.start({ size: pref.size, difficulty: pref.difficulty, player }, handlers); $('room').textContent = 'Đánh với máy'; }
  $('pause-text').textContent = game.kind === 'local' ? 'Trận đang dừng chờ bạn.' : 'Trận mạng vẫn tiếp tục trong lúc này.'; $('btn-menu').textContent = game.kind === 'local' ? 'Tạm dừng' : 'Tùy chọn'; document.body.classList.remove('over'); world.dist = 58; hud.key = null; controls.enabled = true; controls.release(); $('note').textContent = ''; $('result').hidden = $('board').hidden = true; $('feed').replaceChildren(); document.body.dataset.mode = 'play';
}
function leave() { controls.enabled = false; $('pause').hidden = true; document.body.dataset.mode = 'menu'; return attract(); }

function menu() {
  const pick = (team, cls) => { pref.team = team; pref.cls = cls; document.querySelectorAll('.unit').forEach((b) => b.setAttribute('aria-checked', b.dataset.k === `${team}${cls}`)); const c = CLASSES[team][cls]; $('picked').textContent = `${c.name}, phe ${TEAMS[team]}`; $('picked-desc').textContent = `${c.role}. ${c.skill}: ${c.desc.toLowerCase()}.`; document.body.dataset.team = team; };
  [0, 1].forEach((team) => $('units' + team).replaceChildren(...CLASSES[team].map((c, cls) => { const b = document.createElement('button'), i = new Image(), s = document.createElement('span'), r = document.createElement('small'); b.className = 'unit t' + team; b.dataset.k = `${team}${cls}`; b.type = 'button'; b.setAttribute('role', 'radio'); i.src = portraits[team][cls]; i.alt = ''; s.textContent = c.name; r.textContent = c.role; b.append(i, s, r); b.onclick = () => pick(team, cls); return b; })));
  pick(pref.team, pref.cls); $('name').value = pref.name; $('size').value = pref.size; $('difficulty').value = pref.difficulty; $('quality').value = quality;
  $('play-local').onclick = () => start(false); $('play-quick').onclick = () => start(''); $('play-room').onclick = () => { const c = $('code').value.trim(); if (!c) { $('note').textContent = 'Nhập mã phòng (chữ và số), rồi rủ bạn nhập cùng mã.'; $('code').focus(); return; } start(c); };
  $('code').value = params.get('room') ?? ''; $('code').onkeydown = (e) => { if (e.key === 'Enter') $('play-room').click(); };
  $('quality').onchange = (e) => { store.set('quality', e.target.value); location.reload(); };
  const mute = (m) => { sound.setMuted(m); store.set('muted', m); $('mute').setAttribute('aria-pressed', m); $('mute').textContent = m ? 'Bật tiếng' : 'Tắt tiếng'; }; mute(store.get('muted', false)); $('mute').onclick = () => mute(!sound.muted);
  const pause = () => { if (playing) $('pause').hidden = !$('pause').hidden; }; $('btn-menu').onclick = pause; addEventListener('visibilitychange', () => { if (!document.hidden || !playing) return; controls.release(); if (game.kind === 'local') $('pause').hidden = false; else game.send({ mx: 0, mz: 0, ax: 0, az: 0, buttons: 0, seq: (seq = (seq + 1) & 0xffff) }); }); $('resume').onclick = pause; $('leave').onclick = leave;
  $('swap').replaceChildren(...[0, 1, 2].map((c) => { const b = document.createElement('button'); b.type = 'button'; b.onclick = () => { game?.setClass(c); pref.cls = c; }; return b; }));
  $('btn-board').onclick = () => { $('board').hidden = !$('board').hidden; };
  addEventListener('keydown', (e) => { if (!playing) return; if (e.code === 'Tab') { e.preventDefault(); $('board').hidden = false; } if (e.code === 'Escape') pause(); }); addEventListener('keyup', (e) => { if (e.code === 'Tab' && $('result').hidden) $('board').hidden = true; });
}
/** Trang mở thẳng từ tệp tĩnh thì không có máy chủ: chỉ cho đánh với máy. */
async function findServer() {
  let ok = false; if (!globalThis.STTT_WASM) try { const r = await fetch('api/status'); ok = r.ok && (await r.json()).game === 'son-tinh-thuy-tinh'; } catch { /* không có máy chủ */ }
  $('online').hidden = !ok; $('offline').hidden = ok;
}

let portraits;
async function boot() {
  const bar = (k, t) => { $('load-bar').style.width = k * 100 + '%'; if (t) $('load-text').textContent = t; };
  try {
    bar(0.05, 'Đang mở sách…'); await Promise.all([Core.load(), document.fonts?.load?.('800 20px Phudu').catch(() => {})]); predictor = await Core.make();
    world = new World($('game'), quality); const frame = () => new Promise((f) => setTimeout(f, 0));
    bar(0.12, 'Cắt giấy gọi quân…'); for (const t of [0, 1]) for (const c of [0, 1, 2]) { Doll.build(world.paper, t, c); bar(0.12 + (t * 3 + c) * 0.05); await frame(); }
    const r = world.renderer, d = r.getPixelRatio(); r.setPixelRatio(1); r.setSize(258, 300, false); portraits = [0, 1].map((t) => [0, 1, 2].map((c) => portrait(r, t, c))); r.setPixelRatio(d);
    bar(0.42, 'Dựng núi, thả sông…'); await world.build((k) => bar(0.42 + k * 0.45)); actors = new Actors(world, world.paper);
    r.setPixelRatio(1); r.setSize(480, 600, false); const gods = [0, 1].map((k) => still(r, world.gods[k], k ? 15.5 : 18)); r.setPixelRatio(world.dpr); world.resize();
    hud = new Hud(); hud.gods = gods; sound = new Sound(); controls = new Controls($('game'), { zone: $('stick'), base: $('stick-base'), knob: $('stick-knob'), buttons: [[$('btn-atk'), 'atk'], [$('btn-skill'), 'skill'], [$('btn-dash'), 'dash']] });
    menu(); findServer(); await attract(); bar(0.95, 'Sắp xong…'); await frame(); advance(1 / 60); world.render(focus);
    addEventListener('resize', () => { world.resize(); hud.size(); }); if (touch) document.body.classList.add('touch');
    document.body.dataset.mode = 'menu'; prev = performance.now(); requestAnimationFrame(loop);
    window.__sttt = { get hud() { return hud; }, get world() { return world; }, get actors() { return actors; }, get last() { return last; }, get me() { return me; }, get pred() { return pred; }, get game() { return game; }, get err() { return err; }, start, controls, advance, hold: (h) => { loop.held = h; prev = performance.now(); }, render: () => world.render(focus) };
  } catch (e) { console.error(e); $('load-text').textContent = 'Không dựng được cảnh 3D. Trình duyệt cần bật WebGL 2; thử tải lại trang hoặc dùng trình duyệt khác.'; $('load-bar').parentElement.hidden = true; }
}
boot();
