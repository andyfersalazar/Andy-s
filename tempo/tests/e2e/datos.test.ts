/** Datos y entorno: copia y recuperación, sin conexión, partida por mensaje, ajustes y accesibilidad. */
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { assert, hop, open, setup, st, tap, url } from './lib';
setup();

test('copia: exportar, borrar todo y recuperar', async () => {
  const { page, done } = await open({ state: { elo: 1234, eloGames: 7 }, w: 1100, h: 800 }); await hop(page, 'ajustes');
  const [d] = await Promise.all([page.waitForEvent('download'), page.click('text=Guardar una copia')]), f = await d.path(), j = JSON.parse(readFileSync(f, 'utf8')); assert.equal(j.state.elo, 1234);
  await page.click('.item:has-text("Borrar todo")'); await page.click('.sheet .btn.danger'); await page.waitForTimeout(400); assert.equal((await st(page)).elo, 600);
  await hop(page, 'ajustes'); await page.click('text=Recuperar una copia'); await page.setInputFiles('input[type=file]', f); await page.click('.sheet .btn:has-text("Recuperar")'); await page.waitForTimeout(200); assert.equal((await st(page)).elo, 1234);
  await page.click('text=Recuperar una copia'); await page.click('text=Pegar un texto'); await page.fill('.sheet textarea', '{"hola":1}'); await page.click('.sheet .btn'); await page.waitForSelector('text=no es una copia'); await done();
});
test('copia automática: si se pierde el almacenamiento, vuelve el progreso', async () => {
  const { page, done, ctx } = await open({ state: { elo: 1111 } }); await hop(page, 'ajustes'); await page.click('text=Coordenadas'); await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await page.waitForTimeout(400);
  const p2 = await ctx.newPage(); await p2.goto(url()); await p2.evaluate(() => localStorage.removeItem('tempo:v1')); await page.close(); await p2.evaluate(() => { onpagehide = null; }); await p2.goto('about:blank'); const p3 = await ctx.newPage(); await p3.goto(url()); await p3.evaluate(() => localStorage.removeItem('tempo:v1')); await p3.reload(); await p3.waitForTimeout(1500);
  const s = JSON.parse(await p3.evaluate(() => localStorage.getItem('tempo:v1') ?? '{}')); assert.equal(s.elo, 1111); await done();
});
test('sin conexión: abre, navega y juega con el motor potente', async () => {
  const { page, done, ctx, errors } = await open({ state: { elo: 600 } });
  for (let i = 0; i < 80 && !(await page.evaluate(async () => !!navigator.serviceWorker.controller && !!(await caches.match('motor/stockfish-19-lite-single.wasm')))); i++) await page.waitForTimeout(200);
  await ctx.setOffline(true); await page.reload(); await page.waitForSelector('text=Resolver el reto');
  for (const h of ['jugar', 'entrenar', 'progreso', 'ajustes', 'editor', 'amigo', 'maestra-opera', 'ejercicios-rapido']) { await hop(page, h); await page.waitForSelector('h1'); }
  await hop(page, 'final-torre'); await page.click('text=Jugar contra el motor'); await tap(page, 'e1d2'); await page.waitForFunction(() => JSON.parse(localStorage.getItem('tempo:v1')!).current?.moves.length >= 2, null, { timeout: 8000 });
  assert.deepEqual(errors, []); await done();
});
test('partida por mensaje: ida y vuelta entre dos teléfonos', async () => {
  const a = await open({ hash: 'amigo', w: 1100, h: 800 }), b = await open({ w: 1100, h: 800 });
  await a.page.click('text=Nueva partida'); await a.page.waitForSelector('.board'); await tap(a.page, 'e2e4'); await a.page.click('text=Enviar la jugada'); await a.page.waitForSelector('text=Mensaje copiado');
  const m1 = await a.page.evaluate(() => navigator.clipboard.readText()); assert.match(m1, /peón a e4/); await hop(b.page, m1.split('#')[1]); await b.page.waitForSelector('text=Te toca mover'); await tap(b.page, 'e7e5'); await b.page.click('text=Enviar la jugada'); await b.page.waitForSelector('text=Mensaje copiado');
  const m2 = await b.page.evaluate(() => navigator.clipboard.readText()); await a.page.click('text=Pegar su respuesta'); await a.page.fill('.sheet textarea', m2); await a.page.click('text=Abrir la jugada'); await a.page.waitForSelector('text=Te toca mover'); assert.equal((await st(a.page)).friends[0].moves.length, 2); await a.done(); await b.done();
});
test('ajustes: tema oscuro, piezas, acento y sonido se aplican y se recuerdan', async () => {
  const { page, done } = await open({ hash: 'ajustes' }); assert.equal(await page.evaluate(() => document.documentElement.dataset.tema ?? 'light'), 'light');
  await page.click('text=Oscuro'); await page.click('[aria-label="Clásico"]'); await page.click('[aria-label="Tinta"]'); await page.click('.toggle:has-text("Sonido")'); await page.waitForTimeout(150); await page.reload(); await page.waitForSelector('h1');
  const s = (await st(page)).settings; assert.deepEqual([s.theme, s.pieces, s.accent, s.sound], ['oscuro', 'clasico', 'tinta', false]); assert.equal(await page.evaluate(() => document.documentElement.dataset.tema), 'dark'); await done();
});
const SCREENS = ['hoy', 'jugar', 'entrenar', 'progreso', 'ajustes', 'editor', 'amigo', 'leccion-peon', 'ejercicios-mezcla', 'apertura-italiana', 'final-dama', 'maestra-opera'];
test('accesibilidad: nombres, zonas táctiles de 44 px y contraste AA en claro y oscuro', async () => {
  for (const theme of ['claro', 'oscuro']) {
    const { page, done } = await open({ w: 360, h: 640, state: { elo: 600, settings: { theme } }, reduced: true });
    for (const h of SCREENS) {
      await hop(page, h); await page.waitForTimeout(150);
      const bad = await page.evaluate(() => {
        const out: string[] = [], vis = (e: Element) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
        for (const b of document.querySelectorAll('button,a[href],input:not([hidden]),textarea')) { if (!vis(b)) continue; const r = b.getBoundingClientRect(), n = (b.getAttribute('aria-label') || b.textContent || '').trim(); if (!n) out.push('sin nombre: ' + b.outerHTML.slice(0, 80)); if (!(b as any).closest('p') && (r.height < 43.5 || r.width < 43.5)) out.push(`pequeño ${Math.round(r.width)}×${Math.round(r.height)}: ${n}`); }
        const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true })!; cv.width = cv.height = 1;
        const rgb = (c: string) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); return [...cx.getImageData(0, 0, 1, 1).data]; }, lum = (c: number[]) => { const f = c.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (w.nextNode()) {
          const t = w.currentNode.textContent!.trim(), e = w.currentNode.parentElement!; if (!t || !vis(e) || e.closest('.board,.sr,script,style,[disabled],[aria-hidden=true],noscript')) continue;
          let bg = [255, 255, 255, 0], n: Element | null = e; while (n) { const c = rgb(getComputedStyle(n).backgroundColor); if (c[3] > 250) { bg = c; break; } n = n.parentElement; }
          const cs = getComputedStyle(e), a = lum(rgb(cs.color)), b = lum(bg), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && +cs.fontWeight >= 700);
          if (k < (big ? 3 : 4.5)) out.push(`contraste ${k.toFixed(2)}: ${t.slice(0, 40)}`);
        }
        if (document.documentElement.scrollWidth > innerWidth) out.push('desborda a lo ancho');
        return [...new Set(out)];
      });
      assert.deepEqual(bad, [], `${theme} ${h}`);
    }
    await done();
  }
});
test('360×640: el botón principal se ve sin desplazarse', async () => {
  const { page, done } = await open({ w: 360, h: 640, state: { elo: 600 } });
  for (const h of ['hoy', 'jugar', 'entrenar', 'progreso', 'editor', 'amigo', 'leccion-horquilla', 'ejercicios-reto', 'apertura-caro', 'final-lucena', 'maestra-siglo']) {
    await hop(page, h); await page.waitForTimeout(150);
    const r = await page.evaluate(() => { const b = document.querySelector('#main .btn')!, tabs = document.querySelector('.tabs')!.getBoundingClientRect(), k = b.getBoundingClientRect(); return { t: b.textContent, bottom: k.bottom, lim: tabs.height ? tabs.top : innerHeight }; });
    assert.ok(r.bottom <= r.lim + 0.5, `${h}: «${r.t}» acaba en ${Math.round(r.bottom)} y el límite es ${Math.round(r.lim)}`);
  }
  await done();
});
test('jugar: el rival elegido se ve entero en móvil y escritorio', async () => {
  for (const [w, h] of [[360, 640], [1280, 800]]) for (const r of ['nico', 'tomas', 'mateo', 'sombra']) {
    const { page, done } = await open({ w, h, hash: 'rival-' + r }); await page.waitForSelector('.riv .on'); await page.waitForTimeout(150);
    const v = await page.evaluate(() => { const a = document.querySelector('.riv')!.getBoundingClientRect(), b = document.querySelector('.riv .on')!.getBoundingClientRect(); return b.left >= a.left && b.right <= a.right && b.left >= 0 && b.right <= innerWidth; });
    assert.ok(v, `${r} a ${w} px`); await done();
  }
});
