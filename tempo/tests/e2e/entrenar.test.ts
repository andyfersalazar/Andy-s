/** Bienvenida, reto diario, camino, buscador, lecciones, aperturas, finales, maestras y editor. */
import { test } from 'node:test';
import { assert, choose, hop, open, setup, st, tap } from './lib';
import { LESSONS } from '../../src/data/lessons';
import { Position, moveToUci, parseSan, uciToMove } from '../../src/core/chess';
import { OPENINGS, lineOf } from '../../src/data/openings';
import { MASTERS } from '../../src/data/masters';
import daily from '../../src/data/daily.json';
import { dayKey, dayNumber } from '../../src/store/days';
setup();
const line = (t: string[]) => { const p = new Position(); return t.map(x => { const m = parseSan(p, x); p.make(m); return moveToUci(m); }); };

test('bienvenida: elegir nivel abre la portada con el reto', async () => {
  const { page, done } = await open({ state: { intro: false } });
  await page.click('text=Juego de vez en cuando'); await page.waitForSelector('text=Resolver el reto'); const s = await st(page); assert.equal(s.elo, 950); assert.equal(s.intro, true); await done();
});
test('reto diario: resolverlo cuenta para la racha y ofrece el siguiente paso', async () => {
  const { page, done } = await open({ state: { elo: 600, pElo: 600 } }); await page.click('text=Resolver el reto');
  const b = (daily as any)[0], r = b[dayNumber(dayKey()) % b.length], ms = r[1].split(' '); await page.waitForSelector('text=/Juegan/'); await page.waitForTimeout(500);
  for (let i = 1; i < ms.length; i += 2) { await tap(page, ms[i]); await page.waitForTimeout(650); }
  await page.waitForSelector('text=/Bien visto/'); await page.click('text=Volver a hoy'); await page.waitForSelector('text=Resuelto'); await page.waitForSelector('.btn:has-text("Seguir:")');
  const s = await st(page); assert.equal(s.daily.ok, true); assert.equal(s.streak.count, 1); await done();
});
test('ejercicio fallado: explica, deja reintentar y vuelve en el repaso', async () => {
  const { page, done } = await open({ state: { elo: 600, pElo: 600 }, hash: 'ejercicios-mezcla' }); await page.waitForSelector('text=/Juegan/'); await page.waitForTimeout(500);
  await page.click('text=Ver la solución'); await page.waitForSelector('text=La solución'); const s = await st(page); assert.equal(Object.keys(s.srs).length, 1); await done();
});
test('buscador: tildes, mayúsculas y plurales dan lo mismo', async () => {
  const { page, done } = await open({ hash: 'entrenar' }); await page.click('text=Explorar');
  for (const q of ['clavada', 'CLAVADAS', 'clavádas']) { await page.fill('[type=search]', q); await page.waitForTimeout(60); assert.equal(await page.locator('.item-t').first().innerText(), 'Clavada', q); }
  await page.fill('[type=search]', 'xyzw'); await page.waitForSelector('text=No hay nada'); await done();
});
test('lección completa: avanza en el camino', async () => {
  const l = LESSONS.find(x => x.id === 'horquilla')!; const { page, done } = await open({ hash: 'leccion-horquilla' });
  for (const s of l.steps) {
    await page.waitForTimeout(150);
    if (s.t === 'q') await page.click(`text="${s.opts[s.a]}"`); else if (s.t === 'm') await tap(page, s.ok.split(' ')[0]); else assert.equal(s.t, 'i');
    await page.waitForSelector('.btn:has-text("Continuar")'); await page.click('.btn:has-text("Continuar")');
  }
  await page.waitForSelector('text=Lección completada'); assert.ok((await st(page)).path['leccion-horquilla']); await done();
});
test('todas las lecciones, aperturas, finales y maestras abren sin errores', async () => {
  const { page, done } = await open(); const { CATALOG } = await import('../../src/train/catalog');
  for (const e of CATALOG.filter(x => x.kind !== 'rivales' && x.kind !== 'ejercicios')) { await page.evaluate((h: string) => { location.hash = '#' + h; }, e.to); await page.waitForSelector('.top-t'); await page.waitForTimeout(60); assert.ok(await page.locator('.board').count(), e.to); }
  await done();
});
test('apertura: primero guiada, después de memoria', async () => {
  const o = OPENINGS.find(x => x.id === 'italiana')!, ms = line(lineOf(o).map(b => b.san)); const { page, done } = await open({ hash: 'apertura-italiana' }); await page.click('text=Aprender la línea');
  for (const memo of [false, true]) { if (memo) await page.waitForSelector('text=De memoria'); for (let i = 0; i < ms.length; i += 2) { await page.waitForFunction((n: number) => document.querySelectorAll('.board.live, .board').length && new RegExp(`^${n} de`).test(document.querySelector('.top-r')!.textContent!), i / 2 + 1, { timeout: 5000 }); await page.waitForFunction((u: string) => /blanc/.test(document.querySelector(`[data-s=${u.slice(0, 2)}]`)!.getAttribute('aria-label')!) && !/Mueve tu rival/.test(document.querySelector('.coach')!.textContent!) && document.querySelector('.coach .lead'), ms[i], { timeout: 5000 }); await tap(page, ms[i]); } }
  await page.waitForSelector('text=sin un solo fallo', { timeout: 5000 }); assert.ok((await st(page)).openings.italiana); await page.click('.btn:has-text("Seguir contra")'); await page.waitForSelector('.who'); await done();
});
test('partida maestra: puntúa la jugada del maestro', async () => {
  const g = MASTERS.find(x => x.id === 'reti')!, ms = line(g.moves.split(' ')); const { page, done } = await open({ hash: 'maestra-reti' }); await page.click('text=Empezar');
  for (let i = g.from - 1; i < ms.length; i += 2) { await page.waitForSelector('text=¿Qué jugarías aquí?', { timeout: 9000 }); await tap(page, ms[i]); await page.waitForSelector('text=¡La misma jugada!'); await page.click(i === ms.length - 1 ? 'text=Ver el resultado' : 'text=Seguir'); }
  await page.waitForSelector('text=100 % de acierto', { timeout: 4000 }); await done();
});
test('final: mate con la dama contra el motor', async () => {
  const { page, done } = await open({ hash: 'final-dama', state: { elo: 600 } }); await page.click('text=Jugar contra el motor'); await page.waitForSelector('.board');
  await tap(page, 'h2h6');
  for (let i = 0; i < 40; i++) { const u = await choose(page); if (!u) break; await tap(page, u); await page.waitForTimeout(60); }
  await page.waitForSelector('text=¡Conseguido!', { timeout: 5000 }); assert.ok((await st(page)).path['final-dama']); await done();
});
test('editor: avisa de lo imposible, resuelve y guarda', async () => {
  const { page, done } = await open({ hash: 'editor' }); const put = async (n: string, s: string) => { await page.click(`[role=radio][aria-label="${n}"]`); await page.locator(`[data-s=${s}]`).click({ force: true }); };
  await put('rey negro', 'h8'); await put('dama blanca', 'h5'); await page.waitForSelector('text=/ya está en jaque/'); assert.ok(await page.locator('.btn:has-text("Ver la solución")').isDisabled());
  await put('dama blanca', 'h5'); await put('dama blanca', 'b7'); await put('rey blanco', 'g6'); await page.click('text=Mejor jugada'); await page.click('text=Mate en 1'); await page.click('.btn:has-text("Ver la solución")'); await page.waitForSelector('text=/Sí, hay mate en 1/', { timeout: 15000 });
  await page.click('.btn:has-text("Guardar")'); await page.fill('.sheet input', 'Revista 12'); await page.click('.sheet .btn'); assert.equal((await st(page)).custom[0].name, 'Revista 12'); await done(); void uciToMove;
});
