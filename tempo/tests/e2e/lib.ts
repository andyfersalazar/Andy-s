/** Utilidades de las pruebas en navegador: servidor, página vigilada y jugadas. */
import assert from 'node:assert/strict';
import { after, before } from 'node:test';
// @ts-expect-error módulo JS sin tipos
import { playwright } from '../../scripts/lib/browser.mjs';
// @ts-expect-error módulo JS sin tipos
import { serve } from '../../scripts/lib/serve.mjs';
import { Position, from, promo, sqName, to, uciToMove, type Move } from '../../src/core/chess';
import { Searcher } from '../../src/engine/search';

export type Page = any;
let browser: any, server: any;
export const url = (): string => server.url;
export function setup(): void {
  before(async () => { server = await serve('dist'); browser = await playwright().chromium.launch(); });
  after(async () => { await browser?.close(); server?.close(); });
}
export interface Opts { w?: number; h?: number; state?: Record<string, unknown>; fast?: boolean; hash?: string; dark?: boolean; dpr?: number; reduced?: boolean;
  /** Fija el azar de la página: el rival juega siempre la misma partida. */
  seed?: number }
export const seen: string[] = [];
/** Abre la aplicación; cualquier error de consola hace fallar la prueba al cerrar. */
export async function open(o: Opts = {}): Promise<{ page: Page; done: () => Promise<void>; ctx: any; errors: string[] }> {
  const ctx = await browser.newContext({ viewport: { width: o.w ?? 390, height: o.h ?? 844 }, deviceScaleFactor: o.dpr ?? 1, hasTouch: (o.w ?? 390) < 900, locale: 'es-ES', permissions: ['clipboard-read', 'clipboard-write'], reducedMotion: o.reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage(), errors: string[] = [];
  page.on('console', (m: any) => { if (['error', 'warning'].includes(m.type())) errors.push(m.text()); });
  page.on('response', (r: any) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  page.on('pageerror', (e: Error) => errors.push(e.message));
  if (o.seed) await page.addInitScript((n: number) => { let a = n; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, o.seed);
  await page.addInitScript('globalThis.__name = f => f'); // auxiliar que añade tsx
  await page.addInitScript(({ st, fast }: any) => {
    if (fast) (globalThis as any).__tempoFast = true;
    if (st && !sessionStorage.getItem('sembrado')) { sessionStorage.setItem('sembrado', '1'); localStorage.setItem('tempo:v1', JSON.stringify({ v: 1, intro: true, ...st })); }
  }, { st: o.state === undefined ? {} : o.state, fast: o.fast ?? true });
  await page.goto(server.url + (o.hash ? '#' + o.hash : ''));
  await page.waitForSelector('h1');
  return { page, ctx, errors, done: async () => { assert.deepEqual(errors, [], 'errores en la consola'); await ctx.close(); } };
}
/** Lo guardado en el dispositivo (se escribe con 60 ms de margen). */
export const st = async (page: Page): Promise<any> => { await page.waitForTimeout(90); return page.evaluate(() => JSON.parse(localStorage.getItem('tempo:v1') ?? '{}')); };
export async function hop(page: Page, hash: string): Promise<void> { await page.evaluate((h: string) => { location.hash = '#' + h; }, hash); await page.waitForTimeout(350); }

/** Toca origen y destino como lo haría un dedo. */
export async function tap(page: Page, uci: string): Promise<void> {
  const box = await page.locator('.board').first().boundingBox(), flip = await page.evaluate(() => { const a = document.querySelector('[data-s=a1]')!.getBoundingClientRect(), b = document.querySelector('[data-s=h8]')!.getBoundingClientRect(); return a.left > b.left; });
  const c = (s: string) => { let f = s.charCodeAt(0) - 97, r = 8 - +s[1]; if (flip) { f = 7 - f; r = 7 - r; } return [box.x + (f + 0.5) * box.width / 8, box.y + (r + 0.5) * box.height / 8]; };
  for (const s of [uci.slice(0, 2), uci.slice(2, 4)]) { const [x, y] = c(s); await page.mouse.click(x, y); await page.waitForTimeout(40); }
  if (uci[4]) await page.click(`.promo [aria-label=${({ q: 'dama', r: 'torre', b: 'alfil', n: 'caballo' } as any)[uci[4]]}]`);
}
export async function drag(page: Page, a: string, b: string): Promise<void> {
  const m = async (s: string) => { const r = await page.locator(`[data-s=${s}]`).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; }, [x0, y0] = await m(a), [x1, y1] = await m(b);
  await page.mouse.move(x0, y0); await page.mouse.down(); await page.mouse.move((x0 + x1) / 2, (y0 + y1) / 2, { steps: 4 }); await page.mouse.move(x1, y1, { steps: 4 }); await page.mouse.up();
}
export const uci = (m: Move): string => sqName(from(m)) + sqName(to(m)) + (promo(m) ? '.pnbrq'[promo(m)] : '');

const brain = new Searcher();
/** Posición actual según lo guardado en el dispositivo. */
export async function position(page: Page): Promise<{ pos: Position; n: number; color: number } | null> {
  const g = (await st(page)).current; if (!g) return null;
  const p = new Position(g.start); for (const m of g.moves) p.make(m);
  return { pos: p, n: g.moves.length, color: g.color };
}
/** Espera el turno propio y elige jugada: buena, o un error a propósito. */
export async function choose(page: Page, how: 'bien' | 'mal' = 'bien'): Promise<string | null> {
  for (let i = 0; i < 200; i++) {
    if (await page.locator('.endcard').count()) return null;
    const p = await position(page), color = p?.color ?? (await page.evaluate(() => (document.querySelector('[data-s=a1]')!.getBoundingClientRect().left > document.querySelector('[data-s=h8]')!.getBoundingClientRect().left ? 1 : 0)));
    const pos = p?.pos ?? new Position();
    if (pos.turn === color && !(await page.locator('.who .dots').count())) {
      brain.pos = pos; brain.blind = null;
      const l = brain.analyse({ depth: how === 'bien' ? 5 : 3, ms: 250, margin: how === 'bien' ? 0 : 3000 });
      if (how === 'bien') return uci(l[0].move);
      const bad = l.filter(x => x.score > -20000 && x.score <= l[0].score - 250); return uci((bad[0] ?? l.at(-1)!).move);
    }
    await page.waitForTimeout(50);
  }
  throw new Error('el turno no llega');
}
export { assert, uciToMove };
