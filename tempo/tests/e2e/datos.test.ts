import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { open, mv, st, until } from './lib.ts'
test('sin conexión: tras la primera visita se abre, se juega y se entrena', async t => {
  const k = await open({ sw: true }), p = k.page; t.after(k.close)
  await until(async () => p.evaluate(async () => { const n = (await caches.keys()).find(x => x.startsWith('tempo-')); return n && (await (await caches.open(n)).keys()).length >= 45 }), 25000)
  await k.ctx.setOffline(true); const q = await k.ctx.newPage(), er: string[] = []; q.on('pageerror', (e: Error) => er.push(e.message)); q.on('console', (m: any) => { if (m.type() === 'error') er.push(m.text()) }); await p.close()
  await q.goto(k.url + '#jugar-carmen'); await q.click('.sheet >> text=Blancas'); await q.click('.sheet .btn:has-text("Jugar")'); await q.waitForSelector('.ar.good', { state: 'attached', timeout: 9000 }); await mv(q, 'e2e4'); await until(async () => (await st(q)).live?.moves.length === 2, 9000)
  await q.goto(k.url + '#ejercicio-ritmo'); await q.waitForSelector('text=/Juegan (blancas|negras)/'); await q.goto(k.url + '#leccion-torre'); await q.waitForSelector('text=Recoge las tres marcas'); assert.deepEqual(er, [])
})
test('ajustes, copia en archivo, borrar todo y recuperar', async t => {
  const k = await open({ hash: 'ajustes' }), p = k.page; t.after(k.close)
  await p.click('text=Oscuro'); assert.equal(await p.locator('html').getAttribute('data-t'), 'dark'); await p.click('text=Cobalto'); await p.click('text=Nogal'); await p.click('text=Clásico'); await p.click('[role=switch]:has-text("Sonido")')
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('text=Guardar una copia')]), f = await d.path(), o = JSON.parse(readFileSync(f, 'utf8')); assert.equal(o.state.elo, 1052); assert.match(d.suggestedFilename(), /^tempo-\d{4}-\d\d-\d\d\.json$/)
  await p.click('text=Borrar todo'); await p.click('.sheet .btn.red'); await p.waitForSelector('text=¿Cuánto ajedrez sabes?'); assert.equal(await p.locator('html').getAttribute('data-t'), 'light')
  await p.click('.btn:has-text("Empezar")'); await p.goto(k.url + '#ajustes'); await p.setInputFiles('input[type=file]', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"rota') }); await p.waitForSelector('text=dañado o incompleto')
  await p.setInputFiles('input[type=file]', f); await p.waitForSelector('text=Copia recuperada'); const s = await until(async () => { const x = await st(p); return x.elo === 1052 && x }); assert.deepEqual([s.settings.theme, s.settings.accent, s.settings.board, s.settings.pieces, s.settings.sound], ['oscuro', 'cobalto', 'nogal', 'clasico', false]); assert.deepEqual(k.errors, [])
})
test('si se pierde localStorage, vuelve desde la copia interna', async t => {
  const k = await open({ state: { extra: { elo: 1300 } } }), p = k.page; t.after(k.close); await p.goto(k.url + '#ajustes'); await p.click('text=Ciruela'); await p.waitForTimeout(4800)
  await p.evaluate(() => { localStorage.setItem('tempo1', '{"v":1,"rot') }); await p.goto(k.url + '?2#hoy'); await until(async () => { try { return (await st(p)).elo === 1300 } catch { return false } }, 8000); await p.waitForSelector('text=Plan de hoy')
})
test('partida por mensaje: el enlace pasa la jugada a otro dispositivo', async t => {
  const a = await open({ hash: 'amigo' }), b = await open({ state: {} }); t.after(async () => { await a.close(); await b.close() }); const p = a.page, q = b.page
  await p.click('text=Empezar una partida'); await p.waitForSelector('text=Te toca'); await mv(p, 'e2e4'); await p.waitForSelector('.panel >> text=Peón a e4'); await a.ctx.grantPermissions(['clipboard-read', 'clipboard-write']); await p.click('text=Copiar'); await p.waitForSelector('text=Jugada lista')
  const txt = await p.evaluate(() => navigator.clipboard.readText()), code = txt.match(/#p-(\w+)/)![1]; assert.match(txt, /^Peón a e4\. Te toca: http/)
  await q.goto(b.url + '#p-' + code); await q.waitForSelector('text=Tu amigo jugó peón a e4'); assert.equal(await q.locator('.sqs button').first().getAttribute('data-s'), 'h1', 've el tablero desde negras')
  await q.waitForTimeout(500); await mv(q, 'c7c5'); await q.waitForSelector('text=/Peón a c5/'); await b.ctx.grantPermissions(['clipboard-read', 'clipboard-write']); await q.click('text=Copiar'); await q.waitForSelector('text=Jugada lista'); const c2 = (await q.evaluate(() => navigator.clipboard.readText())).match(/#p-(\w+)/)![1]
  await p.goto(a.url + '#amigo'); await p.waitForSelector('text=Esperando su jugada'); await p.fill('input[type=text]', 'https://x.y/#p-' + c2); await p.click('.btn:has-text("Abrir")'); await p.waitForSelector('text=Tu amigo jugó peón a c5'); assert.deepEqual([...a.errors, ...b.errors], [])
})
