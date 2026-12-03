// Procedural sound design with WebAudio (zero assets).
// Placing a digit plays a note from a pentatonic scale so filling a
// row becomes a little melody.

import { store } from '../game/store.js';

let ctx = null, master = null;
function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp); comp.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const freq = (semi, base = 392) => base * Math.pow(2, semi / 12);

function tone({ f = 440, t = 0, dur = 0.15, type = 'sine', vol = 0.3, attack = 0.005, slide = 0, filter = 0 }) {
  const c = ac(); if (!c) return;
  const now = c.currentTime + t;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, now);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), now + dur);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(vol, now + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  let node = o;
  if (filter) { const bq = c.createBiquadFilter(); bq.type = 'lowpass'; bq.frequency.value = filter; o.connect(bq); node = bq; }
  node.connect(g); g.connect(master);
  o.start(now); o.stop(now + dur + 0.02);
}

const on = () => store.s.settings.sound;

export const sfx = {
  unlock() { ac(); },
  tap() { if (on()) tone({ f: 880, dur: 0.05, type: 'sine', vol: 0.08 }); },
  select() { if (on()) tone({ f: 660, dur: 0.04, type: 'triangle', vol: 0.06 }); },
  place(d, combo = 0) {
    if (!on()) return;
    const semi = SCALE[(d - 1) % SCALE.length] + (combo >= 9 ? 12 : 0);
    tone({ f: freq(semi), dur: 0.28, type: 'triangle', vol: 0.22 });
    tone({ f: freq(semi + 12), dur: 0.12, type: 'sine', vol: 0.06, t: 0.01 });
  },
  note() { if (on()) tone({ f: 1200, dur: 0.035, type: 'square', vol: 0.03, filter: 2500 }); },
  erase() { if (on()) tone({ f: 500, dur: 0.09, type: 'sine', vol: 0.1, slide: 0.6 }); },
  error() {
    if (!on()) return;
    tone({ f: 180, dur: 0.18, type: 'sawtooth', vol: 0.12, filter: 900 });
    tone({ f: 140, dur: 0.22, type: 'sawtooth', vol: 0.12, t: 0.09, filter: 700 });
  },
  group(k = 0) {
    if (!on()) return;
    [0, 4, 7, 12].forEach((s, i) => tone({ f: freq(s + k * 2, 523), dur: 0.22, type: 'triangle', vol: 0.12, t: i * 0.055 }));
  },
  digitDone() { if (on()) [0, 7, 12, 19].forEach((s, i) => tone({ f: freq(s, 659), dur: 0.18, type: 'sine', vol: 0.09, t: i * 0.04 })); },
  combo(level) { if (on()) tone({ f: freq(level * 2, 784), dur: 0.12, type: 'square', vol: 0.05, filter: 3000 }); },
  coin() { if (on()) { tone({ f: 1318, dur: 0.08, type: 'square', vol: 0.05, filter: 4000 }); tone({ f: 1760, dur: 0.18, type: 'square', vol: 0.05, t: 0.07, filter: 4000 }); } },
  star(i) { if (on()) { tone({ f: freq(SCALE[i * 2 + 2], 523), dur: 0.4, type: 'triangle', vol: 0.2 }); tone({ f: freq(SCALE[i * 2 + 2] + 12, 523), dur: 0.3, type: 'sine', vol: 0.06, t: 0.02 }); } },
  win() {
    if (!on()) return;
    const seq = [0, 4, 7, 12, 7, 12, 16];
    seq.forEach((s, i) => tone({ f: freq(s, 523), dur: 0.25, type: 'triangle', vol: 0.15, t: i * 0.09 }));
    [0, 4, 7, 12].forEach((s) => tone({ f: freq(s, 261), dur: 1.3, type: 'sine', vol: 0.08, t: 0.65, attack: 0.05 }));
  },
  lose() { if (on()) [7, 4, 0, -5].forEach((s, i) => tone({ f: freq(s, 330), dur: 0.35, type: 'triangle', vol: 0.12, t: i * 0.16 })); },
  levelUp() { if (on()) [0, 4, 7, 11, 14, 19].forEach((s, i) => tone({ f: freq(s, 440), dur: 0.3, type: 'square', vol: 0.05, t: i * 0.06, filter: 3500 })); },
  whoosh() { if (on()) tone({ f: 300, dur: 0.25, type: 'sine', vol: 0.08, slide: 3 }); },
};

export function haptic(pattern = 8) {
  if (!store.s.settings.haptics) return;
  try { navigator.vibrate && navigator.vibrate(pattern); } catch (e) { /* ignore */ }
}
