// Resortes, partículas, sonido y vibración. Un solo bucle rAF que se duerme cuando nada se mueve.
import { knock } from './madera.js'
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const opts = { speed: 1, sound: true, haptic: true, fx: true }

const live = new Set(); let raf = 0, last = 0
function frame(t) {
  const dt = Math.min(0.032, (t - last) / 1000 || 0.016); last = t
  for (const b of live) if (b.step(dt)) live.delete(b)
  raf = live.size ? requestAnimationFrame(frame) : 0
}
export function wake(b) { live.add(b); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame) } }
export const sleep = b => live.delete(b)

// Cuerpo con varios canales, cada uno un resorte amortiguado que puede cambiar de destino sin saltos.
export class Body {
  constructor(init, draw) { this.v = { ...init }; this.to = { ...init }; this.d = {}; this.k = {}; for (const c in init) { this.d[c] = 0; this.k[c] = [420, 34] } this.draw = draw; this.done = null }
  set(p) { for (const c in p) { this.v[c] = this.to[c] = p[c]; this.d[c] = 0 } this.draw(this.v); return this }
  go(p, spring) { for (const c in p) { this.to[c] = p[c]; if (spring) this.k[c] = spring } wake(this); return this }
  step(dt) {
    let still = true; const n = 3, h = dt * opts.speed / n
    for (const c in this.v) {
      const [k, z] = this.k[c]; let x = this.v[c], v = this.d[c]; const g = this.to[c]
      for (let i = 0; i < n; i++) { v += (k * (g - x) - z * v) * h; x += v * h }
      if (Math.abs(g - x) < 0.0015 && Math.abs(v) < 0.02) { x = g; v = 0 } else still = false
      this.v[c] = x; this.d[c] = v
    }
    this.draw(this.v)
    if (still && this.done) { const f = this.done; this.done = null; f() }
    return still
  }
}
// Interpolación con duración fija (trayectorias de jugada). Devuelve función para cancelar.
// Curva de Bézier como en CSS, resuelta por Newton
const bez = (a, b, c, d) => { const f = (p, q, t) => ((1 - 3 * q + 3 * p) * t + 3 * q - 6 * p) * t * t + 3 * p * t; return x => { if (x <= 0 || x >= 1) return x <= 0 ? 0 : 1; let t = x; for (let i = 0; i < 6; i++) { const s = 3 * (1 - 3 * c + 3 * a) * t * t + 2 * (3 * c - 6 * a) * t + 3 * a; if (Math.abs(s) < 1e-5) break; t -= (f(a, c, t) - x) / s } return f(b, d, t) } }
export const ease = { glide: bez(.3, .02, .1, 1), io: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, out: t => 1 - (1 - t) ** 3, move: t => t }
export function tween(ms, f, done, e = ease.glide) {
  let t = 0; ms = ms / opts.speed
  const o = { step(dt) { t = Math.min(1, t + dt * 1000 / ms); f(e(t), t); if (t === 1) { done?.(); return true } } }
  if (reduced() || ms < 20) { f(1, 1); done?.(); return () => {} }
  wake(o); return () => sleep(o)
}

// Partículas sobre un lienzo que solo existe mientras hay algo que pintar
export class Sparks {
  constructor(host) { this.c = document.createElement('canvas'); this.c.className = 'sparks'; host.append(this.c); this.g = this.c.getContext('2d'); this.p = [] }
  fit() { const r = this.c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (this.w !== r.width || this.dpr !== d) { this.w = r.width; this.h = r.height; this.dpr = d; this.c.width = r.width * d; this.c.height = r.height * d } this.g.setTransform(d, 0, 0, d, 0, 0) }
  burst(x, y, colors, { n = 12, power = 1, dx = 0, dy = 0, grav = 520, life = .55, size = 4 } = {}) {
    if (!opts.fx || reduced()) return; this.fit()
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = (60 + Math.random() * 170) * power; this.p.push({ x, y, vx: Math.cos(a) * s + dx * 150, vy: Math.sin(a) * s + dy * 150 - 50 * power, t: 0, l: life * (.6 + Math.random() * .6), z: size * (.5 + Math.random() * .8), r: Math.random() * 6, w: (Math.random() - .5) * 14, c: colors[i % colors.length], g: grav }) }
    wake(this)
  }
  confetti(colors) { this.fit(); for (let i = 0; i < 5; i++) this.burst(this.w * (.1 + .2 * i), this.h * .42, colors, { n: 14, power: 1.7, grav: 460, life: 1.3, size: 6 }) }
  step(dt) {
    const g = this.g; g.clearRect(0, 0, this.w, this.h)
    this.p = this.p.filter(p => (p.t += dt) < p.l)
    for (const p of this.p) { p.vy += p.g * dt; p.vx *= .985; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.w * dt; const k = 1 - p.t / p.l; g.globalAlpha = Math.min(1, k * 2); g.fillStyle = p.c; g.save(); g.translate(p.x, p.y); g.rotate(p.r); const z = p.z * (.4 + .6 * k); g.fillRect(-z / 2, -z / 2, z, z * .7); g.restore() }
    g.globalAlpha = 1; return !this.p.length
  }
}

