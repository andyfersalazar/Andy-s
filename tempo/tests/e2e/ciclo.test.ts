/** El ciclo completo: partida → error clave → ejercicios de ese tema → otra partida. */
import { test } from 'node:test';
import { assert, choose, open, setup, st, tap } from './lib';
import { Position, uciToMove } from '../../src/core/chess';
import bank from '../../src/data/puzzles.json';
setup();

test('partida puntuada, revisión, reintento, práctica y vuelta a jugar', async () => {
  const { page, done } = await open({ state: { elo: 600, pElo: 700 }, seed: +(process.env.AZAR ?? 7) });
  const shot = process.env.CAPTURAS ? (n: string) => page.screenshot({ path: `${process.env.CAPTURAS}/${n}.png` }) : async () => {};
  await page.click('nav >> text=Jugar');
  await page.click('text=Puntuada');
  await page.click('button:has-text("Nico")');
  await page.click('.btn:has-text("Jugar con Nico")');
  await page.waitForSelector('.board');
  // Doce jugadas, dos de ellas errores a propósito.
  for (let i = 0; i < 12; i++) { const u = await choose(page, i === 5 || i === 8 ? 'mal' : 'bien'); if (!u) break; await tap(page, u); await page.waitForTimeout(60); }
  await choose(page); await shot('d1');
  if (!(await page.locator('.endcard').count())) { await page.click('text=Tablas o rendirse'); await page.click('[role=dialog] >> text=Rendirse'); await page.click('text=Toca otra vez'); }
  await page.waitForSelector('.endcard'); await page.waitForTimeout(900); await shot('d2');
  const s1 = await st(page); assert.equal(s1.eloGames, 1); assert.equal(s1.current, null); assert.notEqual(s1.elo, 600);
  await page.click('text=Revisar la partida');
  await page.waitForSelector('.story', { timeout: 40000 }); await page.waitForTimeout(250); await shot('d3');
  assert.ok((await page.locator('.story p').count()) >= 3);
  await page.click('.btn:has-text("clave")');
  // En algún momento hay un error que se puede reintentar con cualquier jugada buena.
  let tried = false;
  for (let k = 0; k < 6; k++) {
    if (await page.locator('.btn:has-text("Intentarlo otra vez")').count()) {
      if (!tried) {
        await page.waitForTimeout(300); await shot('d4'); await page.click('.btn:has-text("Intentarlo otra vez")'); await page.click('text=Ver qué era mejor'); await page.waitForSelector('text=Era mejor'); await shot('d5'); tried = true;
      } else await page.click('text=Saltar');
    }
    const n = page.locator('.btn:has-text("Siguiente momento"), .btn:has-text("Terminar")');
    if (await n.count()) await n.first().click();
    await page.waitForTimeout(150);
    if (await page.locator('.btn:has-text("Practicar")').count()) break;
  }
  assert.ok(tried, 'hubo un momento que reintentar'); await shot('d6');
  const weak = Object.keys((await st(page)).weak); assert.ok(weak.length > 0, 'el fallo queda anotado');
  await page.click('.btn:has-text("Practicar")');
  // Cinco ejercicios de ese tema, resueltos con la solución del banco.
  for (let k = 0; k < 5; k++) {
    await page.waitForSelector('[role=status] >> text=/Juegan (blancas|negras)/', { timeout: 8000 }); await page.waitForTimeout(500); if (!k) await shot('d7');
    const board = await page.evaluate(() => [...document.querySelectorAll('.sq[data-s]')].map(e => [(e as HTMLElement).dataset.s, e.getAttribute('aria-label')]));
    const key = (p: Position) => board.map(([q]: any) => p.board[(+q[1] - 1) * 16 + q.charCodeAt(0) - 97]).join(), names: any = { peón: 1, caballo: 2, alfil: 3, torre: 4, dama: 5, rey: 6 };
    const now = board.map(([, l]: any) => { const m = /, (peón|caballo|alfil|torre|dama|rey) (blanc|negr)/.exec(l); return m ? names[m[1]] | (m[2] === 'negr' ? 8 : 0) : 0; }).join();
    const hit = (bank as any[]).find(r => { const p = new Position(r[0]); p.make(uciToMove(p, r[1].split(' ')[0])); return key(p) === now; });
    assert.ok(hit, 'el ejercicio está en el banco');
    const line = hit[1].split(' ');
    for (let i = 1; i < line.length; i += 2) { await tap(page, line[i]); await page.waitForTimeout(650); }
    await page.waitForSelector('text=/Bien visto/'); if (!k) await shot('d8');
    await page.click('.btn:has-text("Siguiente")');
  }
  await page.waitForSelector('text=5 de 5'); await shot('d9');
  await page.click('.btn:has-text("Jugar una partida")'); await page.waitForSelector('h1:has-text("Jugar")');
  const s2 = await st(page); assert.equal(Object.values(s2.days as any)[0] && (Object.values(s2.days as any)[0] as any).solved, 5); assert.equal(s2.streak.count, 1); assert.ok(s2.pElo > 700);
  await page.click('nav >> text=Progreso'); await page.waitForSelector('text=Derrota contra Nico'); await page.waitForTimeout(250); await shot('d10');
  await done();
});
