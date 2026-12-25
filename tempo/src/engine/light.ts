// Motor ligero: alfa-beta con tabla de transposición y búsqueda de capturas. Cabe en unos pocos KB y responde al instante.
import { Position, type Move, type Color, from, to, promo, CAPTURE, SQUARES, VALUE, P, N, B, R, Q, K, DIAG, ORTHO, ALL8, KNIGHT } from '../core/chess.ts'

export const MATE = 30000
const TT = 1 << 18
const ttKey = new Int32Array(TT), ttKey2 = new Int32Array(TT), ttMove = new Int32Array(TT), ttVal = new Int16Array(TT), ttInfo = new Uint8Array(TT)
const hist = new Int32Array(16 * 128)
const killers = new Int32Array(256)

const pw = [new Int8Array(10), new Int8Array(10)], pr = [new Int8Array(10), new Int8Array(10)]
const PASSED = [0, 5, 10, 20, 38, 65, 110, 0]

/** Evaluación en centipeones desde el bando que mueve. */
export function evaluate(p: Position): number {
  const b = p.b
  let mg = p.mg, eg = p.eg, ph = p.phase > 24 ? 24 : p.phase
  pw[0].fill(0); pw[1].fill(0); pr[0].fill(0); pr[1].fill(7)
  let bw = 0, bb = 0
  for (let s = 0; s < 120; s++) {
    if (s & 0x88) { s += 7; continue }
    const x = b[s]
    if (x === P) { const f = (s & 7) + 1; pw[0][f]++; if (s >> 4 > pr[0][f]) pr[0][f] = s >> 4 }
    else if (x === (P | 8)) { const f = (s & 7) + 1; pw[1][f]++; if (s >> 4 < pr[1][f]) pr[1][f] = s >> 4 }
    else if (x === B) bw++; else if (x === (B | 8)) bb++
  }
  if (bw > 1) { mg += 25; eg += 45 } if (bb > 1) { mg -= 25; eg -= 45 }
  for (let f = 1; f <= 8; f++) {
    if (pw[0][f] > 1) { mg -= 10; eg -= 22 } if (pw[1][f] > 1) { mg += 10; eg += 22 }
    if (pw[0][f] && !pw[0][f - 1] && !pw[0][f + 1]) { mg -= 13; eg -= 14 }
    if (pw[1][f] && !pw[1][f - 1] && !pw[1][f + 1]) { mg += 13; eg += 14 }
  }
  for (let s = 0; s < 120; s++) {
    if (s & 0x88) { s += 7; continue }
    const x = b[s]
    if (!x) continue
    const k = x & 7, c = x >> 3, sg = c ? -1 : 1, f = (s & 7) + 1, r = s >> 4
    if (k === P) {
      let pass = true
      for (let g = f - 1; g <= f + 1 && pass; g++) if (pw[c ^ 1][g]) {
        for (let q = r + sg; q > 0 && q < 7; q += sg) if (g >= 1 && g <= 8 && b[q * 16 + g - 1] === (P | (c ? 0 : 8))) { pass = false; break }
      }
      if (pass) {
        const v = PASSED[c ? 7 - r : r]; mg += sg * v * 0.5; eg += sg * v
        const ks = p.kings[c], ke = p.kings[c ^ 1], fr = s + sg * 16
        if (ks >= 0 && ke >= 0) eg += sg * (dist(ke, fr) - dist(ks, fr)) * (c ? 7 - r : r) * 2
      }
    } else if (k === N || k === B || k === R || k === Q) {
      let n = 0
      const D = k === N ? KNIGHT : k === B ? DIAG : k === R ? ORTHO : ALL8
      for (let i = 0; i < D.length; i++) {
        let t = s + D[i]
        if (k === N) { if (!(t & 0x88) && (!b[t] || b[t] >> 3 !== c)) n++; continue }
        while (!(t & 0x88)) { n++; if (b[t]) break; t += D[i] }
      }
      const m = k === N ? (n - 4) * 4 : k === B ? (n - 6) * 5 : k === R ? (n - 7) * 3 : (n - 13) * 1.5
      mg += sg * m; eg += sg * m
      if (k === R && !pw[c][f]) mg += sg * (pw[c ^ 1][f] ? 12 : 25)
    } else if (k === K && ph > 8) {
      let sh = 0
      for (let g = f - 1; g <= f + 1; g++) if (g >= 1 && g <= 8) { if (!pw[c][g]) sh -= 22; else if (Math.abs((c ? pr[1][g] : pr[0][g]) - r) > 2 && pw[c][g] === 1) sh -= 8 }
      mg += sg * sh
    }
  }
  let v = (mg * ph + eg * (24 - ph)) / 24
  // Finales sin peones: acercar los reyes y llevar al rey débil al borde.
  if (ph < 10 && Math.abs(v) > 300 && p.kings[0] >= 0 && p.kings[1] >= 0) {
    const w = v > 0 ? 0 : 1, kl = p.kings[w ^ 1], kw = p.kings[w]
    const ctr = Math.max(3 - (kl & 7), (kl & 7) - 4) + Math.max(3 - (kl >> 4), (kl >> 4) - 4)
    v += (w ? -1 : 1) * (ctr * 10 + (14 - dist(kl, kw) * 2) * 4)
  }
  return ((p.turn ? -v : v) + 10) | 0
}
const dist = (a: number, b: number) => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 4) - (b >> 4)))

