import { Position, perft, analyze } from '../src/engine/engine'
const cases: [string, number, number][] = [
  ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 4, 197281],
  ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
  ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 5, 674624],
  ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 4, 422333],
  ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379],
]
for (const [fen, d, exp] of cases) {
  const t = Date.now(); const n = perft(new Position(fen), d)
  console.log(n === exp ? 'OK ' : 'BAD', d, n, exp, Date.now() - t + 'ms')
}
let t = Date.now()
console.log(analyze('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', { timeMs: 1500 }), Date.now() - t)
t = Date.now()
console.log(analyze('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', { depth: 6 }), Date.now() - t)
console.log(analyze('r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', { depth: 4 }))
