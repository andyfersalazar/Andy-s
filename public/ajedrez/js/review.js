// Revisión de partidas y tablero de análisis
import { Chess } from './vendor/chess.js'
import { Board } from './board.js'
import { S, save, srsAdd, reward, note } from './store.js'
import { register, go, $, ic, btn, esc, sheet, closeSheet, toast, say, layout, uci, copy } from './ui.js'
import { play } from './fx.js'
import * as E from './engine.js'
import { es, bot } from './play.js'
import { whyBad } from './ideas.js'
import { idea } from './coach.js'
import { openingName, NAMES, OPENINGS } from './data-juego.js'
const START = new Chess().fen()
const CLS = { book: ['·', 'Teoría'], great: ['!', 'Gran jugada'], best: ['★', 'La mejor'], good: ['✓', 'Buena'], inac: ['?!', 'Imprecisión'], mist: ['?', 'Error'], blun: ['??', 'Error grave'] }
const isBook = h => { const s = h.join(' '); return NAMES.some(([m]) => m === s || m.startsWith(s + ' ')) || OPENINGS.some(o => o.m === s || o.m.startsWith(s + ' ')) }
const acc = d => Math.max(0, Math.min(100, 103.1668 * Math.exp(-.04354 * Math.max(0, d)) - 3.1669))