// Sonido: golpes de madera (madera.js) y notas cortas para los avisos
let ac, out; const KIT = { move: { f: 1080, body: .9, clack: .8, hard: .48 }, hit: { f: 1480, body: .4, clack: .95, hard: .8, len: .09 }, land: { f: 900, body: 1.15, clack: .75, hard: .55, len: .18 }, lift: { f: 1700, body: .22, clack: .5, hard: .25, len: .05 }, dull: { f: 420, body: 1, clack: .25, hard: .12, len: .1 } }, TAKES = {}
function ctx() {
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A({ latencyHint: 'interactive' }); out = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = .85; out.connect(g).connect(ac.destination); const warm = () => { for (const k in KIT) take(k) }; window.requestIdleCallback ? requestIdleCallback(warm) : setTimeout(warm, 50) }
  if (ac.state === 'suspended') ac.resume().catch(() => {}); return ac
}
// Tres tomas de cada golpe: ninguna jugada suena idéntica a la anterior
const take = k => TAKES[k] ||= [0, 1, 2].map(() => { const d = knock(ac.sampleRate, KIT[k]), b = ac.createBuffer(1, d.length, ac.sampleRate); b.copyToChannel(d, 0); return b })
let turn = 0
function wood(at, k, vol, rate = 1) { const T = take(k), s = ac.createBufferSource(), g = ac.createGain(); s.buffer = T[turn++ % T.length]; s.playbackRate.value = rate * (.97 + Math.random() * .06); g.gain.value = vol * (.92 + Math.random() * .16); s.connect(g).connect(out); s.start(ac.currentTime + at) }
addEventListener('pointerdown', () => { if (opts.sound) try { ctx() } catch {} }, { passive: true })
function note(at, f, vol = .16, dur = .22, type = 'sine') { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur) }
const S = {
  pick: () => wood(0, 'lift', .16), move: () => { wood(0, 'move', .62); wood(.034, 'move', .09, 1.12) }, capture: () => { wood(0, 'hit', .5); wood(.052, 'land', .74) },
  castle: () => { wood(0, 'move', .6); wood(.12, 'land', .56, 1.06) }, check: () => { wood(0, 'land', .72, 1.1); note(.03, 660, .07, .16, 'triangle') }, deny: () => wood(0, 'dull', .34), tick: () => wood(0, 'lift', .07, 1.25),
  good: () => { note(0, 659, .13, .16); note(.08, 988, .13, .24) }, combo: n => { const f = 523 * 2 ** (Math.min(n, 12) / 12); note(0, f, .13, .14); note(.07, f * 1.5, .13, .24) }, bad: () => { note(0, 247, .15, .18, 'triangle'); note(.1, 196, .15, .26, 'triangle') },
  win: () => [523, 659, 784, 1047].forEach((f, i) => note(i * .095, f, .14, .42)), lose: () => [392, 330, 262].forEach((f, i) => note(i * .14, f, .12, .4, 'triangle')), draw: () => { note(0, 440, .12, .3); note(.14, 440, .12, .3) }, start: () => { note(0, 392, .1, .16); note(.09, 587, .1, .26) }, star: () => { note(0, 880, .12, .12); note(.06, 1318, .12, .26) },
}
export function play(n, a) { if (!opts.sound || !ac) return; try { S[n]?.(a) } catch {} }
export function buzz(p) { if (opts.haptic && navigator.vibrate) try { navigator.vibrate(p) } catch {} }
