// Une los pesos ajustados por banda en src/engine/weights.ts. Uso: node tools/build-weights.ts <carpeta con *.json>
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
const d = process.argv[2], o: any = {}, rep: any[] = []
for (const f of readdirSync(d).filter(f => f.endsWith('.json')).sort((a, b) => parseInt(a) - parseInt(b))) { const j = JSON.parse(readFileSync(`${d}/${f}`, 'utf8')); o[j.band] = { h: j.h.map((v: number) => +v.toFixed(2)), hy: j.hy.map((v: number) => +v.toFixed(2)) }; rep.push({ banda: j.band, red: j.red, posiciones: j.n, propio: j.propio[0], maia: j.maia[0], mixto: j.mixto[0] }) }
writeFileSync(new URL('../src/engine/weights.ts', import.meta.url), `// Generado por tools/build-weights.ts a partir de partidas reales de Lichess (mayo de 2019). No editar a mano.\nexport const WEIGHTS: Record<number, { h: number[]; hy: number[] }> = ${JSON.stringify(o)}\n`)
console.table(rep); writeFileSync(new URL('../docs/humano-vs-maia.json', import.meta.url), JSON.stringify(rep, null, 1))
