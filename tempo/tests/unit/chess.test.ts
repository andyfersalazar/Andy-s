import test from 'node:test';
import assert from 'node:assert/strict';
import { Position, perft, START_FEN, toSan, parseSan, uciToMove, moveToUci } from '../../src/core/chess';

const PERFT: [string, number[]][] = [
  [START_FEN, [20, 400, 8902, 197281]],
  ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862]],
  ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238]],
  ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]],
  ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379]],
];
for (const [fen, want] of PERFT) test('perft ' + fen, () => {
  const p = new Position(fen);
  want.forEach((w, i) => assert.equal(perft(p, i + 1), w));
  assert.equal(p.fen().split(' ')[0], fen.split(' ')[0]);
});

test('el hash incremental coincide con el recalculado y deshacer restaura todo', () => {
  const p = new Position();
  let seed = 7;
  const fens = [p.fen()];
  for (let i = 0; i < 200; i++) {
    const ms = p.moves();
    if (!ms.length) break;
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    p.make(ms[seed % ms.length]);
    const q = new Position(p.fen());
    assert.equal(p.h1, q.h1); assert.equal(p.h2, q.h2); assert.equal(p.mg, q.mg); assert.equal(p.phase, q.phase);
    fens.push(p.fen());
  }
  while (p.ply) { assert.equal(p.fen(), fens.pop()); p.unmake(); }
});

test('final de partida: mate, ahogado, material, repetición y 50 jugadas', () => {
  assert.deepEqual(new Position('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3').outcome(), { kind: 'mate', winner: 1 });
  assert.deepEqual(new Position('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').outcome(), { kind: 'draw', why: 'ahogado' });
  assert.deepEqual(new Position('8/8/4k3/8/8/3BK3/8/8 w - - 0 1').outcome(), { kind: 'draw', why: 'material' });
  assert.deepEqual(new Position('4k3/8/8/8/8/8/4R3/4K3 w - - 100 80').outcome(), { kind: 'draw', why: 'cincuenta' });
  const p = new Position();
  for (const u of ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8']) p.make(uciToMove(p, u));
  assert.deepEqual(p.outcome(), { kind: 'draw', why: 'repeticion' });
});

test('notación en español e inglés', () => {
  const p = new Position('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1');
  for (const m of p.moves()) {
    assert.equal(moveToUci(parseSan(p, toSan(p, m, 'es'), 'es')), moveToUci(m));
    assert.equal(moveToUci(parseSan(p, toSan(p, m, 'en'))), moveToUci(m));
  }
  const q = new Position('6k1/4P3/8/8/8/8/8/K7 w - - 0 1');
  assert.equal(toSan(q, uciToMove(q, 'e7e8q')), 'e8=D+');
});
