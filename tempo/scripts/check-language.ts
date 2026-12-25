/** Recorre posiciones de partidas reales y busca frases del entrenador mal formadas. Uso: check-language.ts partidas.json [n] [semilla] */
import { readFileSync } from 'node:fs';
import { Position, uciToMove, type Move } from '../src/core/chess';
import { advise, judge } from '../src/coach/advise';
import { Searcher } from '../src/engine/search';

const [file, n = '60', seed = '1'] = process.argv.slice(2), games = JSON.parse(readFileSync(file, 'utf8')) as any[], s = new Searcher(), START = new Position().fen();
let x = +seed * 7919; const rnd = () => ((x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const BAD = /undefined|null|NaN|\s\s|\b(tu|su|el|la|un|una) (de|en|con|y|que|a)\b|\b(tu|su|el|la) (tu|su|el|la)\b|\bde el\b|\ba el\b|\bla (peón|caballo|alfil|rey)\b|\bel (dama|torre)\b|\.\.|,\.|\s[.,;:]|^[a-záéíóú¡]/;
const seen = new Map<string, string>(), shapes = new Map<string, number>(); let checked = 0;
const look = (t: string, where: string) => { checked++; if (BAD.test(t)) seen.set(t, where); const k = t.replace(/[a-h][1-8]/g, '·').replace(/(caballo|alfil|torre|dama|peón|rey)/g, 'P'); shapes.set(k, (shapes.get(k) ?? 0) + 1); };
for (let i = 0; i < +n; i++) {
  const g = games[Math.floor(rnd() * games.length)], list: string[] = Array.isArray(g) ? g : g.moves, p = new Position(), ms: Move[] = [], cut = 2 + Math.floor(rnd() * Math.max(1, list.length - 3));
  for (const u of list.slice(0, cut)) { const m = uciToMove(p, u); if (!m || !p.make(m)) break; ms.push(m); }
  if (!p.hasMoves()) continue;
  const a = advise(s, START, ms); if (!a) continue; const at = p.fen();
  [a.intent, a.why, a.plan, a.tempting?.text ?? 'X', ...a.hints.map(h => h.text)].forEach(t => look(t, at));
  const all = p.moves(), m = all[Math.floor(rnd() * all.length)], j = judge(s, START, ms, m); if (j?.text) look(j.text, at + ' ' + 'jugada');
}
console.log('frases', checked, 'formas', shapes.size, 'sospechosas', seen.size);
for (const [t, w] of [...seen].slice(0, 30)) console.log('-', t, '|', w);
if (process.env.FORMAS) for (const [k, v] of [...shapes].sort((a, b) => b[1] - a[1]).slice(0, +process.env.FORMAS)) console.log(v, k);
process.exit(seen.size ? 1 : 0);
