import './dom.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
const st = await import('../../src/state/store.ts'), pr = await import('../../src/state/progress.ts'), { nextStage, stageIndex } = await import('../../src/content/path.ts'), { exportText, importText } = await import('../../src/state/backup.ts')
const reset = (o = {}) => st.set(s => { Object.assign(s, st.defaults(), o) })
test('Elo: sube al ganar, más contra rivales fuertes', () => { assert.ok(pr.eloAfter(800, 1100, 1, 0) > pr.eloAfter(800, 600, 1, 0)); assert.ok(pr.eloAfter(800, 600, 0, 0) < 800); assert.equal(pr.eloAfter(100, 3000, 0, 0), 100) })
test('racha: suma, usa la protección y se pierde sin dramas', () => {
  const t = st.dayKey(), d = (n: number) => st.addDays(t, -n)
  reset({ streak: 4, lastDay: d(1), shield: 0 }); assert.equal(pr.streakNow(), 4); pr.active(); assert.equal(st.S.streak, 5); assert.equal(st.S.shield, 1, 'cada cinco días vuelve la protección')
  reset({ streak: 4, lastDay: d(2), shield: 1 }); assert.equal(pr.streakNow(), 4); pr.active(); assert.equal(st.S.streak, 5); assert.equal(st.S.days[d(1)], -1)
  reset({ streak: 4, lastDay: d(3), shield: 1 }); assert.equal(pr.streakNow(), 0); pr.active(); assert.equal(st.S.streak, 1)
})
test('repaso espaciado: se aleja al acertar y vuelve al fallar', () => {
  reset(); pr.srsAdd('400:x'); const g = () => Math.round((st.S.srs[0].due - Date.now()) / 864e5); assert.equal(g(), 1); pr.srsDone('400:x', true); assert.equal(g(), 3); pr.srsDone('400:x', true); assert.equal(g(), 7); pr.srsDone('400:x', false); assert.equal(g(), 1)
  for (let i = 0; i < 6; i++) pr.srsDone('400:x', true); assert.equal(st.S.srs.length, 0, 'aprendido')
})
test('plan: los fallos en partidas mandan sobre los ejercicios', () => { reset({ weak: { fork: 2 }, themes: { pin: [2, 6] } }); assert.equal(pr.weakest()[0].theme, 'fork'); pr.themeResult(['fork'], true, 900); assert.ok(st.S.weak.fork < 2) })
test('camino: empieza según el nivel y avanza al vencer', () => { reset({ level: 0 }); assert.equal(stageIndex(st.S), 0); assert.equal(nextStage(st.S).key, 'l.peon'); st.set(s => { s.beaten.nilo = 1 }); assert.equal(stageIndex(st.S), 1) })
test('copia: exportar y recuperar', async () => {
  reset({ elo: 1234, games: 7 }); const t = await exportText(); reset(); assert.equal(st.S.elo, 800); await importText(t); assert.equal(st.S.elo, 1234)
  await assert.rejects(importText('{"app":"otra"}'), /no es una copia/); await assert.rejects(importText('{rota')); assert.equal(st.S.elo, 1234, 'una copia mala no toca nada')
})
