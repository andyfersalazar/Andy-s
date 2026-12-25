import test from 'node:test'
import assert from 'node:assert/strict'
import { open, mv, st, tap, until } from './lib.ts'
import { puzzleOf } from './resolver.ts'
import { Position, uci } from '../../src/core/chess.ts'
import { OPENINGS } from '../../src/content/openings.ts'
import { Game } from '../../src/core/game.ts'
test('primera vez: elegir nivel, primera lección y seguir el camino', async t => {
  const k = await open({ w: 360, h: 640, state: { fresh: true } }), p = k.page; t.after(k.close)
  await p.click('text=Estoy empezando'); await p.click('.btn:has-text("Empezar")'); await p.waitForSelector('text=El peón')
  await mv(p, 'e2e4'); await p.click('text=Continuar'); await mv(p, 'e4d5'); await p.click('text=Continuar'); await p.click('.panel .btn >> text=/^Sí$/'); await p.waitForSelector('text=Míralo otra vez'); await p.click('.panel .btn >> text=/^No$/'); await p.click('text=Continuar')
  await mv(p, 'e7e8q'); await p.click('text=Terminar'); await p.waitForSelector('text=Lección superada'); await p.click('text=Continuar el camino'); await p.waitForSelector('.who >> text=La torre'); assert.ok((await until(async () => { const s = await st(p); return s.done['l.peon'] && s })).intro); assert.deepEqual(k.errors, [])
})
test('reto diario: fallar lo guarda en el repaso; el plan avanza', async t => {
  const k = await open({ w: 360, h: 640 }), p = k.page; t.after(k.close)
  await p.click('.btn:has-text("Resolver")'); await p.waitForSelector('text=/Juegan (blancas|negras)/'); const z = puzzleOf((await until(async () => { const s = await st(p); return s.dq && s })).dq.ref), q = new Position(z.fen); q.make(q.find(z.moves[0]) as number)
  const bad = q.legal().map(uci).find(u => u !== z.moves[1] && u.length === 4 && (() => { const c = q.clone(); c.make(c.find(u) as number); return !c.isMate() })())!
  await p.waitForTimeout(500); await mv(p, bad); await p.waitForSelector('text=Casi'); await p.click('text=Otra vez'); await p.waitForTimeout(300)
  for (let i = 1; i < z.moves.length; i += 2) { await mv(p, z.moves[i]); await p.waitForTimeout(820) }
  await p.waitForSelector('text=Así era'); await p.click('.acts .btn'); await p.click('text=Seguir con el plan'); await p.waitForSelector('text=1 de 3'); const s = await st(p); assert.equal(s.srs.length, 1); assert.equal(Object.values(s.daily).at(-1), 'ko'); assert.deepEqual(k.errors, [])
})
test('prueba de nivel y contrarreloj', async t => {
  const k = await open({ hash: 'ejercicio-nivel' }), p = k.page; t.after(k.close); let last = ''
  for (let i = 0; i < 10; i++) { const s = await until(async () => { const x = await st(p); return x.seen.at(-1) !== last && x.seen.at(-1) && x }); last = s.seen.at(-1); const z = puzzleOf(last); await p.waitForTimeout(650); for (let j = 1; j < z.moves.length; j += 2) { await mv(p, z.moves[j]); await p.waitForTimeout(720) } }
  await p.waitForSelector('text=Tu nivel en ejercicios'); const s = await until(async () => { const x = await st(p); return x.placed && x }); assert.ok(s.pz > 1500, 'diez aciertos suben el nivel: ' + s.pz)
  await p.goto(k.url + '#ejercicio-carrera'); await p.waitForSelector('.clk'); last = ''
  for (let i = 0; i < 3; i++) { const x = await until(async () => { const y = await st(p); return y.seen.at(-1) !== last && y }); if (!i) { last = x.seen.at(-1) } const z = puzzleOf(x.seen.at(-1)); last = x.seen.at(-1); await p.waitForTimeout(420); for (let j = 1; j < z.moves.length; j += 2) { await mv(p, z.moves[j]); await p.waitForTimeout(520) } }
  assert.match(await p.locator('.who').innerText(), /[23] resueltos/); assert.deepEqual(k.errors, [])
})
test('buscar sin tildes, abrir una apertura y aprenderla', async t => {
  const k = await open({ hash: 'entrenar' }), p = k.page; t.after(k.close)
  await p.click('text=Explorar'); await p.fill('input[type=search]', 'HORQUILLAS'); assert.match(await p.locator('.row').first().innerText(), /horquilla/i)
  await p.fill('input[type=search]', 'zzz'); await p.waitForSelector('text=Nada con'); await p.fill('input[type=search]', 'italiána'); await p.click('.row >> nth=0'); await p.waitForSelector('text=Aprende las ideas')
  const o = OPENINGS.find(x => x.id === 'italiana')!, g = Game.fromSans(o.line.map(x => x[0]).join(' ')).ucis()
  for (const mem of [false, true]) { for (let i = o.side; i < g.length; i += 2) { await p.waitForTimeout(i ? 1000 : 500); await mv(p, g[i]) } await p.waitForSelector('text=Qué buscar después', { timeout: 5000 }); if (!mem) await p.click('text=Repetir de memoria') }
  assert.ok((await until(async () => { const s = await st(p); return s.done['a.italiana'] && s }))); await p.click('text=Jugar desde aquí'); await p.waitForSelector('.who >> text=Eco'); assert.deepEqual(k.errors, [])
})
test('final contra el motor: ganarlo lo marca en el camino', async t => {
  const k = await open({ hash: 'partida', state: { extra: { live: { rival: 'eco', color: 0, mode: 'pos', moves: [], fen: '7k/8/5K2/8/8/8/8/R5Q1 w - - 0 1', at: Date.now(), helps: 0, goal: 'Gana esta posición', key: 'f.damarey', need: 1 } } } }), p = k.page; t.after(k.close)
  await p.waitForSelector('text=Gana esta posición'); await mv(p, 'g1g7'); await p.waitForSelector('text=Objetivo conseguido'); assert.ok((await until(async () => { const s = await st(p); return s.done['f.damarey'] && s }))); assert.deepEqual(k.errors, [])
})
test('editor: colocar, avisar, resolver y guardar', async t => {
  const k = await open({ w: 360, h: 640, hash: 'editor' }), p = k.page; t.after(k.close); await p.waitForSelector('.pal')
  await p.click('[aria-label="Poner torre de blancas"]'); await tap(p, 'e4'); await p.waitForSelector('text=/está en jaque y no le toca/'); assert.ok(await p.locator('.btn:has-text("Resolver")').isDisabled())
  await tap(p, 'e4'); await tap(p, 'a7'); await tap(p, 'h1'); await p.click('[aria-label="Mover piezas"]'); await mv(p, 'e8g8'); await p.selectOption('select', 'mate')
  await p.click('.btn:has-text("Guardar")'); await p.fill('.sheet input', 'Revista, página 12'); await p.click('.sheet .btn'); await until(async () => (await st(p)).saved.length === 1)
  await p.click('.btn:has-text("Resolver")'); await p.waitForSelector('text=/Hay mate en \\d/', { timeout: 6000 }); await p.click('text=Ver solución'); await p.waitForSelector('.ar.good', { state: 'attached', timeout: 5000 }); assert.match(await p.locator('.panel').innerText(), /Mate en \d/)
  await p.goto(k.url + '#entrenar'); await p.click('text=Explorar'); await p.waitForSelector('text=Revista, página 12'); assert.deepEqual(k.errors, [])
})
test('partida maestra: adivinar y pistas', async t => {
  const k = await open({ hash: 'maestra-opera' }), p = k.page; t.after(k.close); await p.waitForSelector('text=¿Qué jugó Morphy?', { timeout: 9000 }); await p.click('text=Pista'); await p.waitForSelector('text=/^Mueve /'); await p.click('text=Pista'); await p.waitForSelector('.ar.good', { state: 'attached' })
  assert.deepEqual(k.errors, [])
})
