/**
 * Torneo en escalera: cada rival contra el anterior.
 * Uso: npm run torneo -- [partidas=30] [desde=0] [hasta=9]
 */
import { fork } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { RIVALS } from '../src/rivals/rivals';
import { SF } from './lib/sf';
import { playGame, rivalPlayer } from './lib/match';

if (process.send) {
  const sf = await SF.create();
  process.on('message', async (m: any) => {
    const hi = RIVALS[m.pair + 1], lo = RIVALS[m.pair], A = rivalPlayer(hi, sf), B = rivalPlayer(lo, sf), white = m.g % 2 === 0;
    sf.newGame();
    const r = await playGame(white ? A : B, white ? B : A, m.pair * 1000 + m.g + 17);
    process.send!({ ...m, score: white ? r.score : 1 - r.score, plies: r.plies, end: r.end, lo: r.stats[white ? 1 : 0], hi: r.stats[white ? 0 : 1] });
  });
  process.send({ ready: true });
} else {
  const n = +(process.argv[2] ?? 30), a = +(process.argv[3] ?? 0), b = +(process.argv[4] ?? 9);
  const jobs: any[] = [];
  for (let g = 0; g < n; g++) for (let pair = b - 1; pair >= a; pair--) jobs.push({ pair, g });
  const res: any[] = [];
  const t0 = Date.now();
  await new Promise<void>(done => {
    let live = 0;
    for (let i = 0; i < cpus().length; i++) {
      const c = fork(fileURLToPath(import.meta.url), [], { execArgv: ['--import', 'tsx'] });
      live++;
      c.on('message', (m: any) => {
        if (!m.ready) res.push(m);
        const j = jobs.shift();
        if (j) c.send(j); else { c.kill(); if (!--live) done(); }
      });
    }
  });
  const rows = [];
  for (let i = a; i < b; i++) {
    const g = res.filter(r => r.pair === i), s = g.reduce((x, r) => x + r.score, 0), lo = RIVALS[i], hi = RIVALS[i + 1];
    const w = g.filter(r => r.score === 1).length, d = g.filter(r => r.score === 0.5).length, pct = s / g.length;
    rows.push({ superior: hi.name, inferior: lo.name, partidas: g.length, victorias: w, tablas: d, derrotas: g.length - w - d, puntos: `${s}/${g.length}`, pct: +(pct * 100).toFixed(1), difElo: Math.round(-400 * Math.log10(1 / Math.min(0.985, Math.max(0.015, pct)) - 1)), jugadas: Math.round(g.reduce((x, r) => x + r.plies, 0) / g.length / 2) });
  }
  console.table(rows);
  const gift = RIVALS.map((r, i) => {
    const st = res.flatMap(x => (x.pair === i ? [x.lo] : x.pair + 1 === i ? [x.hi] : []));
    const m = st.reduce((x, y) => x + y.moves, 0), f = st.reduce((x, y) => x + y.gifts, 0);
    return { rival: r.name, jugadas: m, regalos: f, porcentaje: m ? +((f / m) * 100).toFixed(2) : 0 };
  }).filter(r => r.jugadas);
  console.table(gift);
  console.log('segundos', Math.round((Date.now() - t0) / 1000));
  if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify({ fecha: new Date().toISOString().slice(0, 10), escalera: rows, regalos: gift }, null, 2));
}
