/**
 * Sonido de madera por síntesis modal: un golpe corto excita los modos de
 * resonancia de una pieza de boj sobre un tablero de arce. Cada golpe varía un poco.
 */
import { state } from '../store/state';

type Kind = 'mover' | 'capturar' | 'enrocar' | 'jaque' | 'ilegal' | 'mate' | 'bien' | 'mal' | 'nivel' | 'vencido' | 'coronar' | 'toque';
let ctx: AudioContext | null = null, out: GainNode | null = null;
const cache = new Map<string, AudioBuffer[]>();

interface Knock { f: number; amp: number; decay: number; click: number; body: number }
/** Modos medidos para barras y bloques de madera: proporciones no armónicas. */
const MODES = [[1, 1, 1], [1.72, 0.55, 0.72], [2.63, 0.42, 0.5], [3.98, 0.24, 0.34], [5.71, 0.13, 0.24], [7.9, 0.07, 0.16]];

function render(c: BaseAudioContext, k: Knock, seed: number): AudioBuffer {
  const sr = c.sampleRate, n = Math.floor(sr * 0.16), b = c.createBuffer(1, n, sr), d = b.getChannelData(0);
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280) * 2 - 1;
  const f0 = k.f * (1 + rnd() * 0.035), phases = MODES.map(() => rnd() * 0.6);
  // Cada modo decae a su ritmo; los agudos, antes.
  MODES.forEach(([r, a, dec], i) => {
    const w = (2 * Math.PI * f0 * r * (1 + rnd() * 0.012)) / sr, tau = k.decay * dec * sr, amp = a * k.amp * (1 + rnd() * 0.12);
    for (let j = 0; j < n; j++) d[j] += Math.sin(w * j + phases[i]) * Math.exp(-j / tau) * amp;
  });
  // El tablero responde grave y sordo.
  const wb = (2 * Math.PI * 142 * (1 + rnd() * 0.04)) / sr, tb = 0.028 * sr;
  for (let j = 0; j < n; j++) d[j] += Math.sin(wb * j) * Math.exp(-j / tb) * k.body;
  // Contacto: ruido de un par de milisegundos, filtrado.
  let lp = 0;
  for (let j = 0; j < sr * 0.012; j++) { lp += (rnd() - lp) * 0.38; d[j] += lp * Math.exp(-j / (0.0022 * sr)) * k.click; }
  // Ataque sin chasquido digital y final a cero.
  for (let j = 0; j < 24; j++) d[j] *= j / 24;
  for (let j = 0; j < 600; j++) d[n - 1 - j] *= j / 600;
  let peak = 0;
  for (let j = 0; j < n; j++) peak = Math.max(peak, Math.abs(d[j]));
  for (let j = 0; j < n; j++) d[j] = (d[j] / peak) * k.amp;
  return b;
}

const KNOCKS: Record<string, Knock> = {
  pose: { f: 415, amp: 0.55, decay: 0.021, click: 1.3, body: 0.5 },
  choque: { f: 690, amp: 0.62, decay: 0.017, click: 1.9, body: 0.2 },
  firme: { f: 350, amp: 0.68, decay: 0.026, click: 1.5, body: 0.75 },
  seco: { f: 250, amp: 0.32, decay: 0.014, click: 0.7, body: 0.6 },
  claro: { f: 880, amp: 0.34, decay: 0.05, click: 0.8, body: 0.08 },
};

function ready(): AudioContext | null {
  if (!state.value.settings.sound) return null;
  try {
    if (!ctx) {
      ctx = new AudioContext({ latencyHint: 'interactive' });
      out = ctx.createGain(); out.gain.value = 0.9;
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 4;
      out.connect(comp).connect(ctx.destination);
      for (const [n, k] of Object.entries(KNOCKS)) cache.set(n, [1, 2, 3, 4, 5].map(i => render(ctx!, k, i * 17 + n.length)));
    }
    if (ctx.state !== 'running') void ctx.resume();
  } catch { return null; }
  return ctx;
}
/** Prepara el audio en el primer toque, para que la primera jugada no llegue tarde. */
export function primeAudio(): void { const go = () => { ready(); removeEventListener('pointerdown', go); removeEventListener('keydown', go); }; addEventListener('pointerdown', go); addEventListener('keydown', go); }

const lastPick = new Map<string, number>();
function hit(name: string, at = 0, gain = 1, rate = 1): void {
  const c = ctx!, bs = cache.get(name)!;
  let i = Math.floor(Math.random() * bs.length);
  if (i === lastPick.get(name)) i = (i + 1) % bs.length;
  lastPick.set(name, i);
  const s = c.createBufferSource(), g = c.createGain();
  s.buffer = bs[i]; s.playbackRate.value = rate * (0.975 + Math.random() * 0.05);
  g.gain.value = gain * (0.92 + Math.random() * 0.12);
  s.connect(g).connect(out!);
  s.start(c.currentTime + at);
}

const VIB: Record<Kind, number | number[]> = { mover: 8, capturar: 16, enrocar: [8, 60, 8], jaque: [10, 40, 14], ilegal: [18, 30, 18], mate: [20, 60, 20, 60, 40], bien: 12, mal: [20, 40, 20], nivel: [12, 50, 12, 50, 30], vencido: [12, 50, 30], coronar: [8, 40, 20], toque: 5 };

export function play(k: Kind): void {
  if (state.value.settings.haptics) { try { navigator.vibrate?.(VIB[k]); } catch { /* no disponible */ } }
  if (!ready()) return;
  switch (k) {
    case 'mover': hit('pose'); break;
    case 'capturar': hit('choque', 0, 0.9); hit('firme', 0.052, 1); break;
    case 'enrocar': hit('pose', 0, 0.95); hit('firme', 0.12, 0.85, 1.06); break;
    case 'jaque': hit('firme'); hit('claro', 0.03, 0.5, 0.8); break;
    case 'coronar': hit('pose'); hit('claro', 0.09, 0.8, 1); hit('claro', 0.17, 0.8, 1.26); break;
    case 'ilegal': hit('seco', 0, 0.9); hit('seco', 0.07, 0.6, 0.92); break;
    case 'mate': hit('firme', 0, 1.1, 0.86); hit('claro', 0.12, 0.8, 0.75); hit('claro', 0.24, 0.8, 1); hit('claro', 0.36, 0.95, 1.5); break;
    case 'nivel': [0.75, 0.94, 1.12, 1.5].forEach((r, i) => hit('claro', i * 0.075, 0.8, r)); break;
    case 'vencido': [1, 1, 1.5].forEach((r, i) => hit(i < 2 ? 'firme' : 'claro', [0, 0.13, 0.3][i], 0.95, r)); break;
    case 'bien': hit('claro', 0, 0.7, 1); hit('claro', 0.08, 0.7, 1.335); break;
    case 'mal': hit('seco', 0, 1); break;
    case 'toque': hit('seco', 0, 0.35, 1.6); break;
  }
}
export { render as renderKnock, KNOCKS };