register('revision', (v, P) => {
  E.bootDeep()
  const G = P.game, me = G?.me || 'w', c0 = new Chess(P.fen || START), main = [{ fen: c0.fen() }]; let vari = null, at = 0, gen = 0, alive = true
  for (const s of G?.san || P.san || []) { const m = c0.move(s); main.push({ fen: c0.fen(), m, over: c0.isGameOver(), mate: c0.isCheckmate() }) }
  const n = main.length - 1, full = n > 0
  layout(v, { title: G ? (G.bot ? `Tú – ${esc(bot(G.bot).name)}` : 'Dos jugadores') : 'Análisis', chrome: full ? 428 : 290, right: `<button class="ibtn" data-a="more" aria-label="Más opciones">${ic('dots')}</button>`, ev: true,
    side: `<div class="coach"></div>${full ? '<svg class="graph" preserveAspectRatio="none" viewBox="0 0 100 100" role="img" aria-label="Ventaja a lo largo de la partida"></svg><div class="sum"></div>' : ''}<div class="moves"></div><div class="acts"><button class="act" data-a="to:first">${ic('first')}Inicio</button><button class="act" data-a="to:prev">${ic('back')}Atrás</button><button class="act" data-a="to:next">${ic('next')}Adelante</button><button class="act" data-a="flip">${ic('flip')}Girar</button></div>` })
  const b = new Board($('.bw', v), { white: me === 'w', coords: S.set.coords, onSay: say, onMove: (mv, dragged) => { const p = cur(), c = new Chess(p.fen), m = c.move(mv), nx = !vari && main[at + 1]; if (nx && nx.m.san === m.san) return step(1, dragged); vari = vari ? vari.slice(0, vari.i + 1) : Object.assign([p], { i: 0 }); vari.push({ fen: c.fen(), m, over: c.isGameOver(), mate: c.isCheckmate() }); vari.i = vari.length - 1; b.play(m, { dragged, check: c.inCheck(), mate: c.isCheckmate() }); show() } })
  const cur = () => vari ? vari[vari.i] : main[at]
  b.set(main[0].fen, { animate: false })
  function step(d, dragged) {
    if (vari) { const t = vari.i + d; if (t <= 0) { vari = null; b.set(main[at].fen, { last: lm() }) } else if (t < vari.length) { vari.i = t; d > 0 ? b.play(vari[t].m, { check: new Chess(vari[t].fen).inCheck(), mate: vari[t].mate }) : b.set(vari[t].fen, { last: lm() }) } return show() }
    const t = at + d; if (t < 0 || t > n) return; at = t; d === 1 ? b.play(main[t].m, { dragged, check: /\+/.test(main[t].m.san), mate: main[t].mate }) : b.set(main[t].fen, { last: lm() }); show()
  }
  const jump = i => { if (i === at && !vari) return; if (!vari && i === at + 1) return step(1); vari = null; at = Math.max(0, Math.min(n, i)); b.set(main[at].fen, { last: lm() }); show() }
  const lm = () => { const m = cur().m; return m && [m.from, m.to] }
  async function show() {
    const g = ++gen, p = cur(), i = at, cl = !vari && p.cls; b.badge(cl && p.m.to, cl, cl && CLS[cl][0]); b.setMoves(p.over ? null : new Chess(p.fen), 'both'); b.side = p.over ? null : 'both'; moves(); text(p); graph(); if (p.ev) evb(p.ev)
    if (p.over) return; E.cancel('live'); await new Promise(r => setTimeout(r, 160)); if (g !== gen) return
    const r = await E.search({ fen: p.fen, depth: 17, time: 2500, strong: true, tag: 'live', first: true, info: L => { if (g === gen && L[0].depth > 9) { evb(L[0]); lead(L[0], p) } } }); if (!r || g !== gen) return
    evb(r.lines[0]); lead(r.lines[0], p); if (!b.sel && !b.drag) b.arrows([[r.best.slice(0, 2), r.best.slice(2, 4), 'g']])
  }
  const evb = l => { const w = E.winp(l.val) / 100; $('.ev i', v).style.transform = `scaleY(${b.white ? w : 1 - w})` }
  const line = (l, fen) => { const c = new Chess(fen), o = []; try { l.pv.slice(0, 6).forEach(m => o.push(es(c.move(uci(m)).san))) } catch {} return o.join(' ') }
  const lead = (l, p) => { const e = $('.lead', v); if (e) e.innerHTML = `<b class="num">${E.fmt(l)}</b> ${line(l, p.fen)}` }
  function text(p) {
    let t = ''; if (p.mate) t = '<b>Jaque mate.</b>'; else if (!vari && p.cls) { const q = main[at - 1]; t = `<b>${es(p.m.san)}</b> · ${CLS[p.cls][1]}${p.cls === 'book' ? ': ' + esc(openingName(main.slice(1, at + 1).map(x => x.m.san))) : ''}${['inac', 'mist', 'blun'].includes(p.cls) && q.best ? `. ${p.cls === 'inac' ? '' : (p.why ||= whyBad(q.fen, p.m, p.ev, q.best, es)).txt + ' '}Mejor <b>${es(san(q.fen, q.best))}</b>${(w => w ? `, para ${w}` : '')(idea(q.fen, q.best))}.` : ['good', 'best', 'great'].includes(p.cls) ? ((w => w ? `. Sirve para ${w}.` : '')(idea(q.fen, p.m.from + p.m.to + (p.m.promotion || '')))) : ''}` }
    else if (!full && !vari) t = 'Mueve libremente o pega una partida desde el menú.'; else if (vari) t = 'Variante. Vuelve atrás para regresar a la partida.'; else if (at === 0) t = 'Recorre la partida o toca el gráfico.'
    $('.coach', v).innerHTML = `<div class="g"><p>${t || es(p.m?.san || '')}</p>${p.over ? '' : `<p class="lead mut sm" style="min-height:20px">${p.ev && !p.over && p.ev.pv ? `<b class="num">${E.fmt(p.ev)}</b> ${line(p.ev, p.fen)}` : ''}</p>`}</div>`
  }
  const san = (f, m) => { try { return new Chess(f).move(uci(m)).san } catch { return m } }
  function moves() { const L = vari ? vari.slice(1) : main.slice(1), o = vari ? at : 0, e = $('.moves', v), k = vari ? vari.i - 1 : at - 1; e.innerHTML = L.map((p, i) => { const j = i + o; return (j % 2 && i ? '' : `<span>${Math.floor(j / 2) + 1}${j % 2 ? '…' : '.'}</span>`) + `<button class="${i === k ? 'on' : ''} ${!vari && p.cls || ''}" data-a="${vari ? 'vi' : 'mv'}:${i + 1}">${es(p.m.san)}</button>` }).join(''); const q = $('.on', e); if (q) e.scrollLeft = q.offsetLeft - e.offsetLeft - e.clientWidth / 2 }
  const GX = $('.graph', v)
  function graph() { if (!GX) return; const pts = main.map((p, i) => p.ev ? [i / n * 100, 100 - E.winp(p.ev.val)] : null).filter(Boolean); GX.innerHTML = (pts.length > 1 ? `<path d="M0 100L${pts.map(p => p.map(x => x.toFixed(1)).join(' ')).join('L')}L${pts.at(-1)[0]} 100z" fill="var(--mut)" opacity=".28"/><path d="M${pts.map(p => p.map(x => x.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="var(--ink)" stroke-width="1.6" vector-effect="non-scaling-stroke"/>` : '') + main.map((p, i) => ['mist', 'blun'].includes(p.cls) ? `<path d="M${i / n * 100} ${100 - E.winp(p.ev.val)}v.01" stroke="${p.cls === 'blun' ? 'var(--bad)' : '#e08a2c'}" stroke-width="7" stroke-linecap="round" vector-effect="non-scaling-stroke"/>` : '').join('') + `<path d="M${at / n * 100} 0V100" stroke="var(--accent)" stroke-width="2" vector-effect="non-scaling-stroke"/>` }
  if (GX) { const f = e => { const r = GX.getBoundingClientRect(); jump(Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * n)) }; GX.onpointerdown = e => { GX.setPointerCapture(e.pointerId); f(e) }; GX.onpointermove = e => e.buttons && f(e) }
  const own = []
  async function analyse() {
    if (!full) return; const sum = $('.sum', v), cached = G?.rv?.length === n + 1 && G.rv; let deep = false
    if (!cached && E.canDeep()) { sum.innerHTML = '<p class="mut sm" style="padding:10px 0">Preparando el análisis…</p>'; deep = await Promise.race([E.bootDeep(), new Promise(r => setTimeout(r, 6000))]); if (!alive) return }
    for (let i = 0; i <= n && alive; i++) {
      const p = main[i]
      if (cached) { p.ev = { val: cached[i][0], mate: Math.abs(cached[i][0]) > 9000 ? Math.sign(cached[i][0]) * Math.ceil((10000 - Math.abs(cached[i][0])) || 1) : null, pv: cached[i][1] ? cached[i][1].split(' ') : [] }; p.best = p.ev.pv[0] || '' }
      else if (p.over) p.ev = { val: p.mate ? (p.m.color === 'w' ? 10000 : -10000) : 0, pv: [] }
      else { sum.innerHTML = `<p class="mut sm" style="padding:10px 0">Analizando… ${Math.round(i / n * 100)} %</p>`; let r; do { r = await E.search({ fen: p.fen, depth: 12, strong: deep, tag: 'bg' }); if (!r && alive) await new Promise(x => setTimeout(x, 120)) } while (!r && alive && !E.isDown()); if (!r) return; p.ev = r.lines[0]; p.best = r.best }
      if (i) { const s = p.m.color === 'w' ? 1 : -1, q = main[i - 1]; p.drop = E.winp(q.ev.val * s) - E.winp(p.ev.val * s); const mv = p.m.from + p.m.to + (p.m.promotion || ''), hit = mv === q.best; p.cls = isBook(main.slice(1, i + 1).map(x => x.m.san)) ? 'book' : hit || p.mate ? (main[i - 1].drop > 14 && !p.m.captured ? 'great' : 'best') : p.drop > 20 ? 'blun' : p.drop > 11 ? 'mist' : p.drop > 6 ? 'inac' : 'good'
        if (['mist', 'blun'].includes(p.cls) && p.m.color === me && G?.bot && E.winp(q.ev.val * s) > 20) { p.why ||= whyBad(q.fen, p.m, p.ev, q.best, es); own.push({ f: q.fen, s: q.best, r: 1000, t: ['propio', p.why.theme].filter(Boolean) }) } }
      if (!cached && (i % 3 === 0 || i === n)) graph(); if (i === at && !vari && p.cls) { text(p); b.badge(p.m.to, p.cls, CLS[p.cls][0]) }
    }
    if (!alive) return; const A = k => { const l = main.slice(1).filter(p => p.m.color === k && p.cls !== 'book'); return l.length ? Math.round(l.reduce((a, p) => a + acc(p.drop), 0) / l.length) : 100 }, N = k => main.filter(p => p.cls === k && p.m.color === me).length, a = A(me), o = A(me === 'w' ? 'b' : 'w')
    if (G && !cached) { own.forEach(o => note(o.t[1], false)); G.rv = main.map(p => [p.ev.val, (p.ev.pv || []).slice(0, 5).join(' ')]); const g = S.games.find(x => x.id === G.id); if (g) { g.rv = G.rv; if (g.acc == null) { g.acc = a; reward(10) } } save() }
    sum.innerHTML = `<div class="kpis" style="margin:12px 0"><div class="kpi"><b>${a} %</b><span>${G?.bot ? 'Tu precisión' : 'Blancas'}</span></div><div class="kpi"><b>${o} %</b><span>${G?.bot ? 'Rival' : 'Negras'}</span></div><div class="kpi"><b>${N('mist') + N('blun')}</b><span>Errores</span></div></div>${own.length ? btn('own', `Corregir mis errores (${own.length})`, 'pri wide', 'target') : ''}`; graph(); moves(); if (!vari) text(main[at])
  }
  show(); analyse()
  const pgn = () => { const c = new Chess(P.fen || START); (vari ? [...main.slice(1, at + 1), ...vari.slice(1)] : main.slice(1)).forEach(p => c.move(p.m.san)); return c.pgn() }
  return {
    acts: {
      to: d => d === 'first' ? jump(0) : step(d === 'next' ? 1 : -1), mv: i => jump(+i), vi: i => { vari.i = +i; b.set(cur().fen, { last: lm() }); show() }, flip: () => { b.flip(); if (cur().ev) evb(cur().ev) },
      own: () => { own.forEach(srsAdd); go('tactica', { mode: 'list', list: own.map(p => ({ ...p, srs: true })), title: 'Tus errores' }) },
      more: () => sheet(`<h2>Análisis</h2><div class="stack" style="margin-top:14px">${btn('pgn', 'Copiar partida (PGN)', 'wide', 'copy')}${btn('fen', 'Copiar posición (FEN)', 'wide', 'copy')}${btn('vs', 'Jugar desde aquí contra el motor', 'wide', 'play')}<label class="lab" for="pega" style="margin-bottom:-2px">Pegar PGN o FEN</label><textarea id="pega" rows="4" placeholder="1. e4 e5 2. Nf3…"></textarea>${btn('load', 'Abrir', 'ink wide')}</div>`, {
        pgn: () => copy(pgn()), fen: () => copy(cur().fen), vs: () => { const f = cur().fen; go('final', { free: f }) },
        load: () => { const t = $('#pega').value.trim(); try { if (!t) throw 0; if (/^[\w/]+ [wb] /.test(t)) { new Chess(t); go('revision', { fen: t }) } else { const c = new Chess(); c.loadPgn(t); if (!c.history().length) throw 0; const h = c.getHeaders?.() || {}; go('revision', { san: c.history(), fen: h.FEN }) } } catch { play('bad'); toast('No se pudo leer. Revisa el texto.') } } }),
    },
    key: e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1) }, leave() { alive = false; gen++; E.cancel() },
  }
})
