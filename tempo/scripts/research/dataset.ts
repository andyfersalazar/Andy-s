/** Calcula los rasgos de una muestra de posiciones del corpus. Uso: dataset.ts corpus.json salida.json parte partes porNivel */
import { readFileSync, writeFileSync } from 'node:fs';
import { Position, moveToUci, uciToMove } from '../../src/core/chess';
import { Searcher } from '../../src/engine/search';
import { features, ladder } from '../../src/rivals/features';
const [, , inp, out, part, parts, per] = process.argv;
const games = JSON.parse(readFileSync(inp, 'utf8'));
const rows: any[] = [], count: Record<number, number> = {};
let k = 0;
for (const g of games) {
  for (const [ply, pol] of g.pol) {
    count[g.elo] = (count[g.elo] ?? 0) + 1;
    if (count[g.elo] > +per || k++ % +parts !== +part) continue;
    const p = new Position();
    let prev = 0;
    for (let i = 0; i < ply; i++) { const m = uciToMove(p, g.moves[i]); if ((ply - i) === 2) prev = m; p.make(m); }
    const s = new Searcher(p), l = ladder(s, 5);
    if (l.moves.length < 2) continue;
    const x = features(p, l.moves, l.scores, prev);
    rows.push({ elo: g.elo, fen: p.fen(), y: l.moves.map(m => pol[moveToUci(m)] ?? 0), x: x.map(r => [...r].map(v => +v.toFixed(3))), s: l.scores });
  }
}
writeFileSync(out, JSON.stringify(rows)); console.log(part, rows.length);
