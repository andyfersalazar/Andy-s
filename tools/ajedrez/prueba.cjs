// Prueba de extremo a extremo. uso: node prueba.cjs <url> <carpeta capturas> <parte>
const { chromium } = require('playwright'), [, , URL0, OUT, PART] = process.argv
const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) process.exitCode = 1 }
;(async () => {
  const { Chess } = await import('../../public/ajedrez/js/vendor/chess.js'), { LESSONS } = await import('../../public/ajedrez/js/data-lecciones.js'), { OPENINGS, MASTERS } = await import('../../public/ajedrez/js/data-juego.js')
  const b = await chromium.launch(), x = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), p = await x.newPage()
  p.on('pageerror', e => ok(false, 'error de página: ' + e.message + (e.stack || '').split('\n')[1]))
  const w = ms => p.waitForTimeout(ms), shot = n => p.screenshot({ path: `${OUT}/${n}.png` }), st = () => p.evaluate(() => JSON.parse(localStorage.getItem('tempo.v1') || '{}')), a = s => p.locator(`[data-a="${s}"]`).first().click()
  const xy = async s => { const r = await p.locator('#view .board').boundingBox(), fl = await p.evaluate(() => document.querySelector('#view .coords .fl').textContent === 'h'); let f = 'abcdefgh'.indexOf(s[0]), k = 8 - s[1]; if (fl) { f = 7 - f; k = 7 - k } return [r.x + (f + .5) * r.width / 8, r.y + (k + .5) * r.height / 8] }
  const tap = async s => p.touchscreen.tap(...await xy(s)), mv = async m => { await tap(m.slice(0, 2)); await tap(m.slice(2, 4)); if (m[4]) { await w(80); await p.locator('.promo button').nth('qnrb'.indexOf(m[4])).click() } }
  const drag = async (A, B, mid) => { const [q, r] = await xy(A), [s, t] = await xy(B); await p.mouse.move(q, r); await p.mouse.down(); for (let i = 1; i <= 8; i++) { await p.mouse.move(q + (s - q) * i / 8, r + (t - r) * i / 8); await w(16) } if (mid) await mid(); await p.mouse.up() }
  await p.goto(URL0); await w(700)
  const go = async (h, ms = 600) => { await p.evaluate(h => location.hash = h, h); await w(ms) }
  if (!PART || PART == 1) { // partida con entrenador
    await go('jugar'); await a('bot:nilo'); await a('start'); await w(700); await tap('e2'); await w(260); await shot('sel'); ok(await p.locator('.dot').count() === 2, 'dos destinos para e2')
    await drag('e2', 'e4', () => shot('drag')); await w(300); ok((await st()).live.san[0] === 'e4', 'arrastre e2-e4')
    await p.waitForFunction(() => JSON.parse(localStorage.getItem('tempo.v1')).live.san.length === 2, null, { timeout: 9000 }); ok(true, 'el rival responde'); await w(500)
    await mv('d1h5'); await w(700); const s1 = (await st()).live.san; ok(s1[2] === 'Qh5', 'toque Dh5: ' + s1.join(' ')); await w(2200); await shot('coach')
    if (await p.locator('[data-a=keep]').count()) await a('keep'); await w(1500); await a('undo'); await w(500); const s2 = (await st()).live.san.length; ok(s2 === 2, 'deshacer vuelve a mi turno ' + s2); await w(600); await a('hint'); await w(500); ok(await p.locator('.ex.hint').count() === 1, 'pista'); await a('hint'); await w(400); ok(await p.locator('.ar').count() === 1, 'flecha de pista'); await shot('hint')
    // termina la partida con el motor de la propia página como aliado
    const t0 = Date.now(); let n = 0; while (Date.now() - t0 < 45000 && (await st()).live) { const L = (await st()).live; if (L.san.length % 2 === 0) { await a('hint').catch(() => {}); await w(150); await a('hint').catch(() => {}); await w(120); const u = await p.evaluate(() => { const e = document.querySelector('.ar path:not(.hd)'); if (!e) return null; const m = e.getAttribute('d').match(/-?[\d.]+/g).map(Number); return m }); if (u) { const [x0, y0, x1, y1] = u, d = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / d, uy = (y1 - y0) / d, sq = (x, y) => 'abcdefgh'[Math.floor(x)] + (8 - Math.floor(y)); await tap(sq(x0 - ux * .28, y0 - uy * .28)); await tap(sq(x1 + ux * .42, y1 + uy * .42)); await w(60); if (await p.locator('.promo button').count()) await p.locator('.promo button').first().click(); n++ } } if (await p.locator('[data-a=keep]').count()) await a('keep').catch(() => {}); await w(120) }
    const E = await st(); ok(!E.live && E.games.length === 1, `partida terminada en ${n} jugadas: ${E.games[0]?.why} res ${E.games[0]?.res}`); await w(600); await shot('mate'); await w(1700); await shot('fin'); if (E.live) return b.close()
    await p.locator('.sheet [data-a=review]').click(); await p.waitForSelector('.sum .kpis', { timeout: 40000 }); await w(400); await shot('rev'); for (let i = 0; i < 7; i++) { await a('to:next'); await w(60) } await w(1500); await shot('rev2'); ok(true, 'revisión completa')
  }
  if (!PART || PART == 2) { // lecciones y aperturas
    const skip = l => l.steps.some(s => s.theme || s.play)
    for (const l of LESSONS.filter(l => !skip(l))) {
      await p.evaluate(() => location.hash = 'aprender'); await w(120); await p.evaluate(id => { const e = document.querySelector(`[data-a="les:${id}"]`); e.closest('details') && (e.closest('details').open = true); e.click() }, l.id); await w(420); let bad = 0
      for (const [i, s] of l.steps.entries()) {
        if (s.stars) { const c = new Chess(s.fen, { skipValidation: true }); for (const g of s.stars) { const seen = new Map([[c.fen().split(' ')[0], []]]), Q = [c.fen()]; let R = null; while (Q.length && !R) { const f = Q.shift(), k = seen.get(f.split(' ')[0]); const d = new Chess(f, { skipValidation: true }); for (const m of d.moves({ verbose: true })) { const e = new Chess(f, { skipValidation: true }); e.move(m); const q = e.fen().split(' '); q[1] = 'w'; q[3] = '-'; const nf = q.join(' '); if (seen.has(q[0])) continue; seen.set(q[0], [...k, m.from + m.to]); if (m.to === g) { R = [...k, m.from + m.to]; c.load(nf, { skipValidation: true }); break } if (k.length < 5) Q.push(nf) } } if (!R) { bad = `estrella ${g}`; break } for (const m of R) { await mv(m); await w(330) } } }
        else if (s.q) await a('ans:' + s.a)
        else if (s.s) { const M = s.s.split(' '); for (let k = 0; k < M.length; k += 2) { await mv(M[k]); await w(k + 1 < M.length ? 900 : 200) } }
        else await mv(s.do[0])
        try { await p.locator('[data-a=next]').click({ timeout: 2500 }) } catch { bad ||= 'paso ' + (i + 1); break } await w(240)
      }
      await w(150); ok(!bad && (await st()).les[l.id] === 3, `lección ${l.id} ${bad || ''}`)
    }
    await shot('leccionfin')
  }
  if (!PART || PART == 3) { // aperturas, maestras, táctica
    for (const o of OPENINGS.slice(0, 2).concat(OPENINGS[6])) { await go('aprender', 150); await a('tab:aperturas'); await a('op:' + o.id); await w(500); const c = new Chess(), M = o.m.split(' '); if (o.side === 'b') await w(900); for (const [i, s] of M.entries()) { const m = c.move(s); if (m.color === o.side) { await mv(m.from + m.to); await w(1150) } } await w(400); ok((await st()).op[o.id] === 1, 'apertura ' + o.id) } await shot('linea')
    const g = MASTERS[0]; await go('aprender', 150); await a('tab:maestras'); await a('mas:' + g.id); await w(500); const c = new Chess(); for (const [i, s] of g.pgn.split(' ').entries()) { const m = c.move(s); if (i >= g.from && m.color === g.side) { await mv(m.from + m.to); await w(1050) } } await w(500); ok((await st()).mas[g.id] === 100, 'maestra al 100 %'); await shot('maestra')
  }
  if (!PART || PART == 4) { // táctica, contrarreloj, reto diario, estilos, tema oscuro
    const Z = await p.evaluate(() => fetch('data/ejercicios.json').then(r => r.json())), fenOf = () => p.evaluate(() => { const o = {}; document.querySelectorAll('#view .pc:not(.dead)').forEach(e => { const [, x, y] = e.style.transform.match(/translate3d\((-?[\d.]+)%, ?(-?[\d.]+)%/); o[Math.round(x / 100) + ',' + Math.round(y / 100)] = e.querySelector('.im').className.match(/[wb][KQRBNP]/)[0] }); const fl = document.querySelector('#view .coords .fl').textContent === 'h'; let f = []; for (let y = 0; y < 8; y++) { let r = '', n = 0; for (let x = 0; x < 8; x++) { const q = o[(fl ? 7 - x : x) + ',' + (fl ? 7 - y : y)]; if (!q) n++; else { if (n) r += n; n = 0; r += q[0] === 'w' ? q[1] : q[1].toLowerCase() } } f.push(r + (n || '')) } return f.join('/') })
    const solve = async () => { const f = await fenOf(), z = Z.find(q => q.f.startsWith(f + ' ')); if (!z) return false; const M = z.s.split(' '); for (let k = 0; k < M.length; k += 2) { await mv(M[k]); await w(k + 1 < M.length ? 950 : 150) } return true }
    ok(await solve(), 'reto del día'); await w(500); ok(!!(await st()).daily, 'reto guardado'); await shot('reto')
    await go('tactica', 1000); for (let i = 0; i < 3; i++) { ok(await solve(), 'táctica ' + i); await w(200); if (i === 2) await shot('tactica'); await a('next'); await w(600) } ok((await st()).puz.ok >= 3, 'elo táctica ' + (await st()).puz.r)
    await go('hoy'); await a('rush'); await w(900); for (let i = 0; i < 4; i++) { await solve(); await w(700) } await shot('rush'); const n = await p.locator('.rs').textContent(); ok(+n === 4, 'contrarreloj ' + n)
    await go('estilo'); await a('set:theme:dark'); await a('mix:salon'); await w(700); await shot('dark'); await go('jugar'); await shot('dark2'); await a('start'); await w(900); await shot('dark3'); await go('hoy'); await shot('dark4')
  }
  if (!PART || PART == 5) { // premovimiento, coronación, final, dos jugadores, PGN, progreso, reloj
    await go('jugar'); await a('bot:tempo'); await a('set:mode:rated'); await a('set:time:180+2'); await a('start'); await w(700); await mv('a2a3'); await w(500); await mv('b2b3'); ok(await p.locator('.pm').count() === 2 || (await st()).live.san.length >= 2, 'premovimiento marcado'); await w(2500); const L = (await st()).live; ok(L.san[2] === 'b3', 'premovimiento jugado: ' + L.san.join(' ')); ok(L.clk.w < 182100 && L.clk.w > 170000, 'reloj ' + Math.round(L.clk.w)); await shot('premove')
    await a('resign'); await a('yes'); await w(1500); ok(!(await st()).live, 'rendición'); await p.locator('.sheet [data-a=exit]').click(); await w(300)
    await a('two'); await w(700); for (const m of ['f2f3', 'e7e5', 'g2g4', 'd8h4']) { await mv(m); await w(420) } await w(2300); ok(/Ganan negras/.test(await p.locator('.sheet').textContent()), 'dos jugadores, mate del loco'); await p.locator('.sheet [data-a=exit]').click()
    await go('revision'); await a('more'); await p.fill('#pega', '8/P6k/8/8/8/8/8/K7 w - - 0 1'); await a('load'); await w(500); await mv('a7a8q'); await w(700); ok(await p.locator('#view .im.wQ').count() === 1, 'coronación'); await a('more'); await p.fill('#pega', '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 *'); await a('load'); await p.waitForSelector('.sum .kpis', { timeout: 20000 }); ok(await p.locator('.moves button').count() === 6, 'PGN cargado')
    await go('aprender'); await a('les:tyr').catch(() => {}); await go('aprender'); await a('tab:finales'); await a('fin:dama'); await w(600); await mv('d1d3'); await w(1500); ok(await p.locator('.nm').textContent() === '1', 'final contra el motor'); await a('undo'); await w(400); ok(await p.locator('.nm').textContent() === '0', 'deshacer en final')
    const code = await p.evaluate(async () => (await import('./js/store.js')).backup()); await go('perfil'); await shot('perfil'); await a('wipe'); await a('yes'); await w(400); ok((await st()).games.length === 0, 'borrado'); await go('perfil'); await a('restore'); await p.fill('#datos', code); await a('ok'); await w(400); ok((await st()).games.length === 2, 'progreso recuperado')
  }
  await b.close()
})()
