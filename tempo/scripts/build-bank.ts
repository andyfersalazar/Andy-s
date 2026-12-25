/**
 * Convierte candidatos en el banco de la aplicación: los comprueba, ajusta la dificultad,
 * equilibra los temas y separa los retos diarios. Uso: build-bank.ts candidatos.json…
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Position, uciToMove } from '../src/core/chess';
import { themesOf } from '../src/coach/motifs';
import { checkPuzzle, type Raw } from './lib/check-puzzle';
import { pool, worker } from './lib/pool';
import { SF } from './lib/sf';

if (process.env.HIJO) { const sf = await SF.create(); worker(j => checkPuzzle(sf, j, 300000)); }
else {
  const seen = new Set<string>(), all: Raw[] = [];
  for (const f of process.argv.slice(2)) for (const x of JSON.parse(readFileSync(f, 'utf8'))) {
    const k = x.fen.split(' ')[0]; if (seen.has(k)) continue; seen.add(k);
    const n = x.moves.length / 2, p = new Position(x.fen);
    p.make(uciToMove(p, x.moves[0]));
    const q = p.clone(), line = x.moves.slice(1).map((u: string) => { const m = uciToMove(q, u); q.make(m); return m; });
    all.push([x.fen, x.moves.join(' '), Math.max(300, Math.min(x.elo, 1100 + 400 * n, 2600)), themesOf(p, line).join(',')]);
  }
  const easy = (r: Raw) => r[3] === 'colgada' && r[1].split(' ').length === 2;
  let n = 0;
  const cand = all.filter(r => !easy(r) || ++n <= 170), t0 = Date.now();
  const res = await pool<Raw, string>(fileURLToPath(import.meta.url), cand);
  const good = cand.filter((_, i) => res[i] === ''), why: Record<string, number> = {};
  res.forEach(r => { if (r) { const k = String(r).replace(/[-\d()/]+|\b[a-h]\d?[a-h]?\d?[qrbn]?\b/g, '').trim(); why[k] = (why[k] ?? 0) + 1; } });
  // Retos diarios: tres niveles, 100 días cada uno como máximo, sin capturas evidentes en los altos.
  const h = (s: string) => { let x = 7; for (const c of s) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; };
  const mix = [...good].sort((a, b) => h(a[0]) - h(b[0])), band = (lo: number, hi: number) => mix.filter(r => r[2] >= lo && r[2] < hi && !easy(r)).slice(0, 100);
  const daily = [band(300, 750), band(750, 1300), band(1300, 4000)], used = new Set(daily.flat().map(r => r[0]));
  const bank = good.sort((a, b) => a[2] - b[2]);
  writeFileSync('src/data/puzzles.json', '[\n' + bank.map(r => JSON.stringify(r)).join(',\n') + '\n]\n');
  writeFileSync('src/data/daily.json', '[\n' + daily.map(b => '[\n' + b.map(r => JSON.stringify(r)).join(',\n') + '\n]').join(',\n') + '\n]\n');
  const themes: Record<string, number> = {}; for (const r of bank) for (const t of r[3].split(',')) themes[t] = (themes[t] ?? 0) + 1;
  console.log('candidatos', cand.length, 'válidos', good.length, 'retos', daily.map(d => d.length), used.size, Math.round((Date.now() - t0) / 1000) + 's');
  console.log('descartes', why); console.log('temas', themes);
}
