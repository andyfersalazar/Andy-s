/**
 * Crea el banco de ejercicios a partir de la base abierta de Lichess (CC0, https://database.lichess.org/#puzzles).
 * Filtra por calidad, reparte por nivel y tema, comprueba cada uno con Stockfish y separa los retos diarios.
 * Uso: zstd -d lichess_db_puzzle.csv.zst && npm run ejercicios:importar -- lichess_db_puzzle.csv [por franja de 100 puntos = 140] [desde] [hasta]
 * Con desde y hasta solo se rehace esa parte del banco.
 * Una descarga a medias también vale: la base va ordenada por un código aleatorio.
 */
import { createReadStream, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import type { Theme } from '../src/coach/motifs';
import { Position, uciToMove } from '../src/core/chess';
import { themesOf } from '../src/coach/motifs';
import { checkPuzzle, type Raw } from './lib/check-puzzle';
import { pool, worker } from './lib/pool';
import { SF } from './lib/sf';

/** De lo más concreto a lo más general: el primero es el tema principal del ejercicio. */
const MAP: [Theme, RegExp][] = [
  ['mate1', /\bmateIn1\b/], ['mate2', /\bmateIn2\b/], ['mate3', /\bmateIn3\b/], ['pasillo', /\bbackRankMate\b/], ['horquilla', /\bfork\b/], ['enfilada', /\bskewer\b/],
  ['descubierta', /\b(discovered(Attack|Check)|doubleCheck)\b/], ['clavada', /\bpin\b/], ['atrapada', /\btrappedPiece\b/], ['defensor', /\bcapturingDefender\b/], 
  ['promocion', /\bpromotion\b/], ['colgada', /\bhangingPiece\b/], ['defensa', /\bdefensiveMove\b/], ['sacrificio', /\bsacrifice\b/],
  ['ataque', /\b(kingsideAttack|queensideAttack|exposedKing|attackingF2F7)\b/], ['final', /\b(pawn|rook|bishop|knight|queen|queenRook)Endgame\b/],
];
/** Un mate se practica como mate: se le quitan los temas que solo aparecen de pasada, para que «Horquilla» enseñe horquillas. */
const clean = (t: Theme[]): Theme[] => (t.some(x => /^mate/.test(x)) ? t.filter(x => /^(mate\d|pasillo|sacrificio|ataque)$/.test(x)) : t);
/** Lichess no etiqueta el ataque doble: lo añade el reconocedor de la aplicación. */
function retag(r: Raw): void {
  if (/mate/.test(r[3])) return;
  const us = r[1].split(' '), p = new Position(r[0]); p.make(uciToMove(p, us[0]));
  const q = p.clone(), own = themesOf(p, us.slice(1).map(u => { const m = uciToMove(q, u); q.make(m); return m; })), t = r[3].split(',');
  if (own.includes('doble') && !t.includes('doble')) { const i = t.findIndex(x => ['promocion', 'colgada', 'defensa', 'sacrificio', 'ataque', 'final'].includes(x)); t.splice(i < 0 ? t.length : i, 0, 'doble'); r[3] = t.join(','); }
}
const LO = 400, HI = 2600, STEP = 100;

if (process.env.HIJO) { const sf = await SF.create(); worker(j => checkPuzzle(sf, j, 200000, true)); }
else {
  const [file, per = '140', a0 = LO, b0 = HI] = process.argv.slice(2), want = +per, from = +a0, until = +b0, t0 = Date.now();
  type C = { r: Raw; q: number };
  const cells = new Map<string, C[]>(), seen = new Set<string>(); let read = 0, kept = 0;
  const rl = createInterface({ input: createReadStream(file) });
  for await (const l of rl) {
    const [id, fen, line, rating, dev, pop, plays, tags] = l.split(','); if (id === 'PuzzleId' || !tags) continue; read++;
    const elo = +rating, n = line.split(' ').length;
    // Los más fáciles se valoran menos y se miden peor porque casi nadie los falla: ahí se pide algo menos.
    const easy = elo < 600;
    if (+pop < (easy ? 80 : 90) || +plays < (easy ? 200 : 800) || +dev > (easy ? 100 : 85) || elo < from || elo >= until || n > 8 || /equality|mateIn[45]|veryLong/.test(tags)) continue;
    const th = clean(MAP.filter(([, re]) => re.test(tags)).map(([t]) => t)); if (!th.length) continue;
    const key = fen.split(' ')[0]; if (seen.has(key)) continue; seen.add(key); kept++;
    const c: C = { r: [fen, line, elo, th.join(',')], q: +pop * 10 + Math.min(200, Math.log2(+plays) * 12) };
    for (const t of th) {
      const k = `${Math.floor((elo - LO) / STEP)} ${t}`, a = cells.get(k) ?? []; a.push(c);
      if (a.length > 400) { a.sort((x, y) => y.q - x.q); a.length = 60; }
      cells.set(k, a);
    }
  }
  // En cada franja se elige siempre el tema que menos tiene.
  const cand: Raw[] = [];
  // Por debajo de 600, el doble: ahí están los principiantes.
  const share = (b: number) => (LO + b * STEP < 600 ? 2 * want : want);
  for (let b = 0; b < (HI - LO) / STEP; b++) {
    const lists = MAP.map(([t]) => (cells.get(`${b} ${t}`) ?? []).sort((x, y) => y.q - x.q)), count = new Map<string, number>(), used = new Set<string>();
    while (used.size < share(b) * 1.3) {
      const o = MAP.map(([t], i) => ({ t, i, n: count.get(t) ?? 0 })).filter(x => lists[x.i].length).sort((x, y) => x.n - y.n)[0]; if (!o) break;
      const c = lists[o.i].shift()!; if (used.has(c.r[0])) continue; used.add(c.r[0]); cand.push(c.r);
      for (const t of c.r[3].split(',')) count.set(t, (count.get(t) ?? 0) + 1);
    }
  }
  const low = new Map<string, number>(); for (const r of cand) if (r[2] < 700) for (const t of r[3].split(',')) low.set(t, (low.get(t) ?? 0) + 1);
  console.log('por debajo de 700:', Object.fromEntries(low));
  console.log(`leídos ${read}, de calidad ${kept}, candidatos ${cand.length}, ${Math.round((Date.now() - t0) / 1000)} s`);
  const res = await pool<Raw, string>(fileURLToPath(import.meta.url), cand), good = cand.filter((_, i) => res[i] === ''), why: Record<string, number> = {};
  res.forEach(r => { if (r) { const k = String(r).replace(/[-\d()/]+|\b[a-h]\d?[a-h]?\d?[qrbn]?\b/g, '').trim(); why[k] = (why[k] ?? 0) + 1; } });
  const bank: Raw[] = (JSON.parse(readFileSync('src/data/puzzles.json', 'utf8')) as Raw[]).filter(r => r[2] < from || r[2] >= until), fresh: Raw[] = [];
  for (let b = 0; b < (HI - LO) / STEP; b++) fresh.push(...good.filter(r => Math.floor((r[2] - LO) / STEP) === b).slice(0, share(b)));
  fresh.forEach(retag); bank.push(...fresh); bank.sort((x, y) => x[2] - y[2]);
  // Retos diarios: tres niveles, 100 días cada uno; ni mates en una ni capturas evidentes.
  const h = (s: string) => { let x = 7; for (const c of s) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; }, mix = [...bank].sort((x, y) => h(x[0]) - h(y[0]));
  const band = (lo: number, hi: number) => mix.filter(r => r[2] >= lo && r[2] < hi && r[1].split(' ').length >= 4).slice(0, 100), daily = [band(500, 1000), band(1000, 1500), band(1500, 2200)];
  if (bank.length < 1500 || daily.some(d => d.length < 100)) { console.log('Resultado insuficiente: no se escribe nada.', bank.length, daily.map(d => d.length)); process.exit(1); }
  writeFileSync('src/data/puzzles.json', '[\n' + bank.map(r => JSON.stringify(r)).join(',\n') + '\n]\n');
  writeFileSync('src/data/daily.json', '[\n' + daily.map(b => '[\n' + b.map(r => JSON.stringify(r)).join(',\n') + '\n]').join(',\n') + '\n]\n');
  const themes: Record<string, number> = {}; for (const r of bank) for (const t of r[3].split(',')) themes[t] = (themes[t] ?? 0) + 1;
  console.log(`válidos ${good.length}, banco ${bank.length}, retos ${daily.map(d => d.length)}, ${Math.round((Date.now() - t0) / 1000)} s`);
  console.log('descartes', why); console.log('temas', themes);
}