let nodes = 0, stopAt = 0, nodeCap = 0, stopped = false
const tick = () => { if ((++nodes & 1023) === 0 && (performance.now() > stopAt || nodes > nodeCap)) stopped = true }

function score(p: Position, ms: Move[], tt: Move, ply: number): number[] {
  const b = p.b, out = new Array(ms.length)
  for (let i = 0; i < ms.length; i++) {
    const m = ms[i]
    out[i] = m === tt ? 1e9 : m & CAPTURE ? 1e6 + VALUE[b[(m >> 7) & 127] & 7] * 16 - VALUE[b[m & 127] & 7] : promo(m) ? 9e5 + promo(m)
      : killers[ply * 2] === m ? 8e5 : killers[ply * 2 + 1] === m ? 7e5 : hist[b[m & 127] * 128 + ((m >> 7) & 127)]
  }
  return out
}
function pick(ms: Move[], sc: number[], i: number) {
  let k = i
  for (let j = i + 1; j < ms.length; j++) if (sc[j] > sc[k]) k = j
  if (k !== i) { const m = ms[i], s = sc[i]; ms[i] = ms[k]; sc[i] = sc[k]; ms[k] = m; sc[k] = s }
  return ms[i]
}

function qs(p: Position, a: number, b: number, ply: number): number {
  tick(); if (stopped) return 0
  const chk = ply < 40 && p.inCheck()
  let best = -MATE + ply
  if (!chk) { best = evaluate(p); if (best >= b) return best; if (best > a) a = best }
  const ms = p.pseudo(!chk), sc = score(p, ms, 0, 127)
  const stand = best
  for (let i = 0; i < ms.length; i++) {
    const m = pick(ms, sc, i)
    if (!chk) {
      if (stand + VALUE[p.b[to(m)] & 7] + (promo(m) ? 800 : 0) + 180 < a) continue
      if (VALUE[p.b[from(m)] & 7] > VALUE[p.b[to(m)] & 7] && p.see(m) < 0) continue
    }
    if (!p.make(m)) continue
    const v = -qs(p, -b, -a, ply + 1)
    p.unmake(m)
    if (stopped) return 0
    if (v > best) { best = v; if (v > a) { a = v; if (a >= b) break } }
  }
  return best
}

function search(p: Position, d: number, a: number, b: number, ply: number, nul: boolean): number {
  if (d <= 0) return qs(p, a, b, ply)
  tick(); if (stopped) return 0
  if (p.half >= 100 || p.repetitions() > 1 || p.insufficient()) return 0
  const i0 = p.lo & (TT - 1), hit = ttKey[i0] === p.lo && ttKey2[i0] === p.hi
  let tt = 0
  const pv = b - a > 1
  if (hit) {
    tt = ttMove[i0]
    const inf = ttInfo[i0], v0 = ttVal[i0], v = v0 > MATE - 500 ? v0 - ply : v0 < -MATE + 500 ? v0 + ply : v0, fl = inf & 3
    if (!pv && inf >> 2 >= d && (fl === 0 || (fl === 1 && v >= b) || (fl === 2 && v <= a))) return v
  }
  const chk = p.inCheck()
  if (chk) d++
  if (!pv && !chk && nul && d >= 3 && p.phase > 4) {
    const e = evaluate(p)
    if (e >= b) {
      p.makeNull(); const v = -search(p, d - 3 - (d > 6 ? 1 : 0), -b, -b + 1, ply + 1, false); p.unmakeNull()
      if (stopped) return 0
      if (v >= b) return v > MATE - 500 ? b : v
    }
  }
  const ms = p.pseudo(), sc = score(p, ms, tt, ply)
  let best = -MATE + ply, bm = 0, n = 0
  const a0 = a
  for (let i = 0; i < ms.length; i++) {
    const m = pick(ms, sc, i)
    if (!p.make(m)) continue
    n++
    const quiet = !(m & CAPTURE) && !promo(m)
    let v: number
    if (n === 1) v = -search(p, d - 1, -b, -a, ply + 1, true)
    else {
      let red = 0
      if (quiet && !chk && d >= 3 && n > 3) red = n > 10 ? 2 : 1
      v = -search(p, d - 1 - red, -a - 1, -a, ply + 1, true)
      if (v > a && (red || v < b)) v = -search(p, d - 1, -b, -a, ply + 1, true)
    }
    p.unmake(m)
    if (stopped) return 0
    if (v > best) {
      best = v; bm = m
      if (v > a) {
        a = v
        if (a >= b) { if (quiet) { if (killers[ply * 2] !== m) { killers[ply * 2 + 1] = killers[ply * 2]; killers[ply * 2] = m } const h = p.b[from(m)] * 128 + to(m); hist[h] += d * d; if (hist[h] > 5e5) hist[h] >>= 1 } break }
      }
    }
  }
  if (!n) return chk ? -MATE + ply : 0
  ttKey[i0] = p.lo; ttKey2[i0] = p.hi; ttMove[i0] = bm
  ttVal[i0] = best > MATE - 500 ? best + ply : best < -MATE + 500 ? best - ply : best
  ttInfo[i0] = Math.min(d, 60) << 2 | (best >= b ? 1 : best <= a0 ? 2 : 0)
  return best
}

