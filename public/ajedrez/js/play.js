// Partida: contra un rival, a tu medida o dos jugadores en el mismo teléfono
import { Chess } from './vendor/chess.js'
import { Board } from './board.js'
import { S, save, reward, expected, day, note } from './store.js'
import { register, go, swap, $, ic, btn, pc, esc, sheet, closeSheet, toast, say, count, layout, uci } from './ui.js'
import { play, buzz } from './fx.js'
import * as E from './engine.js'
import { BOTS, TIMES, OPENINGS, openingName } from './data-juego.js'
import { whyBad, motif, LABEL } from './ideas.js'
import { idea, purpose, threat, ask, plan, facts, verdict, debrief, flip } from './coach.js'
import { mails, askCode } from './mail.js'

const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
export const bot = id => id === 'medida' ? { id, name: 'A tu medida', elo: Math.max(300, Math.min(2700, S.rating + 25)), pc: 'N', c: 'var(--accent)', d: 'Siempre un paso por delante de ti.' } : BOTS.find(b => b.id === id) || BOTS[0]
export const avatar = (b, c = '') => `<span class="av ${c}" style="background:${b.c}">${pc('w' + b.pc)}</span>`
const cfg = () => S.set.play ||= { bot: S.on ? 'medida' : 'nilo', color: 'w', time: '0', mode: 'coach' }

