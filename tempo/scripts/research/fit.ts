/**
 * Ajusta los pesos «humanos» por Elo contra las probabilidades de Maia3 y mide el parecido.
 * Uso: fit.ts salida.json datos1.json datos2.json …
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { FEATURES, NF } from '../../src/rivals/features';
const [, , out, ...files] = process.argv;
type Row = { elo: number; y: number[]; x: number[][]; s: number[][] };
const rows: Row[] = files.flatMap(f => JSON.parse(readFileSync(f, 'utf8')));
for (const r of rows) { const t = r.y.reduce((a, b) => a + b, 0); r.y = r.y.map(v => v / t); }
const test = rows.filter((_, i) => i % 5 === 0), train = rows.filter((_, i) => i % 5 !== 0);
const basis = (elo: number) => { const x = (elo - 1400) / 900; return [1, x, x * x]; };
const W = new Float64Array(NF * 3), M = new Float64Array(NF * 3), S = new Float64Array(NF * 3), G = new Float64Array(NF * 3);
const probs = (r: Row, w: Float64Array): number[] => {
  const b = basis(r.elo), v = new Float64Array(NF);
  for (let i = 0; i < NF; i++) v[i] = w[i * 3] * b[0] + w[i * 3 + 1] * b[1] + w[i * 3 + 2] * b[2];
  const z = r.x.map(x => { let s = 0; for (let i = 0; i < NF; i++) s += v[i] * x[i]; return s; });
  const mx = Math.max(...z), e = z.map(a => Math.exp(a - mx)), t = e.reduce((a, c) => a + c, 0);
  return e.map(a => a / t);
};
let t = 0;
for (let ep = 0; ep < 40; ep++) {
  const lr = 0.03 * (1 - ep / 42);
  for (let i = 0; i < train.length; i += 32) {
    G.fill(0);
    const bt = train.slice(i, i + 32);
    for (const r of bt) {
      const p = probs(r, W), b = basis(r.elo);
      for (let j = 0; j < p.length; j++) { const d = (p[j] - r.y[j]) / bt.length; if (d) for (let f = 0; f < NF; f++) { const g = d * r.x[j][f]; if (g) { G[f * 3] += g; G[f * 3 + 1] += g * b[1]; G[f * 3 + 2] += g * b[2]; } } }
    }
    t++;
    for (let k = 0; k < G.length; k++) { const g = G[k] + 1e-4 * W[k]; M[k] = 0.9 * M[k] + 0.1 * g; S[k] = 0.999 * S[k] + 0.001 * g * g; W[k] -= (lr * M[k]) / (1 - 0.9 ** t) / (Math.sqrt(S[k] / (1 - 0.999 ** t)) + 1e-8); }
  }
}
const arg = (a: number[]) => a.indexOf(Math.max(...a));
console.log('train', train.length, 'test', test.length);
console.log('Elo   | acierto 1ª jugada: modelo  motor1  motor3  motor5  azar | prob. media de Maia a la jugada: modelo motor5 azar Maia');
for (const e of [...new Set(rows.map(r => r.elo))].sort((a, b) => a - b)) {
  const T = test.filter(r => r.elo === e); if (!T.length) continue;
  const m = (f: (r: Row) => number) => (T.reduce((a, r) => a + f(r), 0) / T.length * 100).toFixed(1).padStart(6);
  console.log(String(e).padEnd(5), '|', m(r => +(arg(probs(r, W)) === arg(r.y))), m(r => +(arg(r.s[0]) === arg(r.y))), m(r => +(arg(r.s[2]) === arg(r.y))), m(r => +(arg(r.s[4]) === arg(r.y))), m(r => 1 / r.y.length),
    '|', m(r => probs(r, W).reduce((a, p, i) => a + p * r.y[i], 0)), m(r => r.y[arg(r.s[4])]), m(r => 1 / r.y.length), m(r => r.y.reduce((a, v) => a + v * v, 0)));
}
for (const e of [500, 1400, 2300]) { const b = basis(e); console.log(e, FEATURES.map((n, i) => n + ':' + (W[i * 3] + W[i * 3 + 1] * b[1] + W[i * 3 + 2] * b[2]).toFixed(2)).join(' ')); }
writeFileSync(out, JSON.stringify({ features: FEATURES, center: 1400, scale: 900, w: [...W].map(v => +v.toFixed(4)) }));