export interface Line { m: Move; score: number; pv: Move[]; depth: number }
export interface Limits { depth?: number; ms?: number; nodes?: number; multi?: number; only?: Move[] }

function pvOf(p: Position, m: Move, n = 8): Move[] {
  const out: Move[] = []
  let x: Move = m
  while (x && out.length < n) {
    if (!p.pseudo().includes(x) || !p.make(x)) break
    out.push(x)
    if (p.repetitions() > 2) break
    const i = p.lo & (TT - 1); x = ttKey[i] === p.lo && ttKey2[i] === p.hi ? ttMove[i] : 0
  }
  for (let i = out.length - 1; i >= 0; i--) p.unmake(out[i])
  return out
}

/** Analiza y devuelve las mejores líneas ordenadas. `multi` = cuántas con puntuación exacta. */
export function analyse(p: Position, lim: Limits = {}): Line[] {
  nodes = 0; stopped = false; stopAt = performance.now() + (lim.ms ?? 1e9); nodeCap = lim.nodes ?? 1e9
  killers.fill(0); for (let i = 0; i < hist.length; i++) hist[i] >>= 3
  const root = lim.only ?? p.legal(), multi = Math.min(lim.multi ?? 1, root.length)
  let lines: Line[] = root.map(m => ({ m, score: 0, pv: [m], depth: 0 }))
  if (!lines.length) return []
  for (let d = 1; d <= (lim.depth ?? 40); d++) {
    const cur: Line[] = [], tops: number[] = []
    let done = true
    for (const l of lines) {
      const a = tops.length >= multi ? tops[multi - 1] : -MATE - 1
      p.make(l.m)
      let v: number
      if (tops.length < multi) v = -search(p, d - 1, -MATE - 1, -a, 1, true)
      else { v = -search(p, d - 1, -a - 1, -a, 1, true); if (v > a && !stopped) v = -search(p, d - 1, -MATE - 1, -a, 1, true) }
      p.unmake(l.m)
      if (stopped) { done = false; break }
      cur.push({ m: l.m, score: v, pv: l.pv, depth: d })
      if (v > a) { tops.push(v); tops.sort((x, y) => y - x); if (tops.length > multi) tops.length = multi }
    }
    if (!done) { // aprovecha lo ya buscado si mejora la primera
      if (cur.length && lines[0].depth && cur[0].m === lines[0].m) { const rest = lines.filter(l => !cur.some(c => c.m === l.m)); if (cur.length >= multi) lines = [...cur, ...rest].sort((x, y) => y.score - x.score) }
      break
    }
    lines = cur.map((l, i) => [l, i] as const).sort((x, y) => y[0].score - x[0].score || x[1] - y[1]).map(x => x[0])
    if (Math.abs(lines[0].score) > MATE - 500 && d > MATE - Math.abs(lines[0].score)) break
    if (root.length === 1 && d >= 6) break
  }
  const top = lines.slice(0, Math.max(multi, 1))
  for (const l of top) l.pv = pvOf(p, l.m)
  return multi >= root.length ? lines : top
}
export const nodesSearched = () => nodes
export const isMateScore = (s: number) => Math.abs(s) > MATE - 500
export const mateIn = (s: number) => Math.ceil((MATE - Math.abs(s)) / 2) * Math.sign(s)
export { SQUARES }
export type { Color }
