/** Tablero y partida: tocar, arrastrar, premover, reloj, deshacer, coronar, entrenador. */
import { test } from 'node:test';
import { assert, choose, drag, hop, open, position, setup, st, tap } from './lib';
import { START_FEN, type Color } from '../../src/core/chess';
setup();
const saved = (start: string, x: object = {}, color: Color = 0) => ({ elo: 600, current: { start, moves: [], mode: 'local', color, coach: false, clock: null, at: 1, ...x } });
const label = (page: any, s: string) => page.locator(`[data-s=${s}]`).getAttribute('aria-label');

test('dos jugadores: tocar, arrastrar, jugada ilegal, deshacer, capturar al paso y enrocar', async () => {
  const { page, done } = await open({ state: { elo: 600 }, hash: 'jugar' });
  await page.click('text=Dos jugadores'); await page.waitForSelector('.board');
  await tap(page, 'e2e5'); assert.equal((await position(page))?.n ?? 0, 0, 'la ilegal no se juega');
  await page.keyboard.press('Escape'); await tap(page, 'e2e4'); await drag(page, 'a7', 'a6'); assert.equal((await position(page))!.n, 2);
  for (const m of ['e4e5', 'd7d5', 'e5d6']) await tap(page, m);
  await page.waitForTimeout(250); assert.match(await label(page, 'd6'), /peón blanco/); assert.equal(await label(page, 'd5'), 'd5');
  await page.click('[aria-label="Deshacer jugada"]'); await page.waitForTimeout(100); assert.match(await label(page, 'd5'), /peón negro/);
  for (const m of ['g1f3', 'b8c6', 'f1e2', 'g8f6', 'e1g1']) await tap(page, m);
  await page.waitForTimeout(200); assert.match(await label(page, 'g1'), /rey blanco/); assert.match(await label(page, 'f1'), /torre blanca/);
  await done();
});
test('coronación con elección de pieza y mate con celebración', async () => {
  const { page, done } = await open({ state: saved('7k/P7/6K1/8/8/8/8/8 w - - 0 1'), hash: 'partida' });
  await page.waitForSelector('.board'); await tap(page, 'a7a8'); await page.waitForSelector('.promo');
  assert.equal(await page.locator('.promo button').count(), 4); await page.click('.promo [aria-label=torre]');
  await page.waitForSelector('text=Ganan las blancas'); assert.match(await page.locator('.endcard').innerText(), /jaque mate/); await done();
});
test('teclado: jugar sin ratón', async () => {
  const { page, done } = await open({ state: { elo: 600 }, hash: 'jugar' });
  await page.click('text=Dos jugadores'); await page.waitForSelector('.board'); await page.locator('[data-s=e2]').focus();
  await page.keyboard.press('Enter'); await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp'); await page.keyboard.press('Enter');
  await page.waitForTimeout(150); assert.match(await label(page, 'e4'), /peón blanco/); await done();
});
test('reloj: corre solo el de quien mueve y el tiempo termina la partida', async () => {
  const { page, done } = await open({ state: saved(START_FEN, { moves: [], clock: { base: 180, inc: 0 }, left: [1500, 60000] }), hash: 'partida' });
  await page.waitForSelector('.clk'); await tap(page, 'e2e4'); await tap(page, 'e7e5'); await page.waitForTimeout(500);
  const t = await page.locator('.clk').allInnerTexts(); assert.ok(t.some((x: string) => x === '1:00'), t.join()); await page.waitForSelector('text=Por tiempo', { timeout: 4000 }); assert.match(await page.locator('.endcard h2').innerText(), /Ganan las negras/); await done();
});
test('con entrenador: consejo, aviso de error, castigo en el tablero y repensar', async () => {
  const { page, done } = await open({ state: { elo: 600 }, hash: 'rival-nico' });
  await page.waitForSelector('.riv'); await page.click('text=Color al azar'); await page.click('[role=dialog] >> text=Blancas'); await page.waitForTimeout(250); await page.click('.btn:has-text("Jugar con Nico")');
  await tap(page, 'e2e4'); await page.waitForSelector('text=Plan.', { timeout: 6000 }); assert.ok(await page.locator('.ar-buena').count());
  let err = false;
  for (let i = 0; i < 6 && !err; i++) { const u = await choose(page, 'mal'); await tap(page, u!); await page.waitForTimeout(150); for (let k = 0; k < 60 && !err; k++) { if (await page.locator('text=Repensar la jugada').count()) err = true; else if (await page.locator('text=Plan.').count()) break; else await page.waitForTimeout(100); } }
  assert.ok(err, 'avisa del error'); const n = (await position(page))!.n;
  await page.click('text=Ver qué pasa'); await page.waitForTimeout(900); assert.equal((await position(page))!.n, n, 'el castigo no cambia la partida');
  await page.waitForTimeout(3200); await page.click('text=Repensar la jugada'); await page.waitForTimeout(200); assert.equal((await position(page))!.n, n - 1);
  assert.ok(Object.keys((await st(page)).weak).length, 'el fallo alimenta el plan'); await done();
});
test('con preguntas: pistas graduales antes de la solución', async () => {
  const { page, done } = await open({ state: { elo: 600, settings: { coach: 'preguntas' }, current: { start: START_FEN, moves: [], mode: 'rival', rival: 'nico', rivalElo: 350, color: 0, coach: true, clock: null, at: 1 } }, hash: 'partida' });
  await page.waitForSelector('.btn:has-text("Pista")'); assert.equal(await page.locator('.ar').count(), 0); await page.click('.btn:has-text("Pista")'); assert.equal(await page.locator('.ar').count(), 0); await page.waitForSelector('text=Otra pista');
  await page.click('text=Ver la jugada'); await page.waitForSelector('.ar-buena'); await done();
});
test('puntuada: sin ayudas, premovimiento, y la partida sigue tras recargar', async () => {
  const { page, done } = await open({ state: { elo: 600 }, hash: 'rival-carmen', fast: false });
  await page.waitForSelector('.riv'); await page.click('text=Puntuada'); await page.click('text=Color al azar'); await page.click('[role=dialog] >> text=Blancas'); await page.waitForTimeout(250); await page.click('.btn:has-text("Jugar con Carmen")');
  await tap(page, 'e2e4'); await tap(page, 'd2d3'); assert.ok(await page.locator('.sq.pre').count(), 'premovimiento marcado'); assert.equal(await page.locator('.ar').count(), 0); assert.equal(await page.locator('[aria-label="Deshacer jugada"]').count(), 0);
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('tempo:v1')!).current?.moves.length >= 3, null, { timeout: 6000 });
  await page.reload(); await page.waitForSelector('.board'); assert.ok((await position(page))!.n >= 3);
  await hop(page, 'hoy'); await page.waitForSelector('text=Partida con Carmen'); await done();
});
test('tablas ofrecidas y rendición con confirmación', async () => {
  const { page, done } = await open({ state: { elo: 600, current: { start: START_FEN, moves: [], mode: 'rival', rival: 'nico', rivalElo: 350, color: 0, coach: false, clock: null, at: 1 } }, hash: 'partida' });
  for (let i = 0; i < 2; i++) await tap(page, (await choose(page))!);
  await choose(page); await page.click('text=Tablas o rendirse'); await page.click('text=Ofrecer tablas'); await page.waitForSelector('.toast'); await page.click('text=Tablas o rendirse'); await page.click('[role=dialog] >> text=Rendirse'); await page.click('text=Toca otra vez'); await page.waitForSelector('text=Gana Nico');
  assert.equal((await st(page)).eloGames, 1); await done();
});
