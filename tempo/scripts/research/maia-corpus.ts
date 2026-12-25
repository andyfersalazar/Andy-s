/**
 * Genera un corpus de partidas «humanas» con Maia3 jugando contra sí misma a
 * distintos niveles. Sirve para ajustar y medir a los rivales, y como cantera de ejercicios.
 * Uso: node --import tsx scripts/research/maia-corpus.ts salida.json [partidas por nivel]
 */
import { writeFileSync } from 'node:fs';
import { Maia3 } from 'maia3-js';
import { Position, uciToMove } from '../../src/core/chess';

const out = process.argv[2], per = +(process.argv[3] ?? 60), base = +(process.argv[4] ?? 0);
const maia = new Maia3({ variant: '5m', intraOpNumThreads: +(process.env.THREADS ?? 4) });
await maia.load();
let seed = 12345 + base;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const games: { elo: number; moves: string[]; result: string; pol?: [number, Record<string, number>][] }[] = [];
for (const elo of (process.env.NIVELES ?? '500,800,1100,1400,1700,2000,2300').split(',').map(Number)) {
  const t0 = performance.now();
  let live = Array.from({ length: per }, () => ({ pos: new Position(), moves: [] as string[], pol: [] as [number, Record<string, number>][], fens: [] as string[] }));
  while (live.length) {
    const res = await maia.predictBatch(live.map(g => ({ fen: g.pos.fen(), selfElo: elo, oppoElo: elo, priorFens: g.fens.slice(-7) })), { topK: 0 });
    const next: typeof live = [];
    live.forEach((g, i) => {
      const e = [...res[i].moves.entries()].sort((a, b) => b[1] - a[1]);
      if (g.moves.length >= 4 && rnd() < 0.18) g.pol.push([g.moves.length, Object.fromEntries(e.filter(x => x[1] > 0.004).map(x => [x[0], +x[1].toFixed(4)]))]);
      let r = rnd(), u = e[0][0];
      // Recorta la cola de probabilidades ínfimas, que ningún humano jugaría.
      const kept = e.filter(x => x[1] > 0.015 || x === e[0]), sum = kept.reduce((a, b) => a + b[1], 0);
      r *= sum;
      for (const [k, v] of kept) { r -= v; if (r <= 0) { u = k; break; } }
      const m = uciToMove(g.pos, u);
      g.fens.push(g.pos.fen());
      if (!m) throw new Error('ilegal ' + u + ' ' + g.pos.fen());
      g.pos.make(m); g.moves.push(u);
      const o = g.pos.outcome();
      if (o || g.moves.length >= 200) games.push({ elo, moves: g.moves, result: !o ? '*' : o.kind === 'draw' ? '1/2' : o.winner ? '0-1' : '1-0', pol: g.pol });
      else next.push(g);
    });
    live = next;
  }
  console.log(elo, 'ok', Math.round((performance.now() - t0) / 1000) + 's', games.length);
  writeFileSync(out, JSON.stringify(games));
}
