// Resortes, partículas, sonido y vibración. Un solo bucle rAF que se duerme cuando nada se mueve.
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

// Sonido sintetizado: madera (ruido filtrado + golpe grave) y notas cortas
let ac, noise, out
function ctx() {
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); out = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = .8; out.connect(g).connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate * .2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 }
  if (ac.state === 'suspended') ac.resume().catch(() => {}); return ac
}
addEventListener('pointerdown', () => { if (opts.sound) try { ctx() } catch {} }, { passive: true })
function wood(at, f, vol, dur = .07) {
  const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 1.6
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(b).connect(g).connect(out); s.start(t); s.stop(t + dur)
  const o = ac.createOscillator(), h = ac.createGain(); o.frequency.setValueAtTime(f * .24, t); o.frequency.exponentialRampToValueAtTime(f * .11, t + dur); h.gain.setValueAtTime(vol * .75, t); h.gain.exponentialRampToValueAtTime(.001, t + dur * 1.3); o.connect(h).connect(out); o.start(t); o.stop(t + dur * 1.4)
}
function note(at, f, vol = .16, dur = .22, type = 'sine') { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur) }
const S = {
  pick: () => wood(0, 2300, .1, .03), move: () => wood(0, 1050 + Math.random() * 120, .5), capture: () => { wood(0, 1500, .62, .05); wood(.035, 700, .55, .1) },
  castle: () => { wood(0, 1050, .5); wood(.11, 880, .5) }, check: () => { wood(0, 1200, .5); note(.02, 660, .12, .16, 'triangle') }, deny: () => wood(0, 420, .3, .06), tick: () => wood(0, 3200, .05, .02),
  good: () => { note(0, 659, .13, .16); note(.08, 988, .13, .24) }, combo: n => { const f = 523 * 2 ** (Math.min(n, 12) / 12); note(0, f, .13, .14); note(.07, f * 1.5, .13, .24) }, bad: () => { note(0, 247, .15, .18, 'triangle'); note(.1, 196, .15, .26, 'triangle') },
  win: () => [523, 659, 784, 1047].forEach((f, i) => note(i * .095, f, .14, .42)), lose: () => [392, 330, 262].forEach((f, i) => note(i * .14, f, .12, .4, 'triangle')), draw: () => { note(0, 440, .12, .3); note(.14, 440, .12, .3) }, start: () => { note(0, 392, .1, .16); note(.09, 587, .1, .26) }, star: () => { note(0, 880, .12, .12); note(.06, 1318, .12, .26) },
}
export function play(n, a) { if (!opts.sound || !ac) return; try { S[n]?.(a) } catch {} }
export function buzz(p) { if (opts.haptic && navigator.vibrate) try { navigator.vibrate(p) } catch {} }
