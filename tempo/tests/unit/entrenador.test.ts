import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Position, moveToUci, parseSan, uciToMove } from '../../src/core/chess';
import { advise, findCause, judge, whyBad, whyGood, type Judgement } from '../../src/coach/advise';
import { moveWords } from '../../src/coach/words';
import { Searcher } from '../../src/engine/search';
import { RIVALS, rivalById } from '../../src/rivals/rivals';
import { plainGift, think } from '../../src/rivals/mind';
import { accuracyOf, pickMoments, tell } from '../../src/game/review';

const s = new Searcher(), START = new Position().fen();
const seq = (t: string) => { const p = new Position(); return t.split(' ').map(x => { const m = parseSan(p, x); p.make(m); return m; }); };
test('palabras: describe capturas, enroques, coronaciones y jaques', () => {
  const w = (f: string, u: string) => { const p = new Position(f); return moveWords(p, uciToMove(p, u)); };
  assert.equal(w('r1bqkbnr/pppp1Qpp/2n5/4p3/4P3/8/PPPP1PPP/RNB1KBNR b KQkq - 0 1', 'e8f7'), 'rey toma en f7');
  assert.equal(w('4k3/8/8/8/8/8/8/4K2R w K - 0 1', 'e1g1'), 'enroque corto'); assert.match(w('8/P7/8/8/8/7k/8/K7 w - - 0 1', 'a7a8q'), /corona/); assert.match(w('4k3/8/8/8/8/8/8/K6R w - - 0 1', 'h1h8'), /jaque$/);
});
test('entrenador: ve el mate del pastor y lo detiene', () => {
  const a = advise(s, START, seq('e4 e5 Qh5 Nc6 Bc4'))!;
  assert.equal(a.threat?.mate, true); assert.match(a.intent, /mate/); assert.ok(['g7g6', 'd8e7', 'd8f6'].includes(moveToUci(a.best.move)), moveToUci(a.best.move)); assert.ok(a.hints.length >= 3);
});
test('entrenador: recomienda la captura gratis y explica por qué', () => {
  const a = advise(s, START, seq('e4 e5 Nf3 Nc6 Bc4 Qg5'))!;
  assert.equal(moveToUci(a.best.move), 'f3g5'); assert.match(a.why, /dama/);
});
test('entrenador: reconoce una defensa y habla bien al salvar una pieza', () => {
  assert.match(advise(s, START, seq('e4 e5 Qh5 Nc6'))!.intent, /Defiende su peón de e5, que estabas atacando/);
  const a = advise(s, START, seq('e4 e5 Qh5 Nf6'))!; assert.equal(moveToUci(a.best.move), 'h5e5'); assert.match(a.why, /pones a salvo tu dama/); assert.doesNotMatch(a.why, /tu de/);
});
test('entrenador: no inventa defensores ni confunde un cambio con un regalo', () => {
  const b = advise(s, START, seq('e4 e5 Bc4 Be7 d4 Nf6'))!, w = whyGood(new Position('rnbqk2r/ppppbppp/5n2/4p3/2BPP3/8/PPP2PPP/RNBQK1NR w KQkq - 1 4'), b.scored.find(l => moveToUci(l.move) === 'd4e5') ?? b.best, null);
  assert.doesNotMatch(w, /defensor/); assert.match(advise(s, START, seq('e4 e5 Bc4 Be7'))!.why + whyGood(new Position('rnbqk1nr/ppppbppp/8/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR w KQkq - 2 3'), { move: uciToMove(new Position('rnbqk1nr/ppppbppp/8/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR w KQkq - 2 3'), 'd1h5'), score: 40, pv: [] }, null), /Amenaza mate con dama toma en f7/);
  const p = new Position('3qk3/8/8/8/8/8/8/3QK2R w K - 0 1'), m = uciToMove(p, 'd1d8'), q = p.clone(); q.make(m);
  assert.match(whyBad(p, m, [uciToMove(q, 'e8d8')], 300, { move: uciToMove(p, 'h1h8'), score: 900, pv: [] }).text, /Solo cambia las damas/);
});
test('causa: no culpa a un error que ya se había compensado', () => {
  const j = (ply: number, before: number, after: number, lossW: number) => ({ ply, before, after, lossW }) as Judgement;
  assert.equal(findCause([j(8, 600, 150, 0.27), j(18, 300, -90, 0.35), j(20, -90, -250, 0.14)], 24, -300)?.ply, 18);
  assert.equal(findCause([j(8, 600, 150, 0.27), j(10, 150, 120, 0.02)], 12, -200), null);
});
test('juicio: dejar la dama es grave, desarrollarse no', () => {
  const m = seq('e4 e5'), p = new Position(); m.forEach(x => p.make(x));
  const bad = judge(s, START, m, parseSan(p, 'Qg4')), good = judge(s, START, m, parseSan(p, 'Nf3'));
  assert.ok(['mejor', 'buena'].includes(good.verdict)); assert.ok(bad.lossW > good.lossW);
  const q = seq('e4 e5 Nf3 Nc6'), r = new Position(); q.forEach(x => r.make(x));
  const w = judge(s, START, q, parseSan(r, 'Nxe5')); assert.ok(['error', 'grave'].includes(w.verdict)); assert.ok(w.text.length > 10); assert.equal(w.theme, 'colgada');
});
test('causa: señala la jugada que originó el problema', () => {
  const j = (ply: number, lossW: number, after: number) => ({ ply, lossW, after }) as Judgement;
  assert.equal(findCause([j(4, 0.3, -300), j(8, 0.12, -350)], 12, -400)?.ply, 4); assert.equal(findCause([j(4, 0.3, -300)], 12, 50), null); assert.equal(findCause([], 12, -400), null);
});
test('rivales: el más débil no regala piezas a la vista', () => {
  const nico = rivalById('nico'); let gifts = 0, n = 0;
  for (let g = 0; g < 3; g++) { const p = new Position(), ms: number[] = []; while (ms.length < 50 && !p.outcome()) { const t = think({ start: START, moves: ms, rival: nico, mind: nico.mind, seed: 91 * g + ms.length, evals: [], msLimit: 500 }, s); if (t.resign) break; if (plainGift(p, t.move) >= 1.8 && Math.min(...p.moves().map(m => plainGift(p, m))) < 1) gifts++; n++; p.make(t.move); ms.push(t.move); } }
  assert.ok(n > 60); assert.ok(gifts / n < 0.03, `${gifts}/${n}`);
});
test('rivales: fichas completas y en orden', () => {
  assert.equal(RIVALS.length, 10); for (let i = 1; i < 10; i++) { assert.ok(RIVALS[i].elo > RIVALS[i - 1].elo); assert.ok(RIVALS[i].mind > RIVALS[i - 1].mind); }
  for (const r of RIVALS) assert.ok(r.about && r.weakText && r.tip && r.says.start.length && r.says.win.length && r.says.lose.length, r.id);
});
test('revisión: elige como mucho cinco momentos y cuenta la historia', () => {
  const ms = seq('e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5 Qg5 Nxf7 Qxg2 Rf1 Qxe4+ Be2 Nf3#');
  const js = Array.from({ length: 7 }, (_, i) => ({ ply: i * 2, move: ms[i * 2], best: ms[i * 2], bestPv: [], reply: [], verdict: 'grave', lossW: 0.1 + i / 20, loss: 200, before: 50, after: -300, text: 'Deja una pieza.', theme: i % 2 ? 'colgada' : 'horquilla', squares: [] }) as Judgement);
  const ev = Array.from({ length: 15 }, (_, i) => -i * 60); assert.equal(pickMoments(js, ev, START, ms).filter(m => !m.good).length, 5);
  const t = tell({ start: START, moves: ms, color: 0, rivalName: 'Nico', result: 0, why: 'por jaque mate', opening: 'Apertura Italiana' }, js, ev, 'colgada', 3);
  assert.match(t[0], /blancas una Apertura Italiana/); assert.ok(t.some(x => /Perdiste por jaque mate en la jugada 7/.test(x))); assert.ok(t.some(x => /3 veces/.test(x)));
  assert.equal(accuracyOf([]), 0); assert.ok(accuracyOf(js) < 80);
});
test('revisión: avisa a quien se rinde con ventaja', () => {
  const g = { start: START, moves: [] as number[], color: 0 as const, rivalName: 'Nico', result: 0 as const, why: 'por rendición' };
  const p = new Position(START); for (const u of ['e2e4', 'e7e5']) { const m = uciToMove(p, u); g.moves.push(m); p.make(m); }
  assert.match(tell(g as any, [], [20, 30, 900], null, 0).join(' '), /al rendirte ibas ganando/); assert.match(tell(g as any, [], [20, 30, 10], null, 0).join(' '), /seguía igualada/);
  assert.doesNotMatch(tell(g as any, [], [20, 30, -900], null, 0).join(' '), /rendirte/);
});
