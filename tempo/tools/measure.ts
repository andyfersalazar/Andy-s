// Mide los criterios de rendimiento sobre dist/. Uso: node tools/measure.ts [carga|cuadros|consejo]…  (sin argumentos, todo)
// Móvil lento: procesador 4 veces más lento. 4G floja: 1,6 Mb/s y 150 ms de ida y vuelta. Resultado también en docs/mediciones.json.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { open, mv, drag, tap, until, st } from '../tests/e2e/lib.ts'
import { solve } from '../tests/e2e/resolver.ts'
const only = process.argv.slice(2), want = (k: string) => !only.length || only.includes(k), F = new URL('../docs/mediciones.json', import.meta.url), out: Record<string, unknown> = existsSync(F) ? JSON.parse(readFileSync(F, 'utf8')) : {}
const med = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)], S4G = { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 75e4 / 8 }
const slow = async (k: any, net = true) => { const c = await k.ctx.newCDPSession(k.page); await c.send('Network.enable'); if (net) await c.send('Network.emulateNetworkConditions', S4G); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); return c }
const marks = (p: any) => p.evaluate(async () => { const t = () => performance.now(); while (!document.querySelector('.hero .btn:not(:disabled)')) await new Promise(r => requestAnimationFrame(r)); await new Promise(r => requestAnimationFrame(r)); return { usable: (window as any).__u ?? t(), fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0, lista: performance.getEntriesByName('lista')[0]?.startTime ?? 0 } })
const watch = () => { const o = new MutationObserver(() => { if (document.querySelector('.hero .btn:not(:disabled)')) { requestAnimationFrame(() => { (window as any).__u ??= performance.now() }); o.disconnect() } }); o.observe(document, { subtree: true, childList: true, attributes: true }) }

