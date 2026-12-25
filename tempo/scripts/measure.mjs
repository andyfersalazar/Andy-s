/**
 * Mide los criterios de aceptación sobre dist/ y guarda resultados/mediciones.json.
 * Condiciones: 360×640, procesador 4× más lento y «4G lenta» (1,6 Mb/s, 150 ms), como Lighthouse.
 */
import { mkdirSync, writeFileSync, existsSync, readFileSync, rmdirSync } from 'node:fs';
import { playwright } from './lib/browser.mjs';
import { serve } from './lib/serve.mjs';

const { chromium } = playwright(), srv = await serve('dist'), out = {}, RUNS = 5;
const NET = { offline: false, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8, latency: 150 };
// El navegador no emula el coste de abrir la conexión (DNS, TCP, TLS): se añade una vez, tres idas y vueltas.
const CONEXION = 450;
// Lighthouse lo compensa de forma más dura: multiplica por 3,75 la latencia de cada petición.
const NET_LH = { ...NET, latency: 150 * 3.75, downloadThroughput: NET.downloadThroughput * 0.9 };
const med = a => [...a].sort((x, y) => x - y)[a.length >> 1], ms = x => Math.round(x);
/** Partes a medir: carga, fluidez, entrenador. Sin argumentos, todas. */
const only = process.argv.slice(2), want = x => !only.length || only.includes(x);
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
async function load(ctx, slow = true, net = NET) {
  const p = await ctx.newPage(), c = await ctx.newCDPSession(p);
  await c.send('Network.enable');
  if (slow) { await c.send('Network.emulateNetworkConditions', net); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
  await p.goto(srv.url, { waitUntil: 'commit' });
  await p.waitForFunction(() => window.__util && performance.getEntriesByName('first-contentful-paint').length, null, { timeout: 30000 });
  const r = await p.evaluate(() => ({ fcp: performance.getEntriesByName('first-contentful-paint')[0].startTime, util: window.__util }));
  return { p, c, ...r };
}

// 1. Primera visita (persona nueva y persona con progreso pero sin caché) y siguientes aperturas.
if (want('carga')) for (const [name, state, net, extra] of [['nuevo', null, NET, 0], ['conProgreso', seed(true), NET, 0], ['nuevoConConexion', null, NET, CONEXION], ['conProgresoConConexion', seed(true), NET, CONEXION], ['nuevoLighthouse', null, NET_LH, 0], ['conProgresoLighthouse', seed(true), NET_LH, 0]]) {
  srv.ctl.conexion = extra;
  const f = [], u = [];
  for (let i = 0; i < RUNS; i++) { const ctx = await fresh(state), r = await load(ctx, true, net); f.push(r.fcp); u.push(r.util); await ctx.close(); }
  out[name] = { primeraSenal: ms(med(f)), primeraSenalPeor: ms(Math.max(...f)), utilizable: ms(med(u)), utilizablePeor: ms(Math.max(...u)) };
}
srv.ctl.conexion = 0;
if (want('carga')) {
  const ctx = await fresh(seed(true)), a = await load(ctx, false);
  await a.p.evaluate(() => navigator.serviceWorker.ready); for (let i = 0; i < 100 && !(await a.p.evaluate(async () => !!navigator.serviceWorker.controller && !!(await caches.match('motor/stockfish-19-lite-single.wasm')))); i++) await a.p.waitForTimeout(200);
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
if (want('fluidez')) {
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
if (want('entrenador')) {
  const v2 = existsSync('/sys/fs/cgroup/cgroup.controllers'), cg = v2 ? '/sys/fs/cgroup/tempo-medir' : '/sys/fs/cgroup/cpu/tempo-medir', cuota = +(process.env.CUOTA ?? 25); let how = 'sin límite de CPU disponible';
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 360, height: 640 } }), p = await ctx.newPage();
  await p.addInitScript(() => { window.__tempoFast = true; localStorage.getItem('tempo:v1') || localStorage.setItem('tempo:v1', JSON.stringify({ v: 1, intro: true, elo: 600, pElo: 600 })); });
  await p.goto(srv.url + '#rival-nico'); await p.waitForSelector('.riv'); await p.click('text=Color al azar'); await p.click('[role=dialog] >> text=Blancas'); await p.waitForTimeout(300);
  await p.click('.btn:has-text("Jugar con")'); await p.waitForTimeout(2500);
  try {
    // El consejo lo calcula un solo hilo: un cuarto de núcleo equivale al «procesador 4 veces más lento» de las otras medidas.
    if (!existsSync(cg)) mkdirSync(cg);
    // Periodos de 10 ms para repartir el freno con suavidad.
    if (v2) writeFileSync(cg + '/cpu.max', `${cuota * 100} 10000`); else { writeFileSync(cg + '/cpu.cfs_period_us', '10000'); writeFileSync(cg + '/cpu.cfs_quota_us', String(cuota * 100)); }
    const pids = readFileSync('/proc/self/task/' + process.pid + '/children', 'utf8').trim().split(' '), all = []; const walk = x => { all.push(x); try { for (const t of readFileSync(`/proc/${x}/task/${x}/children`, 'utf8').trim().split(' ').filter(Boolean)) walk(t); } catch { /* ya no existe */ } };
    pids.filter(Boolean).forEach(walk); for (const x of all) try { writeFileSync(cg + '/cgroup.procs', x); } catch { /* hilo terminado */ }
    how = `navegador entero limitado al ${cuota} % de un núcleo`;
  } catch (e) { how += ` (${e.code ?? e.message})`; }
  await p.evaluate(() => {
    window.__t = []; window.__t0 = 0; const el = document.querySelector('#main');
    new MutationObserver(() => { const wait = /Leyendo la posición/.test(el.textContent), ok = /Plan\./.test(el.textContent); if (wait && !window.__t0) window.__t0 = performance.now(); if (ok && window.__t0) { window.__t.push(performance.now() - window.__t0); window.__t0 = 0; } }).observe(el, { childList: true, subtree: true, characterData: true });
  });
  // Acepta siempre la recomendación (flecha verde) en tres partidas contra rivales distintos: apertura, medio juego y final.
  for (const rival of ['nico', 'lucia', 'mateo']) {
    if (rival !== 'nico') { // El consejo pendiente de la partida que se abandona no cuenta para la siguiente.
      await p.evaluate(r => { location.hash = '#rival-' + r; }, rival); await p.waitForSelector('.btn:has-text("Jugar con")'); await p.evaluate(() => { window.__t0 = 0; }); await p.waitForTimeout(300); await p.click('.btn:has-text("Jugar con")'); await p.waitForTimeout(400); const nueva = p.locator('[role=dialog] .btn'); if (await nueva.count()) await nueva.first().click(); }
    for (let i = 0; i < 16; i++) {
      try { await p.waitForSelector('.ar-buena', { timeout: i ? 9000 : 3000 }); } catch { if (i) break; }
      const u = await p.evaluate(() => document.querySelector('.ar-buena')?.dataset.m ?? 'e2e4');
      for (const s of [u.slice(0, 2), u.slice(2)]) await p.locator(`[data-s=${s}]`).click({ force: true });
      await p.waitForTimeout(300);
    }
  }
  const t = await p.evaluate(() => window.__t);
  // Prueba de que el límite se aplicó: periodos en los que el sistema frenó al navegador y CPU consumida.
  let freno = null;
  try { const st = Object.fromEntries(readFileSync(cg + '/cpu.stat', 'utf8').trim().split('\n').map(l => l.split(' '))); freno = { periodos: +st.nr_periods, frenados: +st.nr_throttled }; } catch { /* sin datos */ }
  // Sin prueba de freno no se afirma que lo hubo.
  if (!freno?.frenados) how = 'SIN límite de CPU: el freno no actuó';
  out.entrenador = { condiciones: how, freno, consejos: t.length, mediana: ms(med(t)), p95: ms([...t].sort((a, b) => a - b)[Math.floor(t.length * 0.95)]), peor: ms(Math.max(...t)), masDe1s: t.filter(x => x > 1000).length };
  await b.close();
  try { if (existsSync(cg)) rmdirSync(cg); } catch { /* lo limpia el sistema */ }
}
srv.close();
mkdirSync('resultados', { recursive: true });
const prev = existsSync('resultados/mediciones.json') ? JSON.parse(readFileSync('resultados/mediciones.json', 'utf8')) : {};
writeFileSync('resultados/mediciones.json', JSON.stringify({ ...prev, fecha: new Date().toISOString().slice(0, 10), ...out }, null, 2) + '\n');
console.log(JSON.stringify(out, null, 1));
process.exit(0);
