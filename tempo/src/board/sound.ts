// Madera por síntesis modal: cada golpe es la suma de los modos de vibración de una pieza y un tablero, más el chasquido del contacto.
// Se calcula en el dispositivo (sin archivos) y cada toque varía un poco, como al posar una pieza de verdad.
import { still } from './board.ts'
export type Snd = 'move' | 'capture' | 'castle' | 'check' | 'illegal' | 'mate' | 'good' | 'bad' | 'level' | 'win' | 'tick'
let ctx: AudioContext | null = null, on = true, haptic = true
const cache = new Map<string, AudioBuffer>(), raw = new Map<string, Float32Array>(), SR = 44100
export const setSound = (v: boolean) => { on = v }
export const setHaptic = (v: boolean) => { haptic = v }

interface Hit { t: number; g: number; body: number; bright: number; decay: number }
/** Un golpe de madera: modos inarmónicos muy amortiguados. */
export function wood(out: Float32Array, sr: number, h: Hit, rnd: () => number) {
  const modes = [[1, 1, 1], [1.83, .62, .8], [2.71, .5, .62], [4.12, .34, .45], [5.93, .26, .32], [8.4, .17, .22], [11.7, .1, .16]]
  const i0 = Math.floor(h.t * sr)
  for (const [ratio, amp, dec] of modes) {
    const f = h.body * ratio * (1 + (rnd() - .5) * .045), a = h.g * amp * (ratio > 3 ? h.bright : 1) * (.85 + rnd() * .3), tau = h.decay * dec, w = 2 * Math.PI * f / sr, ph = rnd() * .6
    if (f > sr / 2.2) continue
    const n = Math.min(out.length - i0, Math.floor(tau * 7 * sr))
    for (let i = 0; i < n; i++) out[i0 + i] += a * Math.sin(w * i + ph) * Math.exp(-i / (tau * sr)) * Math.min(1, i / (sr * .0004))
  }
  let lp = 0; const n = Math.floor(sr * .007), k = .35 + h.bright * .25
  for (let i = 0; i < n && i0 + i < out.length; i++) { lp += k * ((rnd() * 2 - 1) - lp); out[i0 + i] += h.g * .55 * lp * Math.exp(-i / (sr * .0014)) }
}
export function render(kind: Snd, v: number, sr: number): Float32Array {
  let s = (v + 1) * 7919 + kind.length * 104729
  const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff }
  const len = { move: .16, capture: .2, castle: .3, check: .26, illegal: .14, mate: .9, good: .5, bad: .3, level: 1, win: 1.2, tick: .05 }[kind], out = new Float32Array(Math.floor(sr * len))
  const w = (t: number, g: number, body: number, bright = .8, decay = .016) => wood(out, sr, { t, g, body: body * (.97 + rnd() * .06), bright, decay }, rnd)
  switch (kind) {
    case 'move': w(0, .5, 335, .7, .015); w(.012 + rnd() * .006, .09, 610, .5, .006); break
    case 'capture': w(0, .42, 720, 1.25, .009); w(.026 + rnd() * .008, .62, 285, .9, .019); break
    case 'castle': w(0, .46, 345, .7, .014); w(.105 + rnd() * .012, .52, 300, .75, .017); break
    case 'check': w(0, .52, 335, .9, .015); w(.075, .34, 890, 1.1, .02); break
    case 'illegal': w(0, .3, 150, .15, .02); break
    case 'mate': w(0, .66, 250, 1, .024); w(.17, .4, 420, .8, .02); w(.27, .3, 330, .6, .02); w(.35, .2, 280, .5, .02); break
    case 'good': w(0, .36, 660, .5, .035); w(.09, .4, 990, .45, .045); break
    case 'bad': w(0, .4, 220, .3, .03); w(.1, .34, 175, .25, .035); break
    case 'level': [523, 659, 784, 1047].forEach((f, i) => w(i * .11, .34, f, .4, .06)); break
    case 'win': [392, 523, 659, 784, 1047].forEach((f, i) => w(i * .1, .34, f, .4, .07)); w(.55, .4, 1047, .4, .09); break
    case 'tick': w(0, .16, 1300, .5, .005)
  }
  let pk = 0; for (const x of out) pk = Math.max(pk, Math.abs(x)); if (pk > .92) for (let i = 0; i < out.length; i++) out[i] *= .92 / pk
  return out
}
const VIB: Partial<Record<Snd, number | number[]>> = { move: 8, capture: 16, castle: [8, 70, 10], check: [12, 40, 12], illegal: [6, 30, 6], mate: [20, 60, 40], good: 12, bad: 22, level: [10, 60, 10, 60, 20], win: [10, 60, 10, 60, 30] }
/** iOS y Android exigen un toque antes de sonar. */
export function unlock() { if (!ctx && on) try { ctx = new AudioContext({ latencyHint: 'interactive' }) } catch { on = false } if (ctx?.state === 'suspended') void ctx.resume() }
export function play(k: Snd) {
  if (haptic && VIB[k] && !still()) try { navigator.vibrate?.(VIB[k]!) } catch { /* sin vibración */ }
  if (!on) return
  unlock(); if (!ctx) return
  const v = Math.floor(Math.random() * 5), id = k + v
  let b = cache.get(id)
  if (!b) { const d = raw.get(id) ?? render(k, v, SR); b = ctx.createBuffer(1, d.length, SR); b.copyToChannel(d as Float32Array<ArrayBuffer>, 0); cache.set(id, b) }
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = .97 + Math.random() * .06; g.gain.value = .75 + Math.random() * .2
  s.connect(g).connect(ctx.destination); s.start()
}
// El contexto de audio tarda en crearse: se hace tras el primer toque, cuando ya ha terminado la animación que ese toque provoca.
addEventListener('pointerup', () => { if (!ctx) setTimeout(() => 'requestIdleCallback' in window ? requestIdleCallback(unlock, { timeout: 1500 }) : unlock(), 900); else if (ctx.state === 'suspended') void ctx.resume() }, { passive: true })
/** Prepara los golpes más usados de uno en uno, en los ratos libres. */
export function prepare() {
  const todo = (['move', 'capture', 'castle', 'check', 'illegal', 'tick', 'good', 'bad', 'mate'] as Snd[]).flatMap(k => [0, 1, 2, 3, 4].map(v => [k, v] as const))
  const step = () => { const x = todo.shift(); if (!x) return; if (on) raw.set(x[0] + x[1], render(x[0], x[1], SR)); 'requestIdleCallback' in window ? requestIdleCallback(step) : setTimeout(step, 60) }
  step()
}
