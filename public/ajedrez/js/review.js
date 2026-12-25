// Revisión: la historia de la partida, sus momentos clave y un tablero de análisis que explica cada jugada
import { Chess } from './vendor/chess.js'
import { Board } from './board.js'
import { S, save, srsAdd, reward, note } from './store.js'
import { register, go, $, ic, btn, esc, sheet, closeSheet, toast, say, layout, uci, copy } from './ui.js'
import { play, buzz } from './fx.js'
import * as E from './engine.js'
import { es, nm, cap, bot } from './play.js'
import { whyBad, LABEL } from './ideas.js'
import { idea, purpose, verdict, verdict2, shift, balance, haul, cause, isEnd, FACE } from './coach.js'
import { practice } from './path.js'
import { newGame } from './play.js'
import { openingName, NAMES, OPENINGS } from './data-juego.js'
const START = new Chess().fen()
const CLS = { book: ['·', 'Teoría'], great: ['!', 'Gran jugada'], best: ['★', 'La mejor'], good: ['✓', 'Buena'], inac: ['?!', 'Imprecisión'], mist: ['?', 'Error'], blun: ['??', 'Error grave'] }, BAD = ['inac', 'mist', 'blun'], KEY = ['mist', 'blun']
const isBook = h => { const s = h.join(' '); return NAMES.some(([m]) => m === s || m.startsWith(s + ' ')) || OPENINGS.some(o => o.m === s || o.m.startsWith(s + ' ')) }
const acc = d => Math.max(0, Math.min(100, 103.1668 * Math.exp(-.04354 * Math.max(0, d)) - 3.1669)), code = m => m.from + m.to + (m.promotion || ''), grade = d => d > 20 ? 'blun' : d > 11 ? 'mist' : d > 6 ? 'inac' : 'good'

