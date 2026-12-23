// Âm thanh: tiếng giấy và piano của papercraft, thêm trống đồng và sóng tổng hợp tại chỗ.
import { PaperSound } from 'papercraft/lib/paper-sound.js';
import { FeltPianoPlayer } from 'papercraft/lib/paper-music.js';

// ngũ cung Bắc: Rê Mi Sol La Si
const SCORE = { bpm: 84, gain: 0.5, bars: [
  { chord: [50, 57, 62], melody: [[0, 74], [1, 76], [1.5, 79], [2.5, 76], [3, 74]] }, { chord: [47, 55, 62], melody: [[0, 71], [1.5, 74], [2, 76], [3, 71]] },
  { chord: [52, 59, 67], melody: [[0, 76], [0.5, 79], [1.5, 81], [2.5, 79], [3.5, 76]] }, { chord: [45, 57, 64], melody: [[0, 74], [2, 69], [3, 71]] },
  { chord: [50, 57, 66 - 4], melody: [[0, 74], [1, 79], [2, 81], [2.5, 83], [3.5, 81]] }, { chord: [43, 55, 62], melody: [[0, 79], [1.5, 76], [2, 74], [3, 76]] },
  { chord: [52, 59, 64], melody: [[0, 71], [1, 74], [1.5, 76], [2.5, 74]] }, { chord: [45, 52, 62], melody: [[0, 74]] }] };

export class Sound {
  constructor() { this.paper = new PaperSound({ volume: 0.9, spacing: 0.3 }); this.music = new FeltPianoPlayer(SCORE); this.muted = false; }
  unlock() { this.ctx = this.paper.unlock(); this.music.unlock(this.ctx); if (!this.gain) { this.gain = this.ctx.createGain(); this.gain.gain.value = this.muted ? 0 : 0.6; this.gain.connect(this.ctx.destination); const n = this.ctx.sampleRate, b = this.noise = this.ctx.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; } this.music.start(); }
  setMuted(m) { this.muted = m; this.paper.setMuted(m); this.music.setMuted(m); if (this.gain) this.gain.gain.value = m ? 0 : 0.6; }
  tone(f, dur, vol, { type = 'sine', to = f, at = 0 } = {}) { if (!this.gain) return; const t = this.ctx.currentTime + at, o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(this.gain); o.start(t); o.stop(t + dur + 0.05); }
  wind(dur, vol, f0, f1, at = 0) { if (!this.gain) return; const t = this.ctx.currentTime + at, s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); s.buffer = this.noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(this.gain); s.start(t, Math.random()); s.stop(t + dur + 0.05); }
  drum(v = 1) { this.tone(118, 0.9, 0.5 * v, { to: 62 }); this.tone(236, 0.5, 0.14 * v, { to: 180, type: 'triangle' }); this.wind(0.07, 0.25 * v, 900, 400); }
  swing(v = 1) { this.wind(0.14, 0.16 * v, 1500, 500); }
  hit(v = 1) { this.wind(0.09, 0.4 * v, 900, 300); this.tone(170, 0.1, 0.22 * v, { to: 80 }); }
  skill(team) { team ? this.wind(0.7, 0.35, 350, 1100) : (this.tone(80, 0.5, 0.4, { to: 42 }), this.wind(0.35, 0.3, 500, 160)); }
  gift() { [0, 0.09, 0.18, 0.3].forEach((t, i) => this.tone([587, 659, 784, 988][i], 0.5, 0.12, { at: t, type: 'triangle' })); }
  miracle(team) { for (let i = 0; i < 5; i++) { this.tone(100 - i * 6, 0.9, 0.5, { to: 40, at: i * 0.2 }); } this.wind(2.4, 0.5, team ? 300 : 160, team ? 1400 : 420); }
  end(win) { (win ? [0, 0.22, 0.44, 0.8] : [0, 0.5, 1]).forEach((t) => setTimeout(() => this.drum(win ? 1 : 0.6), t * 1000)); if (win) this.gift(); }
}
