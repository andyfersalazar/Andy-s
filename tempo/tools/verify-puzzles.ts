// Verifica con Stockfish que cada jugada de la solución es la mejor y es claramente única. Descarta el resto.
// Uso: node tools/verify-puzzles.ts candidatos.json salida.json <parte> <partes>
import { readFileSync, writeFileSync } from 'node:fs'
import { Position } from '../src/core/chess.ts'
import { winP } from '../src/engine/uci.ts'
import { stockfish } from './sf-node.ts'
const [src, out, part, parts] = process.argv.slice(2), sf = stockfish(32)
const all = JSON.parse(readFileSync(src, 'utf8')).filter((_: any, i: number) => i % +parts === +part)
const ok: any[] = [], bad: Record<string, number> = {}
async function check(fen: string, moves: string[], nodes: number): Promise<string> {
  const p = new Position(fen)
  for (let i = 0; i < moves.length; i++) {
    const m = p.find(moves[i]); if (!m) return 'ilegal'
    if (i % 2) {
      const { lines } = await sf.go(p.fen(), { nodes, multi: 2 }), [a, b] = lines
      const last = i === moves.length - 1
      if (a.pv[0] !== moves[i]) { p.make(m); const mate = last && p.isMate(); p.unmake(m); if (!mate) return 'otra mejor' }
      else if (b && !(a.mate && a.mate > 0) && winP(a.score) - winP(b.score) < 0.1) return 'no única'
      else if (b && a.mate && a.mate > 0 && b.mate && b.mate > 0 && !last) return 'dos mates'
      if (winP(a.score) < 0.45) return 'no gana'
    }
    p.make(m)
  }
  return ''
}
for (let i = 0; i < all.length; i++) {
  const [, fen, mv] = all[i], moves = mv.split(' ')
  let r = await check(fen, moves, 60000)
  if (r && r !== 'dos mates' && r !== 'ilegal') r = await check(fen, moves, 400000)
  if (r) bad[r] = (bad[r] ?? 0) + 1; else ok.push(all[i])
  if (i % 200 === 199) { writeFileSync(out, JSON.stringify(ok)); console.log(part, i + 1, '/', all.length, ok.length, JSON.stringify(bad)) }
}
writeFileSync(out, JSON.stringify(ok)); console.log('FIN', part, all.length, ok.length, JSON.stringify(bad)); sf.kill()
