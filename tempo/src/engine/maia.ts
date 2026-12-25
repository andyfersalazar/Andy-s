// Inferencia de las redes Maia-1 (6 bloques × 64 filtros) en JavaScript puro. Solo la cabeza de jugadas.
import { type Move, type Position, from, to, promo, isCastle, SQUARES } from '../core/chess.ts'

interface Conv { w: Float32Array; b: Float32Array; in: number; out: number }
interface SE { w1: Float32Array; b1: Float32Array; w2: Float32Array; b2: Float32Array }
export interface Net { input: Conv; blocks: { c1: Conv; c2: Conv; se: SE }[]; p1: Conv; p2: Conv }

export function loadNet(buf: ArrayBuffer): Net {
  let o = 0
  const f32 = (n: number) => { const a = new Float32Array(buf.slice(o, o + n * 4)); o += n * 4; return a }
  const q = (rows: number, n: number) => {
    const sc = f32(rows), src = new Int8Array(buf, o, rows * n), w = new Float32Array(rows * n)
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) w[r * n + i] = src[r * n + i] * sc[r]
    o += Math.ceil(rows * n / 4) * 4
    return w
  }
  const conv = (i: number, out: number): Conv => ({ w: q(out, i * 9), b: f32(out), in: i, out })
  const input = conv(112, 64), blocks = []
  for (let k = 0; k < 6; k++) blocks.push({ c1: conv(64, 64), c2: conv(64, 64), se: { w1: q(8, 64), b1: f32(8), w2: q(128, 8), b2: f32(128) } })
  return { input, blocks, p1: conv(64, 64), p2: conv(64, 80) }
}

const padded = new Float32Array(112 * 100)
function convolve(c: Conv, x: Float32Array, relu: boolean): Float32Array {
  const { w, b, in: ni, out: no } = c, y = new Float32Array(no * 64), pad = padded
  const live: number[] = []
  for (let i = 0; i < ni; i++) {
    let nz = false
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const v = x[i * 64 + r * 8 + f]; if (v !== 0) nz = true; pad[i * 100 + (r + 1) * 10 + f + 1] = v }
    if (nz) live.push(i)
  }
  const acc = new Float32Array(64)
  for (let o = 0; o < no; o++) {
    acc.fill(b[o])
    for (let k = 0; k < live.length; k++) {
      const i = live[k], q = (o * ni + i) * 9, base = i * 100
      const w0 = w[q], w1 = w[q + 1], w2 = w[q + 2], w3 = w[q + 3], w4 = w[q + 4], w5 = w[q + 5], w6 = w[q + 6], w7 = w[q + 7], w8 = w[q + 8]
      for (let r = 0; r < 8; r++) {
        const p = base + r * 10, a = r * 8
        for (let f = 0; f < 8; f++) {
          const z = p + f
          acc[a + f] += w0 * pad[z] + w1 * pad[z + 1] + w2 * pad[z + 2] + w3 * pad[z + 10] + w4 * pad[z + 11] + w5 * pad[z + 12] + w6 * pad[z + 20] + w7 * pad[z + 21] + w8 * pad[z + 22]
        }
      }
    }
    for (let s = 0; s < 64; s++) y[o * 64 + s] = relu && acc[s] < 0 ? 0 : acc[s]
  }
  return y
}

function forward(n: Net, x: Float32Array): Float32Array {
  let h = convolve(n.input, x, true)
  const pool = new Float32Array(64), z = new Float32Array(8)
  for (const { c1, c2, se } of n.blocks) {
    const y = convolve(c2, convolve(c1, h, true), false)
    for (let c = 0; c < 64; c++) { let s = 0; for (let i = 0; i < 64; i++) s += y[c * 64 + i]; pool[c] = s / 64 }
    for (let i = 0; i < 8; i++) { let s = se.b1[i]; for (let c = 0; c < 64; c++) s += se.w1[i * 64 + c] * pool[c]; z[i] = s > 0 ? s : 0 }
    for (let c = 0; c < 64; c++) {
      let g = se.b2[c], b = se.b2[c + 64]
      for (let i = 0; i < 8; i++) { g += se.w2[c * 8 + i] * z[i]; b += se.w2[(c + 64) * 8 + i] * z[i] }
      g = 1 / (1 + Math.exp(-g))
      for (let i = 0; i < 64; i++) { const v = y[c * 64 + i] * g + b + h[c * 64 + i]; y[c * 64 + i] = v > 0 ? v : 0 }
    }
    h = y
  }
  return convolve(n.p2, convolve(n.p1, h, true), false)
}

const DIRS = [16, 17, 1, -15, -16, -17, -1, 15], KN = [33, 18, -14, -31, -33, -18, 14, 31]

/** Planos de entrada de lc0: 8 posiciones de historia (13 planos cada una) + 8 auxiliares, vistas por quien mueve. */
function encode(history: Position[]): Float32Array {
  const x = new Float32Array(112 * 64), cur = history[history.length - 1], us = cur.turn
  for (let h = 0; h < 8 && h < history.length; h++) {
    const p = history[history.length - 1 - h]
    for (const s of SQUARES) {
      const q = p.b[s]; if (!q) continue
      const r = us ? 7 - (s >> 4) : s >> 4
      x[(h * 13 + (q & 7) - 1 + (q >> 3 === us ? 0 : 6)) * 64 + r * 8 + (s & 7)] = 1
    }
    if (p.repetitions() > 1) x.fill(1, (h * 13 + 12) * 64, (h * 13 + 13) * 64)
  }
  const c = us ? cur.castling >> 2 : cur.castling & 3, t = us ? cur.castling & 3 : cur.castling >> 2
  const fill = (k: number, v: number) => x.fill(v, (104 + k) * 64, (105 + k) * 64)
  if (c & 2) fill(0, 1); if (c & 1) fill(1, 1); if (t & 2) fill(2, 1); if (t & 1) fill(3, 1)
  if (us) fill(4, 1)
  fill(5, cur.half); fill(7, 1)
  return x
}

/** Probabilidad que una persona de ese nivel daría a cada jugada legal. */
export function policy(net: Net, history: Position[]): { m: Move; p: number }[] {
  const cur = history[history.length - 1], out = forward(net, encode(history)), us = cur.turn
  // En lc0 el enroque se codifica como «rey toma torre».
  const ms = cur.legal(), lg = ms.map(m => {
    const fl = (s: number) => us ? s ^ 0x70 : s, f = fl(from(m)), t = isCastle(m) ? (fl(to(m)) & 0x70) | ((to(m) & 7) === 6 ? 7 : 0) : fl(to(m)), d = t - f, pr = promo(m)
    let plane: number
    if (pr > 2) plane = 64 + (d === 15 ? 0 : d === 16 ? 1 : 2) * 3 + (pr === 4 ? 0 : pr === 3 ? 1 : 2)
    else {
      const k = KN.indexOf(d)
      const df = (t & 7) - (f & 7), dr = (t >> 4) - (f >> 4), n = Math.max(Math.abs(df), Math.abs(dr))
      if (k >= 0 && df * dr !== 0 && Math.abs(df) !== Math.abs(dr)) plane = 56 + k
      else plane = DIRS.indexOf(Math.sign(dr) * 16 + Math.sign(df)) * 7 + n - 1
    }
    return out[plane * 64 + (f >> 4) * 8 + (f & 7)]
  })
  const mx = Math.max(...lg); let sum = 0
  const e = lg.map(v => { const q = Math.exp(v - mx); sum += q; return q })
  return ms.map((m, i) => ({ m, p: e[i] / sum })).sort((a, b) => b.p - a.p)
}
