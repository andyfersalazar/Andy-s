// Utilidades comunes de las pruebas de recorrido: servidor, navegador, errores de consola y jugadas sobre el tablero.
import { createRequire } from 'node:module'
import { serve } from '../../tools/serve.ts'
import { seed } from '../../tools/seed.ts'
const { chromium } = createRequire('/opt/')('playwright')
export type Page = any
export interface Kit { url: string; page: Page; errors: string[]; close: () => Promise<void>; ctx: any }
export async function open(o: { w?: number; h?: number; state?: Parameters<typeof seed>[0] | null; sw?: boolean; hash?: string; scale?: number } = {}): Promise<Kit> {
  const { url, server } = await serve(), b = await chromium.launch(), w = o.w ?? 390, h = o.h ?? 844
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: o.scale ?? 1, hasTouch: w < 800, isMobile: w < 800, serviceWorkers: o.sw ? 'allow' : 'block', locale: 'es-ES', acceptDownloads: true })
  const page = await ctx.newPage(), errors: string[] = []
  page.on('console', (m: any) => { if (['error', 'warning'].includes(m.type()) && !/Service Worker registration blocked/.test(m.text())) errors.push(m.text()) }); page.on('pageerror', (e: Error) => errors.push('EXC ' + e.message))
  if (o.state !== null) await page.addInitScript(seed, o.state ?? {})
  await page.goto(url + (o.hash ? '#' + o.hash : '')); await page.waitForSelector('[data-ready]')
  return { url, page, errors, ctx, close: async () => { await b.close(); server.close() } }
}
export async function sq(p: Page, s: string) { const b = await p.locator('.board:not(.static)').boundingBox(), fl = await p.locator('.board:not(.static) .sqs button').first().getAttribute('data-s') === 'h1', x = s.charCodeAt(0) - 97, y = +s[1] - 1, u = b.width / 8; return { x: b.x + ((fl ? 7 - x : x) + .5) * u, y: b.y + ((fl ? y : 7 - y) + .5) * u } }
export async function tap(p: Page, s: string) { const c = await sq(p, s); await p.mouse.click(c.x, c.y) }
export async function mv(p: Page, u: string) { await tap(p, u.slice(0, 2)); await tap(p, u.slice(2, 4)); if (u[4]) await p.click(`.promo button[aria-label="${{ q: 'Dama', r: 'Torre', b: 'Alfil', n: 'Caballo' }[u[4]]}"]`) }
export async function drag(p: Page, u: string) { const a = await sq(p, u.slice(0, 2)), b = await sq(p, u.slice(2, 4)); await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 3 }); await p.mouse.move(b.x, b.y, { steps: 3 }); await p.mouse.up() }
export const st = (p: Page) => p.evaluate(() => JSON.parse(localStorage.getItem('tempo1')!))
export async function until<T>(f: () => Promise<T>, ms = 15000): Promise<T> { const t = Date.now(); for (;;) { const r = await f(); if (r) return r; if (Date.now() - t > ms) throw new Error('Tiempo agotado: ' + f); await new Promise(k => setTimeout(k, 60)) } }
