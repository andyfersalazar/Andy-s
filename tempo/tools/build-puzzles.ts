// Reparte los ejercicios verificados en archivos por tramo. Uso: node tools/build-puzzles.ts ok0.json ok1.json …
import { readFileSync, writeFileSync } from 'node:fs'
import { THEME_KEYS } from '../src/content/themes.ts'
const all = process.argv.slice(2).flatMap(f => JSON.parse(readFileSync(f, 'utf8'))), by: Record<number, any[]> = {}
for (const [id, fen, mv, r, th] of all) { const b = Math.max(400, Math.min(2600, Math.floor(r / 200) * 200)); (by[b] ??= []).push([id, fen, mv, r, th.reduce((s: number, t: string) => s + 2 ** THEME_KEYS.indexOf(t), 0)]) }
let n = 0
for (const b in by) { by[b].sort((x, y) => x[3] - y[3]); n += by[b].length; writeFileSync(new URL(`../public/data/pz-${b}.json`, import.meta.url), '[' + by[b].map(x => JSON.stringify(x)).join(',\n') + ']') }
console.log(n, 'ejercicios', Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v.length])))
