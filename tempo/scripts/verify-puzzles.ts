/**
 * Comprueba con Stockfish el 100 % de los ejercicios publicados. Uso: npm run ejercicios:verificar [-- --limpiar]
 * Cada uno se analiza por separado y con memoria limpia, así que el resultado es reproducible.
 * Con --limpiar retira los que fallen; los que quedan son exactamente los que han pasado.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkPuzzle, type Raw } from './lib/check-puzzle';
import { pool, worker } from './lib/pool';
import { SF } from './lib/sf';

if (process.env.HIJO) { const sf = await SF.create(); worker(j => checkPuzzle(sf, j, 450000)); }
else {
  const bank: Raw[] = JSON.parse(readFileSync('src/data/puzzles.json', 'utf8')), daily: Raw[] = JSON.parse(readFileSync('src/data/daily.json', 'utf8')).flat();
  const ids = new Set(bank.map(r => r[0])), all = [...bank, ...daily.filter(r => !ids.has(r[0]))], t0 = Date.now();
  const res = await pool<Raw, string>(fileURLToPath(import.meta.url), all), bad = res.map((r, i) => [r, all[i][0]]).filter(x => x[0] !== '');
  console.log(`ejercicios ${all.length}, correctos ${all.length - bad.length} (${((1 - bad.length / all.length) * 100).toFixed(1)} %), ${Math.round((Date.now() - t0) / 1000)} s`);
  for (const b of bad) console.log('✗', ...b);
  let total = all.length, days = daily.length;
  if (process.argv.includes('--limpiar') && bad.length) {
    const drop = new Set(bad.map(b => b[1])), keep = (x: Raw[]) => x.filter(r => !drop.has(r[0])), rows = (x: Raw[]) => '[\n' + x.map(r => JSON.stringify(r)).join(',\n') + '\n]';
    const bands = (JSON.parse(readFileSync('src/data/daily.json', 'utf8')) as Raw[][]).map(keep);
    writeFileSync('src/data/puzzles.json', rows(keep(bank)) + '\n'); writeFileSync('src/data/daily.json', '[\n' + bands.map(rows).join(',\n') + '\n]\n');
    total -= drop.size; days = bands.flat().length; bad.length = 0;
    console.log(`retirados ${drop.size}, quedan ${total}`);
  }
  mkdirSync('resultados', { recursive: true });
  writeFileSync('resultados/ejercicios.json', JSON.stringify({ fecha: new Date().toISOString().slice(0, 10), total, correctos: total - bad.length, nodosPorJugada: 450000, retosDiarios: days }, null, 2) + '\n');
  process.exit(bad.length ? 1 : 0);
}
