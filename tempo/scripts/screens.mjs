/**
 * Captura las pantallas principales en claro y oscuro, a 360×640, 390×844 y escritorio,
 * y monta una lámina por combinación en resultados/capturas/. Uso: npm run capturas [-- claro-360 …]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { playwright } from './lib/browser.mjs';
import { serve } from './lib/serve.mjs';

const OUT = 'resultados/capturas', SIZES = { 360: [360, 640], 390: [390, 844], escritorio: [1280, 800] }, only = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
const srv = await serve('dist'), browser = await playwright().chromium.launch(), problems = [];
const day = n => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const elo = [600, 566, 598, 640, 618, 655, 690, 672, 701, 744, 721, 758, 790, 771, 806, 842, 828, 861];
const seed = theme => ({
  v: 1, created: day(20), intro: true, elo: 861, eloGames: 18, peak: 861, pElo: 940, pCount: 74, eloLog: elo.map((e, i) => [day(18 - i), e]), settings: { theme },
  streak: { count: 5, best: 9, last: day(0), shields: 1, used: [day(3)] }, days: Object.fromEntries([0, 1, 2, 4, 5, 8, 9, 10].map(n => [day(n), { games: 1 + (n % 2), wins: n % 2, puzzles: 8, solved: 6, lessons: 1, ms: 9e5, elo: 861 - n * 9 }])),
  weak: { horquilla: { miss: 5, ok: 3 }, colgada: { miss: 6, ok: 9 }, clavada: { miss: 3, ok: 1 } }, lastErrors: ['horquilla'], path: Object.fromEntries(['leccion-valor', 'leccion-defender', 'tema-colgada', 'leccion-cambios', 'leccion-apertura', 'rival-carmen', 'tema-mate1', 'leccion-pasillo', 'final-dama', 'rival-nico'].map(k => [k, day(2)])),
  rivals: { nico: [4, 0, 1], carmen: [3, 1, 3], tomas: [1, 0, 4] }, badges: { primera: day(18), victoria: day(17), reto: day(12), racha3: day(9), racha7: day(3) }, rush: 14,
});
// Mate de Légal: el alfil toma la dama y deja caer la partida.
const GAME = 'e2e4 e7e5 g1f3 d7d6 f1c4 c8g4 b1c3 g7g6 f3e5 g4d1 c4f7 e8e7 c3d5'.split(' ');

async function shoot(theme, size) {
  const [w, h] = SIZES[size], ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: w < 900, locale: 'es-ES' }), p = await ctx.newPage(), shots = [], id = `${theme}-${size}`;
  p.on('console', m => { if (['error', 'warning'].includes(m.type())) problems.push(id + ': ' + m.text()); }); p.on('pageerror', e => problems.push(id + ': ' + e.message));
  await p.addInitScript(s => { globalThis.__tempoFast = true; if (!localStorage.getItem('tempo:v1')) localStorage.setItem('tempo:v1', JSON.stringify(s)); }, seed(theme));
  const wait = ms => p.waitForTimeout(ms), go = async x => { await p.evaluate(v => { location.hash = '#' + v; }, x); await wait(450); }, snap = async n => { await wait(150); shots.push([n, (await p.screenshot({ type: 'jpeg', quality: 88 })).toString('base64')]); };
  const mv = async u => { for (const s of [u.slice(0, 2), u.slice(2, 4)]) { await p.locator(`[data-s=${s}]`).click({ force: true }); await wait(40); } };
  await p.goto(srv.url); await p.waitForSelector('.hoy-b .pc'); await wait(700); await snap('Hoy');
  await go('jugar'); await snap('Jugar');
  await p.click('button:has-text("Color al azar")'); await p.click('[role=dialog] >> text=Blancas'); await p.click('.riv button >> nth=1'); await p.click('.btn:has-text("Jugar con")'); await p.waitForSelector('.board');
  await mv('e2e4'); await p.waitForSelector('text=Plan.', { timeout: 9000 }); await wait(300); await snap('Entrenador');
  await mv('d1h5'); try { await p.waitForSelector('text=/Repensar|Plan\\./', { timeout: 6000 }); } catch { /* jugada tolerada */ } await wait(400); await snap('Aviso');
  // Una partida real para la revisión. Primero Progreso, para que la aplicación cree su base de partidas.
  await go('progreso'); await wait(400);
  await p.evaluate(async ([ucis]) => {
    const sq = s => (+s[1] - 1) * 16 + s.charCodeAt(0) - 97, caps = new Set(['f3e5', 'g4d1', 'c4f7']);
    const moves = ucis.map((u, i) => sq(u.slice(0, 2)) | (sq(u.slice(2, 4)) << 7) | ((caps.has(u) ? 1 : 0) + (['e2e4', 'e7e5'].includes(u) ? 8 : 0)) << 17);
    const db = await new Promise(r => { const q = indexedDB.open('tempo', 1); q.onsuccess = () => r(q.result); });
    const put = g => new Promise(r => { const t = db.transaction('partidas', 'readwrite'); t.objectStore('partidas').put(g); t.oncomplete = r; });
    const base = { start: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', moves, mode: 'rival', opening: 'Defensa Philidor' };
    await put({ ...base, id: 'demo', at: Date.now() - 36e5, color: 1, rival: 'tomas', rivalName: 'Tomás', rivalElo: 850, result: 0, why: 'por jaque mate', rated: true, eloAfter: 861, eloDelta: -19 });
    await put({ ...base, id: 'demo2', at: Date.now() - 9e7, color: 0, rival: 'carmen', rivalName: 'Carmen', rivalElo: 600, result: 1, why: 'por jaque mate', rated: true, eloAfter: 880, eloDelta: 33 });
  }, [GAME]);
  await go('revision-demo'); await p.waitForSelector('.story', { timeout: 30000 }); await wait(300); await snap('Revisión');
  await p.click('.btn:has-text("clave")'); await wait(500); await snap('Momento clave');
  await go('entrenar'); await snap('Camino'); await p.click('text=Explorar'); await p.fill('[type=search]', 'torres'); await wait(120); await snap('Buscador');
  await go('leccion-clavada'); await snap('Lección'); await go('ejercicios-tema-horquilla'); await wait(800); await snap('Ejercicio');
  await go('apertura-italiana'); await p.click('text=Aprender la línea'); await wait(400); await snap('Apertura');
  await go('editor'); await wait(200); await snap('Editor'); await go('progreso'); await wait(200); await snap('Progreso'); await go('ajustes'); await snap('Ajustes');
  await ctx.close();
  // Lámina con todas las pantallas.
  const cols = w > 900 ? 3 : 7, cw = w > 900 ? 620 : w * 0.72, rows = Math.ceil(shots.length / cols), m = await browser.newPage({ viewport: { width: Math.round(cols * (cw + 20) + 20), height: Math.round(rows * (cw * h / w + 46) + 20) } });
  await m.setContent(`<style>body{margin:0;background:#c9ced3;font:600 15px system-ui;padding:20px 0 0 20px;display:flex;flex-wrap:wrap;gap:16px 20px}figure{margin:0;width:${cw}px}img{width:100%;border-radius:10px;display:block;margin-top:6px}</style>${shots.map(([n, b]) => `<figure>${n}<img src="data:image/jpeg;base64,${b}"></figure>`).join('')}`);
  await m.waitForTimeout(200); writeFileSync(`${OUT}/${id}.jpg`, await m.screenshot({ type: 'jpeg', quality: 82, fullPage: true })); await m.close();
  if (process.env.SUELTAS) for (const [n, b] of shots) writeFileSync(`${process.env.SUELTAS}/${id}-${n.normalize('NFD').replace(/[^\w]/g, '')}.jpg`, Buffer.from(b, 'base64'));
}
await Promise.all(['claro', 'oscuro'].flatMap(t => Object.keys(SIZES).map(s => [t, s])).filter(([t, s]) => !only.length || only.includes(`${t}-${s}`)).map(([t, s]) => shoot(t, s)));
await browser.close(); srv.close();
console.log(problems.length ? 'PROBLEMAS\n' + problems.join('\n') : 'láminas listas, consola limpia');
process.exit(problems.length ? 1 : 0);
