// Giao diện trong trận: thanh mực nước, chiêu, tin trận, bảng điểm; tên và máu vẽ trên một canvas phủ.
import { CLASSES, C, E, GIFTS, STATS, TEAMS, WIN_LINE, HALF_X } from './shared.js';

const $ = (id) => document.getElementById(id);
const clock = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
const TC = [C.son, C.cham];

export class Hud {
  constructor() { this.cv = $('overlay'); this.g = this.cv.getContext('2d'); this.floats = []; this.names = []; this.said = 0; $('drums').append(...[0, 1, 2].map(() => document.createElement('i'))); this.size(); }
  size() { const d = Math.min(devicePixelRatio || 1, 2); this.cv.width = innerWidth * d; this.cv.height = innerHeight * d; this.g.setTransform(d, 0, 0, d, 0, 0); }
  say(text, tone = '', sub = '') { const b = $('banner'); b.className = 'show ' + tone; $('banner-main').textContent = text; $('banner-sub').textContent = sub; clearTimeout(this.said); this.said = setTimeout(() => b.classList.remove('show'), 2600); }
  feed(parts) { const li = document.createElement('li'); for (const [t, team] of parts) { const s = document.createElement('span'); s.textContent = t; if (team != null) s.className = 't' + team; li.append(s); } const f = $('feed'); f.append(li); while (f.children.length > (innerWidth < 760 ? 3 : 5)) f.firstChild.remove(); setTimeout(() => li.remove(), 6000); }
  float(x, z, text, color, big) { this.floats.push({ x: x + (Math.random() - 0.5), z, text, color, big, t: 0 }); if (this.floats.length > 40) this.floats.shift(); }

  bar(s, me) {
    $('clock').textContent = s.winner === 255 ? clock(s.time) : 'Xong'; $('land').style.width = 50 + s.line / WIN_LINE * 50 + '%';
    s.drums.forEach((d, i) => { const e = $('drums').children[i]; e.className = d.holder > 0 ? 't0' : d.holder < 0 ? 't1' : ''; });
    $('score0').textContent = s.kills[0]; $('score1').textContent = s.kills[1]; $('gift0').textContent = s.gifts[0]; $('gift1').textContent = s.gifts[1];
    const u = me && s.units[me.id]; $('dead').hidden = !(u && !u.alive && s.winner === 255);
    if (u) {
      $('respawn').textContent = Math.ceil(u.respawn); $('hp').style.width = u.hp * 100 + '%'; const st = STATS[u.cls];
      $('btn-skill').style.setProperty('--cd', me.skillCd / st.skill); $('btn-atk').style.setProperty('--cd', me.atkCd / st.cd); $('btn-dash').style.setProperty('--cd', me.m[7] / 2.6);
      $('cd-skill').textContent = me.skillCd > 0.05 ? Math.ceil(me.skillCd) : ''; const key = u.team * 3 + u.cls;
      if (key !== this.key) { this.key = key; const c = CLASSES[u.team][u.cls]; $('me-class').textContent = c.name; $('skill-name').textContent = c.skill; $('me').className = 't' + u.team; }
      [...$('swap').children].forEach((b, i) => { b.textContent = CLASSES[u.team][i].name; b.setAttribute('aria-pressed', i === me.next); });
    }
  }
  board(s, me) {
    const col = (team) => { const L = s.units.filter((u) => u.team === team).sort((a, b) => b.score - a.score), t = document.createElement('table'); t.className = 't' + team; const h = t.createTHead().insertRow(); for (const x of [TEAMS[team], 'Hạ', 'Ngã', 'Công']) { const c = document.createElement('th'); c.textContent = x; h.append(c); } const b = t.createTBody(); for (const u of L) { const r = b.insertRow(); if (me && u.id === me.id) r.className = 'me'; for (const x of [(this.names[u.id] ?? '') + (u.human ? '' : ' (máy)'), u.kills, u.deaths, u.score]) r.insertCell().textContent = x; } return t; };
    $('tables').replaceChildren(col(0), col(1));
  }
  /** Tên, máu, số sát thương, mũi tên chỉ sính lễ ngoài khung hình. */
  draw(dt, view, me, project) {
    const g = this.g, W = innerWidth, H = innerHeight; g.clearRect(0, 0, W, H); g.textAlign = 'center'; g.lineJoin = 'round';
    for (const u of view.units) {
      if (!u.alive) continue; const [x, y, on] = project(u.x, u.cls === 2 ? 7 : 6.2, u.z); if (!on) continue; const mine = me && u.id === me.id, w = mine ? 58 : 44;
      g.font = `${mine ? 700 : 500} ${mine ? 14 : 12}px "Be Vietnam Pro", sans-serif`; g.lineWidth = 3.5; g.strokeStyle = 'rgba(255,246,222,.92)'; g.fillStyle = mine ? '#6b3c08' : u.team ? '#1f3a63' : '#8c2a17'; const n = this.names[u.id] ?? ''; g.strokeText(n, x, y - 6); g.fillText(n, x, y - 6);
      g.fillStyle = '#33271f'; g.fillRect(x - w / 2 - 1.5, y - 1.5, w + 3, 8); g.fillStyle = '#e9dab4'; g.fillRect(x - w / 2, y, w, 5); g.fillStyle = u.shell ? '#8f7a3e' : TC[u.team]; g.fillRect(x - w / 2, y, w * u.hp, 5);
    }
    for (const f of this.floats) { f.t += dt; const [x, y, on] = project(f.x, 4 + f.t * 3, f.z); if (!on) continue; g.globalAlpha = Math.min(1, (0.9 - f.t) * 4); g.font = `800 ${f.big ? 24 : 17}px Phudu, sans-serif`; g.lineWidth = 4; g.strokeStyle = '#fff6de'; g.fillStyle = f.color; g.strokeText(f.text, x, y); g.fillText(f.text, x, y); g.globalAlpha = 1; }
    this.floats = this.floats.filter((f) => f.t < 0.88);
    if (view.gift.state && me) { const c = view.gift.state === 2 ? view.units[view.gift.carrier] : view.gift, [x, y, on] = project(c.x, 3, c.z); if (!on || x < 40 || x > W - 40 || y < 90 || y > H - 40) { const a = Math.atan2(y - H / 2, x - W / 2), k = Math.min((W / 2 - 46) / Math.abs(Math.cos(a) || 1e-3), (H / 2 - 100) / Math.abs(Math.sin(a) || 1e-3)), X = W / 2 + Math.cos(a) * k, Y = H / 2 + Math.sin(a) * k; g.save(); g.translate(X, Y); g.fillStyle = '#33271f'; g.beginPath(); g.arc(0, 0, 21, 0, 7); g.fill(); g.fillStyle = C.hoe; g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill(); g.rotate(a); g.fillStyle = '#33271f'; g.beginPath(); g.moveTo(32, 0); g.lineTo(20, -8); g.lineTo(20, 8); g.fill(); g.rotate(-a); g.font = '800 15px Phudu, sans-serif'; g.fillText('Lễ', 0, 5); g.restore(); } }
  }
  map(view, me) { const s = $('map'); if (s.children.length !== view.units.length + 1) s.replaceChildren(...Array.from({ length: view.units.length + 1 }, () => document.createElement('b'))); const put = (e, x, z, c, on) => { e.className = c; e.hidden = !on; e.style.left = 50 + x / HALF_X * 50 + '%'; e.style.top = 50 + z / 25 * 50 + '%'; }; view.units.forEach((u, i) => put(s.children[i], u.x, u.z, me && u.id === me.id ? 'me' : 't' + u.team, u.alive)); put(s.lastChild, view.gift.x, view.gift.z, 'gift', view.gift.state); }

