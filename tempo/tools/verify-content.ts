// Comprueba con Stockfish lecciones, finales, aperturas y partidas maestras. Uso: node tools/verify-content.ts
import { Position, uci } from '../src/core/chess.ts'
import { Game } from '../src/core/game.ts'
import { winP } from '../src/engine/uci.ts'
import { LESSONS } from '../src/content/lessons.ts'
import { ENDGAMES } from '../src/content/endgames.ts'
import { OPENINGS } from '../src/content/openings.ts'
import { MASTERS } from '../src/content/masters.ts'
import { stockfish } from './sf-node.ts'
const part = +(process.argv[2] ?? -1), mine = (k: number) => part < 0 || k % 2 === part // dos mitades en paralelo
const sf = stockfish(32); let bad = 0, n = 0
const no = (s: string) => { bad++; console.log('✗', s) }
for (const l of LESSONS.filter((_, k) => mine(k))) for (const [i, s] of l.steps.entries()) {
  const id = `${l.id}#${i + 1}`; n++
  if (s.t === 'pz') continue
  const p = new Position(s.fen), full = p.kings[0] >= 0 && p.kings[1] >= 0
  if (full && p.attacked(p.kings[p.turn ^ 1], p.turn)) no(id + ' posición ilegal')
  if (s.t === 'move') {
    for (const u of s.ok) if (!p.find(u)) no(`${id} jugada ilegal ${u}`)
    const { lines } = await sf.go(s.fen, { nodes: 150000, multi: 5 }), top = winP(lines[0].score)
    for (const u of s.ok) { const r = lines.find(x => x.pv[0] === u) ?? (await sf.go(s.fen, { nodes: 80000, only: [u] })).lines[0]; if (top - winP(r.score) > .12) no(`${id} ${u} pierde ${((top - winP(r.score)) * 100).toFixed(0)}% frente a ${lines[0].pv[0]}`) }
    if (s.ok.length < 4 && !s.ok.includes(lines[0].pv[0]) && top - winP(lines[0].score) > .05) console.log('·', id, 'mejor', lines[0].pv[0])
  }
  if (s.t === 'mate' && !p.legal().some(m => { p.make(m); const x = p.isMate(); p.unmake(m); return x })) { const { lines } = await sf.go(s.fen, { nodes: 100000 }); if (!lines[0].mate || lines[0].mate < 0) no(id + ' no hay mate'); else console.log('·', id, 'mate en', lines[0].mate) }
}
for (const e of ENDGAMES.filter((_, k) => mine(k))) { n++; const { lines } = await sf.go(e.fen, { nodes: 600000 }), s = lines[0], p = new Position(e.fen); if (p.turn !== e.side) no(e.id + ' turno'); if (e.goal === 'ganar' ? s.score < (e.theory ? 250 : 400) : Math.abs(s.score) > 60) no(`${e.id} evaluación ${s.score}`); else console.log('✓', e.id, s.mate ? 'mate en ' + s.mate : s.score) }
for (const o of OPENINGS.filter((_, k) => mine(k))) { n++; try { const g = Game.fromSans(o.line.map(x => x[0]).join(' ')); const { lines } = await sf.go(g.pos.fen(), { nodes: 200000 }), v = lines[0].score * (g.pos.turn === o.side ? 1 : -1); if (v < -110) no(`${o.id} deja ${v}`) } catch (x) { no(o.id + ' ' + x) } if (o.line.some((x, i) => i % 2 === o.side && !x[1])) no(o.id + ' falta un porqué') }
for (const m of MASTERS.filter((_, k) => mine(k))) { n++; try { const g = Game.fromSans(m.moves); if (!g.pos.isMate()) no(m.id + ' no acaba en mate'); for (const k in m.notes) if (+k >= g.ply) no(`${m.id} nota ${k} fuera`); else if (process.env.V) console.log(m.id, k, g.sans()[+k], '—', m.notes[k]) } catch (x) { no(m.id + ' ' + x) } }
console.log(`${n} elementos, ${bad} problemas`); void uci; sf.kill(); process.exitCode = bad ? 1 : 0
