import test from 'node:test'
import assert from 'node:assert/strict'
import { Position, perft, START, uci } from '../../src/core/chess.ts'
import { Game } from '../../src/core/game.ts'
import { sanEs, san, words } from '../../src/core/notation.ts'
test('generador de jugadas: recuentos conocidos', () => {
  const C: [string, number, number][] = [[START, 4, 197281], ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862], ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 5, 674624], ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 4, 422333], ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379]]
  for (const [f, d, n] of C) assert.equal(perft(new Position(f), d), n, f)
})
const play = (fen: string, ...ms: string[]) => { const g = new Game(fen); for (const u of ms) { const m = g.pos.find(u); assert.ok(m, 'ilegal ' + u); g.push(m as number) } return g }
test('finales de partida', () => {
  assert.deepEqual(play(START, 'f2f3', 'e7e5', 'g2g4', 'd8h4').outcome(), { winner: 1, why: 'mate' })
  assert.deepEqual(play('7k/8/6K1/8/8/8/8/5Q2 w - - 0 1', 'f1f7').outcome(), { winner: null, why: 'ahogado' })
  assert.deepEqual(play('8/8/4k3/8/8/3nK3/8/8 w - - 0 1', 'e3d3').outcome(), { winner: null, why: 'material' })
  const r = play(START, 'g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8'); assert.equal(r.claimable(), 'repeticion'); assert.equal(r.outcome(), null, 'a la tercera se reclama')
  for (const u of ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8']) r.push(r.pos.find(u) as number); assert.equal(r.outcome()?.why, 'repeticion', 'a la quinta es automática')
  assert.equal(play('8/8/4k3/8/8/4K3/7R/8 w - - 99 80', 'h2h3').claimable(), 'cincuenta')
})
test('al paso, enroque y coronación', () => {
  const g = play(START, 'e2e4', 'a7a6', 'e4e5', 'd7d5'); assert.ok(g.pos.find('e5d6')); g.push(g.pos.find('e5d6') as number); assert.equal(g.pos.fen().split(' ')[0], 'rnbqkbnr/1pp1pppp/p2P4/8/8/8/PPPP1PPP/RNBQKBNR')
  assert.equal(new Position('r3k2r/8/8/8/8/5r2/8/R3K2R w KQkq - 0 1').find('e1g1'), 0, 'no se enroca pasando por jaque')
  assert.ok(new Position('r3k2r/8/8/8/8/5r2/8/R3K2R w KQkq - 0 1').find('e1c1'))
  assert.equal(new Position('8/P6k/8/8/8/8/8/K7 w - - 0 1').legal().filter(m => uci(m).startsWith('a7a8')).length, 4)
})
test('notación y palabras', () => {
  const p = new Position('r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R w KQkq - 4 4'), m = p.find('g5f7') as number
  assert.equal(san(p, m), 'Nxf7'); assert.equal(sanEs(p, m), 'Cxf7'); assert.equal(words(p, m), 'caballo toma en f7'); assert.equal(words(p, p.find('e1g1') as number), 'enroque corto')
})