register('revision', (v, P) => {
  E.bootDeep()
  const G = P.game, me = G?.me || 'w', solo = !!G?.bot, c0 = new Chess(P.fen || START), main = [{ fen: c0.fen() }]; let vari = null, at = 0, gen = 0, alive = true, quiz = null, keys = [], ready = false, auto = 0
  for (const s of G?.san || P.san || []) { const m = c0.move(s); main.push({ fen: c0.fen(), m, over: c0.isGameOver(), mate: c0.isCheckmate() }) }
  const n = main.length - 1, full = n > 0, ply0 = main[0].fen.split(' ')[1] === 'b' ? 1 : 0, no = i => Math.ceil((i + ply0) / 2), mover = p => p.fen.split(' ')[1], W = (l, k) => E.winp(l.val * (k === 'w' ? 1 : -1)), act = (a, i, t) => `<button class="act" data-a="${a}">${ic(i)}${t}</button>`
  layout(v, { title: G ? (solo ? `Tú – ${esc(bot(G.bot).name)}` : 'Dos jugadores') : 'Análisis', chrome: full ? 372 : 320, right: `<button class="ibtn" data-a="more" aria-label="Más opciones">${ic('dots')}</button>`, ev: true,
    side: `<div class="coach" aria-live="polite">${FACE}<div class="tx"></div></div><div class="moves"></div>${full ? '<svg class="graph" preserveAspectRatio="none" viewBox="0 0 100 100" role="img" aria-label="Ventaja a lo largo de la partida"></svg><div class="sum"></div>' : ''}<div class="acts">${full ? act('to:first', 'book', 'Resumen') : act('to:first', 'first', 'Inicio')}${act('to:prev', 'back', 'Atrás')}${act('to:next', 'next', 'Adelante')}${full ? act('key', 'target', 'Momento') : act('flip', 'flip', 'Girar')}</div>` })
  const b = new Board($('.bw', v), { white: me === 'w', coords: S.set.coords, onSay: say, onMove: moved }), cur = () => vari ? vari[vari.i] : main[at], before = () => vari?.i ? vari[vari.i - 1] : main[at - 1], lm = () => { const m = cur().m; return m && [m.from, m.to] }
  const node = (fen, u) => { const c = new Chess(fen), m = c.move(typeof u === 'string' ? uci(u) : u); return { fen: c.fen(), m, over: c.isGameOver(), mate: c.isCheckmate(), chk: c.inCheck() } }
  if (P.at) { at = Math.min(n, P.at); P.at = 0 } b.set(main[at].fen, { animate: false, last: lm() })
  function moved(mv, dragged) {
    if (quiz) return judge(mv, dragged); stop(); const p = cur(), x = node(p.fen, mv), nx = !vari && main[at + 1]; if (nx && nx.m.san === x.m.san) return step(1, dragged)
    vari = vari ? vari.slice(0, vari.i + 1) : [p]; vari.push(x); vari.i = vari.length - 1; b.play(x.m, { dragged, check: x.chk, mate: x.mate }); show()
  }
  const stop = () => { auto++ }, paint = () => b.set(cur().fen, { last: lm() })
  function step(d, dragged) {
    quiz = null; if (vari) { const t = vari.i + d; if (t <= 0) { vari = null; paint() } else if (t < vari.length) { vari.i = t; d > 0 ? b.play(vari[t].m, { check: vari[t].chk, mate: vari[t].mate }) : paint() } return show() }
    const t = at + d; if (t < 0 || t > n) return; at = t; d === 1 ? b.play(main[t].m, { dragged, check: /\+/.test(main[t].m.san), mate: main[t].mate }) : paint(); show()
  }
  const jump = i => { i = Math.max(0, Math.min(n, i)); if (i === at && !vari && !quiz) return; if (!vari && !quiz && i === at + 1) return step(1); vari = quiz = null; at = i; paint(); show() }
  // Reproduce una línea comentada como variante; se puede parar, retroceder o seguir por tu cuenta
  async function follow(i, pv, who) {
    const id = ++auto; quiz = null; at = i; const L = [main[i]]; for (const u of pv.slice(0, 6)) { try { const q = L.at(-1), x = node(q.fen, u), w = idea(q.fen, u, solo && mover(q) !== me ? 'el' : 'yo'); x.note = `<b>${nm(x.m.san)}</b>${w ? `, para ${w}` : ''}.`; x.who = who; L.push(x) } catch { break } if (L.at(-1).over) break }
    if (L.length < 2) return; vari = L; vari.i = 0; paint(); show(); for (let k = 1; k < L.length; k++) { await new Promise(r => setTimeout(r, k === 1 ? 500 : 1700)); if (id !== auto || !alive) return; step(1) }
  }
  async function show() {
    const g = ++gen, p = cur(), cl = p.cls; b.badge(cl && p.m && p.m.to, cl, cl && CLS[cl][0]); b.setMoves(p.over ? null : new Chess(p.fen), 'both'); b.side = p.over ? null : 'both'; moves(); text(); graph(); marks(); if (p.ev) evb(p.ev)
    if (p.over) { if (vari) { p.ev ||= { val: p.mate ? (p.m.color === 'w' ? 10000 : -10000) : 0, pv: [] }; rate(p, before()); text() } return } if (p.live) return; E.cancel('live'); await new Promise(r => setTimeout(r, 160)); if (g !== gen) return
    const r = await E.search({ fen: p.fen, depth: 17, time: 2500, strong: true, tag: 'live', first: true, info: L => { if (g === gen && L[0]?.depth > 9) { evb(L[0]); lead(L[0]) } } }); if (!r || g !== gen) return
    p.live = 1; if (vari || !full) { p.ev = r.lines[0]; p.best = r.best; if (vari?.i) rate(p, before()) } else { p.ev ||= r.lines[0]; p.best ||= r.best } evb(r.lines[0]); text(); if (vari && p.cls) b.badge(p.m.to, p.cls, CLS[p.cls][0]); marks()
  }
  // Flechas: en un error, lo que hiciste y lo que convenía; en lo demás, la mejor continuación
  function marks() {
    const p = cur(), q = before(), u = p.best; if (b.sel || b.drag || quiz) return
    if (p.m && KEY.includes(p.cls) && q?.best) b.arrows([[p.m.from, p.m.to, 'r'], [q.best.slice(0, 2), q.best.slice(2, 4), 'g'], ...(p.ev?.pv?.[0] ? [[p.ev.pv[0].slice(0, 2), p.ev.pv[0].slice(2, 4), 't']] : [])]); else b.arrows(u && !p.over && !p.note ? [[u.slice(0, 2), u.slice(2, 4), at || vari ? 'h' : 'g']] : [])
  }
  function rate(p, q) { if (!q?.ev || !p.ev || !p.m) return; const k = p.m.color; p.drop = W(q.ev, k) - W(p.ev, k); p.cls = code(p.m) === q.best || p.mate ? 'best' : grade(p.drop) }
  const evb = l => { const w = E.winp(l.val) / 100; $('.ev i', v).style.transform = `scaleY(${b.white ? w : 1 - w})` }, state = l => solo ? verdict(W(l, me)) : verdict2(E.winp(l.val))
  const line = (l, fen) => { const c = new Chess(fen), o = []; try { l.pv.slice(0, 5).forEach(m => o.push(es(c.move(uci(m)).san))) } catch {} return o.join(' ') }
  const lead = l => { const e = $('.lead', v); if (e) e.innerHTML = `${state(l)} <span class="num">${E.fmt(l)}</span>${l.pv?.length ? `<br>${line(l, cur().fen)}` : ''}` }
  const put = (small, main1, acts = '', mood = '', ld = '') => { $('.tx', v).innerHTML = `${small ? `<p class="c0">${cap(small)}</p>` : ''}<p class="c1">${cap(main1)}</p>${ld ? `<p class="lead mut sm"></p>` : ''}${acts ? `<div class="ca">${acts}</div>` : ''}`; $('.face', v).setAttribute('class', 'face ' + mood); if (ld) lead(ld) }, b1 = (a, t, c = '') => `<button class="btn ${c}" data-a="${a}">${t}</button>`
  // Por qué, cuánto cuesta y qué convenía, en frases cortas
  const reason = (p, q) => p.why ||= whyBad(q.fen, p.m, p.ev, q.best, nm)
  function better(q) { if (!q.best) return ''; const pv = q.ev?.pv?.length ? q.ev.pv : [q.best], w = purpose(q.fen, pv, nm), g = haul(balance(q.fen, pv)); return `Mejor <b>${nm(san(q.fen, q.best))}</b>${w ? `, para ${w}` : ''}${g && !/ganar|captur|mate/.test(w || '') ? `: acaba ganando ${g}` : ''}.` }
  const why0 = () => { const p = main[at]; return solo && p.m && p.m.color !== me ? cause(main.slice(1, at).map((x, i) => ({ ply: i, pv: x.ev?.pv, m: x.m, i: i + 1, cls: x.cls })).filter(x => x.m.color === me && KEY.includes(x.cls)), at - 1, code(p.m)) : null }
  // Cuando no hay un motivo táctico, se dice qué permite la jugada
  const lets = p => { const u = p.ev?.pv?.[0], w = u && idea(p.fen, u, 'el'); return !u ? '' : p.ev.mate ? `Permite ${nm(san(p.fen, u))}, y no hay cómo parar el mate. ` : w ? `Permite ${nm(san(p.fen, u))}${/^(captur|ganar tu)/.test(w) ? '' : `, para ${w}`}. ` : '' }
  function text() {
    const p = cur(), q = before(), k = p.m?.color, mine = !solo || k === me, ld = p.ev && !p.over ? p.ev : null, home = vari ? b1('home', full ? 'Volver a la partida' : 'Empezar de nuevo', 'txt') : ''
    if (quiz) return; if (p.mate && !vari && why0()) return put('Jaque mate', `Viene de tu ${nm(why0().m.san)}, en la jugada ${no(why0().i)}.`, b1('mv:' + why0().i, 'Ir a esa jugada', 'ink') + b1('try:' + why0().i, 'Corregirla'), 'alert'); if (p.mate) return put('', '<b>Jaque mate.</b>', home, mine ? 'happy' : 'alert')
    if (p.note) return put(p.who, p.note, home, '', ld)
    if (!p.m) return put('', !full ? 'Mueve las piezas y te diré qué tal es cada jugada.' : ready ? story() : 'Leyendo tu partida…', ready && keys.length ? b1('quiz:0', keys.length === 1 ? 'Repasar el momento clave' : `Repasar ${keys.length} momentos`, 'ink') : '', '', full ? null : ld)
    const mn = vari ? '' : `${no(at)}. `, name = `<b>${nm(p.m.san)}</b>`
    if (!p.cls) return put(`${mn}${mine ? '' : 'Rival'}`, name + '.', home, 'think', ld)
    if (BAD.includes(p.cls)) {
      const r = reason(p, q), w = shift(W(q.ev, k), W(p.ev, k)), small = `${mn}${nm(p.m.san)} · ${mine ? CLS[p.cls][1] : 'Fallo del rival'}`
      if (!mine) { const nx = !vari && main[at + 1]; return put(small, `${r.weak ? 'Tu rival te da una oportunidad.' : cap(r.txt).replace(/\bTu (?=rey|posición)/g, 'Su ').replace(/\btu (?=rey|posición)/g, 'su ').replace('Tenías', 'Tenía').replace('Pierdes', 'Pierde').replace('pierdes', 'pierde').replace('Se te escapó', 'Se le escapó').replace('Debilitaste los peones que protegen a su', 'Debilitó los peones que protegen a su').replace('tus piezas', 'sus piezas')} ${nx?.cls ? KEY.includes(nx.cls) || nx.cls === 'inac' ? 'No llegaste a aprovecharlo.' : 'Y lo aprovechaste.' : ''}`, home, 'happy', ld) }
      return put(small, `${r.weak ? lets(p) : cap(r.txt) + ' '}${KEY.includes(p.cls) ? w + ' ' : ''}${better(q)}`, `${!vari && KEY.includes(p.cls) ? b1('try', 'Inténtalo', 'ink') : ''}${p.ev.pv?.length ? b1('see', 'Ver por qué') : ''}${b1('best', 'La mejor', 'txt')}${home}`, 'alert', KEY.includes(p.cls) ? null : ld)
    }
    // ¿Esta jugada del rival estaba anunciada por un error tuyo?
    const c = !vari && why0(), w = idea(q.fen, code(p.m), mine ? 'yo' : 'el')
    if (c) return put(`${mn}${nm(p.m.san)}`, `Es la consecuencia de tu ${nm(c.m.san)}, en la jugada ${no(c.i)}.`, b1('mv:' + c.i, 'Ir a esa jugada', 'ink') + b1('try:' + c.i, 'Corregirla'), 'warn', ld)
    put(`${mn}${nm(p.m.san)} · ${mine ? CLS[p.cls][1] : 'Rival'}`, p.cls === 'book' ? `${esc(openingName(main.slice(1, at + 1).map(x => x.m.san)) || 'Jugada de teoría')}.${w ? ` Sirve para ${w}.` : ''}` : w ? `${mine ? 'Sirve para' : 'Quiere'} ${w}.` : mine ? 'Mantiene tu posición.' : 'Una jugada tranquila.', home, mine && ['best', 'great'].includes(p.cls) ? 'happy' : '', ld)
  }
  const san = (f, m) => { try { return new Chess(f).move(uci(m)).san } catch { return m } }
  function moves() { const L = vari ? vari.slice(1) : main.slice(1), o = (vari ? at : 0) + ply0, e = $('.moves', v), k = vari ? vari.i - 1 : at - 1; e.innerHTML = L.map((p, i) => { const j = i + o; return (j % 2 && i ? '' : `<span>${Math.floor(j / 2) + 1}${j % 2 ? '…' : '.'}</span>`) + `<button class="${i === k ? 'on' : ''} ${p.cls || ''}" data-a="${vari ? 'vi' : 'mv'}:${i + 1}">${es(p.m.san)}</button>` }).join(''); requestAnimationFrame(() => { const q = $('.on', e); if (q) e.scrollLeft = q.offsetLeft - e.offsetLeft - e.clientWidth / 2 }) }
  const GX = $('.graph', v)
  function graph() { if (!GX) return; const up = p => solo && me === 'b' ? E.winp(p.ev.val) : 100 - E.winp(p.ev.val), pts = main.map((p, i) => p.ev ? [i / n * 100, up(p)] : null).filter(Boolean), d = pts.map(p => p.map(x => x.toFixed(1)).join(' ')).join('L'); GX.innerHTML = (pts.length > 1 ? `<path d="M0 100L${d}L${pts.at(-1)[0]} 100z" fill="var(--mut)" opacity=".28"/><path d="M0 50H100" stroke="var(--mut)" stroke-width="1" stroke-dasharray="2 4" opacity=".6" vector-effect="non-scaling-stroke"/><path d="M${d}" fill="none" stroke="var(--ink)" stroke-width="1.6" vector-effect="non-scaling-stroke"/>` : '') + main.map((p, i) => KEY.includes(p.cls) && (!solo || p.m.color === me) ? `<path d="M${i / n * 100} ${up(p)}v.01" stroke="${p.cls === 'blun' ? 'var(--bad)' : '#e08a2c'}" stroke-width="7" stroke-linecap="round" vector-effect="non-scaling-stroke"/>` : '').join('') + `<path d="M${at / n * 100} 0V100" stroke="var(--accent)" stroke-width="2" vector-effect="non-scaling-stroke"/>` }
  if (GX) { const f = e => { const r = GX.getBoundingClientRect(); stop(); jump(Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * n)) }; GX.onpointerdown = e => { GX.setPointerCapture(e.pointerId); f(e) }; GX.onpointermove = e => e.buttons && f(e) }

  // ---- reintentar un momento en el mismo tablero ----
  function ask(i) {
    stop(); gen++; E.cancel('live'); const j = keys.indexOf(i); quiz = { i, j, miss: 0, hint: 0 }; vari = null; at = i - 1; const p = main[i], q = main[at]; paint(); evb(q.ev); b.badge(); moves(); graph(); b.arrows([[p.m.from, p.m.to, 'r']]); b.setMoves(new Chess(q.fen), p.m.color)
    put(`${j >= 0 && keys.length > 1 ? `Momento ${j + 1} de ${keys.length} · ` : ''}jugada ${no(i)}`, `Aquí jugaste ${nm(p.m.san)}. ¿Qué harías ahora?`, b1('clue', 'Pista') + b1('answer', 'Ver la respuesta', 'txt') + b1('leave', 'Salir', 'txt'), 'think')
  }
  const after = () => { const nx = keys[quiz.j + 1]; return (quiz.j >= 0 && nx ? b1('quiz:' + (quiz.j + 1), 'Siguiente momento', 'ink') : solo && themeOf() ? b1('prac', 'Practicar el tema', 'ink') : b1('leave', 'Terminar', 'ink')) + b1('best', 'Ver cómo sigue') }
  const srs = i => { const p = main[i], q = main[i - 1]; srsAdd({ f: q.fen, s: q.best, r: 1000, t: ['propio', reason(p, q).theme].filter(Boolean) }) }
  async function judge(mv, dragged) {
    const z = quiz, q = main[z.i - 1], x = node(q.fen, mv), u = code(x.m), k = x.m.color, g = ++gen; b.arrows([]); b.badge(); b.play(x.m, { dragged, check: x.chk, mate: x.mate }); b.setMoves(null); let ok = u === q.best || x.mate, l = null
    if (!ok && !x.over) { put('', 'A ver…', '', 'think'); const [r0, r1] = [await E.search({ fen: q.fen, depth: 13, strong: true, tag: 'live', first: true }), await E.search({ fen: x.fen, depth: 13, strong: true, tag: 'live', first: true })]; if (g !== gen || quiz !== z) return; l = r1?.lines[0]; ok = l && r0 && u !== code(main[z.i].m) && W(r0.lines[0], k) - W(l, k) < 6 }
    if (ok) { const w = purpose(q.fen, u === q.best ? q.ev.pv : [u], nm); z.done = 1; main[z.i].fixed = 1; b.badge(x.m.to, 'good', '✓'); play('good'); buzz([10, 30, 20]); summary(); return put('', `${u === q.best ? 'Esa era.' : 'También es buena.'}${w ? ` Sirve para ${w}.` : ''}`, after(), 'happy') }
    if (!z.miss++) srs(z.i); play('bad'); buzz([30, 40, 30]); b.badge(x.m.to, 'bad', '✕'); const r = l && whyBad(q.fen, x.m, l, null, nm); if (l?.pv[0]) b.arrows([[l.pv[0].slice(0, 2), l.pv[0].slice(2, 4), 'b']])
    put(nm(x.m.san), u === code(main[z.i].m) ? 'Es la misma jugada de la partida. Busca otra idea.' : r && !r.weak ? cap(r.txt) + ' Prueba otra.' : 'Hay algo mejor. Prueba otra.', b1('clue', 'Pista') + b1('answer', 'Ver la respuesta', 'txt') + b1('leave', 'Salir', 'txt'), 'alert')
    await new Promise(r => setTimeout(r, 1300)); if (g !== gen || quiz !== z) return; b.badge(); paint(); b.setMoves(new Chess(q.fen), k)
  }

  // ---- análisis de toda la partida ----
  function classify(i) { const p = main[i], q = main[i - 1]; rate(p, q); p.why = null; if (isBook(main.slice(1, i + 1).map(x => x.m.san)) && !P.fen) p.cls = 'book'; else if (p.cls === 'best' && main[i - 1].drop > 14 && !p.m.captured) p.cls = 'great' }
  // Una frase que cuenta la partida
  function story() {
    if (!solo) { const w = keys.length ? main[keys.reduce((a, i) => main[i].drop > main[a].drop ? i : a)] : null; return w ? `La jugada que más cambió la partida: <b>${nm(w.m.san)}</b>, en la ${no(main.indexOf(w))}.` : 'Una partida muy equilibrada, sin errores graves.' }
    const L = main.slice(1), big = k => L.filter(p => p.m.color === k && KEY.includes(p.cls)).sort((a, b) => b.drop - a.drop)[0], mineB = big(me), hisB = big(me === 'w' ? 'b' : 'w'), res = G.res, N = p => no(main.indexOf(p)), peak = Math.max(...main.map(p => p.ev ? W(p.ev, me) : 0))
    if (res === 1) return hisB ? `Ganaste. El momento decisivo fue la jugada ${N(hisB)}, cuando tu rival falló con ${nm(hisB.m.san)}.${mineB ? ` Pero tu ${nm(mineB.m.san)} de la ${N(mineB)} pudo costarte caro.` : ''}` : 'Ganaste poco a poco, sin que nadie cometiera un gran error.'
    if (!mineB) return res ? 'Tablas justas: ninguno de los dos falló de verdad.' : 'Tu rival te superó poco a poco, sin un gran error tuyo.'
    return res ? `${peak > 75 ? 'Llegaste a ir ganando y acabó en tablas.' : 'Tablas.'} La jugada que más pesó: <b>${nm(mineB.m.san)}</b>, en la ${N(mineB)}.` : `${peak > 75 ? 'Llegaste a ir ganando.' : peak > 58 ? 'Llegaste a estar mejor.' : ''} La partida se te escapó en la jugada ${N(mineB)}, con <b>${nm(mineB.m.san)}</b>.`
  }
  const phase = i => i <= 20 ? 0 : isEnd(new Chess(main[i].fen)) ? 2 : 1, avg = L => L.length ? Math.round(L.reduce((a, p) => a + acc(p.drop), 0) / L.length) : null
  function summary() {
    if (!ready) return; const who = k => main.slice(1).filter(p => p.m.color === k && p.cls !== 'book'), a = avg(who(me)) ?? 100, o = avg(who(me === 'w' ? 'b' : 'w')) ?? 100, PH = [[], [], []]; main.forEach((p, i) => i && p.m.color === me && p.cls !== 'book' && PH[phase(i)].push(p)); const th = solo && themeOf()
    $('.sum', v).innerHTML = `<div class="kpis"><div class="kpi"><b>${a} %</b><span>${solo ? 'Tu precisión' : 'Blancas'}</span></div><div class="kpi"><b>${o} %</b><span>${solo ? 'Rival' : 'Negras'}</span></div></div>${solo ? `<div class="ph">${['Apertura', 'Medio juego', 'Final'].map((t, i) => { const x = avg(PH[i]); return x == null ? '' : `<div><span>${t}</span><span class="pbar"><i style="transform:scaleX(${x / 100})"></i></span><b class="num">${x}</b></div>` }).join('')}</div>` : ''}${keys.length ? `<div class="sec"><h2>Momentos clave</h2></div>${keys.map(i => { const p = main[i], q = main[i - 1], r = reason(p, q); return `<button class="li" data-a="mv:${i}"><span class="dotm ${p.fixed ? 'ok' : p.cls}">${p.fixed ? ic('check') : CLS[p.cls][0]}</span><span class="g"><h3>${no(i)}. ${cap(nm(p.m.san))}</h3><p>${cap(r.weak ? shift(W(q.ev, p.m.color), W(p.ev, p.m.color)) : r.txt)}</p></span>${ic('next')}</button>` }).join('')}` : '<p class="mut" style="margin-top:14px">Sin errores importantes. Buen trabajo.</p>'}${solo ? `<div class="stack" style="margin:28px 0 20px">${th ? btn('prac', `Practicar ${LABEL[th]}`, 'pri wide') : ''}${btn('replay', S.live ? 'Volver a la partida' : 'Jugar otra vez', 'wide')}</div>` : ''}`
  }
  const themeOf = () => { const T = {}; keys.forEach(i => { const t = reason(main[i], main[i - 1]).theme; if (LABEL[t]) T[t] = (T[t] || 0) + 1 }); return Object.entries(T).sort((x, y) => y[1] - x[1])[0]?.[0] }
  async function analyse() {
    if (!full) return; const sum = $('.sum', v), cached = G?.rv?.length === n + 1 && G.rv, prog = (t, x) => { sum.innerHTML = `<p class="mut sm" style="padding:12px 0 8px">${t}</p><span class="pbar"><i style="transform:scaleX(${x})"></i></span>` }; let deep = false
    if (!cached && E.canDeep()) { prog('Preparando el análisis…', 0); deep = await Promise.race([E.bootDeep(), new Promise(r => setTimeout(r, 6000))]); if (!alive) return }
    const ev = async (p, o) => { let r; do { r = await E.search({ fen: p.fen, strong: deep, tag: 'bg', ...o }); if (!r && alive) await new Promise(x => setTimeout(x, 120)) } while (!r && alive && !E.isDown()); if (r) { p.ev = r.lines[0]; p.best = r.best } return r }
    for (let i = 0; i <= n && alive; i++) {
      const p = main[i]
      if (cached) { p.ev = { val: cached[i][0], mate: Math.abs(cached[i][0]) > 9000 ? Math.sign(cached[i][0]) * Math.ceil((10000 - Math.abs(cached[i][0])) || 1) : null, pv: cached[i][1] ? cached[i][1].split(' ') : [] }; p.best = p.ev.pv[0] || '' }
      else if (p.over) p.ev = { val: p.mate ? (p.m.color === 'w' ? 10000 : -10000) : 0, pv: [] }
      else { if (i % 2 === 0) prog('Leyendo tu partida…', i / n * .8); if (!await ev(p, { depth: 12 })) return }
      if (i) classify(i); if (!cached && (i % 3 === 0 || i === n)) graph(); if (i === at && i && !vari) { text(); marks(); b.badge(p.m.to, p.cls, CLS[p.cls][0]) }
    }
    if (!alive) return
    // Segunda mirada: los momentos dudosos se recalculan más a fondo antes de llamarlos error
    if (!cached) { const D = main.map((p, i) => i).filter(i => i && main[i].drop > 6 && main[i].cls !== 'book').sort((x, y) => main[y].drop - main[x].drop).slice(0, 8), pos = [...new Set(D.flatMap(i => [i - 1, i]))].filter(i => !main[i].over); for (const [j, i] of pos.entries()) { prog('Comprobando los momentos clave…', .8 + j / pos.length * .2); if (!await ev(main[i], { depth: 16, time: 1600 }) || !alive) return } for (let i = 1; i <= n; i++) classify(i) }
    keys = main.map((p, i) => i).filter(i => i && KEY.includes(main[i].cls) && (!solo || main[i].m.color === me) && main[i - 1].best && W(main[i - 1].ev, main[i].m.color) > 12).sort((x, y) => main[y].drop - main[x].drop).slice(0, 5).sort((x, y) => x - y); ready = true
    if (G && !cached) { const a = avg(main.slice(1).filter(p => p.m.color === me && p.cls !== 'book')) ?? 100; if (solo) keys.forEach(i => note(reason(main[i], main[i - 1]).theme, false)); G.rv = main.map(p => [p.ev.val, (p.ev.pv || []).slice(0, 7).join(' ')]); const g = S.games.find(x => x.id === G.id); if (g) { g.rv = G.rv; if (g.acc == null) { g.acc = a; reward(10) } } save() }
    if (G && solo) { const g = S.games.find(x => x.id === G.id), k = keys.map(i => [i, reason(main[i], main[i - 1]).theme]).filter(x => LABEL[x[1]]); if (g && JSON.stringify(g.k) !== JSON.stringify(k)) { g.k = k; save() } }
    summary(); graph(); if (!vari) moves(); if (!vari && !quiz) { text(); marks() }
  }
  show(); analyse()
  const pgn = () => { const c = new Chess(P.fen || START); (vari ? [...main.slice(1, at + 1), ...vari.slice(1)] : main.slice(1)).forEach(p => c.move(p.m.san)); return c.pgn() }, top = () => v.scrollTo({ top: 0, behavior: 'smooth' })
  const A = {
    prac: () => { const x = practice(themeOf()); x && go(...x) }, replay: () => S.live ? go('partida') : newGame(),
    to: d => { stop(); d === 'first' ? (jump(0), top()) : step(d === 'next' ? 1 : -1) }, mv: i => { stop(); jump(+i); top() }, vi: i => { stop(); vari.i = +i; paint(); show() }, flip: () => { b.flip(); closeSheet(); if (cur().ev) evb(cur().ev) },
    home: () => { stop(); vari = null; paint(); show() }, try: i => { ask(i ? +i : at); top() }, quiz: j => { ask(keys[+j]); top() }, leave: () => { const i = quiz?.i; quiz = null; at = i ?? at; paint(); show() },
    key: () => { stop(); if (!ready) return toast('Aún estoy leyendo la partida'); const i = keys.find(i => i > (quiz ? quiz.i : at)) ?? keys[0]; i ? (vari = null, quiz = null, jump(i), top()) : toast('No hay errores importantes') },
    see: () => { const p = cur(); if (vari) { const f = p.ev.pv; for (const u of f.slice(0, 4)) { try { vari.push(node(vari.at(-1).fen, u)) } catch { break } } return step(1) } follow(at, p.ev.pv, 'Así continúa') },
    best: () => { const i = quiz ? quiz.i - 1 : at - 1; if (vari) { const q = before(); vari = vari.slice(0, vari.i); if (vari.length === 1) return follow(at, q.ev.pv, 'La mejor'); vari.push(node(q.fen, q.best)); vari.i = vari.length - 1; paint(); return show() } follow(i, main[i].ev.pv, 'La mejor') },
    clue: () => { const u = main[quiz.i - 1].best; b.clearSel(); if (quiz.hint++) { b.extra([]); b.arrows([[u.slice(0, 2), u.slice(2, 4), 'g']]) } else { b.arrows([]); b.extra([[u.slice(0, 2), 'hint']]) } },
    answer: () => { srs(quiz.i); A.best() },
    more: () => sheet(`<h2>Análisis</h2><div class="stack" style="margin-top:14px">${btn('flip', 'Girar el tablero', 'wide', 'flip')}${btn('vs', 'Jugar desde aquí contra el motor', 'wide', 'play')}${btn('pgn', 'Copiar partida (PGN)', 'wide', 'copy')}${btn('fen', 'Copiar posición (FEN)', 'wide', 'copy')}<label class="lab" for="pega" style="margin-bottom:-2px">Pegar PGN o FEN</label><textarea id="pega" rows="4" placeholder="1. e4 e5 2. Nf3…"></textarea>${btn('load', 'Abrir', 'ink wide')}</div>`, {
      flip: () => A.flip(), pgn: () => copy(pgn()), fen: () => copy(cur().fen), vs: () => { const f = cur().fen; go('final', { free: f }) },
      load: () => { const t = $('#pega').value.trim(); try { if (!t) throw 0; if (/^[\w/]+ [wb] /.test(t)) { new Chess(t); go('revision', { fen: t }) } else { const c = new Chess(); c.loadPgn(t); if (!c.history().length) throw 0; const h = c.getHeaders?.() || {}; go('revision', { san: c.history(), fen: h.FEN }) } } catch { play('bad'); toast('No se pudo leer. Revisa el texto.') } } }),
  }
  return { acts: A, key: e => { if (e.key === 'ArrowRight') { stop(); step(1) } if (e.key === 'ArrowLeft') { stop(); step(-1) } }, leave() { alive = false; gen++; stop(); E.cancel() } }
})