  event(e, s, me, sound, actors) {
    const U = s.units[e.a], name = (i) => this.names[i] ?? 'Thần', mine = me?.id;
    if (e.kind === E.HIT) { const d = actors.dolls[e.a]; if (d) d.hitT = 0; actors.burst(e.x, e.z, [TC[U.team], '#efe3c4'], 3, 4); if (e.b === mine || e.a === mine) { this.float(e.x, e.z, e.v, e.a === mine ? '#a52a16' : '#7a4a08', e.v > 28); sound.hit(e.a === mine ? 1 : 0.7); } }
    else if (e.kind === E.DEATH) { actors.burst(e.x, e.z, [TC[U.team], C.hoe, '#efe3c4'], 14, 7); const k = s.units[e.b]; this.feed([[name(e.b), k?.team], [' hạ '], [name(e.a), U.team]]); if (e.b === mine) this.float(e.x, e.z - 1, 'Hạ gục!', '#7a4a08', 1); }
    else if (e.kind === E.DRUM) { sound.drum(); this.dr = e.a; this.feed([[TEAMS[e.b], e.b], [' chiếm trống đồng ' + ['phía núi', 'giữa đồng', 'phía biển'][e.a]]]); }
    else if (e.kind === E.GIFT_SPAWN) { sound.gift(); this.say(GIFTS[e.a] + ' xuất hiện', 'gold', 'Dắt sính lễ về bàn thờ phe mình'); }
    else if (e.kind === E.GIFT_TAKE) this.feed([[name(e.a), U.team], [' dắt ' + GIFTS[e.b].toLowerCase()]]);
    else if (e.kind === E.GIFT_DONE) { sound.gift(); this.say(`${TEAMS[e.a]} dâng ${GIFTS[e.b].toLowerCase()}`, 't' + e.a, e.a ? 'Nước dâng cao' : 'Đất lấn ra biển'); }
    else if (e.kind === E.MIRACLE) { sound.miracle(e.a); const g = $('god'); g.src = this.gods[e.a]; g.className = 'show t' + e.a; setTimeout(() => g.classList.remove('show'), 2600); this.say(e.a ? 'Thủy Tinh hô mưa gọi gió!' : 'Sơn Tinh bốc đồi, dời núi!', 't' + e.a, 'Nước dâng bao nhiêu, núi cao bấy nhiêu'); }
  }
}