if (want('carga')) {
  const first: any[] = [], again: any[] = []
  for (let i = 0; i < 5; i++) {
    const k = await open({ w: 360, h: 640, state: {}, sw: true, hash: 'nada' }), p = await k.ctx.newPage(); await k.page.close(); await k.ctx.clearCookies()
    // contexto nuevo sin caché: se borra lo que dejó la página de siembra
    const c0 = await k.ctx.newCDPSession(p); await c0.send('Network.clearBrowserCache'); await c0.send('Storage.clearDataForOrigin', { origin: k.url.slice(0, -1), storageTypes: 'service_workers,cache_storage' })
    k.page = p; const c = await slow(k); await p.addInitScript(watch); await p.goto(k.url); first.push(await marks(p))
    if (i < 3) { // siguiente apertura: con el service worker ya instalado
      await c.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(1500)
      for (let j = 0; j < 3; j++) { const q = await k.ctx.newPage(); await q.addInitScript(watch); const kk = { ...k, page: q }; await slow(kk); await q.goto(k.url); again.push(await marks(q)); await q.close() }
    }
    await k.close()
  }
  out.carga = { primera_senal_ms: Math.round(med(first.map(x => x.fcp))), inicio_utilizable_ms: Math.round(med(first.map(x => x.usable))), peor_utilizable_ms: Math.round(Math.max(...first.map(x => x.usable))), siguientes_ms: Math.round(med(again.map(x => x.usable))), peor_siguiente_ms: Math.round(Math.max(...again.map(x => x.usable))), repeticiones: [first.length, again.length] }
  console.log(out.carga)
}
if (want('cuadros')) {
  const live = { rival: 'lola', color: 0, mode: 'dos', moves: [], at: Date.now(), helps: 0 }, k = await open({ w: 390, h: 844, hash: 'hoy', state: { extra: { live } } }), p = k.page; await p.waitForTimeout(3000); await slow(k, false); await p.click('text=Seguir jugando'); await p.waitForTimeout(1500)
  const rec = async (name: string, f: () => Promise<unknown>, q = p) => { await q.evaluate(() => { const w = window as any; w.__f = []; w.__r = true; let l = 0; const g = (t: number) => { if (l) w.__f.push(t - l); l = t; if (w.__r) requestAnimationFrame(g) }; requestAnimationFrame(g) }); await f(); await q.waitForTimeout(200); const d = await q.evaluate(() => { (window as any).__r = false; return (window as any).__f }) as number[]; const a = d.slice(1), r = { fps: Math.round(1000 / (a.reduce((x, y) => x + y, 0) / a.length) * 10) / 10, peor_ms: Math.round(Math.max(...a) * 10) / 10, mas_de_34ms: a.filter(x => x > 34).length, cuadros: a.length }; res[name] = r; console.log(name, r) }, res: Record<string, unknown> = {}
  await rec('mover', async () => { for (const m of ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6']) { await mv(p, m); await p.waitForTimeout(330) } })
  await rec('capturar', async () => { for (const m of ['f3e5', 'c6e5', 'd2d4', 'f6e4', 'd4e5']) { await mv(p, m); await p.waitForTimeout(330) } })
  await rec('arrastrar', async () => { for (const m of ['d7d5', 'c4d5', 'd8d5']) { await drag(p, m); await p.waitForTimeout(250) } })
  await rec('hoja', async () => { for (let i = 0; i < 3; i++) { await p.click('.acts >> text=Más'); await p.waitForTimeout(420); await p.keyboard.press('Escape'); await p.waitForTimeout(150) } })
  await tap(p, 'a2'); await k.close()
  const k2 = await open({ w: 390, h: 844, hash: 'hoy' }), p2 = k2.page; await p2.waitForTimeout(3500); await p2.click('nav.tabs >> text=Hoy'); await p2.waitForTimeout(1600); await slow(k2, false)
  await rec('pestanas', async () => { for (const t of ['Jugar', 'Entrenar', 'Progreso', 'Hoy']) { await p2.click(`nav.tabs >> text=${t}`); await p2.waitForTimeout(400) } }, p2)
  await k2.close(); out.cuadros = res
}
if (want('consejo')) {
  const live = { rival: 'lola', color: 0, mode: 'coach', moves: [], at: Date.now(), helps: 0 }, k = await open({ w: 390, h: 844, hash: 'partida', state: { extra: { live } } }), p = k.page; await p.waitForTimeout(2500); await slow(k, false)
  const t: number[] = [], bestMove = async () => p.evaluate(() => (document.querySelector('.panel .b') as HTMLElement)?.innerText)
  await p.evaluate(() => { const w = window as any; w.__t = []; let on = 0; new MutationObserver(() => { const x = document.querySelector('.panel')?.textContent ?? ''; if (/Miro la posición/.test(x)) on ||= performance.now(); else if (on && document.querySelector('.panel .key.g')) { w.__t.push(performance.now() - on); on = 0 } }).observe(document.body, { subtree: true, childList: true, characterData: true }) })
  const { Game } = await import('../src/core/game.ts'), { words } = await import('../src/core/notation.ts'), { uci, START } = await import('../src/core/chess.ts'), end = Date.now() + 45000
  while (Date.now() < end && t.length < 14) { await until(async () => await p.locator('.panel .key.g').count() > 0, 8000); const s = await st(p); if (!s.live) break; const g = new Game(START, s.live.moves), b = (await bestMove()).replace(/\.$/, '').toLowerCase(), m = g.pos.legal().find(x => words(g.pos, x).toLowerCase() === b); if (!m) break; await p.waitForTimeout(300); await mv(p, uci(m)); await until(async () => { const x = await st(p); return !x.live || x.live.moves.length >= s.live.moves.length + 2 }, 9000); await until(async () => await p.locator('.panel .key.g').count() > 0, 5000).catch(() => {}); t.push(...(await p.evaluate(() => (window as any).__t.splice(0)) as number[])) }
  out.consejo = { mediana_ms: Math.round(med(t)), peor_ms: Math.round(Math.max(...t)), consejos: t.length }; console.log(out.consejo); await k.close()
}
void solve; mkdirSync(new URL('../docs/', import.meta.url), { recursive: true }); writeFileSync(F, JSON.stringify(out, null, 1) + '\n')
