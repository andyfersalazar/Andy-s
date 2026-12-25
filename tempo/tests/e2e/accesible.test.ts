import test from 'node:test'
import assert from 'node:assert/strict'
import { open, until, st } from './lib.ts'
const live = { rival: 'carmen', color: 0, mode: 'coach', moves: ['e2e4', 'e7e5'], at: Date.now(), helps: 0 }
const SCR = ['hoy', 'jugar', 'entrenar', 'progreso', 'ajustes', 'editor', 'amigo', 'partida', 'ejercicio-ritmo', 'leccion-horquilla', 'apertura-londres', 'maestra-opera', 'ajustes-licencias', 'p-ab12']
/** Zonas táctiles, nombres accesibles, contraste y desbordes de lo que se ve en pantalla. */
const audit = () => {
  const out: string[] = [], vis = (e: Element) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !e.closest('.vh,[aria-hidden=true]') }
  for (const e of document.querySelectorAll('button,a[href],input,select,textarea,[role=switch]')) { if (!vis(e) || e.closest('.sqs')) continue; const r = e.getBoundingClientRect(), n = (e.getAttribute('aria-label') || (e as HTMLElement).innerText || e.getAttribute('placeholder') || '').trim(); if (!n) out.push('sin nombre: ' + e.outerHTML.slice(0, 90)); if (r.height < 43.5 || r.width < 43.5) out.push(`toque ${r.width.toFixed(0)}×${r.height.toFixed(0)}: ${n.slice(0, 40)}`) }
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!, rgb = (c: string) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data] }, lum = (c: number[]) => { const f = c.slice(0, 3).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2] }
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), seen = new Set<string>()
  while (w.nextNode()) { const e = w.currentNode.parentElement!; if (!w.currentNode.textContent!.trim() || !vis(e) || e.closest('.board,:disabled,script,style')) continue; let b: Element | null = e, bg = [0, 0, 0, 0]; while (b) { const c = rgb(getComputedStyle(b).backgroundColor); if (c[3] > 250) { bg = c; break } b = b.parentElement } if (!b) continue; const s = getComputedStyle(e), a = lum(rgb(s.color)), z = lum(bg), k = (Math.max(a, z) + .05) / (Math.min(a, z) + .05), big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.6 && +s.fontWeight >= 700); if (k < (big ? 3 : 4.5) - .02) { const m = `contraste ${k.toFixed(2)}: ${e.textContent!.trim().slice(0, 30)}`; if (!seen.has(m)) { seen.add(m); out.push(m) } } }
  if (document.documentElement.scrollWidth > innerWidth) out.push('desborda a lo ancho'); return out
}
for (const theme of ['claro', 'oscuro']) test(`360×640, ${theme}: toque de 44 px, nombres, contraste AA y botón principal a la vista`, async t => {
  const k = await open({ w: 360, h: 640, state: { theme, extra: { live } } }), p = k.page; t.after(k.close); const bad: string[] = []
  for (const s of SCR) {
    await p.goto(k.url + '#' + s); await p.waitForTimeout(s === 'maestra-opera' ? 3200 : 800); for (const x of await p.evaluate(audit)) bad.push(s + ': ' + x)
    const main = p.locator('#app .btn:not(.sec):not(.txt)').first(); if (await main.count()) { const b = await main.boundingBox(), tabs = await p.locator('nav.tabs').count() ? 580 : 640; if (b && b.y + b.height > tabs && !/progreso/.test(s)) bad.push(`${s}: el botón principal no se ve (${Math.round(b.y + b.height)})`) }
  }
  assert.deepEqual([...new Set(bad)], []); assert.deepEqual(k.errors, [])
})
test('contraste de todos los acentos', async t => {
  const k = await open({ w: 390, h: 844 }), p = k.page, bad: string[] = []; t.after(k.close)
  for (const th of ['light', 'dark']) for (const a of ['tinta', 'cobalto', 'ciruela', 'terracota', 'grafito']) { await p.evaluate(([x, y]: string[]) => { document.documentElement.dataset.t = x; document.documentElement.dataset.a = y }, [th, a]); await p.waitForTimeout(260); for (const x of await p.evaluate(audit)) bad.push(`${th} ${a}: ${x}`) } assert.deepEqual(bad, [])
})
test('teclado y movimiento reducido: jugar sin ratón', async t => {
  const k = await open({ hash: 'partida', state: { extra: { live: { ...live, mode: 'dos', moves: [] } } } }), p = k.page; t.after(k.close); await p.emulateMedia({ reducedMotion: 'reduce' }); await p.waitForSelector('.sqs button')
  assert.equal(await p.locator('.sqs button[data-s=e2]').getAttribute('aria-label'), 'e2, peón blanco'); await p.locator('.sqs button[data-s=e2]').focus(); await p.keyboard.press('Enter'); await p.keyboard.press('ArrowUp'); await p.keyboard.press('ArrowUp'); await p.keyboard.press('Enter'); await until(async () => (await st(p)).live.moves[0] === 'e2e4')
  assert.equal(await p.locator('.sqs button[data-s=e4]').getAttribute('aria-label'), 'e4, peón blanco'); assert.equal(await p.evaluate(() => document.getAnimations().length), 0); assert.match(await p.locator('.vh[aria-live]').innerText(), /peón a e4/i); assert.deepEqual(k.errors, [])
})
