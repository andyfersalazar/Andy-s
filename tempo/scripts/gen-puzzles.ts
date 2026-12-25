/**
 * Fabrica ejercicios a partir de partidas: busca errores con un único remate y lo
 * comprueba con Stockfish en cada jugada. Uso: gen-puzzles.ts salida.json partidas.json…
 */
import { fork } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { motifOf, themesOf } from '../src/coach/motifs';
import { Position, START_FEN, isCapture, moveToUci, to, uciToMove, type Move } from '../src/core/chess';
import { winP } from '../src/rivals/features';
import { policy } from '../src/rivals/mind';
import { Searcher } from '../src/engine/search';
import { SF, type PvLine } from './lib/sf';

const LEVELS = [400, 700, 1000, 1300, 1600, 1900, 2200];
export const unique = (l: PvLine[]): boolean => {
  const [a, b] = l;
  if (!a || a.score < 180) return false;
  if (!b) return true;
  if (a.score > 29000) return b.score < 1200 || (b.score < 29000 && winP(b.score) < 0.97) ;
  return winP(a.score) - winP(b.score) >= 0.22 && b.score < 260;
};

async function run(sf: SF, moves: string[]): Promise<any[]> {
  const p = new Position(), out: any[] = [], s = new Searcher();
  let prev = 0, skip = 0;
  for (let i = 0; i < moves.length - 1; i++) {
    const before = p.fen(), m = uciToMove(p, moves[i]);
    p.make(m);
    if (i < 7 || --skip > 0 || !p.hasMoves()) { prev = 0; continue; }
    const q = await sf.go({ fen: START_FEN, moves: moves.slice(0, i + 1), nodes: 7000, multipv: 2 });
    const sc = q[0]?.score ?? 0, was = -prev;
    prev = sc;
    if (sc < 160 || (was > 450 && sc < 29000) || !unique(q)) continue;
    // SIN_FACILES=1: descarta las capturas evidentes, que ya sobran.
    if (process.env.SIN_FACILES && sc < 29000) { const f = uciToMove(p, q[0].pv[0]), t = motifOf(p, f); if (t?.theme === 'colgada' && isCapture(f) && !p.attackers(to(f), (p.turn ^ 1) as 0 | 1).length) continue; }
    // Construye la línea mientras la solución sea única.
    const line: Move[] = [], r = p.clone();
    let end = 0, ok = true, finalScore = 0;
    for (let k = 0; k < 5; k++) {
      const l = await sf.go({ fen: r.fen(), nodes: 220000, multipv: 2 });
      if (!l.length || !unique(l)) break;
      const mv = uciToMove(r, l[0].pv[0]);
      line.push(mv); end = line.length; finalScore = l[0].score;
      r.make(mv);
      if (!r.hasMoves() || r.outcome()) break;
      if (l[0].score > 29000 && k >= 3) { ok = false; break; }
      const o = await sf.go({ fen: r.fen(), nodes: 60000, multipv: 1 });
      const om = uciToMove(r, o[0].pv[0]);
      line.push(om); r.make(om);
      if (!r.hasMoves()) break;
    }
    line.length = end;
    if (!end || !ok) continue;
    if (finalScore > 29000) { const c = p.clone(); for (const x of line) c.make(x); if (c.outcome()?.kind !== 'mate') continue; }
    const mate = finalScore > 29000, one = line.length === 1;
    if (one && !mate) { const t = themesOf(p, line); if (t.length === 1 && t[0] === 'ataque') continue; }
    // Dificultad: nivel al que una persona acertaría la mitad de las veces.
    const pr = LEVELS.map(L => { const c = p.clone(); let v = 1; line.forEach((x, j) => { if (j % 2 === 0 && c.moves().length > 1) v *= Math.min(1, (policy(c, L, s).get(x) ?? 0) * 1.25); c.make(x); }); return v; });
    let elo = 2400;
    const goal = 0.5 ** Math.ceil(line.length / 2) * 1.35;
    if (pr[0] >= goal) elo = 400 + (0 - Math.min(1, (pr[0] - goal) / 0.4)) * 50;
    else for (let j = 1; j < pr.length; j++) if (pr[j] >= goal) { elo = LEVELS[j - 1] + ((goal - pr[j - 1]) / Math.max(0.01, pr[j] - pr[j - 1])) * 300; break; }
    elo += (Math.ceil(line.length / 2) - 1) * 180;
    const themes = themesOf(p, line);
    out.push({ fen: before, moves: [moveToUci(m), ...line.map(moveToUci)], elo: Math.round(elo / 10) * 10, themes });
    skip = 6;
  }
  return out;
}

if (process.send) {
  const sf = await SF.create();
  process.on('message', async (m: any) => { let r: any[] = []; try { sf.newGame(); r = await run(sf, m.moves); } catch (e) { console.error('fallo', String(e)); } process.send!({ r }); });
  process.send({ ready: true });
} else if (process.argv[2]) {
  const [, , out, ...files] = process.argv, jobs = files.flatMap(f => JSON.parse(readFileSync(f, 'utf8'))).map((g: any) => g.moves), res: any[] = [], t0 = Date.now();
  // Se mezclan niveles para que el corte por tiempo sea representativo.
  jobs.sort((a: string[], b: string[]) => (a.length * 7919) % 101 - (b.length * 7919) % 101);
  const total = jobs.length;
  let n = 0;
  await new Promise<void>(done => {
    let live = 0;
    for (let i = 0; i < +(process.env.JOBS ?? 4); i++) {
      const c = fork(fileURLToPath(import.meta.url), [], { execArgv: ['--import', 'tsx'] }); live++;
      c.on('message', (m: any) => {
        if (m.r) { res.push(...m.r); if (++n % 50 === 0) { console.log(n + '/' + total, res.length, Math.round((Date.now() - t0) / 1000) + 's'); writeFileSync(out, JSON.stringify(res)); } }
        const j = jobs.shift(); if (j) c.send({ moves: j }); else { c.kill(); if (!--live) done(); }
      });
    }
  });
  const seen = new Set<string>(), uniq = res.filter(p => { const k = p.fen.split(' ')[0]; if (seen.has(k)) return false; seen.add(k); return true; });
  writeFileSync(out, JSON.stringify(uniq));
  console.log('ejercicios', uniq.length, Math.round((Date.now() - t0) / 1000) + 's');
}
