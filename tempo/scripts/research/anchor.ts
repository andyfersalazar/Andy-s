/**
 * Ancla el Elo de los rivales: cada uno contra Maia3 a su mismo nivel (escala de Lichess).
 * Uso: anchor.ts [partidas=12] [ids separados por coma]
 */
import { fork } from 'node:child_process';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Maia3 } from 'maia3-js';
import { moveToUci, uciToMove } from '../../src/core/chess';
import { RIVALS } from '../../src/rivals/rivals';
import { SF } from '../lib/sf';
import { playGame, rivalPlayer, type Player } from '../lib/match';

if (process.send) {
  const sf = await SF.create();
  const maia = new Maia3({ variant: '5m', intraOpNumThreads: 1 }); await maia.load();
  const human = (elo: number): Player => async (moves, pos, seed) => {
    const r = await maia.predictBatch([{ fen: pos.fen(), selfElo: elo, oppoElo: elo, priorMoves: moves.length ? moves.slice(0, -0 || undefined).map(moveToUci) : undefined } as any].map((x: any) => ({ fen: x.fen, selfElo: elo, oppoElo: elo })), { topK: 0 });
    const e = [...r[0].moves.entries()].sort((a, b) => b[1] - a[1]), kept = e.filter(x => x[1] > 0.02 || x === e[0]);
    let x = ((Math.imul(seed, 2654435761) >>> 0) / 2 ** 32) * kept.reduce((a, b) => a + b[1], 0);
    for (const [u, v] of kept) { x -= v; if (x <= 0) return { move: uciToMove(pos, u) }; }
    return { move: uciToMove(pos, e[0][0]) };
  };
  process.on('message', async (m: any) => {
    const r = RIVALS.find(x => x.id === m.id)!, A = rivalPlayer(r, sf), B = human(m.elo), w = m.g % 2 === 0;
    const x = await playGame(w ? A : B, w ? B : A, m.g * 77 + 5);
    process.send!({ ...m, score: w ? x.score : 1 - x.score });
  });
  process.send({ ready: true });
} else {
  const n = +(process.argv[2] ?? 12), ids = (process.argv[3] ?? RIVALS.filter(r => r.elo <= 2200).map(r => r.id).join(',')).split(',');
  const jobs: any[] = [], res: any[] = [];
  for (let g = 0; g < n; g++) for (const id of ids) jobs.push({ id, g, elo: Math.max(400, RIVALS.find(r => r.id === id)!.elo) });
  await new Promise<void>(done => {
    let live = 0;
    for (let i = 0; i < Math.min(4, cpus().length); i++) {
      const c = fork(fileURLToPath(import.meta.url), [], { execArgv: ['--import', 'tsx'] }); live++;
      c.on('message', (m: any) => { if (!m.ready) res.push(m); const j = jobs.shift(); if (j) c.send(j); else { c.kill(); if (!--live) done(); } });
    }
  });
  console.table(ids.map(id => { const g = res.filter(r => r.id === id), s = g.reduce((a, r) => a + r.score, 0); return { id, maia: g[0].elo, puntos: `${s}/${g.length}`, pct: Math.round((s / g.length) * 100) }; }));
}
