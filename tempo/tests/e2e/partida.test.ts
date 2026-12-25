import test from 'node:test'
import assert from 'node:assert/strict'
import { open, mv, drag, tap, st, until } from './lib.ts'
import { Game } from '../../src/core/game.ts'
import { START, uci } from '../../src/core/chess.ts'
const live = (o = {}) => ({ rival: 'lola', color: 0, mode: 'dos', moves: [] as string[], at: Date.now(), helps: 0, ...o })
const moves = async (p: any) => (await st(p)).live?.moves as string[]
test('mover tocando y arrastrando, jugada ilegal, coronar, deshacer y recargar', async t => {
  const k = await open({ hash: 'partida', state: { extra: { live: live() } } }), p = k.page; t.after(k.close); await p.waitForSelector('.board:not(.static)')
  await mv(p, 'e2e4'); await drag(p, 'd7d5'); await until(async () => (await moves(p)).length === 2)
  await mv(p, 'e4e6'); await p.waitForTimeout(400); assert.equal((await moves(p)).length, 2, 'la jugada ilegal no cuenta')
  for (const m of ['e4d5', 'c7c6', 'd5c6', 'd8c7', 'c6b7', 'c7c2']) await mv(p, m)
  await mv(p, 'b7a8n'); await until(async () => (await moves(p)).at(-1) === 'b7a8n')
  await p.click('.acts >> text=Deshacer'); await until(async () => (await moves(p)).length === 8)
  await p.reload(); await p.waitForSelector('.board:not(.static)'); assert.equal(await p.locator('.pc').count(), 28, 'la partida sigue tras recargar')
  assert.deepEqual(k.errors, [])
})
test('puntuada: premovimiento, reloj, tablas, rendirse y Elo', async t => {
  const k = await open({ hash: 'jugar-nilo', state: { extra: { games: 3 } } }), p = k.page; t.after(k.close)
  await p.click('.sheet >> text=Puntuada'); await p.click('.sheet >> text=Blancas'); await p.click('.sheet >> text=5 min'); await p.click('.sheet .btn:has-text("Jugar")')
  await p.waitForSelector('.clk'); assert.equal(await p.locator('text=Deshacer').count(), 0, 'sin ayudas'); assert.equal(await p.locator('.arrows .ar').count(), 0)
  await mv(p, 'e2e4'); await mv(p, 'g1f3'); assert.ok(await p.locator('.marks .pre').count() >= 1 || (await moves(p)).length >= 3, 'premovimiento marcado')
  await until(async () => (await moves(p))[2] === 'g1f3', 9000)
  await until(async () => (await moves(p)).length % 2 === 0, 9000); await mv(p, 'f1e2'); await until(async () => (await p.locator('.clk').last().innerText()) !== '5:00', 9000)
  await p.click('.acts >> text=Rendirse'); await p.click('.sheet >> text=Rendirme'); await p.waitForSelector('text=Gana Nilo')
  const s = await until(async () => { const x = await st(p); return !x.live && x }); assert.ok(s.elo < 1052); assert.equal(s.games, 4); assert.ok(s.played); assert.deepEqual(k.errors, [])
})
test('entrenador: avisa del error, enseña el castigo y deja repensar; flechas y preguntas', async t => {
  const k = await open({ hash: 'partida', state: { extra: { live: live({ rival: 'carmen', mode: 'coach', moves: 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 f3g5 h7h6'.split(' ') }) } } }), p = k.page; t.after(k.close)
  await p.waitForSelector('.ar.good', { state: 'attached' }); assert.equal(await p.locator('.ar.threat').count(), 1, 'flecha de amenaza'); assert.match(await p.locator('.panel').innerText(), /caballo de g5/i)
  await mv(p, 'c4b3'); await p.waitForSelector('text=Repensar'); assert.match(await p.locator('.panel').innerText(), /peón toma en g5/); assert.equal(await p.locator('.ar.bad').count(), 1)
  await p.click('text=Ver castigo'); await p.waitForTimeout(700); assert.equal(await p.locator('.pc').count(), 31, 'el castigo se ve en el tablero'); await p.waitForTimeout(3300)
  await p.click('text=Repensar'); await until(async () => (await moves(p)).length === 8); await p.waitForSelector('.ar.good', { state: 'attached' })
  await p.click('.acts >> text=Más'); await p.click('text=Estilo del entrenador'); await p.keyboard.press('Escape'); await p.waitForSelector('text=Una pista'); assert.equal(await p.locator('.ar').count(), 0, 'con preguntas no hay flechas')
  await p.click('text=Una pista'); await p.click('text=Dime la jugada'); await p.waitForSelector('.ar.good', { state: 'attached' }); assert.deepEqual(k.errors, [])
})
test('entrenador: avisa del mate que se prepara, no solo de lo que cuelga', async t => {
  const g = Game.fromSans('d4 Nf6 Bf4 Nc6 Nf3 Nd5 Bg3 e5 dxe5 Bb4+ c3 Bc5 Qxd5 Be7 Nbd2 Rb8 O-O-O O-O Ne4 Qe8 h4 b6 h5 g6 hxg6 hxg6 Nf6+ Bxf6 exf6 Bb7 Qg5')
  const k = await open({ hash: 'partida', state: { extra: { live: live({ rival: 'ines', color: 1, mode: 'coach', moves: g.ucis() }) } } }), p = k.page; t.after(k.close)
  await p.waitForSelector('.ar.threat', { state: 'attached' }); assert.match(await p.locator('.panel').innerText(), /Prepara mate en \d, empezando por dama a h6/); assert.deepEqual(k.errors, [])
})
test('entrenador: señala de dónde viene el problema y vuelve a ese momento', async t => {
  const k = await open({ hash: 'partida', state: { extra: { live: live({ rival: 'bruno', mode: 'coach' }) } } }), p = k.page; t.after(k.close); let found = false
  for (let i = 0; i < 14 && !found; i++) {
    await until(async () => { const s = await st(p); return !s.live || (s.live.moves.length % 2 === 0 && await p.locator('.panel .key').count()) }, 9000); if (await p.locator('text=Volver ahí').count()) { found = true; break }
    const s = await st(p); if (!s.live) break; const g = new Game(START, s.live.moves), l = g.pos.legal().map(uci), n = l.find(u => /^(g1f3|f3g5|g5f7|f7h8|d1h5|b1a3|a3b5)/.test(u) && i < 5) ?? l[(i * 7) % l.length]
    await mv(p, n.slice(0, 5)); await p.waitForTimeout(150); await until(async () => !await p.locator('text=Miro tu jugada').count(), 6000); if (await p.locator('text=Repensar').count()) await p.click('.panel >> text=Seguir')
  }
  assert.ok(found, 'debe aparecer la causa'); const txt = await p.locator('.panel').innerText(); assert.match(txt, /Viene de tu .+, en la jugada \d+/); const n = +txt.match(/en la jugada (\d+)/)![1]
  await p.click('text=Volver ahí'); await until(async () => (await moves(p)).length === (n - 1) * 2); assert.deepEqual(k.errors, [])
})
test('mate a dos jugadores y tablas acordadas', async t => {
  const k = await open({ hash: 'partida', state: { extra: { live: live() } } }), p = k.page; t.after(k.close); await p.waitForSelector('.board:not(.static)')
  for (const m of ['f2f3', 'e7e5', 'g2g4', 'd8h4']) await mv(p, m); await p.waitForSelector('text=Ganan negras'); assert.equal((await until(async () => { const s = await st(p); return !s.live && s })).elo, 1052, 'no toca el Elo')
  await p.click('.sheet >> text=Revancha'); await p.waitForSelector('.sheet', { state: 'detached' }); await until(async () => (await moves(p))?.length === 0); await mv(p, 'e2e4'); await p.click('.acts >> text=Más'); await p.click('text=Acordar tablas'); await p.waitForSelector('.sheet h1:has-text("Tablas")'); await tap(p, 'a1').catch(() => {}); assert.deepEqual(k.errors, [])
})
