// ¿Juegan los rivales como personas? uso: SF=stockfish.js node naturalidad.mjs <segundos> <ids,...> [motor antiguo .mjs]
// Mide, por rival: pérdida media, piezas regaladas en una jugada a la vista de todos, capturas gratis que deja pasar y vueltas atrás.
import { Chess } from '../../public/ajedrez/js/vendor/chess.js'
import { decide, level } from '../../public/ajedrez/js/rival.js'
import { BOTS, OPENINGS } from '../../public/ajedrez/js/data-juego.js'
import { Uci } from './uci.mjs'
const [, , SEC, IDS, OLD] = process.argv, old = OLD && await import(OLD), sf = new Uci(process.env.SF), V = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }, u2 = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })
const run = async (c, B) => { const H = c.history({ verbose: true }), sg = c.turn() === 'w' ? 1 : -1, all = c.moves({ verbose: true }), n = all.length
  if (old) { const s = old.strength(B.elo); s.multipv = Math.max(5, s.multipv); const r = await sf.go(c.fen(), { depth: s.depth, multipv: s.multipv }); r.lines.forEach(l => l.val *= sg); return old.choose(r.lines, all.map(m => m.from + m.to + (m.promotion || '')), s, sg < 0, Math.random, old.tasteOf(c, B.style)) }
  const p = level(B.elo), r = await sf.go(c.fen(), { depth: p.depth, multipv: Math.min(p.wide, n) }); r.lines.forEach(l => { l.val *= sg; if (l.mate != null) l.mate *= sg }); return decide(c.fen(), r.lines, B.elo, { style: B.style, blind: B.blind, last: H.at(-1), back: H.at(-2) }) }
for (const id of IDS.split(',')) { const B = BOTS.find(b => b.id === id), end = Date.now() + SEC * 1000 / IDS.split(',').length; let n = 0, loss = 0, gift = 0, free = 0, had = 0, back = 0, game = ''
  while (Date.now() < end) { const c = new Chess(), o = OPENINGS[Math.floor(Math.random() * OPENINGS.length)].m.split(' '), k = old && B.elo < 800 ? 0 : Math.min(o.length, B.elo < 800 ? 2 : 5); o.slice(0, k).forEach(m => c.move(m))
    while (!c.isGameOver() && c.history().length < 80 && Date.now() < end) { const H = c.history({ verbose: true }), u = await run(c, B), a = await sf.go(c.fen(), { depth: 9 }), me = c.turn(), him = me === 'w' ? 'b' : 'w', top = a.lines[0].val
      const opens = a.lines[0].pv[0], cap = c.get(opens.slice(2, 4)), gratis = cap && !c.attackers(opens.slice(2, 4), him).length && V[cap.type] >= 3; if (gratis) { had++; if (u.slice(2, 4) !== opens.slice(2, 4)) free++ }
      const bk = H.at(-2); if (bk && bk.to === u.slice(0, 2) && bk.from === u.slice(2, 4) && Math.abs(top) < 900) back++
      const x = c.move(u2(u)), T = c.isGameOver() ? null : await sf.go(c.fen(), { depth: 8 }), after = T ? -T.lines[0].val : c.isCheckmate() ? 9999 : 0, cl = v => Math.max(-1000, Math.min(1000, v)), L = Math.max(0, cl(top) - cl(after)); n++; loss += L
      const at = c.attackers(x.to, him), low = Math.min(...at.map(s => V[c.get(s).type] || 99)), mine = V[x.promotion || x.piece], cost = at.length ? (c.attackers(x.to, me).length ? mine - low : mine) - (x.captured ? V[x.captured] : 0) : 0; if (cost >= 2 && L > 150) gift++ }
    if (!game || c.isCheckmate()) game = c.history().slice(0, 36).join(' ') }
  console.log(`${B.name.padEnd(7)} ${B.elo}  jugadas ${n}  pérdida ${Math.round(loss / n)}  regalos ${(100 * gift / n).toFixed(1)}%  gratis sin ver ${free}/${had}  idas y vueltas ${(100 * back / n).toFixed(1)}%\n   ${game}`) }
sf.quit(); process.exit()
