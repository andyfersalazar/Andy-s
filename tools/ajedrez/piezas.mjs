// Empaqueta los juegos de piezas SVG en un JSON por estilo. uso: node piezas.mjs <carpeta con sets de lila>
import { readFileSync, writeFileSync } from 'node:fs'
const src = process.argv[2], out = new URL('../../public/ajedrez/data/piezas/', import.meta.url)
const swap = m => (s, k) => s.replace(/#(?:000|fff|ececec|1f1a17)\b/g, h => m[k[0]][h] ?? h)
const sets = {
  moderna: ['mpchess'], clasica: ['cburnett'], merida: ['merida'], torneo: ['chessnut'], fantasia: ['fantasy'], celta: ['celtic'], bolsillo: ['rhosgfx'], papel: ['papercut'],
  marfil: ['cburnett', swap({ w: { '#fff': '#fdf4e1', '#000': '#4a3524' }, b: { '#000': '#4b3020', '#ececec': '#f0d9b5', '#fff': '#f0d9b5' } })],
  nogal: ['merida', swap({ w: { '#fff': '#f3d9ae', '#1f1a17': '#3d2413', '#000': '#3d2413' }, b: { '#1f1a17': '#5b2c17', '#000': '#5b2c17', '#fff': '#f0d2a4' } })],
  coral: ['cburnett', swap({ w: { '#fff': '#ffffff', '#000': '#23283a' }, b: { '#000': '#d9432b', '#ececec': '#ffe3dc', '#fff': '#ffe3dc' } })],
}
for (const [id, [dir, fn]] of Object.entries(sets)) {
  const o = {}
  for (const c of 'wb') for (const t of 'KQRBNP') { let s = readFileSync(`${src}/${dir}/${c}${t}.svg`, 'utf8').trim(); if (fn) s = fn(s.replace('<svg ', '<svg fill="#000" '), c + t); o[c + t] = s }
  writeFileSync(new URL(id + '.json', out), JSON.stringify(o, null, 1))
}
