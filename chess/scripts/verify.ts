/**
 * Content verification: every puzzle in the game must be correct.
 *   npm test
 */
import { Chess } from 'chess.js'
import { REGIONS } from '../src/data/challenges'
import { CHAPTERS } from '../src/data/story'
import { BOTS } from '../src/data/bots'
import { analyze, Position, perft } from '../src/engine/engine'
import { solvePar, dangerSquares } from '../src/lib/minigame'
import type { Challenge } from '../src/data/types'

let failures = 0
const ok = (id: string, msg: string) => console.log(`  \x1b[32m✓\x1b[0m ${id.padEnd(5)} ${msg}`)
const bad = (id: string, msg: string) => { failures++; console.log(`  \x1b[31m✗ ${id.padEnd(5)} ${msg}\x1b[0m`) }

const VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
function material(c: Chess, color: 'w' | 'b') {
  let s = 0
  for (const row of c.board()) for (const p of row) if (p) s += (p.color === color ? 1 : -1) * VAL[p.type]
  return s
}

function check(ch: Challenge) {
  const g = ch.goal
  try {
    switch (g.type) {
      case 'stars': {
        const danger = dangerSquares(g.enemies)
        for (const s of g.stars) if (danger.has(s) || g.enemies?.some(e => e.sq === s)) return bad(ch.id, `star ${s} is unreachable (guarded)`)
        const par = solvePar(g, g.stars)
        return par > 0 ? ok(ch.id, `stars solvable, par ${par}`) : bad(ch.id, 'stars unsolvable')
      }
      case 'mate': {
        const c = new Chess(g.fen)
        const r = analyze(g.fen, { depth: g.n * 2 + 2, timeMs: 20000 })
        if (r.mate !== g.n) return bad(ch.id, `expected mate in ${g.n}, engine says ${r.mate ?? r.score + 'cp'} (${r.uci})`)
        return ok(ch.id, `mate in ${g.n}: ${r.pv.join(' ')}  [${c.turn()}]`)
      }
      case 'tactic': {
        const keys = g.key.split('|')
        const c = new Chess(g.fen)
        const me = c.turn()
        const legal = c.moves({ verbose: true }).map(m => m.from + m.to)
        for (const k of keys) if (!legal.includes(k)) return bad(ch.id, `key ${k} is illegal`)
        const r = analyze(g.fen, { depth: 7, timeMs: 8000 })
        if (!keys.includes(r.uci.slice(0, 4))) return bad(ch.id, `engine prefers ${r.uci} (${r.score}) over key`)
        // Engine plays both sides: the gain must be reachable within n moves
        const start = material(c, me)
        let reached = false
        for (let i = 0; i < g.n * 2 && !c.isGameOver(); i++) {
          const a = analyze(c.fen(), { depth: 6, timeMs: 4000 })
          c.move({ from: a.uci.slice(0, 2), to: a.uci.slice(2, 4), promotion: a.uci[4] || 'q' })
          if (c.turn() === me && material(c, me) - start >= g.gain) { reached = true; break }
          if (c.isCheckmate()) { reached = true; break }
        }
        if (!reached && material(c, me) - start >= g.gain) reached = true
        return reached ? ok(ch.id, `tactic ${g.key}, +${material(c, me) - start} (${c.history().join(' ')})`) : bad(ch.id, `gain not reached: ${c.history().join(' ')}`)
      }
      case 'promote': {
        const c = new Chess(g.fen)
        const me = c.turn()
        for (let i = 0; i < 40 && !c.isGameOver(); i++) {
          const a = analyze(c.fen(), { depth: 14, timeMs: 3000 }, [])
          const mv = c.move({ from: a.uci.slice(0, 2), to: a.uci.slice(2, 4), promotion: a.uci[4] || 'q' })
          if (mv.promotion && mv.color === me) {
            const reply = analyze(c.fen(), { depth: 8, timeMs: 2000 })
            if (reply.uci && reply.uci.slice(2, 4) === mv.to) return bad(ch.id, 'promoted piece gets captured')
            return ok(ch.id, `promotes: ${c.history().join(' ')}`)
          }
        }
        return bad(ch.id, `no promotion: ${c.history().join(' ')}`)
      }
      case 'win': {
        if (g.bot) return ok(ch.id, `game vs bot ${g.bot}`)
        const r = analyze(g.fen, { depth: 10, timeMs: 4000 })
        return r.score > 400 ? ok(ch.id, `winning (${r.mate ? 'mate ' + r.mate : r.score + 'cp'}), max ${g.maxMoves}`) : bad(ch.id, `not winning: ${r.score}`)
      }
      case 'replay': {
        const c = new Chess()
        c.loadPgn(g.pgn)
        const n = c.history().length
        if (g.fromPly >= n) return bad(ch.id, 'fromPly beyond game')
        if ((n - g.fromPly) % 2 !== 1) return bad(ch.id, 'replay must end on a master move')
        const side = g.fromPly % 2 === 0 ? 'white' : 'black'
        return ok(ch.id, `replay ${g.master} as ${side}, ${(n - g.fromPly + 1) / 2} moves`)
      }
    }
  } catch (e) {
    bad(ch.id, 'error ' + (e as Error).message)
  }
}

console.log('\nEngine')
{
  // forced single reply must still be scored as mate
  const r = analyze('5Qk1/5ppp/5P2/8/8/8/5PPP/2R3K1 b - - 0 1', { depth: 4 })
  r.mate === -1 ? ok('only1', 'single legal reply scored as mate-in-1 against') : bad('only1', `single reply: mate=${r.mate} score=${r.score}`)
}
const pf = perft(new Position(), 4)
pf === 197281 ? ok('perft', 'start d4 = 197281') : bad('perft', `start d4 = ${pf}`)

for (const r of REGIONS) {
  console.log(`\n${r.name}`)
  for (const ch of r.challenges) check(ch)
}
console.log('\nHistoria')
for (const c of CHAPTERS) check(c.challenge)

console.log('\nBots')
const ids = new Set<string>()
for (const b of BOTS) { if (ids.has(b.id)) bad(b.id, 'duplicate id'); ids.add(b.id) }
ok('bots', `${BOTS.length} bots, ELO ${BOTS[0].elo}–${BOTS[BOTS.length - 1].elo}`)

const allIds = [...REGIONS.flatMap(r => r.challenges.map(c => c.id)), ...CHAPTERS.map(c => c.challenge.id)]
if (new Set(allIds).size !== allIds.length) bad('ids', 'duplicate challenge ids')

console.log(failures ? `\n\x1b[31m${failures} failure(s)\x1b[0m\n` : '\n\x1b[32mAll content verified.\x1b[0m\n')
process.exit(failures ? 1 : 0)
