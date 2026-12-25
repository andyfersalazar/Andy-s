// Partida: contra un rival, a tu medida o dos jugadores en el mismo teléfono
import { Chess } from './vendor/chess.js'
import { patch } from './ui.js'
import { Board, quick } from './board.js'
import { S, save, reward, expected, day, note, weak } from './store.js'
import { register, go, swap, $, ic, btn, pc, esc, sheet, closeSheet, toast, say, count, layout, uci, row, seg } from './ui.js'
import { play, buzz, reduced } from './fx.js'
import * as E from './engine.js'
import { pause } from './rival.js'
import { BOTS, TIMES, OPENINGS, openingName } from './data-juego.js'
import { whyBad, motif, LABEL } from './ideas.js'
import { idea, purpose, threat, ask, plan, facts, say1, verdict, debrief, flip, hello, praise, again, trap, speak, canSpeak, FACE, isEnd, inWords, upper, cause } from './coach.js'
import { mails, askCode } from './mail.js'

const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
export const bot = id => id === 'medida' ? { id, name: 'A tu medida', elo: Math.max(300, Math.min(2700, S.rating + 25)), pc: 'N', c: 'var(--accent)', d: 'Siempre un paso por delante de ti.' } : BOTS.find(b => b.id === id) || BOTS[0]
export const avatar = (b, c = '') => `<span class="av ${c}" style="--c:${b.c}">${ic(b.pc)}</span>`
const cfg = () => S.set.play ||= { bot: S.on ? 'medida' : 'nilo', color: 'w', time: '0', mode: 'coach' }

// ---- elegir partida ----
const COLOR = [['w', 'Blancas'], ['r', 'Al azar'], ['b', 'Negras']], MODE = [['coach', 'Con entrenador'], ['rated', 'Puntuada']], GUIDE = [['show', 'Con flechas'], ['ask', 'Con preguntas']]
const HELP = { coach: 'Te guía y puedes deshacer. No cuenta para tu Elo.', rated: 'Sin ayudas. Cuenta para tu Elo y para la corona.', show: 'Señala la mejor jugada y la que conviene evitar.', ask: 'Te hace pensar primero y da pistas poco a poco.' }, nameOf = (L, k) => L.find(([x]) => x === k)?.[1] || ''
register('jugar', (v, P) => {
  const p = cfg(); if (P.rival) { p.bot = P.rival; p.mode = 'rated'; P.rival = null; save() }
  const score = b => { if (b.id === 'medida') return ''; const G = S.games.filter(g => g.bot === b.id && g.mode === 'rated'), w = G.filter(g => g.res === 1).length; return G.length ? `Le has ganado ${w} de ${G.length}` : '' }
  const setup = () => `<div><p class="lab">Piezas</p>${seg('set:color', COLOR, p.color)}<p class="lab">Tiempo</p><div class="opts">${TIMES.map(([k, n]) => `<button class="${k === p.time ? 'on' : ''}" aria-pressed="${k === p.time}" data-a="set:time:${k}">${n}</button>`).join('')}</div>${p.mode === 'coach' ? `<p class="lab">Ayuda del entrenador</p>${seg('guide', GUIDE, S.set.guide)}<p class="mut sm help">${HELP[S.set.guide]}</p>` : ''}</div>`
  const draw = () => {
    const b = bot(p.bot), L = S.live, M = mails(), first = !v.firstChild
    patch(v, `<div><div class="top"><h1>Jugar</h1><span class="num mut" title="Tu Elo">Elo <b>${S.rating}</b></span></div>
    <div class="cont">${L ? `<button class="li" data-a="resume">${L.mode === 'two' ? `<span class="av">${ic('two')}</span>` : avatar(bot(L.bot))}<span class="g"><h3>Continuar partida</h3><p>${L.mode === 'two' ? 'Dos jugadores' : esc(bot(L.bot).name)}, jugada ${Math.floor(L.san.length / 2) + 1}</p></span>${ic('next', 'sml')}</button>` : ''}</div>
    <div class="bots" role="radiogroup" aria-label="Rival">${[bot('medida'), ...BOTS].map(b => `<button class="bot ${b.id === p.bot ? 'on' : ''}" role="radio" aria-checked="${b.id === p.bot}" data-a="bot:${b.id}">${avatar(b)}<span>${b.id === 'medida' ? 'A medida' : b.name}</span>${S.beat[b.id] && b.id !== 'medida' ? `<i class="won" aria-label="Vencido">${ic('crown', 'fill')}</i>` : ''}</button>`).join('')}</div>
    <div class="rival"><h2>${b.name}</h2><b class="num">${b.elo}</b><p>${b.d}</p>${b.flaw ? `<p class="flaw">${ic('target')}<span>${b.flaw}</span></p>` : ''}${score(b) ? `<p class="sc">${score(b)}</p>` : ''}</div>
    ${seg('set:mode', MODE, p.mode)}<p class="mut sm help">${HELP[p.mode]}</p>
    <div class="set">${row('opt', p.time === '0' ? 'K' : 'clock', [nameOf(COLOR, p.color), nameOf(TIMES, p.time).toLowerCase(), ...(p.mode === 'coach' ? [nameOf(GUIDE, S.set.guide).toLowerCase()] : [])].join(', '), '', '<b>Cambiar</b>')}</div>
    ${btn('start', 'Jugar', 'pri wide')}
    <div class="sec"><h2>Otras formas</h2></div>
    ${row('two', 'two', 'Dos jugadores', 'En el mismo teléfono')}${row('mail', 'send', 'Por mensaje', 'Con un amigo, por turnos')}
    ${M.length ? `<div class="sec"><h2>Con amigos</h2></div>${M.map(m => row('mg:' + m.id, `<span class="av">${ic('K')}</span>`, m.end ? 'Terminada' : m.mine ? 'Te toca' : 'Esperando respuesta', `Jugada ${Math.floor(m.n / 2) + 1}`)).join('')}` : ''}</div>`)
    const e = $('.bot.on', v), box = e?.parentNode; if (e) { const to = e.offsetLeft - box.clientWidth / 2 + e.offsetWidth / 2; first ? requestAnimationFrame(() => { box.scrollLeft = to }) : box.scrollTo({ left: to, behavior: reduced() ? 'auto' : 'smooth' }) }
  }; draw(); E.boot()
  const pick = (k, x) => { if (k === 'guide') S.set.guide = x; else p[k] = x; save(); draw(); play('tick'); const q = $('.sheet .setup'); if (q) patch(q, setup()) }
  const begin = f => S.live && S.live.san.length > 1 ? sheet(`<h2>Tienes una partida a medias</h2><p class="mut" style="margin:8px 0 24px">Si empiezas otra, se perderá.</p><div class="stack">${btn('yes', 'Empezar otra', 'pri wide')}${btn('resume', 'Continuar la anterior', 'wide')}</div>`, { yes: () => { closeSheet(true); f() }, resume: () => go('partida') }) : f()
  return { acts: { bot: id => { if (id === p.bot) return; p.bot = id; save(); draw(); play('pick'); const d = $('.rival', v); if (!reduced()) d.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }) },
    opt: () => { sheet(`<h2>Tu partida</h2><div class="setup"></div><div class="stack">${btn('close', 'Listo', 'ink wide')}</div>`); patch($('.sheet .setup'), setup()) }, guide: x => pick('guide', x), set: a => { const [k, ...x] = a.split(':'); pick(k, x.join(':')) },
    resume: (_, e) => { e.classList.add('go'); go('partida') }, start: () => begin(() => newGame()), two: () => begin(() => newGame({ mode: 'two' })), mg: id => go('correo', { id }), mail: () => sheet(`<h2>Jugar por mensaje</h2><p class="mut" style="margin:8px 0 24px">Cada jugada se envía por WhatsApp o el chat que uses. Sin cuentas y sin prisa.</p><div class="stack">${btn('new', 'Empezar una partida', 'pri wide')}${btn('code', 'Abrir una jugada recibida', 'wide')}</div>`, { new: () => go('correo', {}), code: () => askCode() }) } }
})
export function newGame(o = {}) {
  const p = { ...cfg(), ...o }, b = bot(p.bot), [t] = p.time.split('+'), ms = +t * 1000
  S.live = { bot: p.bot, elo: b.elo, mode: p.mode, me: p.mode === 'two' ? 'w' : p.color === 'r' ? (Math.random() < .5 ? 'w' : 'b') : p.color, tc: p.time, clk: { w: ms, b: ms }, san: [], hints: 0, fresh: true }; save(true); go('partida')
}
export const bookMove = (san, r = Math.random(), mine) => { const h = san.length ? san.join(' ') + ' ' : '', all = OPENINGS.filter(o => o.m.startsWith(h)), own = mine?.length ? all.filter(o => mine.includes(o.id)) : all, L = own.length || san.length > 1 ? own : all; return L.length ? L[Math.floor(r * L.length)].m.split(' ')[san.length] : null }
export function took(c) {
  const n = { w: {}, b: {} }, full = { p: 8, n: 2, b: 2, r: 2, q: 1 }; let d = 0
  for (const p of c.board().flat()) if (p) { n[p.color][p.type] = (n[p.color][p.type] || 0) + 1; d += (p.color === 'w' ? 1 : -1) * VAL[p.type] }
  const row = (me, op) => { let h = ''; for (const t of 'qrbnp') h += ic(t.toUpperCase()).repeat(Math.max(0, full[t] - (n[op][t] || 0))); const s = me === 'w' ? d : -d; return h + (s > 0 ? `<span>+${s}</span>` : '') }
  return { w: row('w', 'b'), b: row('b', 'w') }
}
const ES = { N: 'C', B: 'A', R: 'T', Q: 'D', K: 'R' }
// Nombre de la jugada en los textos: con palabras o en notación, según prefiera el jugador
export const nm = san => S.set.words === false ? es(san) : inWords(san), cap = t => S.set.words === false ? t : upper(t)
export const es = san => san.replace(/[NBRQK]/g, x => ES[x])

