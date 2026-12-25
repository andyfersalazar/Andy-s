import { Position, toSan } from '../src/core/chess';
import { Searcher } from '../src/engine/search';
for (const [fen, name] of [
  ['r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 1', 'mate del pastor'],
  ['r1bq1rk1/pp2bppp/2n1pn2/2pp4/3P1B2/2PBPN2/PP1N1PPP/R2QK2R w KQ - 0 1', 'medio juego'],
  ['8/8/8/8/4k3/8/3QK3/8 w - - 0 1', 'KQK'], ['2rr3k/pp3pp1/1nnqbN1p/3pN3/2pP4/2P3Q1/PPB4P/R4RK1 w - - 0 1', 'WAC2'],
  ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 'kiwi']]) {
  for (const margin of [0, 300]) {
    const s = new Searcher(new Position(fen)); const t = performance.now();
    let dd = 0; const l = s.analyse({ ms: 1000, margin, onDepth: d => (dd = d) });
    console.log(name, 'margen', margin, 'prof', dd, 'knps', Math.round(s.nodes / (performance.now() - t)), l.slice(0, 3).map(x => toSan(s.pos, x.move) + ' ' + x.score).join(' | '));
  }
}
