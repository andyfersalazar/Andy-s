// Convierte los pesos de Maia (protobuf de lc0) a un binario compacto: int8 por canal, con la normalización ya plegada y sin la cabeza de valor.
// Uso: node tools/convert-maia.ts <maia_weights> public/nets 1100 1300 …
import { gunzipSync } from 'node:zlib'
import { readFileSync, writeFileSync } from 'node:fs'

type Msg = Map<number, Uint8Array[]>
function parse(b: Uint8Array): Msg {
  const out: Msg = new Map(); let i = 0
  const vi = () => { let r = 0, s = 1; for (;;) { const c = b[i++]; r += (c & 127) * s; s *= 128; if (c < 128) return r } }
  while (i < b.length) {
    const tag = vi(), f = Math.floor(tag / 8), w = tag & 7
    let v: Uint8Array
    if (w === 2) { const n = vi(); v = b.subarray(i, i + n); i += n }
    else if (w === 0) { const a = i; vi(); v = b.subarray(a, i) } else if (w === 5) { v = b.subarray(i, i + 4); i += 4 } else { v = b.subarray(i, i + 8); i += 8 }
    if (!out.has(f)) out.set(f, []); out.get(f)!.push(v)
  }
  return out
}
function layer(b?: Uint8Array): Float32Array | null {
  if (!b) return null
  const m = parse(b), dv = (x: Uint8Array) => new DataView(x.buffer, x.byteOffset, x.byteLength)
  const lo = dv(m.get(1)![0]).getFloat32(0, true), hi = dv(m.get(2)![0]).getFloat32(0, true), p = dv(m.get(3)![0])
  const o = new Float32Array(p.byteLength / 2)
  for (let i = 0; i < o.length; i++) o[i] = lo + (hi - lo) * p.getUint16(i * 2, true) / 65535
  return o
}
const chunks: Uint8Array[] = []
const f32 = (a: Float32Array) => chunks.push(new Uint8Array(a.slice().buffer))
/** Cada fila (canal de salida) con su escala. */
function quant(w: Float32Array, rows: number) {
  const n = w.length / rows, sc = new Float32Array(rows), q = new Int8Array(Math.ceil(w.length / 4) * 4)
  for (let r = 0; r < rows; r++) {
    let mx = 1e-9; for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(w[r * n + i]))
    sc[r] = mx / 127; for (let i = 0; i < n; i++) q[r * n + i] = Math.round(w[r * n + i] / sc[r])
  }
  f32(sc); chunks.push(new Uint8Array(q.buffer))
}
function conv(b: Uint8Array, out: number) {
  const m = parse(b), g = (k: number) => layer(m.get(k)?.[0])
  const w = g(1)!, bias = g(2) ?? new Float32Array(out), mean = g(3), sd = g(4), gamma = g(5), beta = g(6), n = w.length / out
  if (mean && sd) for (let o = 0; o < out; o++) {
    const k = (gamma ? gamma[o] : 1) / Math.sqrt(sd[o] + 1e-5)
    for (let i = 0; i < n; i++) w[o * n + i] *= k
    bias[o] = k * (bias[o] - mean[o]) + (beta ? beta[o] : 0)
  }
  quant(w, out); f32(bias)
}
const [src, dst, ...lv] = process.argv.slice(2)
for (const l of lv) {
  chunks.length = 0
  const net = parse(gunzipSync(readFileSync(`${src}/maia-${l}.pb.gz`))), w = parse(net.get(10)![0])
  conv(w.get(1)![0], 64)
  const blocks = w.get(2)!
  for (const r of blocks) {
    const m = parse(r); conv(m.get(1)![0], 64); conv(m.get(2)![0], 64)
    const s = parse(m.get(3)![0]); quant(layer(s.get(1)![0])!, 8); f32(layer(s.get(2)![0])!); quant(layer(s.get(3)![0])!, 128); f32(layer(s.get(4)![0])!)
  }
  conv(w.get(11)![0], 64); conv(w.get(3)![0], 80)
  const buf = Buffer.concat(chunks); writeFileSync(`${dst}/maia-${l}.bin`, buf)
  console.log(l, blocks.length, 'bloques', buf.length, 'bytes')
}