// ---- elegir partida ----
register('jugar', (v, P) => {
  const p = cfg(); if (P.rival) { p.bot = P.rival; p.mode = 'rated'; P.rival = null; save() }
  const draw = () => {
    const b = bot(p.bot), L = S.live, M = mails(), x = v.scrollTop, bx = $('.bots', v)?.scrollLeft
    v.innerHTML = `<div><div class="top"><h1>Jugar</h1><span class="pill num" title="Tu Elo">${ic('chart')}${S.rating}</span></div>
    ${L ? `<button class="next" data-a="resume" style="margin-bottom:22px">${L.mode === 'two' ? `<span class="av">${ic('two')}</span>` : avatar(bot(L.bot))}<span class="g"><h3>Continuar partida</h3><p>${L.mode === 'two' ? 'Dos jugadores' : esc(bot(L.bot).name)} · jugada ${Math.floor(L.san.length / 2) + 1}</p></span>${ic('play')}</button>` : ''}
    <div class="bots" role="radiogroup" aria-label="Rival">${[bot('medida'), ...BOTS].map(b => `<button class="bot ${b.id === p.bot ? 'on' : ''}" role="radio" aria-checked="${b.id === p.bot}" data-a="bot:${b.id}">${S.beat[b.id] && b.id !== 'medida' ? `<span class="won" aria-label="Vencido">${ic('crown')}</span>` : ''}${avatar(b)}<span><h3>${b.name}</h3><span class="mut num sm">${b.elo}</span></span></button>`).join('')}</div>
    <p class="mut" style="margin-top:4px">${b.d}</p>
    <p class="lab">Tus piezas</p><div class="seg">${[['w', 'Blancas'], ['r', 'Al azar'], ['b', 'Negras']].map(([k, n]) => `<button class="${p.color === k ? 'on' : ''}" aria-pressed="${p.color === k}" data-a="set:color:${k}">${n}</button>`).join('')}</div>
    <p class="lab">Tiempo</p><div class="chips">${TIMES.map(([k, n]) => `<button class="chip ${p.time === k ? 'on' : ''}" aria-pressed="${p.time === k}" data-a="set:time:${k}">${n}</button>`).join('')}</div>
    <p class="lab">Modo</p><div class="seg">${[['coach', 'Con entrenador'], ['rated', 'Puntuada']].map(([k, n]) => `<button class="${p.mode === k ? 'on' : ''}" aria-pressed="${p.mode === k}" data-a="set:mode:${k}">${n}</button>`).join('')}</div>
    <p class="mut sm" style="margin:8px 2px 18px">${p.mode === 'coach' ? 'Explica ideas y amenazas, corrige tus errores y da pistas.' : 'Sin ayudas. Cuenta para tu Elo y para ganar la corona del rival.'}</p>
    ${btn('start', 'Jugar', 'pri wide')}
    <div class="sec"><h2>Más formas de jugar</h2></div><div class="modes">
    <button class="mode" data-a="two">${ic('two')}<h3>Dos jugadores</h3><p>En el mismo teléfono</p></button><button class="mode" data-a="mail">${ic('send')}<h3>Por mensaje</h3><p>Con un amigo, por turnos</p></button><button class="mode" data-a="rush">${ic('bolt')}<h3>Contrarreloj</h3><p>${S.puz.rush ? 'Récord: ' + S.puz.rush : '3 minutos, 3 vidas'}</p></button><button class="mode" data-a="go:revision">${ic('chart')}<h3>Analizar</h3><p>Tablero libre o PGN</p></button></div>
    ${M.length ? `<div class="sec"><h2>Con amigos</h2></div>${M.map(m => `<button class="li" data-a="mg:${m.id}"><span class="av">${pc(m.me + 'K')}</span><span class="g"><h3>${m.end ? 'Terminada' : m.mine ? 'Te toca' : 'Esperando respuesta'}</h3><p>Jugada ${Math.floor(m.n / 2) + 1}</p></span>${ic('next', 'sml')}</button>`).join('')}` : ''}</div>`
    v.scrollTop = x; if (bx != null) $('.bots', v).scrollLeft = bx; else $('.bot.on', v)?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }; draw(); E.boot()
  const begin = f => S.live && S.live.san.length > 1 ? sheet(`<h2>Tienes una partida a medias</h2><p class="mut" style="margin:8px 0 20px">Si empiezas otra, se perderá.</p><div class="stack">${btn('yes', 'Empezar otra', 'pri wide')}${btn('resume', 'Continuar la anterior', 'wide')}</div>`, { yes: () => { closeSheet(true); f() }, resume: () => go('partida') }) : f()
  return { acts: { bot: id => { p.bot = id; save(); draw() }, set: a => { const [k, x] = a.split(':'); p[k] = x; save(); draw() }, resume: () => go('partida'), start: () => begin(() => newGame()), two: () => begin(() => newGame({ mode: 'two' })), rush: () => go('tactica', { mode: 'rush' }), mg: id => go('correo', { id }), mail: () => sheet(`<h2>Jugar por mensaje</h2><p class="mut" style="margin:8px 0 20px">Cada jugada se envía por WhatsApp o el chat que uses. Sin cuentas y sin prisa.</p><div class="stack">${btn('new', 'Empezar una partida', 'pri wide')}${btn('code', 'Abrir una jugada recibida', 'wide')}</div>`, { new: () => go('correo', {}), code: () => askCode() }) } }
})
export function newGame(o = {}) {
  const p = { ...cfg(), ...o }, b = bot(p.bot), [t] = p.time.split('+'), ms = +t * 1000
  S.live = { bot: p.bot, elo: b.elo, mode: p.mode, me: p.mode === 'two' ? 'w' : p.color === 'r' ? (Math.random() < .5 ? 'w' : 'b') : p.color, tc: p.time, clk: { w: ms, b: ms }, san: [], hints: 0, fresh: true }; save(true); go('partida')
}
export const bookMove = (san, r = Math.random(), mine) => { const h = san.length ? san.join(' ') + ' ' : '', all = OPENINGS.filter(o => o.m.startsWith(h)), own = mine?.length ? all.filter(o => mine.includes(o.id)) : all, L = own.length || san.length > 1 ? own : all; return L.length ? L[Math.floor(r * L.length)].m.split(' ')[san.length] : null }
export function took(c) {
  const n = { w: {}, b: {} }, full = { p: 8, n: 2, b: 2, r: 2, q: 1 }; let d = 0
  for (const p of c.board().flat()) if (p) { n[p.color][p.type] = (n[p.color][p.type] || 0) + 1; d += (p.color === 'w' ? 1 : -1) * VAL[p.type] }
  const row = (me, op) => { let h = ''; for (const t of 'qrbnp') h += pc(op + t.toUpperCase()).repeat(Math.max(0, full[t] - (n[op][t] || 0))); const s = me === 'w' ? d : -d; return h + (s > 0 ? `<span>+${s}</span>` : '') }
  return { w: row('w', 'b'), b: row('b', 'w') }
}
const ES = { N: 'C', B: 'A', R: 'T', Q: 'D', K: 'R' }
export const es = san => san.replace(/[NBRQK]/g, x => ES[x])

