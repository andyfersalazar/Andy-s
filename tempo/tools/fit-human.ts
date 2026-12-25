// Ajusta los pesos del modelo humano (logit condicional) con partidas reales y compara con Maia.
// Uso: node tools/fit-human.ts <human.json> <banda> <red Maia> <salida.json>
import { readFileSync, writeFileSync } from 'node:fs'
import { Position, type Move } from '../src/core/chess.ts'
import { parseSan } from '../src/core/notation.ts'
import { loadNet, policy } from '../src/engine/maia.ts'
import { features, NF, FEATURES } from '../src/engine/human.ts'
const [src, band, lv, out] = process.argv.slice(2), LIMIT = +(process.env.MS ?? 42000)
const b = readFileSync(new URL(`../public/nets/maia-${lv}.bin`, import.meta.url)), net = loadNet(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer)
const G = JSON.parse(readFileSync(src, 'utf8')).filter((g: any) => g.b === +band)
const data: { x: Float32Array[]; y: number }[] = [], t0 = Date.now()
for (let g = 0; g < G.length && Date.now() - t0 < LIMIT; g++) {
  const p = new Position(), H = [p.clone()], M: Move[] = [], s = G[g].s, c = G[g].c
  for (let i = 0; i < s.length; i++) {
    const m = parseSan(p, s[i]); if (!m) break
    if (i >= 6 && (i + g) % 9 === 0 && (c[i] ?? 99) > 20) {
      const F = features(p, { prev: M[i - 1], prevOwn: M[i - 2], policy: new Map(policy(net, H.slice(-8)).map(r => [r.m, r.p])) })
      if (F.length > 1) data.push({ x: F.map(f => f.f), y: F.findIndex(f => f.m === m) })
    }
    p.make(m); M.push(m); H.push(p.clone())
  }
}
const cut = Math.floor(data.length * 0.8), tr = data.slice(0, cut), te = data.slice(cut)
function fit(use: (i: number) => boolean) {
  const w = new Float64Array(NF), g2 = new Float64Array(NF).fill(1e-3)
  for (let ep = 0; ep < 25; ep++) for (const { x, y } of tr) {
    const l = x.map(f => { let s = 0; for (let i = 0; i < NF; i++) s += f[i] * w[i]; return s }), mx = Math.max(...l), e = l.map(v => Math.exp(v - mx)), z = e.reduce((a, b) => a + b, 0)
    for (let i = 0; i < NF; i++) { if (!use(i)) continue; let g = -x[y][i]; for (let k = 0; k < x.length; k++) g += e[k] / z * x[k][i]; g += 2e-4 * w[i]; g2[i] += g * g; w[i] -= 0.15 * g / Math.sqrt(g2[i]) }
  }
  return w
}
function acc(w: ArrayLike<number>) {
  let a = 0, ll = 0
  for (const { x, y } of te) { const l = x.map(f => { let s = 0; for (let i = 0; i < NF; i++) s += f[i] * w[i]; return s }), mx = Math.max(...l); if (l.indexOf(mx) === y) a++; ll += l[y] - mx - Math.log(l.reduce((s, v) => s + Math.exp(v - mx), 0)) }
  return [+(a / te.length * 100).toFixed(1), +(-ll / te.length).toFixed(3)]
}
const h = fit(i => i !== NF - 1), hy = fit(() => true), only = new Float64Array(NF); only[NF - 1] = 1
const res = { band: +band, red: +lv, n: data.length, propio: acc(h), maia: acc(only), mixto: acc(hy), h: [...h].map(v => +v.toFixed(3)), hy: [...hy].map(v => +v.toFixed(3)) }
writeFileSync(out, JSON.stringify(res))
console.log(JSON.stringify({ ...res, h: undefined, hy: undefined })); if (process.env.V) console.log(FEATURES.map((f, i) => `${f} ${res.h[i]} / ${res.hy[i]}`).join('\n'))
