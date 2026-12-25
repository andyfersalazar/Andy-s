/**
 * Mide los criterios de aceptación sobre dist/ y guarda resultados/mediciones.json.
 * Condiciones: 360×640, procesador 4× más lento y «4G lenta» (1,6 Mb/s, 150 ms), como Lighthouse.
 */
import { mkdirSync, writeFileSync, existsSync, readFileSync, rmdirSync } from 'node:fs';
import { playwright } from './lib/browser.mjs';
import { serve } from './lib/serve.mjs';

const { chromium } = playwright(), srv = await serve('dist'), out = {}, RUNS = 5;
const NET = { offline: false, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8, latency: 150 };
const med = a => [...a].sort((x, y) => x - y)[a.length >> 1], ms = x => Math.round(x);
const browser = await chromium.launch();
const seed = intro => intro && { v: 1, intro: true, elo: 900, pElo: 900 };

async function fresh(state) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'es-ES' });
  await ctx.addInitScript(s => {
    if (s && !localStorage.getItem('tempo:v1')) localStorage.setItem('tempo:v1', JSON.stringify(s));
    // Utilizable: contenido principal pintado, botón presente y el hilo libre para responder.
    const look = () => { const b = document.querySelector('.hoy .btn, .hoy .item'), ok = b && (!document.querySelector('.hoy-t') || document.querySelector('.hoy-b .board .pc')); if (ok) requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = () => { window.__util ??= performance.now(); }; c.port2.postMessage(0); }); else requestAnimationFrame(look); };
    requestAnimationFrame(look);
  }, state || null);
  return ctx;
}
async function load(ctx, slow = true) {
  const p = await ctx.newPage(), c = await ctx.newCDPSession(p);
  await c.send('Network.enable');
  if (slow) { await c.send('Network.emulateNetworkConditions', NET); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
  await p.goto(srv.url, { waitUntil: 'commit' });
  await p.waitForFunction(() => window.__util && performance.getEntriesByName('first-contentful-paint').length, null, { timeout: 30000 });
  const r = await p.evaluate(() => ({ fcp: performance.getEntriesByName('first-contentful-paint')[0].startTime, util: window.__util }));
  return { p, c, ...r };
}

// 1. Primera visita (persona nueva y persona con progreso pero sin caché) y siguientes aperturas.
for (const [name, state] of [['nuevo', null], ['conProgreso', seed(true)]]) {
  const f = [], u = [];
  for (let i = 0; i < RUNS; i++) { const ctx = await fresh(state), r = await load(ctx); f.push(r.fcp); u.push(r.util); await ctx.close(); }
  out[name] = { primeraSenal: ms(med(f)), primeraSenalPeor: ms(Math.max(...f)), utilizable: ms(med(u)), utilizablePeor: ms(Math.max(...u)) };
}
{
  const ctx = await fresh(seed(true)), a = await load(ctx, false);
  await a.p.evaluate(() => navigator.serviceWorker.ready); await a.p.waitForFunction(async () => (await caches.keys()).some(k => k.includes('motor')) && !!(await caches.match('motor/stockfish-19-lite-single.wasm')), null, { timeout: 20000, polling: 200 });
  await a.p.close();
  const f = [], u = [];
  for (let i = 0; i < RUNS; i++) { const r = await load(ctx); f.push(r.fcp); u.push(r.util); await r.p.close(); }
  out.siguientes = { primeraSenal: ms(med(f)), utilizable: ms(med(u)), utilizablePeor: ms(Math.max(...u)) };
  // Sin conexión de verdad.
  await ctx.setOffline(true);
  const p = await ctx.newPage(); await p.goto(srv.url); await p.waitForSelector('.hoy .btn');
  await p.goto(srv.url + '#final-dama'); await p.click('text=Jugar contra el motor'); await p.waitForSelector('.coach .btn');
  out.sinConexion = 'abre, navega y juega';
  await ctx.close();
}

// 2. Fluidez: jugadas, arrastre, menús y cambio de pantalla con el procesador 4× más lento.
{
  const ctx = await fresh({ ...seed(true), settings: { sound: true } }), p = await ctx.newPage(), c = await ctx.newCDPSession(p);
  await p.goto(srv.url + '#jugar'); await p.waitForSelector('.riv'); await p.waitForTimeout(1500);
  await p.click('text=Dos jugadores'); await p.waitForSelector('.board'); await p.waitForTimeout(600);
  await c.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.evaluate(() => { window.__f = []; let l = 0; const t = n => { if (l) window.__f.push(n - l); l = n; window.__r = requestAnimationFrame(t); }; requestAnimationFrame(t); });
  const at = async s => { const r = await p.locator(`[data-s=${s}]`).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const parts = {}, cut = async n => { parts[n] = await p.evaluate(() => { const f = window.__f; window.__f = []; return f; }); };
  await p.waitForTimeout(200); await cut('_');
  for (const m of ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'e1g1', 'g8f6', 'd2d4', 'e5d4']) { for (const s of [m.slice(0, 2), m.slice(2)]) { const [x, y] = await at(s); await p.mouse.click(x, y); } await p.waitForTimeout(260); }
  await cut('jugadas');
  for (const [a, b] of [['f3', 'd4'], ['c5', 'd4'], ['d1', 'd4']]) { const [x0, y0] = await at(a), [x1, y1] = await at(b); await p.mouse.move(x0, y0); await p.mouse.down(); for (let i = 1; i <= 24; i++) { await p.mouse.move(x0 + (x1 - x0) * i / 24 + Math.sin(i) * 14, y0 + (y1 - y0) * i / 24, {}); await p.waitForTimeout(8); } await p.mouse.up(); await p.waitForTimeout(240); }
  await cut('arrastre');
  for (let i = 0; i < 3; i++) { await p.click('[aria-label="Opciones de la partida"]'); await p.waitForTimeout(300); await p.keyboard.press('Escape'); await p.waitForTimeout(150); }
  await cut('menus');
  for (const h of ['hoy', 'jugar', 'entrenar', 'progreso', 'hoy', 'entrenar']) { await p.evaluate(x => { location.hash = '#' + x; }, h); await p.waitForTimeout(380); }
  await cut('pantallas'); delete parts._;
  const sum = f => ({ fotogramas: f.length, fps: +(1000 / (f.reduce((a, b) => a + b, 0) / f.length)).toFixed(1), peor: +Math.max(...f).toFixed(1), masDe34: f.filter(x => x > 34).length });
  out.fluidez = { ...Object.fromEntries(Object.entries(parts).map(([k, f]) => [k, sum(f)])), total: sum(Object.values(parts).flat()) };
  await ctx.close();
}
await browser.close();

// 3. Consejo del entrenador con TODO el navegador (hilos y motores incluidos) limitado por el sistema.
{
  const cg = '/sys/fs/cgroup/tempo-medir'; let how = 'sin límite de CPU disponible';
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 360, height: 640 } }), p = await ctx.newPage();
  await p.addInitScript(() => { window.__tempoFast = true; localStorage.getItem('tempo:v1') || localStorage.setItem('tempo:v1', JSON.stringify({ v: 1, intro: true, elo: 600, pElo: 600 })); });
  await p.goto(srv.url + '#rival-nico'); await p.waitForSelector('.riv'); await p.click('text=Color al azar'); await p.click('[role=dialog] >> text=Blancas'); await p.waitForTimeout(300);
  await p.click('.btn:has-text("Jugar con")'); await p.waitForTimeout(2500);
  try {
    // 35 % de un núcleo de servidor por hilo principal y motor equivale, con margen, a un móvil de gama media.
    mkdirSync(cg); writeFileSync(cg + '/cpu.max', `${+(process.env.CUOTA ?? 50) * 1000} 100000`);
    const pids = readFileSync('/proc/self/task/' + process.pid + '/children', 'utf8').trim().split(' '), all = []; const walk = x => { all.push(x); try { for (const t of readFileSync(`/proc/${x}/task/${x}/children`, 'utf8').trim().split(' ').filter(Boolean)) walk(t); } catch { /* ya no existe */ } };
    pids.filter(Boolean).forEach(walk); for (const x of all) try { writeFileSync(cg + '/cgroup.procs', x); } catch { /* hilo terminado */ }
    how = `navegador entero limitado al ${process.env.CUOTA ?? 50} % de un núcleo`;
  } catch (e) { how += ` (${e.code ?? e.message})`; }
  await p.evaluate(() => {
    window.__t = []; let t0 = 0; const el = document.querySelector('.game');
    new MutationObserver(() => { const wait = /Leyendo la posición/.test(el.textContent), ok = /Plan\./.test(el.textContent); if (wait && !t0) t0 = performance.now(); if (ok && t0) { window.__t.push(performance.now() - t0); t0 = 0; } }).observe(el, { childList: true, subtree: true, characterData: true });
  });
  // Acepta siempre la recomendación (flecha verde) para jugar una partida normal.
  for (let i = 0; i < 12; i++) {
    try { await p.waitForSelector('.ar-buena line', { timeout: i ? 9000 : 3000 }); } catch { if (i) break; }
    const mv = await p.evaluate(() => { const l = document.querySelector('.ar-buena line'); if (!l) return ['e2', 'e4']; const f = a => +l.getAttribute(a); const s = (x, y) => 'abcdefgh'[Math.floor(x)] + (8 - Math.floor(y)); const x1 = f('x1'), y1 = f('y1'), h = document.querySelector('.ar-buena path')?.getBBox(), g = h ? [h.x + h.width / 2, h.y + h.height / 2] : [f('x2'), f('y2')], d = Math.hypot(g[0] - x1, g[1] - y1); return [s(x1 - (g[0] - x1) / d * .2, y1 - (g[1] - y1) / d * .2), s(...g)]; });
    for (const s of mv) await p.locator(`[data-s=${s}]`).click({ force: true });
    await p.waitForTimeout(500);
  }
  const t = await p.evaluate(() => window.__t);
  out.entrenador = { condiciones: how, consejos: t.length, mediana: ms(med(t)), peor: ms(Math.max(...t)) };
  await b.close();
  try { if (existsSync(cg)) rmdirSync(cg); } catch { /* lo limpia el sistema */ }
}
srv.close();
mkdirSync('resultados', { recursive: true });
writeFileSync('resultados/mediciones.json', JSON.stringify({ fecha: new Date().toISOString().slice(0, 10), ...out }, null, 2) + '\n');
console.log(JSON.stringify(out, null, 1));
process.exit(0);