register('partida', (v) => {
  const L = S.live; if (!L) { queueMicrotask(() => swap('jugar')); return }
  const two = L.mode === 'two', coach = L.mode === 'coach', B = bot(L.bot), c = new Chess(), inc = +(L.tc.split('+')[1] || 0) * 1000, timed = L.tc !== '0', opp = L.me === 'w' ? 'b' : 'w'
  for (const m of L.san) c.move(m)
  const who = (k, o) => `<div class="who">${o ? (two ? `<span class="av">${pc('bK')}</span>` : avatar({ ...B })) : `<span class="av">${pc(L.me + 'K')}</span>`}<div class="g"><b>${o ? (two ? 'Negras' : esc(B.name)) : two ? 'Blancas' : 'Tú'}</b>${two ? '' : ` <span class="mut num sm">${o ? L.elo : S.rating}</span>`}${o ? '<span class="think" hidden><i></i><i></i><i></i></span>' : ''}<div class="took" data-k="${k}"></div></div>${timed ? `<span class="clock" data-c="${k}"></span>` : ''}</div>`
  layout(v, { title: two ? 'Dos jugadores' : coach ? 'Con entrenador' : 'Puntuada', chrome: coach ? 388 : 330, ev: coach && S.set.evalbar, pre: who(opp, true), post: who(L.me, false),
    side: `<div class="moves" aria-label="Jugadas"></div><div class="coach" aria-live="polite"></div><div class="acts">${two || coach ? `<button class="act" data-a="undo">${ic('undo')}Deshacer</button>` : ''}${coach ? `<button class="act" data-a="hint">${ic('hint')}Pista</button><button class="act" data-a="plan">${ic('plan')}Posición</button><button class="act" data-a="more">${ic('dots')}Más</button>` : `<button class="act" data-a="flip">${ic('flip')}Girar</button>${two ? '' : `<button class="act" data-a="draw">${ic('two')}Tablas</button>`}<button class="act" data-a="resign">${ic('flag')}Rendirse</button>`}</div>` })
  const board = new Board($('.bw', v), { white: L.me === 'w', coords: S.set.coords, onSay: say, onMove: mine }), over = () => !!L.end
  let gen = 0, before = null, tick = null, t0 = 0, hintN = 0, lowAt = 0, hold = false
  const msg = (t, b = '') => tell(t, '', '', b), last = () => { const h = c.history({ verbose: true }).at(-1); return h ? [h.from, h.to] : null }
  board.preOn = !two; board.set(c.fen(), { animate: false, last: last() }); if (c.inCheck()) board.check(c.findPiece({ type: 'k', color: c.turn() })[0]); if (L.fresh) { delete L.fresh; board.deal(); play('start'); setTimeout(() => !over() && talk('hi'), 700) }
  const paint = () => {
    const t = took(c); v.querySelectorAll('.took').forEach(e => e.innerHTML = t[e.dataset.k]); const h = c.history(), m = $('.moves', v)
    m.innerHTML = h.map((s, i) => (i % 2 ? '' : `<span>${i / 2 + 1}.</span>`) + `<button tabindex="-1" class="${i === h.length - 1 ? 'on' : ''}">${es(s)}</button>`).join(''); m.scrollLeft = 1e6
    const u = $('[data-a=undo]', v); if (u) u.disabled = !h.length || over(); for (const k of ['hint', 'plan']) { const hb = $(`[data-a=${k}]`, v); if (hb) hb.disabled = over() || hold || c.turn() !== L.me }
  }
  const clocks = () => { if (!timed) return; for (const k of 'wb') { const e = $(`[data-c=${k}]`, v), ms = Math.max(0, L.clk[k]), s = Math.ceil(ms / 1000); if (!e) continue; e.textContent = ms < 10000 ? (ms / 1000).toFixed(1) : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; e.classList.toggle('on', c.turn() === k && !over()); e.classList.toggle('low', ms < 20000) } }
  const evbar = l => { const e = $('.ev i', v); if (e && l) { const w = E.winp(l.val) / 100; e.style.transform = `scaleY(${L.me === 'w' ? w : 1 - w})` } }
  if (timed) { t0 = performance.now(); tick = setInterval(() => { const n = performance.now(), d = n - t0; t0 = n; if (over() || hold || L.san.length < 2) return; const k = c.turn(); L.clk[k] -= d; if (L.clk[k] <= 0) { L.clk[k] = 0; clocks(); return finish(k === 'w' ? 'b' : 'w', 'Se acabó el tiempo') } if (k === L.me && L.clk[k] < 10000 && Math.ceil(L.clk[k] / 1000) !== lowAt) { lowAt = Math.ceil(L.clk[k] / 1000); play('tick') } clocks() }, 100) }
  function apply(m, o = {}) { const mover = c.turn(), x = c.move(m); if (timed && L.san.length > 1) L.clk[mover] += inc; L.san.push(x.san); save(); board.play(x, { ...o, check: c.inCheck(), mate: c.isCheckmate() }); paint(); clocks(); return x }
  // ---- entrenador ----
  // Una línea breve sobre tu jugada (note), y debajo lo que importa ahora (msg)
  let mineTxt = '', wEnd = 50, bad = null, redo = false
  const ask1 = o => E.search({ depth: 12, time: 900, tag: 'coach', first: true, ...o }), sgn = L.me === 'w' ? 1 : -1, W = l => E.winp(l.val * sgn)
  async function mine(m, dragged) {
    if (over()) return; const g = ++gen, b0 = before, prev = c.fen(); before = null; hintN = 0; E.cancel('threat'); board.badge(); board.setMoves(null); let x
    try { x = apply(m, { dragged }) } catch { board.set(c.fen()); return turn() }
    if (c.isGameOver()) return end()
    if (!coach) return turn()
    const r = await ask1({ fen: c.fen(), depth: 11 }); if (g !== gen || over()) return
    const a = r?.lines[0]; evbar(a); const base = await b0; if (g !== gen || over()) return
    if (a && base?.lines[0]) {
      const w0 = W(base.lines[0]), drop = Math.max(0, w0 - W(a)), u = m.from + m.to + (m.promotion || ''), same = base.best === u, nm = openingName(L.san), book = nm && L.san.length < 14 && drop < 9; wEnd = W(a)
      const item = { n: Math.ceil(L.san.length / 2), san: x.san, drop: same ? 0 : drop }; (L.log ||= []).push(item); if (redo) item.redo = 1
      if (!same && drop >= 11) { const w = whyBad(prev, x, a, base.best, es), aim = w.weak && purpose(prev, base.lines[0].pv, es); if (aim) w.txt = `${w.txt} Convenía ${aim}.`; item.theme = w.theme; item.txt = w.txt; note(w.theme, false)
        if (drop >= 16 && w0 > 12) { hold = true; play('bad'); buzz([30, 40, 30]); board.badge(m.to, drop > 28 ? 'blun' : 'mist', drop > 28 ? '??' : '?'); bad = { prev, best: base.best, pv: r.lines[0].pv, txt: w.txt, big: drop > 28, san: x.san }; save(); return showBad() }
        mineTxt = `${es(x.san)}, imprecisa. ${w.weak && !aim ? `${es(sanOf(prev, base.best))} era más fuerte.` : w.txt}`; board.badge(m.to, 'inac', '?!')
      } else { const why = idea(prev, u), good = same && !book && c.moves().length > 3 && L.san.length > 8; mineTxt = redo ? `Mucho mejor. ${es(x.san)} sirve para ${why || 'mantener tu posición'}.` : book ? nm : why ? `${es(x.san)}${good ? ', la mejor' : ''}: buena para ${why}.` : good ? `${es(x.san)}, la mejor jugada.` : `${es(x.san)}, correcta.`; if (good) board.badge(m.to, 'best', '★'); if (redo) play('good') }
      redo = false; tell('', '', mineTxt)
    }
    turn()
  }
  // Tarjeta del entrenador: contexto pequeño arriba, una idea principal y, si hacen falta, acciones debajo
  function tell(txt, kind = '', small = '', acts = '') {
    const e = $('.coach', v); if (!e.firstChild) e.innerHTML = '<div><p class="c0"></p><p class="c1"></p><div class="ca"></div></div>'
    const put = (q, h, cls) => { const x = $(q, e); if (x._h === h + cls) return; x._h = h + cls; x.className = cls; x.innerHTML = h; x.hidden = !h; if (h) x.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 320, easing: 'cubic-bezier(.2,.8,.2,1)' }) }
    put('.c0', esc(small), 'c0'); put('.c1', txt, 'c1 ' + kind); put('.ca', acts, 'ca')
  }
  const showBad = () => { paint(); const f = bad.pv[0]; board.arrows([[f.slice(0, 2), f.slice(2, 4), 'b']]); tell(bad.txt, 'no', `${es(bad.san)} es un ${bad.big ? 'error grave' : 'error'}`, `<button class="btn ink" data-a="retry">Repensar</button><button class="btn" data-a="see">Ver qué pasa</button><button class="btn txt" data-a="keep">Seguir</button>`) }
  // Al llegar tu turno: jaque, fallo del rival, amenaza, su idea o tu plan, por ese orden
  async function guide(r, g, lm) {
    const A = r?.lines[0]; if (!A) return; const good = r.lines.filter(l => W(A) - W(l) < 5).map(l => l.pv[0]); const fen = c.fen(), gain = W(A) - wEnd, mot = motif(fen, r.best)
    if (redo) return tell(ask(fen, r.best), '', 'Otra oportunidad')
    if (L.san.length < 2) return tell(L.me === 'w' ? 'Empieza por el centro: abre paso a tus alfiles y a la dama.' : plan(c, L.me, good), '', mineTxt)
    if (c.inCheck()) return tell('Estás en jaque. Mueve el rey, tapa o captura.', 'no', mineTxt)
    if (gain > 13 && mot && W(A) > 45) { play('good'); return tell(`${es(lm.san)} es un error. ${ask(fen, r.best)}`, 'si', mineTxt) }
    const fl = flip(fen), t = fl && await E.search({ fen: fl, depth: 10, time: 400, tag: 'threat' }); if (g !== gen || over()) return
    const th = t && threat(fen, t.lines[0], A.val, es); if (th) { board.arrows([[th.u.slice(0, 2), th.u.slice(2, 4), 'b']]); return tell(th.txt, 'no', mineTxt) }
    const p = c.history({ verbose: true }).at(-1), i = p && idea(p.before, p.from + p.to + (p.promotion || ''), 'el'); tell(plan(c, L.me, good), '', i ? `${es(p.san)}: quiere ${i}.` : mineTxt)
  }
  const sanOf = (fen, m) => { try { return new Chess(fen).move(uci(m)).san } catch { return m } }
  async function turn() {
    hold = false; paint(); clocks(); const g = gen, h = $('.think', v)
    if (over()) return; if (c.isGameOver()) return end()
    if (two || c.turn() === L.me) {
      if (h) h.hidden = true; board.setMoves(c, c.turn()); const p = board.takePre(); if (p) return mine({ from: p.from, to: p.to, promotion: p.promotion && 'q' })
      if (coach) { before = ask1({ fen: c.fen(), multipv: 3 }); const lm = c.history({ verbose: true }).at(-1), li = lm && !redo && idea(lm.before, lm.from + lm.to + (lm.promotion || ''), 'el'); if (li) tell('', '', `${es(lm.san)}: quiere ${li}.`); before.then(r => { if (g !== gen) return; evbar(r?.lines[0]); guide(r, g, lm) }) } else if (!$('.coach .c1', v)?.textContent) msg(two ? 'Pasad el teléfono después de cada jugada.' : 'Suerte.')
      return
    }
    h.hidden = false; board.setMoves(null, L.me); board.side = L.me; const st = performance.now(); let mv = null
    if (L.san.length < 10 && L.elo >= 800) { const b = bookMove(L.san, Math.random(), B.open); if (b) try { const x = new Chess(c.fen()).move(b); mv = x.from + x.to + (x.promotion || '') } catch {} }
    mv ||= await E.botMove(c, L.elo, B.style); if (g !== gen || over()) return
    const calm = timed && L.clk[opp] < 20000 ? 120 : 380 + Math.random() * 500; await new Promise(r => setTimeout(r, Math.max(0, calm - (performance.now() - st)))); if (g !== gen || over()) return
    if (!mv) return finish('d', 'El motor no respondió'); h.hidden = true; const free = c.get(mv.slice(2, 4)), loose = free && !c.attackers(mv.slice(2, 4), L.me).length, y = apply(uci(mv)); if (!c.isGameOver()) { if (loose && VAL[y.captured] >= 3) talk('err'); else if (c.inCheck()) talk('chk', .5); else if (VAL[y.captured] >= 3) talk('cap', .5) } turn()
  }
  function talk(k, odds = 1) { if (!B.say || S.set.talk === false || Math.random() > odds) return; const w = $('.who', v); $('.bub', w)?.remove(); const e = document.createElement('div'); e.className = 'bub'; e.textContent = B.say[k]; w.append(e); setTimeout(() => { e.classList.add('bye'); setTimeout(() => e.remove(), 260) }, 2600) }
  const end = () => c.isCheckmate() ? finish(c.turn() === 'w' ? 'b' : 'w', 'Jaque mate', 1) : finish('d', c.isStalemate() ? 'Rey ahogado' : c.isThreefoldRepetition() ? 'Triple repetición' : c.isInsufficientMaterial() ? 'Material insuficiente' : 'Regla de las 50 jugadas')
  function finish(win, reason, mate) {
    if (over()) return; gen++; L.end = true; E.cancel(); clearInterval(tick); board.setMoves(null); board.side = null; board.cancelPre(); board.clearSel(); const res = win === 'd' ? .5 : win === L.me ? 1 : 0, mine = S.rating, xp0 = S.xp; const lost = win === 'd' ? null : win === 'w' ? 'b' : 'w', beat0 = S.beat[L.bot], epic = L.bot === 'tempo' && L.san.length >= 80; if (lost) mate ? board.mateScene(lost) : board.topple(lost)
    let d = 0; const id = Date.now(), real = !two && L.san.length >= 8
    if (L.mode === 'rated' && (real || mate)) { d = Math.round((S.rated < 10 ? 48 : 24) * (res - expected(mine, L.elo))); S.rating = Math.max(200, mine + d); S.rated++; S.rh.push(S.rating); S.rh = S.rh.slice(-60); if (res === 1 || epic) S.beat[L.bot] = (S.beat[L.bot] || 0) + 1 }
    const crown = !beat0 && S.beat[L.bot] && L.bot !== 'medida'
    if (L.san.length > 1) { S.games.unshift({ id, date: day(), bot: two ? '' : L.bot, elo: L.elo, mine, res, me: L.me, san: L.san, why: reason, ply: L.san.length, mode: L.mode, d }); S.games = S.games.slice(0, 40) }
    const D = coach && debrief(L.log, es, LABEL), again = { bot: L.bot, mode: L.mode, time: L.tc, color: two ? 'w' : L.me === 'w' ? 'b' : 'w' }; S.live = null; save(true); paint(); clocks(); const h = $('.think', v); if (h) h.hidden = true
    setTimeout(() => { play(two || res === 1 ? 'win' : res ? 'draw' : 'lose'); if ((two && win !== 'd') || res === 1) { crown ? board.celebrate() : board.wave(board.king(win)); buzz([20, 40, 20, 40, 60]) } }, mate ? 1750 : 60)
    tell(esc(reason) + '.', '', '', `<button class="btn ink" data-a="review">Revisar</button>`)
    setTimeout(() => {
      if (!v.isConnected) return
      const s = sheet(`<div class="big">${two ? '' : crown ? `<span class="crown">${ic('crown')}${avatar(B, 'lg')}</span>` : avatar(B, 'lg')}<h2>${two ? (win === 'd' ? 'Tablas' : win === 'w' ? 'Ganan blancas' : 'Ganan negras') : res === 1 ? 'Victoria' : res ? 'Tablas' : 'Derrota'}</h2><p class="mut">${esc(reason)} · ${Math.ceil(L.san.length / 2)} jugadas</p>${B.say && !two && res !== .5 ? `<p class="quote">«${esc(B.say[res ? 'lose' : 'win'])}»</p>` : ''}${crown ? `<p class="up"><b>${epic && res !== 1 ? 'Aguantaste 40 jugadas. Corona conseguida' : 'Corona conseguida'}</b></p>` : ''}</div>
      ${D && (D.key || D.fine) ? `<div class="deb"><p><small>Jugadas buenas</small>${D.fine} %</p>${D.key ? `<p><small>Momento clave</small>${D.key}</p>` : ''}${D.theme ? `<p><small>Para practicar</small>${LABEL[D.theme][0].toUpperCase() + LABEL[D.theme].slice(1)}. Ya está en tu plan.</p>` : ''}</div>` : ''}${two ? '' : `<div class="kpis">${L.mode === 'rated' ? `<div class="kpi"><b class="rt">${mine}</b><span>Elo <span class="${d >= 0 ? 'up' : 'dn'}">${d >= 0 ? '+' : '−'}${Math.abs(d)}</span></span></div>` : ''}<div class="kpi"><b class="xp">0</b><span>Experiencia</span></div></div>`}
      <div class="stack">${btn('review', 'Revisar partida', 'pri wide', 'chart')}<div class="row2">${btn('again', 'Revancha', '', 'repeat')}${btn('exit', 'Salir')}</div></div>`, { review: rev, again: () => { closeSheet(true); newGame(again) }, exit: () => go('jugar') })
      const gain = two ? 0 : real || mate ? (res === 1 ? 40 + Math.round(L.elo / 50) : res ? 28 : 16) : 0
      if (gain) reward(gain, 'g'); if (L.mode === 'rated') count($('.rt', s), S.rating, mine); count($('.xp', s), gain, 0, 800)
    }, mate ? 2300 : 800)
    const rev = () => go('revision', { game: S.games.find(x => x.id === id) }); acts.review = rev
  }
  const undo = n => { gen++; E.cancel(); while (n-- && L.san.length) { c.undo(); L.san.pop() } L.hints++; save(); $('.think', v) && ($('.think', v).hidden = true); board.badge(); board.set(c.fen(), { last: last() }); if (c.inCheck()) board.check(c.findPiece({ type: 'k', color: c.turn() })[0]); before = null; hintN = 0; play('move'); mineTxt = ''; hold = false; if (!redo) tell(''); turn() }
  const acts = {
    undo: () => over() || undo(two ? 1 : c.turn() === L.me ? 2 : 1), retry: () => { redo = true; undo(1) }, keep: () => { board.badge(); board.arrows([]); mineTxt = ''; tell('', '', 'Seguimos. Los errores también enseñan.'); turn() },
    // Reproduce la refutación en el tablero y vuelve a la posición
    see: async () => { const g = gen, d = new Chess(c.fen()), P = bad.pv.slice(0, 3), wait = ms => new Promise(r => setTimeout(r, ms)); board.badge(); board.arrows([]); for (const [i, u] of P.entries()) { let x; try { x = d.move(uci(u)) } catch { break } const s = i % 2 ? 'Lo mejor que tienes' : i ? 'Y ahora' : 'Responde'; tell(`${s}: <b>${es(x.san)}</b>${x.captured ? `, que captura ${{ p: 'un peón', n: 'un caballo', b: 'un alfil', r: 'una torre', q: 'la dama' }[x.captured]}` : ''}.`, '', `${es(bad.san)}, ${i + 1} de ${P.length}`); board.play(x, { check: d.inCheck(), mate: d.isCheckmate() }); await wait(1500); if (g !== gen || !hold) return } board.set(c.fen(), { last: last() }); showBad() },
    plan: async () => { if (over() || hold || c.turn() !== L.me) return; const g = gen, r = await ask1({ fen: c.fen(), multipv: 3 }); if (g !== gen || !r) return; const F = facts(c, L.me), seen = () => { L.hints++; $('.cand').innerHTML = r.lines.filter(l => W(r.lines[0]) - W(l) < 12).map((l, i) => `<div class="cd"><b>${es(sanOf(c.fen(), l.pv[0]))}</b><span>${(t => t[0].toUpperCase() + t.slice(1))(purpose(c.fen(), l.pv, es) || 'reforzar la posición')}</span></div>`).join('') }
      sheet(`<h2>${verdict(W(r.lines[0]))}</h2><p class="lead1">${plan(c, L.me, r.lines.filter(l => W(r.lines[0]) - W(l) < 5).map(l => l.pv[0]))}</p><dl class="fx">${F.map(([k, t, s]) => `<div><dt>${k}</dt><dd class="${s > 0 ? 'up' : s < 0 ? 'dn' : ''}">${t}</dd></div>`).join('')}</dl><div class="cand">${btn('cand', 'Ver jugadas candidatas', 'wide')}</div>`, { cand: seen }) },
    more: () => sheet(`<div class="stack">${btn('flip', 'Girar el tablero', 'wide', 'flip')}${btn('draw', 'Ofrecer tablas', 'wide', 'two')}${btn('resign', 'Rendirse', 'dan wide', 'flag')}</div>`, { flip: () => { closeSheet(); board.flip() }, draw: () => { closeSheet(); acts.draw() }, resign: () => acts.resign() }), flip: () => board.flip(),
    hint: async () => { if (over() || c.turn() !== L.me) return; const g = gen, r = await (before || E.search({ fen: c.fen(), depth: 12, tag: 'coach', first: true })); if (g !== gen || !r) return; L.hints++; const a = r.best.slice(0, 2), b = r.best.slice(2, 4); board.clearSel(); E.cancel('threat'); board.arrows([]); gen++; before = Promise.resolve(r); const k = hintN = Math.min(3, hintN + 1); if (k === 1) tell(ask(c.fen(), r.best), '', 'Pista 1 de 3'); else if (k === 2) { board.extra([[a, 'hint']]); const y = c.get(a).type; tell(`Mira ${{ p: 'este peón', n: 'este caballo', b: 'este alfil', r: 'esta torre', q: 'tu dama', k: 'tu rey' }[y]}. ¿Adónde iría?`, '', 'Pista 2 de 3') } else { board.extra([]); board.arrows([[a, b]]); const w = purpose(c.fen(), r.lines[0].pv, es); tell(`<b>${es(sanOf(c.fen(), r.best))}</b>${w ? `, para ${w}` : ' es la más fuerte'}.`, '', 'Pista 3 de 3') } },
    draw: async () => { if (over() || c.turn() !== L.me) return toast('Ofrece tablas en tu turno'); const g = gen, r = await E.search({ fen: c.fen(), depth: 12, tag: 'coach', first: true }); if (g !== gen || !r) return; const s = r.lines[0].val * (L.me === 'w' ? 1 : -1); if (L.san.length > 40 && s > -40 && s < 90 || s >= 300) finish('d', 'Tablas de acuerdo'); else msg(`${esc(B.name)} prefiere seguir jugando.`) },
    resign: () => over() ? go('jugar') : sheet(`<h2>¿Rendirte?</h2><p class="mut" style="margin:8px 0 20px">${two ? `Se rinden las ${c.turn() === 'w' ? 'blancas' : 'negras'}.` : 'Muchos rivales fallan cuando van ganando.'}</p><div class="stack">${btn('close', 'Seguir jugando', 'ink wide')}${btn('yes', 'Rendirme', 'dan wide')}</div>`, { yes: () => { closeSheet(true); finish((two ? c.turn() : L.me) === 'w' ? 'b' : 'w', 'Rendición') } }),
  }
  paint(); clocks(); turn()
  return { acts, leave() { gen++; clearInterval(tick); E.cancel(); save(true) } }
})
