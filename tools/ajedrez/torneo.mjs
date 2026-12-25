// ¿Cada rival gana al anterior? uso: SF=stockfish10.js node torneo.mjs <segundos> <parte 0-3>
import { Chess } from '../../public/ajedrez/js/vendor/chess.js'
import { decide, level } from '../../public/ajedrez/js/rival.js'
import { BOTS } from '../../public/ajedrez/js/data-juego.js'
import { Uci } from './uci.mjs'
const sf = new Uci(process.env.SF), uci = m => ({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }), P = BOTS.slice(0, 9), pairs = P.slice(1).map((b, i) => [P[i], b]).filter((_, i) => i % 4 == (process.argv[3] || 0)), end = Date.now() + 1000 * process.argv[2], R = pairs.map(() => [0, 0])
for (let g = 0; Date.now() < end; g++) { const k = g % pairs.length, [lo, hi] = pairs[k], hw = Math.floor(g / pairs.length) % 2 === 0, c = new Chess()
  while (!c.isGameOver() && c.history().length < 140) { const bt = (c.turn() === 'w') === hw ? hi : lo, p = level(bt.elo), sg = c.turn() === 'w' ? 1 : -1, h = c.history({ verbose: true }), r = await sf.go(c.fen(), { depth: p.depth, multipv: Math.min(p.wide, c.moves().length) }); r.lines.forEach(l => { l.val *= sg; if (l.mate != null) l.mate *= sg }); c.move(uci(await decide(c.fen(), r.lines, bt.elo, { style: bt.style, blind: bt.blind, last: h.at(-1), back: h.at(-2) }))) }
  let w = .5; if (c.isCheckmate()) w = c.turn() === 'b' ? 1 : 0; else if (!c.isGameOver()) { const v = (await sf.go(c.fen(), { depth: 8 })).lines[0].val * (c.turn() === 'w' ? 1 : -1); w = v > 200 ? 1 : v < -200 ? 0 : .5 }
  R[k][0] += hw ? w : 1 - w; R[k][1]++ }
pairs.forEach(([a, b], i) => console.log(`${b.name} (${b.elo}) contra ${a.name} (${a.elo}): ${R[i][0]} de ${R[i][1]}`)); sf.quit(); process.exit()
