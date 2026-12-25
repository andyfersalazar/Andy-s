/** Comprueba con el motor lecciones, aperturas, finales y partidas maestras. */
import { Position, START_FEN, moveToUci, parseSan, toSan, uciToMove } from '../src/core/chess';
import { winP } from '../src/rivals/features';
import { LESSONS } from '../src/data/lessons';
import { SF } from './lib/sf';

const sf = await SF.create();
let bad = 0, n = 0;
const fail = (m: string) => { bad++; console.log('✗', m); };
for (const l of LESSONS) for (const [i, s] of l.steps.entries()) {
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
void START_FEN; void moveToUci; void parseSan;
sf.quit(); process.exit(bad ? 1 : 0);
