import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Position, START_FEN, parseSan, parseSq, uciToMove } from '../../src/core/chess';
import { decode, encode, merge, newId } from '../../src/game/friend';
import { check, fromFen, toFen } from '../../src/train/position-check';
import { CATALOG, search, stem } from '../../src/train/catalog';
import { STAGES } from '../../src/train/path';
import { LESSONS } from '../../src/data/lessons';
import { OPENINGS } from '../../src/data/openings';
import { ENDGAMES } from '../../src/data/endgames';
import { MASTERS } from '../../src/data/masters';
import { RIVALS } from '../../src/rivals/rivals';
import { whyLine } from '../../src/coach/advise';
import bank from '../../src/data/puzzles.json';

const play = (s: string) => { const p = new Position(), ms = s.split(' ').map(x => { const m = parseSan(p, x); assert.ok(m, x); p.make(m); return m; }); return ms; };
test('buscador: ignora tildes, mayúsculas y plurales, y perdona una errata', () => {
  const first = (q: string) => search(q)[0]?.id;
  assert.equal(first('CLAVADAS'), 'tema-clavada'); assert.equal(first('clavadá'), 'tema-clavada'); assert.ok(search('peones').some(e => e.id === 'leccion-peon')); assert.ok(search('peón').some(e => e.id === 'final-peon'));
  assert.equal(first('italianas'), 'apertura-italiana'); assert.ok(search('siciliana dragon').some(e => e.id === 'apertura-siciliana')); assert.equal(first('horqiulla'), 'tema-horquilla'); assert.ok(search('Torres').length > 1); assert.deepEqual(search('zzzz'), []); assert.deepEqual(search('  '), []);
  for (const [a, b] of [['final', 'finales'], ['mate', 'mates'], ['jaque', 'jaques'], ['peon', 'peones'], ['torre', 'torres'], ['alfil', 'alfiles']]) assert.equal(stem(a), stem(b));
});
test('catálogo y camino: todos los destinos existen', () => {
  const ids = new Set(CATALOG.map(e => e.id)); assert.equal(ids.size, CATALOG.length);
  for (const s of STAGES.flatMap(x => x.steps)) assert.ok(ids.has(s.id), s.id);
  assert.equal(STAGES.length, 8); for (const s of STAGES) assert.equal(s.steps.at(-1)!.kind, 'rival');
  assert.equal(RIVALS.length, 10); assert.ok(LESSONS.length >= 20 && OPENINGS.length >= 10 && ENDGAMES.length >= 8 && MASTERS.length >= 6);
});
test('ejercicios: hay al menos cinco de cada tema que propone el camino', () => {
  for (const s of STAGES.flatMap(x => x.steps).filter(x => x.kind === 'tema')) { const t = s.id.slice(5), n = (bank as unknown as [string, string, number, string][]).filter(r => r[3].split(',').includes(t)).length; assert.ok(n >= 5, `${t}: ${n}`); }
});
test('partida por mensaje: ida y vuelta, enlace entero y códigos dañados', () => {
  const ms = play('e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O'), id = newId(), c = encode(id, ms);
  assert.match(c, /^t1[0-9a-z]+$/); assert.deepEqual(decode(c), { id, moves: ms }); assert.deepEqual(decode(`Mi jugada: enroque corto. https://x.io/tempo/#amigo-${c}`)!.moves, ms);
  assert.equal(decode(c.slice(0, -1)), null); assert.equal(decode(c.replace(/.$/, x => (x === 'a' ? 'b' : 'a'))), null); assert.equal(decode('hola'), null); assert.deepEqual(decode(encode(id, []))!.moves, []);
  assert.equal(merge(ms.slice(0, 4), ms), 'nuevo'); assert.equal(merge(ms, ms), 'igual'); assert.equal(merge(ms, ms.slice(0, 2)), 'antiguo'); assert.equal(merge(ms, [ms[1]]), 'distinto');
});
test('editor: avisa de posiciones imposibles', () => {
  const c = (f: string) => { const x = fromFen(f)!; return check(x.board, x.turn); };
  assert.ok(c(START_FEN).ok); assert.equal(toFen(fromFen(START_FEN)!.board, 0), START_FEN);
  assert.match(c('8/8/8/8/8/8/8/4K3 w - -').errors[0], /Falta el rey/); assert.match(c('4kK2/8/8/8/8/8/8/8 w - -').errors[0], /vecinas/);
  assert.match(c('4k3/8/8/8/8/8/8/P3K3 w - -').errors[0], /coronado/); assert.match(c('4k3/8/8/8/8/8/8/4RK2 w - -').errors[0], /ya está en jaque/);
  assert.match(c('4k3/8/8/8/8/8/PPPPPPPP/QQ2K3 w - -').errors[0], /demasiadas piezas/); assert.match(c('7k/5Q2/6K1/8/8/8/8/8 b - -').warnings[0], /ahogadas/);
  assert.match(c('4k3/8/8/8/8/8/8/4K3 w - -').warnings[0], /tablas/); assert.equal(fromFen('nada'), null); assert.equal(fromFen('9/8/8/8/8/8/8/8 w'), null);
});
test('banco: formato correcto y jugadas legales en todos los ejercicios', () => {
  const seen = new Set<string>();
  for (const [fen, line, elo] of bank as unknown as [string, string, number, string][]) { const p = new Position(fen), ms = line.split(' '); assert.equal(ms.length % 2, 0); for (const u of ms) { const m = uciToMove(p, u); assert.ok(m, fen + ' ' + u); p.make(m); } assert.ok(elo >= 300 && elo <= 2600); assert.ok(!seen.has(fen)); seen.add(fen); }
});
void parseSq;
test('ejercicios: los de mate no se cuelan en otros temas y todos se explican', () => {
  for (const [fen, line, , th] of bank as unknown as [string, string, number, string][]) {
    const t = th.split(','), mate = t.some(x => x.startsWith('mate')); if (mate) assert.ok(t.every(x => /^(mate\d|pasillo|sacrificio|ataque)$/.test(x)), th);
    const p = new Position(fen), us = line.split(' '); p.make(uciToMove(p, us[0])); const q = p.clone(), ms = us.slice(1).map(u => { const m = uciToMove(q, u); q.make(m); return m; });
    const w = whyLine(p, ms, mate); assert.ok(w.length > 10 && !/undefined|null|NaN|\s\s|\bde el\b/.test(w), `${fen}: ${w}`);
  }
});
