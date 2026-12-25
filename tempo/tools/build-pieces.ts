// Extrae el juego Cburnett del CSS de chessground. Uso: node tools/build-pieces.ts ruta/chessground.cburnett.css
import { readFileSync, writeFileSync } from 'node:fs'
const css = readFileSync(process.argv[2], 'utf8'), o: Record<string, string> = {}, K: Record<string, string> = { pawn: 'p', knight: 'n', bishop: 'b', rook: 'r', queen: 'q', king: 'k' }
for (const m of css.matchAll(/piece\.(\w+)\.(white|black)[^}]*?base64,([A-Za-z0-9+/=]+)/g)) o[m[2][0] + K[m[1]]] = Buffer.from(m[3], 'base64').toString('utf8').replace(/\s+/g, ' ').trim()
if (Object.keys(o).length !== 12) throw new Error('Faltan piezas: ' + Object.keys(o))
for (const v of Object.values(o)) if (/<script|on\w+=|href/i.test(v)) throw new Error('SVG con contenido inesperado')
writeFileSync(new URL('../src/board/cburnett.ts', import.meta.url), `// Piezas de Colin M. L. Burnett (Cburnett), GPL-2.0-or-later. Generado por tools/build-pieces.ts.\nexport const CB: Record<string, string> = ${JSON.stringify(o)}\n`)
console.log(Object.keys(o).length, 'piezas')
