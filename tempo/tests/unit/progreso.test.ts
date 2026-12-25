import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, dayDiff, weekStart } from '../../src/store/days';
import { bumpStreak, fresh, hydrate, liveStreak, newElo, weakThemes } from '../../src/store/state';
import { STAGES, dayPlan, pathStep, stageFor } from '../../src/train/path';

const st = () => fresh().streak;
test('fechas: suma de días en cambios de mes, año y horario de verano', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01'); assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(dayDiff('2026-03-28', '2026-03-30'), 2); assert.equal(weekStart('2026-12-25'), '2026-12-21'); assert.equal(weekStart('2026-12-27'), '2026-12-21');
});
test('racha: suma, no cuenta dos veces el mismo día y se corta', () => {
  let s = bumpStreak(st(), '2026-01-01');
  s = bumpStreak(s, '2026-01-01'); assert.equal(s.count, 1);
  s = bumpStreak(s, '2026-01-02'); assert.equal(s.count, 2);
  s = bumpStreak({ ...s, shields: 0 }, '2026-01-05'); assert.equal(s.count, 1); assert.equal(s.best, 2);
});
test('racha: la protección salva un día y se gana otra a la semana', () => {
  let s = bumpStreak(st(), '2026-01-01');
  assert.equal(liveStreak(s, '2026-01-03').protectedNow, true);
  s = bumpStreak(s, '2026-01-03'); assert.equal(s.count, 2); assert.equal(s.shields, 0); assert.deepEqual(s.used, ['2026-01-02']);
  assert.equal(liveStreak(s, '2026-01-05').count, 0);
  let w = st(); w.shields = 0; for (let i = 0; i < 7; i++) w = bumpStreak(w, addDays('2026-02-01', i));
  assert.equal(w.count, 7); assert.equal(w.shields, 1);
});
test('Elo: ganar a uno mejor suma más y perder con uno peor resta más', () => {
  assert.ok(newElo(1000, 50, 1300, 1) - 1000 > newElo(1000, 50, 1000, 1) - 1000);
  assert.ok(1000 - newElo(1000, 50, 700, 0) > 1000 - newElo(1000, 50, 1000, 0));
  assert.equal(newElo(1000, 50, 1000, 0.5), 1000); assert.ok(newElo(100, 50, 100, 0) >= 100);
});
test('estado: completa copias antiguas y rechaza las ajenas', () => {
  const h = hydrate({ v: 1, elo: 900, settings: { theme: 'oscuro' } })!;
  assert.equal(h.elo, 900); assert.equal(h.settings.theme, 'oscuro'); assert.equal(h.settings.sound, true); assert.equal(h.streak.shields, 1);
  assert.equal(hydrate({ v: 9 }), null); assert.equal(hydrate('x'), null); assert.equal(hydrate({ v: 1, elo: 'mucho' })!.elo, 600);
});
test('plan: el fallo reciente va primero y el camino avanza', () => {
  const s = fresh(); s.weak = { horquilla: { miss: 3, ok: 0 }, colgada: { miss: 1, ok: 4 } }; s.lastErrors = ['horquilla'];
  assert.deepEqual(weakThemes(s), ['horquilla']); assert.equal(dayPlan(s)[0].to, 'ejercicios-tema-horquilla');
  s.elo = 350; assert.equal(stageFor(s), 0); assert.equal(pathStep(s)!.id, 'leccion-peon');
  for (const x of STAGES[0].steps) s.path[x.id] = '2026-01-01'; assert.equal(stageFor(s), 1);
  s.elo = 2500; s.path = {}; assert.equal(stageFor(s), 7);
});
