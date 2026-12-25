/** Comprueba con el motor lecciones, aperturas, finales y partidas maestras. */
import { Position, moveToUci, parseSan, toSan, uciToMove } from '../src/core/chess';
import { winP } from '../src/rivals/features';
import { LESSONS } from '../src/data/lessons';
import { OPENINGS, lineOf } from '../src/data/openings';
import { ENDGAMES } from '../src/data/endgames';
import { MASTERS } from '../src/data/masters';
import { SF } from './lib/sf';

/** Partes: lecciones, aperturas, finales, maestras. Sin argumentos, todas. */
const only = process.argv.slice(2), want = (x: string) => !only.length || only.includes(x);
const sf = await SF.create();
let bad = 0, n = 0;
const fail = (m: string) => { bad++; console.log('✗', m); };
if (want('lecciones')) for (const l of LESSONS) for (const [i, s] of l.steps.entries()) {
  const p = new Position(s.fen), id = `${l.id}#${i + 1}`;
  if (s.t !== 'm') continue;
  n++;
  const kings = p.kings[0] >= 0 && p.kings[1] >= 0, ok = s.ok.split(' ');
  for (const u of ok) if (!uciToMove(p, u)) fail(`${id}: ilegal ${u}`);
  if (!kings) continue;
  if (p.inCheck((p.turn ^ 1) as 0 | 1)) { fail(`${id}: posición imposible`); continue; }
  const L = await sf.go({ fen: s.fen, nodes: 250000, multipv: 60 }), best = L[0].score, score = new Map(L.map(x => [x.pv[0], x.score]));
  const san = (u: string) => toSan(p, uciToMove(p, u), 'en');
  for (const u of ok) if (score.has(u) && winP(best) - winP(score.get(u)!) > 0.07) fail(`${id}: ${san(u)} no es buena (${score.get(u)} frente a ${best} ${san(L[0].pv[0])})`);
  if (!s.soft) { const also = L.filter(x => !ok.includes(x.pv[0]) && (best > 29000 ? x.score > 29000 && x.score >= best - 4 : winP(best) - winP(x.score) <= 0.03)).map(x => san(x.pv[0]) + ' ' + x.score); if (also.length) fail(`${id}: también valen ${also.slice(0, 9).join(', ')} (mejor ${best})`); }
}
console.log('lecciones: jugadas comprobadas', n, 'problemas', bad);

// Aperturas: todas legales y ninguna jugada propia pierde más de medio peón largo.
let k = 0;
if (want('aperturas')) for (const o of OPENINGS) {
  const p = new Position();
  for (const [i, b] of lineOf(o).entries()) {
    const m = parseSan(p, b.san);
    if (!m) { fail(`apertura ${o.id}: ilegal ${b.san} (${i + 1})`); break; }
    if ((i & 1) === o.side) {
      k++;
      if (!b.note) fail(`apertura ${o.id}: falta comentario en ${b.san}`);
      const L = (await sf.go({ fen: p.fen(), nodes: 120000 }))[0], q = p.clone(); q.make(m);
      const after = -(await sf.go({ fen: q.fen(), nodes: 120000 }))[0].score;
      if (L.score - after > 70 && moveToUci(m) !== L.pv[0]) fail(`apertura ${o.id}: ${b.san} pierde ${L.score - after} (mejor ${toSan(p, uciToMove(p, L.pv[0]), 'en')})`);
    }
    p.make(m);
  }
}
console.log('aperturas:', OPENINGS.length, 'jugadas comprobadas', k, 'problemas', bad);

if (want('finales')) for (const e of ENDGAMES) {
  const p = new Position(e.fen);
  if (p.inCheck((p.turn ^ 1) as 0 | 1)) fail(`final ${e.id}: imposible`);
  const L = (await sf.go({ fen: e.fen, nodes: 3000000 }))[0], mine = p.turn === e.me ? L.score : -L.score;
  if (e.rule === 'tablas' ? Math.abs(mine) > 60 : mine < 450) fail(`final ${e.id}: ${mine}`);
  console.log('  final', e.id, mine, toSan(p, uciToMove(p, L.pv[0]), 'en'));
}

if (want('maestras')) for (const g of MASTERS) {
  const p = new Position(), l = g.moves.split(' ');
  for (const [i, x] of l.entries()) { const m = parseSan(p, x); if (!m) { fail(`${g.id}: ilegal ${x} (${i + 1})`); break; } p.make(m); if (i + 1 >= g.from && i % 2 === g.side && !g.notes[i + 1]) fail(`${g.id}: falta nota ${i + 1} ${x}`); }
  if (p.outcome()?.kind !== 'mate') fail(`${g.id}: no acaba en mate`);
}
console.log('partidas maestras:', MASTERS.length, 'problemas', bad);
sf.quit(); process.exit(bad ? 1 : 0);
