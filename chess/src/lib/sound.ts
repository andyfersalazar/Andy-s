/**
 * Procedural sound design with WebAudio — no audio files.
 * Every sound is synthesised: wooden "tock" for moves, thud for captures,
 * bright chimes for rewards.
 */
let ctx: AudioContext | null = null
let enabled = true
let master: GainNode | null = null

export function setSoundEnabled(v: boolean) { enabled = v }

function ac() {
  if (!enabled) return null
  try {
    if (!ctx) {
      const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      ctx = new C()
      master = ctx.createGain()
      master.gain.value = 0.55
      master.connect(ctx.destination)
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    return ctx
  } catch { return null }
}

/** Call from the first user gesture so iOS unlocks audio. */
export function unlockAudio() { ac() }

function tone(freq: number, dur: number, opts: { type?: OscillatorType; gain?: number; delay?: number; slide?: number; attack?: number } = {}) {
  const c = ac(); if (!c || !master) return
  const t = c.currentTime + (opts.delay ?? 0)
  const o = c.createOscillator(), g = c.createGain()
  o.type = opts.type ?? 'sine'
  o.frequency.setValueAtTime(freq, t)
  if (opts.slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * opts.slide), t + dur)
  const peak = opts.gain ?? 0.3
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(peak, t + (opts.attack ?? 0.004))
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g); g.connect(master)
  o.start(t); o.stop(t + dur + 0.02)
}

function noise(dur: number, opts: { freq?: number; q?: number; gain?: number; delay?: number } = {}) {
  const c = ac(); if (!c || !master) return
  const t = c.currentTime + (opts.delay ?? 0)
  const len = Math.floor(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4)
  const src = c.createBufferSource(); src.buffer = buf
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = opts.freq ?? 1800; f.Q.value = opts.q ?? 1.2
  const g = c.createGain(); g.gain.value = opts.gain ?? 0.5
  src.connect(f); f.connect(g); g.connect(master)
  src.start(t)
}

export const sfx = {
  move() { noise(0.07, { freq: 2200, q: 2, gain: 0.55 }); tone(380, 0.07, { type: 'triangle', gain: 0.16, slide: 0.7 }) },
  capture() { noise(0.12, { freq: 900, q: 1, gain: 0.8 }); tone(190, 0.14, { type: 'triangle', gain: 0.3, slide: 0.55 }) },
  castle() { sfx.move(); setTimeout(() => sfx.move(), 90) },
  check() { tone(880, 0.12, { type: 'square', gain: 0.07 }); tone(1320, 0.18, { type: 'square', gain: 0.06, delay: 0.08 }) },
  promote() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { type: 'triangle', gain: 0.18, delay: i * 0.06 })) },
  illegal() { tone(150, 0.12, { type: 'sawtooth', gain: 0.06, slide: 0.8 }) },
  select() { tone(1200, 0.04, { type: 'sine', gain: 0.05 }) },
  tap() { tone(900, 0.03, { type: 'sine', gain: 0.04 }) },
  star(i = 0) { tone(880 * Math.pow(1.26, i), 0.35, { type: 'triangle', gain: 0.18 }); tone(1760 * Math.pow(1.26, i), 0.25, { type: 'sine', gain: 0.06, delay: 0.02 }) },
  success() { [523, 659, 784].forEach((f, i) => tone(f, 0.5, { type: 'triangle', gain: 0.16, delay: i * 0.09 })); tone(1047, 0.8, { type: 'sine', gain: 0.14, delay: 0.27 }) },
  fail() { tone(392, 0.25, { type: 'triangle', gain: 0.14 }); tone(311, 0.4, { type: 'triangle', gain: 0.14, delay: 0.18 }) },
  win() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.6, { type: 'triangle', gain: 0.15, delay: i * 0.08 })); noise(0.5, { freq: 6000, q: 0.6, gain: 0.12, delay: 0.4 }) },
  levelUp() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.5, { type: 'square', gain: 0.05, delay: i * 0.07 })) },
  coin() { tone(1319, 0.08, { type: 'square', gain: 0.05 }); tone(1760, 0.25, { type: 'square', gain: 0.05, delay: 0.07 }) },
  whoosh() { noise(0.25, { freq: 700, q: 0.5, gain: 0.25 }) },
  tick() { tone(2000, 0.02, { type: 'sine', gain: 0.03 }) },
}

let hapticsOn = true
export function setHapticsEnabled(v: boolean) { hapticsOn = v }
export function haptic(pattern: number | number[] = 8) {
  if (!hapticsOn) return
  try { navigator.vibrate?.(pattern) } catch { /* unsupported */ }
}