register('partida', (v) => {
  const L = S.live; if (!L) { queueMicrotask(() => swap('jugar')); return }
  const two = L.mode === 'two', coach = L.mode === 'coach', B = bot(L.bot), c = new Chess(), inc = +(L.tc.split('+')[1] || 0) * 1000, timed = L.tc !== '0', opp = L.me === 'w' ? 'b' : 'w'
  const H = L.san.map(m => c.move(m)), wide = matchMedia('(min-width:900px)') // H: jugadas ya resueltas, para no rehacer la partida cada vez
  const who = (k, o) => `<div class="who">${o ? (two ? `<span class="av dk">${ic('K')}</span>` : avatar({ ...B })) : `<span class="av ${L.me === 'b' ? 'dk' : ''}">${ic('K')}</span>`}<div class="g"><b>${o ? (two ? 'Negras' : esc(B.name)) : two ? 'Blancas' : 'Tú'}</b>${two ? '' : ` <span class="mut num sm">${o ? L.elo : S.rating}</span>`}${o ? '<span class="think" hidden><i></i><i></i><i></i></span>' : ''}<div class="took" data-k="${k}"></div></div>${timed ? `<span class="clock" data-c="${k}"></span>` : ''}</div>`
  const show = () => S.set.guide !== 'ask', solo = coach && !timed // sin reloj, el rival va en la cabecera y todo el espacio es del entrenador
  layout(v, { title: two ? 'Dos jugadores' : 'Puntuada', head: solo ? `<div class="ttl rv">${avatar({ ...B })}<b>${esc(B.name)}</b><span class="num">${L.elo}</span><span class="think" hidden><i></i><i></i><i></i></span></div>` : coach ? '<div class="ttl">Con entrenador</div>' : '', right: coach && canSpeak() ? `<button class="ibtn" data-a="voice" aria-label="Voz del entrenador" aria-pressed="${!!S.set.voice}">${ic(S.set.voice ? 'vol' : 'mute')}</button>` : '', chrome: solo ? 336 : coach ? 436 : 330, ev: coach && S.set.evalbar, pre: solo ? '' : who(opp, true), post: solo ? '' : who(L.me, false),
    side: `<div class="moves" aria-label="Jugadas"></div><div class="coach" aria-live="polite"></div><div class="acts">${two || coach ? `<button class="act" data-a="undo">${ic('undo')}Deshacer</button>` : ''}${coach ? `<button class="act" data-a="hint">${show() ? ic('play') + 'Mostrar' : ic('hint') + 'Pista'}</button><button class="act" data-a="plan">${ic('plan')}Posición</button><button class="act" data-a="more">${ic('dots')}Más</button>` : `<button class="act" data-a="flip">${ic('flip')}Girar</button>${two ? '' : `<button class="act" data-a="draw">${ic('equal')}Tablas</button>`}<button class="act" data-a="resign">${ic('flag')}Rendirse</button>`}</div>` })
  const board = new Board($('.bw', v), { white: L.me === 'w', coords: S.set.coords, onSay: say, onMove: mine }), over = () => !!L.end
  let sunk = 0, gen = 0, before = null, tick = null, t0 = 0, hintN = 0, lowAt = 0, hold = false
  const msg = (t, b = '') => tell(t, '', '', b), last = () => { const h = H.at(-1); return h ? [h.from, h.to] : null }
  board.preOn = !two; board.set(c.fen(), { animate: false, last: last() }); if (c.inCheck()) board.check(c.findPiece({ type: 'k', color: c.turn() })[0]); if (L.fresh) { delete L.fresh; board.deal(); play('start'); setTimeout(() => !over() && talk('hi'), 700) }
  const paint = () => {
    const tk = v.querySelectorAll('.took'), h = L.san, m = $('.moves', v); if (tk.length) { const t = took(c); tk.forEach(e => { const x = t[e.dataset.k]; if (e._x !== x) e.innerHTML = e._x = x }) }
    const one = (s, i) => (i % 2 ? '' : `<span>${i / 2 + 1}.</span>`) + `<button tabindex="-1" class="${i === h.length - 1 ? 'on' : ''}">${es(s)}</button>`
    if (!solo || wide.matches) { if (m._n && h.length === m._n + 1) { $('.on', m)?.classList.remove('on'); m.insertAdjacentHTML('beforeend', one(h.at(-1), h.length - 1)) } else m.innerHTML = h.map(one).join(''); m._n = h.length; requestAnimationFrame(() => m.scrollLeft = 1e6) }
    const u = $('[data-a=undo]', v); if (u) u.disabled = !h.length || over(); for (const k of ['hint', 'plan']) { const hb = $(`[data-a=${k}]`, v); if (hb) hb.disabled = over() || hold || c.turn() !== L.me }
  }
  const clocks = () => { if (!timed) return; for (const k of 'wb') { const e = $(`[data-c=${k}]`, v), ms = Math.max(0, L.clk[k]), s = Math.ceil(ms / 1000); if (!e) continue; e.textContent = ms < 10000 ? (ms / 1000).toFixed(1) : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; e.classList.toggle('on', c.turn() === k && !over()); e.classList.toggle('low', ms < 20000) } }
  const evbar = l => { const e = $('.ev i', v); if (e && l) { const w = E.winp(l.val) / 100; e.style.transform = `scaleY(${L.me === 'w' ? w : 1 - w})` } }
  if (timed) { t0 = performance.now(); tick = setInterval(() => { const n = performance.now(), d = n - t0; t0 = n; if (over() || hold || L.san.length < 2) return; const k = c.turn(); L.clk[k] -= d; if (L.clk[k] <= 0) { L.clk[k] = 0; clocks(); return finish(k === 'w' ? 'b' : 'w', 'Se acabó el tiempo') } if (k === L.me && L.clk[k] < 10000 && Math.ceil(L.clk[k] / 1000) !== lowAt) { lowAt = Math.ceil(L.clk[k] / 1000); play('tick') } clocks() }, 100) }
  function apply(m, o = {}) { const mover = c.turn(), x = c.move(m); H.push(x); if (timed && L.san.length > 1) L.clk[mover] += inc; L.san.push(x.san); save(); board.play(x, { ...o, check: c.inCheck(), mate: c.isCheckmate() }); paint(); clocks(); return x }
  // ---- entrenador ----
  // small: contexto · txt: idea principal · lines: jugadas explicadas (se tocan para verlas) · mood: gesto
  let blink = 0, curr = null, mineTxt = '', wEnd = 50, bad = null, redo = false, map = null, lines = [], best = null, avoid = '', run = 0, idle = 0, demoing = 0, phase = isEnd(c) ? 2 : L.san.length > 24 ? 1 : 0
  let fuerte = false // el mismo motor juzga el antes y el después de cada jugada
  if (coach) setTimeout(() => v.isConnected && E.bootDeep(), 2500)
  const ask1 = o => E.search({ depth: 12, time: 900, tag: 'coach', first: true, strong: fuerte, ...o }), sgn = L.me === 'w' ? 1 : -1, W = l => E.winp(l.val * sgn), wait = ms => new Promise(r => setTimeout(r, ms)), sq2 = u => [u.slice(0, 2), u.slice(2, 4)], low = t => /^([CATDR][a-hx1-8]|O-O)/.test(t) ? t : t[0].toLowerCase() + t.slice(1)
  // Deja pintar un fotograma entre cálculos para que el tablero nunca se congele
  const breathe = () => window.scheduler?.yield ? scheduler.yield() : new Promise(r => setTimeout(r))
  if (coach) { v.classList.add('ent'); blink = setInterval(() => { if (!document.hidden && !reduced()) $('.bl', v)?.animate([{ transform: 'none' }, { transform: 'scaleY(.08)' }, { transform: 'none' }], 170) }, 4300); $('.coach', v).innerHTML = `${FACE}<div class="tx"><p class="c0"></p><p class="c1"></p><div class="cl"></div><div class="ca"></div></div>`; board.onPick = s => look(s) }
  // Los ojos van a la casilla de la que se habla
  function look(s, mood) { const f = $('.face', v); if (!f) return; if (mood !== undefined) f.setAttribute('class', 'face ' + mood); let x = 0, y = 0; if (s) { const [a, b] = board.xy(s), h = Math.hypot(a - .5, 9 - b); x = (a - .5) / h * 5; y = -(9 - b) / h * 5 } $('.ey', f).style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)` }
  const MARK = { g: 'check', r: 'close', t: 'flag' }
  function tell(txt, kind = '', small = '', acts = '', ls = [], mood = '') {
    const e = $('.coach', v); if (!e.firstChild) e.innerHTML = '<div class="tx"><p class="c0"></p><p class="c1"></p><div class="cl"></div><div class="ca"></div></div>'
    const put = (q, h, cls) => { const x = $(q, e); if (x._h === h + cls) return false; x._h = h + cls; x.className = cls; x.innerHTML = h; x.hidden = !h; if (h && q !== '.c1') x.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: reduced() ? 0 : 340, easing: 'cubic-bezier(.2,.8,.2,1)' }); return h }
    if (ls.length && !hold) curr = [txt, kind, small, acts, ls, mood]; lines = ls; put('.c0', cap(esc(small)), 'c0'); const fresh = put('.c1', cap(txt), 'c1 ' + kind); if (fresh && !reduced()) words($('.c1', e))
    put('.cl', ls.map((l, i) => `<button class="ln ${l.k}" data-a="line:${i}"><i>${ic(MARK[l.k])}</i><span>${cap(l.txt)}</span></button>`).join(''), 'cl'); put('.ca', acts, 'ca')
    if (coach) { look(ls[0]?.u?.slice(2, 4), mood || (kind === 'no' ? 'alert' : kind === 'si' ? 'happy' : '')); const f = $('.face', v); if (fresh && f) { f.classList.add('talk'); setTimeout(() => f.classList.remove('talk'), 900) } if (S.set.voice && fresh) speak([txt, ...ls.map(l => l.txt)].join(' ').replace(/<[^>]+>/g, '')) }
  }
  // Las palabras aparecen al ritmo de quien habla
  function words(e) { let k = 0; const T = [], t = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); while (t.nextNode()) T.push(t.currentNode); for (const n of T) { const f = document.createDocumentFragment(); for (const w of n.data.split(/(\s+)/)) { if (!w.trim()) { f.append(w); continue } const s = document.createElement('span'); s.className = 'w'; s.style.animationDelay = k++ * 26 + 'ms'; s.textContent = w; f.append(s) } n.replaceWith(f) } }
  const good1 = (fen, l) => ({ k: 'g', u: l.pv[0], pv: l.pv, txt: `<b>${nm(sanOf(fen, l.pv[0]))}</b> para ${purpose(fen, l.pv, nm) || 'reforzar tu posición'}.` })
  const draw1 = extra => board.arrows([...lines.map(l => [...sq2(l.u), l.k]), ...(extra || [])])

  async function mine(m, dragged) {
    if (over()) return; const g = ++gen, b0 = before, prev = c.fen(), red = avoid; before = null; hintN = 0; map = null; avoid = ''; clearTimeout(idle); E.cancel('threat'); board.badge(); board.setMoves(null); let x
    try { x = apply(m, { dragged }) } catch { board.set(c.fen()); return turn() }
    if (c.isGameOver()) return end()
    if (!coach) return turn()
    look(m.to, 'think'); const r = await ask1({ fen: c.fen(), depth: 11 }); if (g !== gen || over()) return
    const a = r?.lines[0]; evbar(a); const base = await b0; if (g !== gen || over()) return
    if (a && base?.lines[0]) {
      const w0 = W(base.lines[0]), drop = Math.max(0, w0 - W(a)), u = m.from + m.to + (m.promotion || ''), same = base.best === u, opn = openingName(L.san), book = opn && L.san.length < 14 && drop < 9; wEnd = W(a)
      const item = { ply: L.san.length - 1, pv: a.pv.slice(0, 7), n: Math.ceil(L.san.length / 2), san: x.san, drop: same ? 0 : drop }; (L.log ||= []).push(item); if (redo) item.redo = 1; let pause = 0; mineTxt = ''
      if (!same && drop >= 11) { const w = whyBad(prev, x, a, base.best, nm), aim = w.weak && purpose(prev, base.lines[0].pv, nm); if (aim) w.txt = `${w.txt} Convenía ${aim}.`; item.theme = w.theme; item.txt = w.txt; note(w.theme, false); run = 0
        if (drop >= 16 && w0 > 12) { hold = true; play('bad'); buzz([30, 40, 30]); board.badge(m.to, drop > 28 ? 'blun' : 'mist', drop > 28 ? '??' : '?'); bad = { prev, base: base.lines[0], pv: r.lines[0].pv, big: drop > 28, san: x.san, txt: [red === u ? 'Esta era la que había que evitar.' : '', w.txt, again(L.log, w.theme)].filter(Boolean).join(' ') }; save(); return showBad() }
        // Imprecisión: se ven la jugada hecha y la mejor, con una pausa para leerlo
        board.badge(m.to, 'inac', '?!'); tell(`${nm(x.san)} se puede jugar, pero había algo mejor.`, '', '', '', [good1(prev, base.lines[0])], 'think'); board.arrows([[...sq2(base.best), 'g'], [m.from, m.to, 'r']]); pause = 2600; mineTxt = `En lugar de ${nm(x.san)}, mejor ${nm(sanOf(prev, base.best))}.`
      } else {
        run++; const why = idea(prev, u), top = same && !book && quick(c).length > 3 && L.san.length > 6; board.arrows([[m.from, m.to, 'g']]); if (top) board.badge(m.to, 'best', '★'); if (redo || (top && run % 3 === 0)) play('good')
        tell(redo ? `Mucho mejor. ${why ? `Sirve para ${why}.` : 'Tu posición se sostiene.'}` : book ? `${esc(opn)}. ${why ? `Sirve para ${why}.` : ''}` : `${praise(top, run)} ${why ? `${nm(x.san)} sirve para ${why}.` : ''}`, 'si', '', '', [], 'happy'); pause = show() ? 1500 : 1100
      }
      redo = false; if (c.isGameOver()) return end(); hold = true; if (timed && L.clk[L.me] < 60000) pause = 300; await wait(reduced() ? pause : pause / Math.max(1, S.set.speed)); if (g !== gen || over()) return; hold = false
    }
    turn()
  }
  const showBad = () => {
    paint(); const f = bad.pv[0]; tell(bad.txt, 'no', `${nm(bad.san)} es un ${bad.big ? 'error grave' : 'error'}`, `<button class="btn ink" data-a="retry">Repensar</button><button class="btn" data-a="see">Ver qué pasa</button><button class="btn txt" data-a="keep">Seguir</button>`, show() ? [good1(bad.prev, bad.base)] : [], 'alert')
    board.arrows([[...sq2(f), 'b'], ...(show() ? [[...sq2(bad.base.pv[0]), 'g']] : [])]); look(f.slice(2, 4))
  }
  const resume = (ls, a) => { board.setMoves(c, c.turn()); if (a) tell(...a); lines = ls; draw1() }
  // Reproduce una línea en el tablero, comentada, y vuelve. Tocar el tablero la interrumpe
  async function demo(fen, pv, title, back) {
    const id = ++demoing, g = gen, d = new Chess(fen), me = L.me; clearTimeout(idle); board.setMoves(null); board.badge(); board.arrows([]); if (fen !== c.fen()) board.set(fen); board.onTap = () => { demoing++; return true }; const live = () => id === demoing && g === gen && !over() && v.isConnected
    await wait(fen !== c.fen() ? 380 : 60)
    for (const [i, u] of pv.slice(0, 4).entries()) { if (!live()) break; const before = d.fen(), mineT = d.turn() === me; let x; try { x = d.move(uci(u)) } catch { break } const w = idea(before, u, mineT ? 'yo' : 'el'); tell(`<b>${nm(x.san)}</b>${w ? `, para ${w}` : ''}.`, '', `${title} · ${mineT ? 'tú' : esc(B.name)}`, '', [], mineT ? '' : 'think'); board.play(x, { check: d.inCheck(), mate: d.isCheckmate() }); look(x.to); if (d.isGameOver()) { await wait(1300); break } for (let t = 0; t < 17 && live(); t++) await wait(100) }
    board.onTap = null; if (g !== gen || over() || !v.isConnected) return; board.set(c.fen(), { last: last() }); if (c.inCheck()) board.check(c.findPiece({ type: 'k', color: c.turn() })[0]); back()
  }
  // Al llegar tu turno: lee la posición y la explica con una idea y uno o dos ejemplos señalados
  async function guide(r, g, lm) {
    const A = r?.lines[0]; if (!A) return; best = A; const good = r.lines.filter(l => W(A) - W(l) < 5).map(l => l.pv[0]), fen = c.fen(), gain = W(A) - wEnd, mot = motif(fen, r.best), first = !L.said && L.san.length < 2, p = H.at(-1), hisIdea = p && idea(p.before, p.from + p.to + (p.promotion || ''), 'el'), his = [mineTxt, H.at(-2)?.captured && p?.captured && H.at(-2).to === p.to ? `${nm(p.san)} recupera la pieza.` : hisIdea ? `${nm(p.san)}: quiere ${hisIdea}.` : ''].filter(Boolean).slice(-1)[0] || ''
    const fl = !c.inCheck() && flip(fen), [t, M] = await Promise.all([fl ? E.search({ fen: fl, depth: 10, time: 400, strong: fuerte, tag: 'threat' }) : null, show() ? E.search({ fen, depth: 8, time: 700, multipv: Math.min(60, quick(c).length), tag: 'threat' }) : null]); if (g !== gen || over()) return
    await breathe(); if (g !== gen || over()) return
    const th = t && threat(fen, t.lines[0], A.val, nm), blunder = gain > 13 && mot && W(A) > 45 && L.san.length > 1; let head = '', kind = '', mood = '', small = his
    if (M) { map = new Map(M.lines.map(l => [l.pv[0], W(l)])); map.good = good; if (board.sel) board.select(board.sel, true) }
    // ¿Lo que acaba de pasar es consecuencia de una decisión anterior?
    const why0 = p && cause((L.log || []).filter(x => !x.gone && x.drop >= 11), L.san.length - 1, p.from + p.to + (p.promotion || '')); let back = ''
    if (why0 && (p.captured || W(A) < 30) && !redo) { small = `Viene de tu ${nm(why0.san)}, en la jugada ${why0.n}.`; back = `<button class="btn" data-a="rewind:${why0.ply}">Volver a ese momento</button>` }
    if (first) { head = hello(weak(2)[0]?.t); small = '' }
    else if (redo) { small = 'Otra oportunidad'; head = show() ? 'Compara las dos flechas antes de decidir.' : ask(fen, r.best) }
    else if (c.inCheck()) { head = show() ? 'Estás en jaque. Esta es la mejor salida.' : 'Estás en jaque. Mueve el rey, tapa o captura.'; kind = 'no' }
    else if (blunder) { play('good'); kind = 'si'; back = ''; head = `${nm(lm.san)} es un error. ${show() ? 'Aprovéchalo.' : ask(fen, r.best)}`; small = '' }
    else if (th) { kind = 'no'; mood = 'warn'; head = show() ? th.txt.replace(/ ¿.*| Páralo.*/, '') : th.txt }
    else if (isEnd(c) && phase < 2) { phase = 2; head = 'Esto ya es un final. El rey deja de esconderse y los peones valen oro.' }
    else if (c.moveNumber() > 12 && phase < 1) { phase = 1; head = 'Acaba la apertura. Ahora toca mejorar piezas y buscar debilidades.' }
    else head = plan(c, L.me, good)
    if (!show()) { tell(head, kind, small, back, [], mood); if (th && !blunder) { board.arrows([[...sq2(th.u), 't']]); look(th.u.slice(2, 4)) } if (!th) idle = setTimeout(() => g === gen && c.turn() === L.me && !hold && !hintN && tell(ask(fen, r.best), '', '¿Dudas? Empieza por aquí'), 25000); return }
    // Preguntas sobran cuando ya se señala la respuesta
    if (!redo && /\?/.test(head)) head = say1(fen, A.pv[0])
    await breathe(); if (g !== gen || over()) return; const ls = [good1(fen, A)]; let T = null; await breathe(); if (g !== gen || over()) return
    if (M && !redo) T = trap(fen, M.lines.filter(l => !(L.warn || []).includes(sanOf(fen, l.pv[0]))), (m, l) => l.pv.length && whyBad(fen, m, l, r.best, nm), good)
    if (redo && bad) { const m = new Chess(fen).move(bad.san); ls.push({ k: 'r', u: m.from + m.to + (m.promotion || ''), pv: [m.from + m.to + (m.promotion || ''), ...bad.pv], txt: `<b>${nm(m.san)}</b> ya sabes por qué no.` }) }
    else if (T) { const d = new Chess(T.m.after), q = await E.search({ fen: d.fen(), depth: 11, time: 350, strong: fuerte, tag: 'threat' }); if (g !== gen || over()) return; if (q && W(A) - W(q.lines[0]) >= 16) { const w = whyBad(fen, T.m, q.lines[0], r.best, nm); if (!w.weak) { avoid = T.u; L.warn = [...(L.warn || []), T.m.san].slice(-4); ls.push({ k: 'r', u: T.u, pv: [T.u, ...q.lines[0].pv], txt: `Evita <b>${nm(T.m.san)}</b>: ${low(w.txt).replace(/: vale/, ', que vale')}` }) } } }
    await breathe(); if (g !== gen || over()) return; tell(head, kind, small, back, ls, mood); if (!board.sel && !board.drag) draw1([...(th && !blunder ? [[...sq2(th.u), 't']] : []), ...good.slice(1, 2).filter(u => u !== avoid).map(u => [...sq2(u), 'h'])])
  }
  board.tint = u => { if (!map || !show()) return ''; if (map.good.includes(u)) return 'g'; const w = map.get(u); return w != null && Math.max(...map.values()) - w >= 20 ? 'r' : '' }
  const sanOf = (fen, m) => { try { return new Chess(fen).move(uci(m)).san } catch { return m } }
  async function turn() {
    hold = false; paint(); clocks(); const g = gen, h = $('.think', v)
    if (over()) return; if (c.isGameOver()) return end()
    if (two || c.turn() === L.me) {
      if (h) h.hidden = true; board.setMoves(c, c.turn()); const p = board.takePre(); if (p) return mine({ from: p.from, to: p.to, promotion: p.promotion && 'q' })
      if (coach) { fuerte = E.hasDeep(); before = ask1({ fen: c.fen(), multipv: 3 }); const lm = H.at(-1); const li = lm && !redo && !(lm.captured && H.at(-2)?.to === lm.to) && idea(lm.before, lm.from + lm.to + (lm.promotion || ''), 'el'); if (li) tell('', '', `${es(lm.san)}: quiere ${li}.`, '', [], 'think'); before.then(async r => { await breathe(); if (g !== gen) return; evbar(r?.lines[0]); guide(r, g, lm) }) } else if (!$('.coach .c1', v)?.textContent) msg('')
      return
    }
    h.hidden = false; board.setMoves(null, L.me); board.side = L.me; const st = performance.now(); let mv = null
    if (L.san.length < (L.elo < 500 ? 4 : L.elo < 800 ? 6 : 10)) { const b = bookMove(L.san, Math.random(), B.open); if (b) try { const x = new Chess(c.fen()).move(b); mv = x.from + x.to + (x.promotion || '') } catch {} }
    const lm = H.at(-1); if (!mv) { const r = await E.botMove(c, L.elo, { style: B.style, blind: B.blind, last: lm, back: H.at(-2) }); mv = r?.u; sunk = r && r.val < -950 ? sunk + 1 : 0 } if (g !== gen || over()) return
    if (sunk > 2 && L.mode === 'rated' && L.elo >= 1300 && L.san.length > 30) { talk('lose'); await new Promise(r => setTimeout(r, 900)); if (g === gen && !over()) finish(L.me, `${B.name} se rinde`); return }
    const calm = Math.min(timed ? Math.max(120, L.clk[opp] / 45) : 4000, pause(quick(c).length, mv && lm?.captured && mv.slice(2, 4) === lm.to, L.san.length, c.inCheck())) / Math.max(1, S.set.speed); await new Promise(r => setTimeout(r, Math.max(0, calm - (performance.now() - st)))); if (g !== gen || over()) return
    if (!mv) return finish('d', 'El motor no respondió'); h.hidden = true; const free = c.get(mv.slice(2, 4)), loose = free && !c.attackers(mv.slice(2, 4), L.me).length, y = apply(uci(mv)); if (!c.isGameOver()) { if (loose && VAL[y.captured] >= 3) talk('err'); else if (c.inCheck()) talk('chk', .5); else if (VAL[y.captured] >= 3) talk('cap', .5) } turn()
  }
  function talk(k, odds = 1) { if (!B.say || coach || S.set.talk === false || Math.random() > odds) return; const w = $('.who', v); $('.bub', w)?.remove(); const e = document.createElement('div'); e.className = 'bub'; e.textContent = B.say[k]; w.append(e); setTimeout(() => { e.classList.add('bye'); setTimeout(() => e.remove(), 260) }, 2600) }
  const end = () => c.isCheckmate() ? finish(c.turn() === 'w' ? 'b' : 'w', 'Jaque mate', 1) : finish('d', c.isStalemate() ? 'Rey ahogado' : c.isThreefoldRepetition() ? 'Triple repetición' : c.isInsufficientMaterial() ? 'Material insuficiente' : 'Regla de las 50 jugadas')
  function finish(win, reason, mate) {
    if (over()) return; gen++; demoing++; clearTimeout(idle); board.onTap = null; L.end = true; E.cancel(); clearInterval(tick); board.setMoves(null); board.side = null; board.cancelPre(); board.clearSel(); const res = win === 'd' ? .5 : win === L.me ? 1 : 0, mine = S.rating, xp0 = S.xp; const lost = win === 'd' ? null : win === 'w' ? 'b' : 'w', beat0 = S.beat[L.bot], epic = L.bot === 'tempo' && L.san.length >= 80; if (lost) mate ? board.mateScene(lost) : board.topple(lost)
    let d = 0; const id = Date.now(), real = !two && L.san.length >= 8
    if (L.mode === 'rated' && (real || mate)) { d = Math.round((S.rated < 10 ? 48 : 24) * (res - expected(mine, L.elo))); S.rating = Math.max(200, mine + d); S.rated++; S.rh.push(S.rating); S.rh = S.rh.slice(-60); if (res === 1 || epic) S.beat[L.bot] = (S.beat[L.bot] || 0) + 1 }
    const crown = !beat0 && S.beat[L.bot] && L.bot !== 'medida'
    if (L.san.length > 1) { S.games.unshift({ id, date: day(), bot: two ? '' : L.bot, elo: L.elo, mine, res, me: L.me, san: L.san, why: reason, ply: L.san.length, mode: L.mode, d, k: (L.log || []).filter(x => !x.gone && x.drop >= 11 && x.theme).map(x => [x.ply + 1, x.theme]) }); S.games = S.games.slice(0, 40) }
    const D = coach && debrief(L.log, nm, LABEL), again = { bot: L.bot, mode: L.mode, time: L.tc, color: two ? 'w' : L.me === 'w' ? 'b' : 'w' }; S.live = null; save(true); paint(); clocks(); const h = $('.think', v); if (h) h.hidden = true
    setTimeout(() => { play(two || res === 1 ? 'win' : res ? 'draw' : 'lose'); if ((two && win !== 'd') || res === 1) { crown ? board.celebrate() : board.wave(board.king(win)); buzz([20, 40, 20, 40, 60]) } }, mate ? 1750 : 60)
    tell(esc(reason) + '.', '', '', `<button class="btn ink" data-a="review">Revisar</button>`)
    setTimeout(() => {
      if (!v.isConnected) return
      const s = sheet(`<div class="big">${two ? '' : crown ? `<span class="crown">${ic('crown', 'fill')}${avatar(B, 'lg')}</span>` : avatar(B, 'lg')}<h2>${two ? (win === 'd' ? 'Tablas' : win === 'w' ? 'Ganan blancas' : 'Ganan negras') : res === 1 ? 'Victoria' : res ? 'Tablas' : 'Derrota'}</h2><p class="mut">${esc(reason)} · ${Math.ceil(L.san.length / 2)} jugadas</p>${B.say && !two && res !== .5 ? `<p class="quote">«${esc(B.say[res ? 'lose' : 'win'])}»</p>` : ''}${crown ? `<p class="up"><b>${epic && res !== 1 ? 'Aguantaste 40 jugadas. Corona conseguida' : 'Corona conseguida'}</b></p>` : ''}</div>
      ${D && (D.key || D.fine) ? `<div class="deb"><p><small>Jugadas buenas</small>${D.fine} %</p>${D.key ? `<p><small>Momento clave</small>${cap(D.key)}</p>` : ''}${D.theme ? `<p><small>Para practicar</small>${LABEL[D.theme][0].toUpperCase() + LABEL[D.theme].slice(1)}. Ya está en tu plan.</p>` : ''}</div>` : ''}${two ? '' : `<div class="kpis">${L.mode === 'rated' ? `<div class="kpi"><b class="rt">${mine}</b><span>Elo <span class="${d >= 0 ? 'up' : 'dn'}">${d >= 0 ? '+' : '−'}${Math.abs(d)}</span></span></div>` : ''}<div class="kpi"><b class="xp">0</b><span>Experiencia</span></div></div>`}
      <div class="stack">${btn('review', D?.key ? 'Ver mi error clave' : 'Revisar partida', 'pri wide')}<div class="row2">${btn('again', 'Revancha', '', 'repeat')}${btn('exit', 'Salir')}</div></div>`, { review: rev, again: () => { closeSheet(true); newGame(again) }, exit: () => go('jugar') })
      const gain = two ? 0 : real || mate ? (res === 1 ? 40 + Math.round(L.elo / 50) : res ? 28 : 16) : 0
      if (gain) reward(gain, 'g'); if (L.mode === 'rated') count($('.rt', s), S.rating, mine); count($('.xp', s), gain, 0, 800)
    }, mate ? 2300 : 800)
    const worst = !two && (L.log || []).filter(x => !x.gone && x.drop >= 11).sort((a, b) => b.drop - a.drop)[0], rev = () => go('revision', { game: S.games.find(x => x.id === id), at: worst ? worst.ply + 1 : 0 }); acts.review = rev
  }
  const undo = n => { gen++; demoing++; board.onTap = null; map = null; avoid = ''; best = null; clearTimeout(idle); E.cancel(); while (n-- && L.san.length) { c.undo(); H.pop(); L.san.pop() } for (const x of L.log || []) if (x.ply >= L.san.length) x.gone = 1; L.hints++; save(); $('.think', v) && ($('.think', v).hidden = true); board.badge(); board.set(c.fen(), { last: last() }); if (c.inCheck()) board.check(c.findPiece({ type: 'k', color: c.turn() })[0]); before = null; hintN = 0; play('move'); mineTxt = ''; hold = false; if (!redo) tell(''); turn() }
  const acts = {
    undo: () => over() || undo(two ? 1 : c.turn() === L.me ? 2 : 1), retry: () => { demoing++; redo = true; undo(1) }, keep: () => { demoing++; hold = false; board.badge(); board.arrows([]); mineTxt = ''; tell('', '', 'Seguimos. Los errores también enseñan.'); turn() },
    see: () => demo(c.fen(), bad.pv, 'Así te castiga', () => { board.badge(L.san.length && H.at(-1).to, bad.big ? 'blun' : 'mist', bad.big ? '??' : '?'); showBad() }),
    line: i => { const l = lines[+i]; if (!l?.pv) return; const fen = hold ? bad.prev : c.fen(), keepL = lines, txt = curr; demo(fen, l.pv, l.k === 'r' ? 'Por qué no' : 'La idea', () => hold ? showBad() : resume(keepL, txt)) },
    // Vuelve a la decisión que lo causó todo y permite probar otra cosa
    rewind: k => { const x = (L.log || []).filter(x => !x.gone && x.ply === +k).at(-1); if (!x || over()) return; demoing++; hold = false; bad = { san: x.san, pv: x.pv }; redo = true; undo(L.san.length - x.ply) },
    voice: (_, b) => { S.set.voice = !S.set.voice; save(); b.innerHTML = ic(S.set.voice ? 'vol' : 'mute'); b.setAttribute('aria-pressed', S.set.voice); S.set.voice ? speak('De acuerdo. Te lo voy contando.') : speak('') },
    plan: async () => { if (over() || hold || c.turn() !== L.me) return; const g = gen, r = await ask1({ fen: c.fen(), multipv: 3 }); if (g !== gen || !r) return; const F = facts(c, L.me), seen = () => { L.hints++; $('.cand').innerHTML = r.lines.filter(l => W(r.lines[0]) - W(l) < 12).map((l, i) => `<div class="cd"><b>${nm(sanOf(c.fen(), l.pv[0]))}</b><span>${(t => t[0].toUpperCase() + t.slice(1))(purpose(c.fen(), l.pv, nm) || 'reforzar la posición')}</span></div>`).join('') }
      sheet(`<h2>${verdict(W(r.lines[0]))}</h2><p class="lead1">${plan(c, L.me, r.lines.filter(l => W(r.lines[0]) - W(l) < 5).map(l => l.pv[0]))}</p><dl class="fx">${F.map(([k, t, s]) => `<div><dt>${k}</dt><dd class="${s > 0 ? 'up' : s < 0 ? 'dn' : ''}">${t}</dd></div>`).join('')}</dl><div class="cand">${btn('cand', 'Ver jugadas candidatas', 'wide')}</div>${(E0 => E0.length ? `<p class="lab">Decisiones que pesan</p>${E0.map(x => `<button class="li" data-a="rw:${x.ply}"><span class="g"><h3>${x.n}. ${cap(nm(x.san))}</h3><p>${cap(x.txt || '')}</p></span>${ic('undo', 'sml')}</button>`).join('')}` : '')((L.log || []).filter(x => !x.gone && x.drop >= 11).slice(-4))}`, { cand: seen, rw: k => { closeSheet(true); acts.rewind(k) } }) },
    more: () => sheet(`<p class="lab" style="margin-top:4px">Cómo te ayuda</p><div class="seg" style="margin-bottom:18px">${[['show', 'Con flechas'], ['ask', 'Con preguntas']].map(([k, n]) => `<button class="${S.set.guide === k ? 'on' : ''}" aria-pressed="${S.set.guide === k}" data-a="guide:${k}">${n}</button>`).join('')}</div><div class="stack">${btn('flip', 'Girar el tablero', 'wide', 'flip')}${btn('draw', 'Ofrecer tablas', 'wide', 'two')}${btn('resign', 'Rendirse', 'dan wide', 'flag')}</div>`, { guide: k => { S.set.guide = k; save(true); closeSheet(true); go('partida') }, flip: () => { closeSheet(); board.flip() }, draw: () => { closeSheet(); acts.draw() }, resign: () => acts.resign() }), flip: () => board.flip(),
    hint: async () => { if (over() || hold || c.turn() !== L.me) return; if (show()) { if (lines.length) acts.line(0); else if (best) demo(c.fen(), best.pv, 'La idea', () => resume([], curr)); return } const g = gen, r = await (before || E.search({ fen: c.fen(), depth: 12, tag: 'coach', first: true })); if (g !== gen || !r) return; L.hints++; const a = r.best.slice(0, 2), b = r.best.slice(2, 4); board.clearSel(); E.cancel('threat'); board.arrows([]); gen++; before = Promise.resolve(r); const k = hintN = Math.min(3, hintN + 1); if (k === 1) tell(ask(c.fen(), r.best), '', 'Pista 1 de 3'); else if (k === 2) { board.extra([[a, 'hint']]); const y = c.get(a).type; tell(`Mira ${{ p: 'este peón', n: 'este caballo', b: 'este alfil', r: 'esta torre', q: 'tu dama', k: 'tu rey' }[y]}. ¿Adónde iría?`, '', 'Pista 2 de 3') } else { board.extra([]); board.arrows([[a, b, 'g']]); const w = purpose(c.fen(), r.lines[0].pv, nm); tell(`<b>${nm(sanOf(c.fen(), r.best))}</b>${w ? `, para ${w}` : ' es la más fuerte'}.`, '', 'Pista 3 de 3') } },
    draw: async () => { if (over() || c.turn() !== L.me) return toast('Ofrece tablas en tu turno'); const g = gen, r = await E.search({ fen: c.fen(), depth: 12, tag: 'coach', first: true }); if (g !== gen || !r) return; const s = r.lines[0].val * (L.me === 'w' ? 1 : -1); if (L.san.length > 40 && s > -40 && s < 90 || s >= 300) finish('d', 'Tablas de acuerdo'); else msg(`${esc(B.name)} prefiere seguir jugando.`) },
    resign: () => over() ? go('jugar') : sheet(`<h2>¿Rendirte?</h2><p class="mut" style="margin:8px 0 20px">${two ? `Se rinden las ${c.turn() === 'w' ? 'blancas' : 'negras'}.` : 'Muchos rivales fallan cuando van ganando.'}</p><div class="stack">${btn('close', 'Seguir jugando', 'ink wide')}${btn('yes', 'Rendirme', 'dan wide')}</div>`, { yes: () => { closeSheet(true); finish((two ? c.turn() : L.me) === 'w' ? 'b' : 'w', 'Rendición') } }),
  }
  paint(); clocks(); const g0 = gen; requestAnimationFrame(() => setTimeout(() => g0 === gen && v.isConnected && turn())) // primero se ve el tablero
  return { acts, leave() { clearInterval(blink); gen++; demoing++; clearTimeout(idle); if (S.set.voice) speak(''); clearInterval(tick); E.cancel(); save(true) } }
})
