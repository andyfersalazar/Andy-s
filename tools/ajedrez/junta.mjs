// Une, limpia y ordena la salida de mina.mjs. uso: node junta.mjs a.ndjson b.ndjson …
import { readFileSync, writeFileSync } from 'node:fs'
const seen = new Set(), out = [], sig = new Set()
let prev
for (const f of process.argv.slice(2)) for (const l of readFileSync(f, 'utf8').split('\n')) { if (!l) continue; let p; try { p = JSON.parse(l) } catch { continue } const k = p.f.split(' ')[0]; if (seen.has(k)) continue; seen.add(k); if (prev && prev.s.endsWith(' ' + p.s)) { prev = p; continue } prev = p; if (p.t.length === 1 && p.t[0] === 'colgada' && out.filter(x => x.t[0] === 'colgada' && x.t.length === 1).length > 90) continue; out.push(p) }
out.sort((a, b) => a.r - b.r); writeFileSync(new URL('../../public/ajedrez/data/ejercicios.json', import.meta.url), '[\n' + out.map(p => JSON.stringify(p)).join(',\n') + '\n]\n')
const n = {}; out.forEach(p => p.t.forEach(t => n[t] = (n[t] || 0) + 1)); console.log(out.length, n, 'nivel', out[0].r, out[out.length >> 1].r, out.at(-1).r)
