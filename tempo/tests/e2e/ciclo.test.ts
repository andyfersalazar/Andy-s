// El ciclo completo: partida puntuada → revisión → corregir el error clave → ejercicios de ese tema → otra partida.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync } from 'node:fs'
import { open, mv, st, until } from './lib.ts'
import { solve } from './resolver.ts'
import { Game } from '../../src/core/game.ts'
import { START } from '../../src/core/chess.ts'
import { stockfish } from '../../tools/sf-node.ts'
const F = JSON.parse(readFileSync(new URL('../fixtures/partida.json', import.meta.url), 'utf8')) as { moves: string[] }, SHOT = process.env.CAPTURAS
test('partida → revisión → corregir → ejercicios → otra partida', async t => {
  const k = await open({ w: 360, h: 640, hash: 'partida', state: { extra: { elo: 900, peak: 900, games: 4, eloLog: [], beaten: {}, weak: {}, done: {}, ach: {}, live: { rival: 'bruno', color: 0, mode: 'rated', moves: F.moves.slice(0, -1), at: Date.now(), helps: 0 } } } }), p = k.page
  let n = 0; const shot = async () => { if (SHOT) { mkdirSync(SHOT, { recursive: true }); await p.waitForTimeout(350); await p.screenshot({ path: `${SHOT}/ciclo-${String(++n).padStart(2, '0')}.png` }) } }
  t.after(() => k.close())
  await p.waitForSelector('.board:not(.static)'); await p.waitForTimeout(400); await shot()
  await mv(p, F.moves.at(-1)!)
  await p.waitForSelector('.sheet h1'); assert.match(await p.locator('.sheet h1').innerText(), /Has vencido a Bruno/); await p.waitForTimeout(900); await shot()
  const s1 = await until(async () => { const s = await st(p); return !s.live && s }); assert.ok(s1.elo > 900); assert.equal(s1.games, 5); assert.equal(s1.beaten.bruno, 1)
  await p.click('.sheet >> text=Revisar la partida')
  await p.waitForSelector('text=/Ver (el momento|los \\d momentos)/', { timeout: 60000 }); await shot()
  await p.click('.acts .btn')
  const sf = await stockfish(16), G = new Game(START, F.moves); let fixed = 0
  for (let i = 0; i < 6; i++) {
    if (!await p.locator('.who b >> text=/Momento clave|mejor momento/').count() || await p.locator('.acts >> text=/Practicar|Jugar otra/').count()) break
    await shot()
    if (!fixed && await p.locator('text=Intentarlo otra vez').count()) {
      const mvNo = +(await p.locator('.who .n span').innerText()).match(/Jugada (\d+)/)![1], ply = (mvNo - 1) * 2
      const best = (await sf.go(G.fens[ply], { nodes: 300000, multi: 1 })).lines[0].pv[0]
      await p.click('text=Intentarlo otra vez'); await p.waitForTimeout(350); await mv(p, best)
      await p.waitForSelector('text=/Mucho mejor|Aún no/', { timeout: 8000 }); assert.equal(await p.locator('text=Mucho mejor').count(), 1, 'la mejor jugada del motor debe valer'); fixed++; await shot()
      await p.click('.acts >> text=Siguiente')
    } else await p.click('.acts >> text=Siguiente')
    await p.waitForTimeout(300)
  }
  sf.kill(); assert.equal(fixed, 1); await shot()
  await p.click('.acts >> text=/^Practicar/'); await p.waitForSelector('text=1 de 5')
  for (let i = 0; i < 5; i++) { await solve(p); if (i === 0) await shot(); await p.click('.acts .btn') ; if (i < 4) await p.waitForSelector(`text=${i + 2} de 5`) }
  await p.waitForSelector('text=Jugar otra partida'); await shot()
  await p.click('text=Jugar otra partida'); await p.waitForSelector('h1:has-text("Jugar")')
  const s2 = await until(async () => { const s = await st(p); return s.done.ciclo && s }); assert.ok(s2.done.corrige); assert.ok(s2.ach.ciclo, 'logro del ciclo completo'); assert.equal(s2.plan.n, 5)
  assert.deepEqual(k.errors, [])
})
