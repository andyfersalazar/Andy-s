// Armar a mano una posición vista en un periódico, revista o red social, comprobarla con el motor y resolverla
import { Chess } from './vendor/chess.js'
import { Board, quick } from './board.js'
import { S, save, reward, day } from './store.js'
import { register, go, back, swap, $, ic, pc, btn, sheet, closeSheet, toast, say, layout, uci, esc, copy } from './ui.js'
import { play, buzz } from './fx.js'
import * as E from './engine.js'
import { es } from './play.js'
import { purpose } from './coach.js'
import { whyBad } from './ideas.js'

const F = 'abcdefgh', START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR', opp = c => c === 'w' ? 'b' : 'w', COL = { w: 'blancas', b: 'negras' }
const GOALS = [['best', 'Mejor jugada'], ['m1', 'Mate en 1'], ['m2', 'Mate en 2'], ['m3', 'Mate en 3'], ['m4', 'Mate en 4'], ['m5', 'Mate en 5'], ['draw', 'Tablas']], goalName = g => GOALS.find(x => x[0] === g)?.[1] || 'Mejor jugada'
const NAME = { P: 'peón', N: 'caballo', B: 'alfil', R: 'torre', Q: 'dama', K: 'rey' }
const parse = f => { const p = {}; f.split(' ')[0].split('/').forEach((r, y) => { let x = 0; for (const c of r) if (+c) x += +c; else p[F[x++] + (8 - y)] = (c < 'a' ? 'w' : 'b') + c.toUpperCase() }); return p }
const place = p => { let o = ''; for (let y = 8; y; y--) { let n = 0; for (const f of F) { const x = p[f + y]; if (!x) { n++; continue } o += (n || '') + (x[0] === 'w' ? x[1] : x[1].toLowerCase()); n = 0 } o += (n || '') + (y > 1 ? '/' : '') } return o }
const RIGHTS = [['K', 'e1', 'wK', 'h1', 'wR'], ['Q', 'e1', 'wK', 'a1', 'wR'], ['k', 'e8', 'bK', 'h8', 'bR'], ['q', 'e8', 'bK', 'a8', 'bR']]
const rights = D => RIGHTS.filter(([, a, k, b, r]) => D.p[a] === k && D.p[b] === r).map(x => x[0]) // si rey y torre están en su sitio, se supone que se puede enrocar
const passant = D => { const w = D.t === 'w', r = w ? 5 : 4, d = w ? 1 : -1; return [...F].filter((f, i) => D.p[f + r] === opp(D.t) + 'P' && !D.p[f + (r + d)] && !D.p[f + (r + 2 * d)] && [F[i - 1], F[i + 1]].some(g => g && D.p[g + r] === D.t + 'P')).map(f => f + (r + d)) }
export const fenOf = D => `${place(D.p)} ${D.t} ${rights(D).filter(x => !(D.off || '').includes(x)).join('') || '-'} ${passant(D).includes(D.ep) ? D.ep : '-'} 0 1`
// ¿Se puede jugar? Devuelve el problema en palabras y las casillas implicadas
export function problem(D) {
  const L = Object.entries(D.p), of = id => L.filter(x => x[1] === id).map(x => x[0]); if (!L.length) return { txt: 'Elige una pieza y toca las casillas. También puedes arrastrarla.', empty: true }
  for (const k of 'wb') if (!of(k + 'K').length) return { txt: `Falta el rey ${k === 'w' ? 'blanco' : 'negro'}.` }
  const last = L.filter(([s, x]) => x[1] === 'P' && '18'.includes(s[1])).map(x => x[0]); if (last.length) return { txt: 'Un peón no puede estar en la primera ni en la última fila.', sq: last }
  for (const k of 'wb') { if (of(k + 'P').length > 8) return { txt: `Hay más de ocho peones ${k === 'w' ? 'blancos' : 'negros'}.`, sq: of(k + 'P') }; if (L.filter(x => x[1][0] === k).length > 16) return { txt: `Hay más de dieciséis piezas ${COL[k]}.` } }
  const [a, b] = [of('wK')[0], of('bK')[0]]; if (Math.abs(F.indexOf(a[0]) - F.indexOf(b[0])) < 2 && Math.abs(a[1] - b[1]) < 2) return { txt: 'Los reyes no pueden estar juntos.', sq: [a, b] }
  let c; try { c = new Chess(fenOf(D)) } catch { return { txt: 'Esta posición no es posible. Revisa las piezas.' } }
  const k = D.t === 'w' ? b : a; if (c.isAttacked(k, D.t)) return { txt: `El rey ${D.t === 'w' ? 'negro' : 'blanco'} ya está en jaque: deberían jugar ${COL[opp(D.t)]}.`, sq: [k] }
  if (!quick(c).length) return { txt: c.inCheck() ? 'Ya es jaque mate.' : `Las ${COL[D.t]} no tienen jugadas: es ahogado.`, sq: [D.t === 'w' ? a : b] }
  return null
}
export const mini = f => `<span class="mb">${Object.entries(parse(f)).map(([s, id]) => `<i class="im ${id}" style="left:${F.indexOf(s[0]) * 12.5}%;top:${(8 - s[1]) * 12.5}%"></i>`).join('')}</span>`
export function mineList() {
  const L = S.mine || [], all = S.allMine ? L : L.slice(0, 5)
  return `<button class="mode arm" data-a="arm">${ic('edit')}<h3>Arma tu ejercicio</h3><p>Copia una posición de un periódico, una revista o una red social y resuélvela aquí.</p></button>${L.length ? `<div class="sec"><h2>Mis ejercicios</h2></div>${all.map((x, i) => `<button class="li" data-a="mio:${i}">${mini(x.f)}<span class="g"><h3>${esc(x.name || goalName(x.g))}</h3><p>Juegan ${COL[x.f.split(' ')[1]]}. ${x.ok ? 'Resuelto' : x.seen ? 'Visto, sin resolver' : 'Pendiente'}</p></span>${ic(x.ok ? 'check' : 'next')}</button>`).join('')}${L.length > 5 ? btn('all', S.allMine ? 'Ver menos' : `Ver los ${L.length}`, 'txt wide') : ''}` : ''}`
}

register('armar', (v, P) => {
  if (P.f) { const [, t, r, ep] = P.f.split(' '); S.draft = { p: parse(P.f), t, g: P.g || 'best', ep, name: P.name || '' }; S.draft.off = rights(S.draft).filter(x => !r.includes(x)).join(''); P.f = null } else if (P.fresh) { S.draft = null; P.fresh = 0 }
  const D = S.draft ||= { p: {}, t: 'w', g: 'best', off: '', ep: '' }, U = []; let brush = Object.values(D.p).includes('wK') ? 'wP' : 'wK', dr = null
  layout(v, { title: 'Arma tu ejercicio', chrome: 408, right: `<button class="ibtn" data-a="more" aria-label="Más opciones">${ic('dots')}</button>`, side: `<div class="pal" role="group" aria-label="Piezas">${['w', 'b'].map(k => [...'KQRBNP'].map(t => `<button data-p="${k + t}" aria-label="${NAME[t]} ${k === 'w' ? 'blanco' : 'negro'}">${pc(k + t)}</button>`).join('')).join('')}<button data-p="x" class="er" aria-label="Borrar">${ic('erase')}</button></div><div class="seg">${['w', 'b'].map(k => `<button data-a="turn:${k}">Juegan ${COL[k]}</button>`).join('')}</div><div class="chips gl">${GOALS.map(([k, n]) => `<button class="chip" data-a="goal:${k}">${n}</button>`).join('')}</div><div class="foot"><p class="st" aria-live="polite"></p><div class="two"><button class="btn sqb" data-a="undo" aria-label="Deshacer">${ic('undo')}</button><button class="btn sqb" data-a="flip" aria-label="Girar tablero">${ic('flip')}</button>${btn('solve', 'Resolver', 'pri')}</div></div>` })
  const b = new Board($('.bw', v), { coords: S.set.coords, onSay: say }), pal = $('.pal', v), B = b.root
  b.set(place(D.p), { animate: false })
  function paint() {
    const e = problem(D), ok = !e; pal.querySelectorAll('button').forEach(x => { const on = x.dataset.p === brush; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on) })
    v.querySelectorAll('[data-a^=turn],[data-a^=goal]').forEach(x => { const [a, k] = x.dataset.a.split(':'), on = k === (a === 'turn' ? D.t : D.g); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on) })
    $('.st', v).textContent = ok ? 'Lista para resolver.' : e.txt; $('.st', v).classList.toggle('ok', ok); $('[data-a=solve]', v).disabled = !ok; $('[data-a=undo]', v).disabled = !U.length; b.extra((e?.sq || []).map(s => [s, 'bad']))
  }
  // Todo cambio pasa por aquí: guarda el paso anterior y anima solo la diferencia
  function edit(f, silent) { const o = JSON.stringify(D.p); f(D.p); if (JSON.stringify(D.p) === o) return paint(); U.push(o); if (U.length > 80) U.shift(); save(); if (!silent) b.set(place(D.p)); play('move'); buzz(7); paint() }
  const put = (p, s, id) => { if (id[1] === 'K') for (const q in p) if (p[q] === id) delete p[q]; p[s] = id }
  const tap = s => edit(p => { if (brush === 'x' || p[s] === brush) delete p[s]; else put(p, s, brush) })
  b.onTap = s => { tap(s); return true } // teclado
  // Entrada propia: toque para colocar; arrastre desde la paleta o desde una casilla; fuera del tablero se borra
  const sq = (x, y) => { const r = dr.r; return b.at(Math.floor((x - r.left) / r.width * 8), Math.floor((y - r.top) / r.height * 8)) }
  const down = e => {
    if (e.button > 0 || dr) return; const cell = e.target.closest?.('.pal [data-p]'), on = B.contains(e.target); if (!cell && !on) return; if (on) e.stopPropagation()
    dr = { r: B.getBoundingClientRect(), pid: e.pointerId, x: e.clientX, y: e.clientY, up: e.pointerType === 'mouse' ? 0 : .7 }; if (cell) { brush = cell.dataset.p; dr.id = brush === 'x' ? null : brush; dr.pal = true; paint(); play('tick') } else { dr.s = sq(dr.x, dr.y); dr.id = D.p[dr.s] }
  }
  const move = e => {
    if (!dr || e.pointerId !== dr.pid || !dr.id) return; const w = dr.r.width / 8
    if (!dr.g) { if (Math.hypot(e.clientX - dr.x, e.clientY - dr.y) < 6) return; dr.g = document.createElement('i'); dr.g.className = 'im ghost ' + dr.id; dr.g.style.width = dr.g.style.height = w * 1.3 + 'px'; document.body.append(dr.g); if (dr.s) b.map.get(dr.s)?.e.classList.add('lift'); play('pick'); buzz(5) }
    const x = e.clientX, y = e.clientY - dr.up * w, s = sq(x, y); dr.g.style.transform = `translate3d(${x - w * .65}px,${y - w * .65}px,0)`; dr.g.classList.toggle('out', !s && !!dr.s)
    if (s !== dr.over) { dr.over = s; b.ring.classList.toggle('on', !!s); if (s) b.place(b.ring, s) }
  }
  const up = e => {
    if (!dr || e.pointerId !== dr.pid) return; const d = dr, to = d.over; b.ring.classList.remove('on'); if (!d.g) { const s = d.s; if (s && sq(e.clientX, e.clientY) === s && e.type === 'pointerup') tap(s); dr = null; return }
    dr = null; d.g.remove(); const p = d.s && b.map.get(d.s); p?.e.classList.remove('lift'); if (e.type !== 'pointerup') return
    if (!to) { if (d.s) edit(q => { delete q[d.s] }); return } if (to === d.s) return
    if (d.s) { const hit = b.map.get(to); hit?.fade(); b.map.delete(d.s); b.map.set(to, p); p.sq = to; const [x, y] = b.xy(to); p.o.set({ x, y, z: 1.2 }); p.home([620, 46]); edit(q => { delete q[d.s]; q[to] = d.id }, true) } else edit(q => put(q, to, d.id))
  }
  v.addEventListener('pointerdown', down, true); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); paint()
  const load = (p, t) => { edit(q => { for (const k in q) delete q[k]; Object.assign(q, p) }); if (t) D.t = t; save(); paint() }
  const more = () => {
    const R = rights(D), N = { K: 'Blancas, corto', Q: 'Blancas, largo', k: 'Negras, corto', q: 'Negras, largo' }, ep = passant(D), chip = (a, on, n) => `<button class="chip ${on ? 'on' : ''}" aria-pressed="${on}" data-a="${a}">${n}</button>`
    sheet(`<h2>Posición</h2>${R.length ? `<p class="lab">Enroques permitidos</p><div class="chips wrap">${R.map(x => chip('cr:' + x, !D.off.includes(x), N[x])).join('')}</div>` : ''}${ep.length ? `<p class="lab">Captura al paso disponible</p><div class="chips wrap">${ep.map(x => chip('ep:' + x, D.ep === x, 'En ' + x)).join('')}</div>` : ''}<div class="stack" style="margin-top:20px">${btn('clear', 'Vaciar el tablero', 'wide', 'trash')}${btn('init', 'Poner la posición inicial', 'wide', 'repeat')}<label class="lab" for="fen" style="margin-bottom:-2px">Pegar código FEN</label><textarea id="fen" rows="2" placeholder="r1bqkb1r/pppp1ppp/… w KQkq - 0 1"></textarea>${btn('paste', 'Usar este código', 'ink wide')}</div>`, {
      cr: x => { D.off = D.off.includes(x) ? D.off.replace(x, '') : D.off + x; save(); more() }, ep: x => { D.ep = D.ep === x ? '' : x; save(); more() }, clear: () => { closeSheet(); load({}); brush = 'wK'; paint() }, init: () => { closeSheet(); D.off = ''; load(parse(START), 'w') },
      paste: () => { const t = $('#fen').value.trim(), m = /^([1-8pnbrqk]+(?:\/[1-8pnbrqk]+){7})(?:\s+([wb]))?(?:\s+(\S+))?(?:\s+(\S+))?/i.exec(t), okRow = r => [...r].reduce((a, c) => a + (+c || 1), 0) === 8; if (!m || !m[1].split('/').every(okRow)) { play('bad'); return toast('Ese código no es una posición válida') } closeSheet(); load(parse(m[1]), (m[2] || D.t).toLowerCase()); D.off = m[3] ? rights(D).filter(x => !m[3].includes(x)).join('') : ''; D.ep = m[4] || ''; save(); paint() } })
  }
  return { acts: { more, turn: t => { D.t = t; save(); paint() }, goal: g => { D.g = g; save(); paint() }, flip: () => b.flip(), undo: () => { const o = U.pop(); if (!o) return; D.p = JSON.parse(o); save(); b.set(place(D.p)); play('move'); paint() },
    solve: () => { if (problem(D)) return; const f = fenOf(D), i = (S.mine ||= []).findIndex(x => x.f === f), it = i >= 0 ? S.mine.splice(i, 1)[0] : { f, d: day(), name: D.name || '' }; it.g = D.g; S.mine.unshift(it); S.mine = S.mine.slice(0, 200); save(true); go('resolver', { f }) } },
    leave() { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); dr?.g?.remove(); dr = null } }
})

register('resolver', (v, P) => {
  const it = (S.mine || []).find(x => x.f === P.f) || (!P.f && S.mine?.[0]); if (!it) { queueMicrotask(() => swap('armar')); return }
  const me = it.f.split(' ')[1], s = me === 'w' ? 1 : -1, W = l => E.winp(l.val * s), inN = l => l?.mate != null && l.mate * s > 0 ? Math.abs(l.mate) : 0
  layout(v, { title: esc(it.name || 'Tu ejercicio'), chrome: 300, right: `<button class="ibtn" data-a="more" aria-label="Más opciones">${ic('dots')}</button>`, pre: `<div class="who"><span class="g mut">Juegan ${COL[me]}</span><b class="gt"></b></div>`, side: '<div class="lesson" aria-live="polite"></div><div class="foot"></div>' })
  const b = new Board($('.bw', v), { white: me === 'w', coords: S.set.coords, onSay: say, onMove: go1 }), foot = h => $('.foot', v).innerHTML = h, text = h => $('.lesson', v).innerHTML = h, wait = ms => new Promise(r => setTimeout(r, ms))
  let c, gen = 0, base = null, left = 0, step = 0, miss = 0, hints = 0, sol = [], shown = false, mated = false
  const look = (fen, n) => E.search({ fen, depth: n ? 34 : 15, time: n ? 2200 + n * 1100 : 1800, multipv: Math.min(3, quick(new Chess(fen)).length), first: true, tag: 'sol', mate: n })
  const tools = () => foot(`<div class="acts"><button class="act" data-a="hint">${ic('hint')}Pista</button><button class="act" data-a="reveal">${ic('play')}Solución</button><button class="act" data-a="edit">${ic('edit')}Editar</button><button class="act" data-a="flip">${ic('flip')}Girar</button></div>`), arm = () => { b.setMoves(c, me); tools() }
  async function start(goal = it.g) {
    const g = ++gen; E.cancel(); c = new Chess(it.f); base = null; left = 0; step = miss = hints = 0; sol = []; shown = mated = false; b.badge(); b.set(it.f); if (c.inCheck()) b.check(c.findPiece({ type: 'k', color: me })[0]); $('.gt', v).textContent = goalName(goal); text('<p class="mut">Comprobando la posición…</p>'); foot('')
    const n = +/^m(\d)/.exec(goal)?.[1] || 0; base = await look(it.f, n); if (g !== gen) return; const A = base?.lines[0]; if (!A) { arm(); return text('<p>El motor no está disponible. Puedes mover, pero no corregir.</p>') }
    const k = inN(A), w = W(A), doubt = (t, x) => { text(`<p>${t}</p><p class="mut sm" style="margin-top:6px">${x}</p>`); foot(`<div class="stack">${btn('edit', 'Revisar la posición', 'pri wide', 'edit')}${btn('anyway', 'Resolver de todos modos', 'wide')}</div>`) }
    if (n && !(k && k <= n)) return doubt(`No encuentro mate en ${n}.`, k ? `El más rápido que veo es en ${k}. Compara las piezas con el original.` : `Quizá falta una pieza o deberían jugar ${COL[opp(me)]}.`)
    if (goal === 'draw' && w < 36) return doubt('No encuentro tablas.', 'Compara las piezas con el original.')
    if (k && (n || k <= 6)) { left = k; mated = true; $('.gt', v).textContent = `Mate en ${k}`; text(`<p>${n && k < n ? `Hay mate antes: en ${k}. ` : ''}Encuentra la primera jugada.</p>`) }
    else { $('.gt', v).textContent = goal === 'draw' && w <= 64 ? 'Tablas' : 'Mejor jugada'; text(`<p>${w > 64 ? goal === 'draw' ? 'Aquí hay más que tablas: puedes ganar.' : 'Hay una jugada que te da ventaja.' : w < 36 ? 'Estás peor. Busca la mejor defensa.' : goal === 'draw' ? 'Encuentra cómo salvar las tablas.' : 'La posición está pareja. Busca la mejor jugada.'}</p>`) }
    arm()
  }
  async function go1(mv, dragged) {
    const g = gen, fen = c.fen(), m = c.move(mv), u = m.from + m.to + (m.promotion || ''), A = base?.lines[0]; b.badge(); b.setMoves(null); b.play(m, { dragged, check: c.inCheck(), mate: c.isCheckmate() }); if (!A) { if (!c.isGameOver()) b.setMoves(c, 'both'); return }
    if (c.isCheckmate()) { sol.push(m); return done(m) }
    // Si el motor ya la había visto, la respuesta es inmediata; si no, se comprueba
    const L = base.lines.find(l => l.pv[0] === u && l.pv[1]); let rep, ok, k = 0, line = null
    if (L && (left ? inN(L) && inN(L) <= left : W(A) - W(L) < 6)) { ok = true; rep = L.pv[1] }
    else if (c.isGameOver()) ok = !left && W(A) < 56
    else { const slow = setTimeout(() => g === gen && text('<p class="mut">Comprobando…</p>'), 350), r = await look(c.fen(), left ? Math.max(1, left - 1) : 0); clearTimeout(slow); if (g !== gen) return; line = r?.lines[0]; k = inN(line); ok = line && (left ? k && k < left : W(A) - W(line) < 6); rep = r?.best }
    if (!ok) {
      miss++; b.badge(m.to, 'bad', '✕'); play('bad'); buzz([30, 40, 30]); const d = new Chess(c.fen()), x = rep && !c.isGameOver() && d.move(uci(rep)), w = line && !left && whyBad(fen, m, line, null, es)
      text(`<p>${left && k ? `${es(m.san)} también gana, pero tarda más: mate en ${k + 1}.` : c.isStalemate() ? `${es(m.san)} ahoga al rey: son tablas.` : left && x ? `${es(m.san)} no basta: ${es(x.san)} se defiende.` : w && !w.weak ? `${es(m.san)}: ${w.txt[0].toLowerCase() + w.txt.slice(1)}` : `${es(m.san)} no es la mejor. ${miss > 1 ? 'Mira jaques, capturas y amenazas.' : 'Prueba otra vez.'}`}</p>`); if (x) b.arrows([[x.from, x.to, 'b']])
      await wait(x ? 1100 : 700); if (g !== gen) return; c.undo(); b.badge(); b.set(c.fen()); if (c.inCheck()) b.check(c.findPiece({ type: 'k', color: me })[0]); return arm()
    }
    sol.push(m); step++; b.badge(m.to, 'good', '✓'); if (c.isGameOver() || !rep) return done(m)
    const d = new Chess(c.fen()), r = d.move(uci(rep)), after = d.fen(); if (d.isGameOver()) return done(m)
    if (left) { left--; text(`<p>Bien. ${left === 1 ? 'Remata.' : `Queda mate en ${left}.`}</p>`); play('good') }
    const next = look(after, left), [N] = await Promise.all([next, wait(left ? 420 : 200)]); if (g !== gen) return
    // Sin mate de por medio, la serie sigue solo mientras haya una única jugada buena
    if (!left && (step >= 4 || !N || N.lines.length < 2 || W(N.lines[0]) - W(N.lines[1]) < 9)) return done(m)
    if (!left) { text('<p>Bien. Sigue.</p>'); play('good') } base = N; if (left && inN(N?.lines[0])) left = Math.min(left, inN(N.lines[0]))
    c.move(uci(rep)); sol.push(r); b.badge(); b.play(r, { check: c.inCheck() }); hints = Math.min(hints, 1); arm()
  }
  const written = () => { const d = new Chess(it.f); let n = 1, o = ''; for (const m of sol) { if (d.turn() === me) o += `${n++}. `; o += es(d.move({ from: m.from, to: m.to, promotion: m.promotion }).san) + ' ' } return o.trim() }
  const end = (h, p, x) => { text(`<p>${h}</p><p class="mut sm" style="margin-top:6px">${p}</p>`); foot(`<div class="stack">${btn(x ? 'again' : 'new', x ? 'Intentarlo yo' : 'Armar otro', 'pri wide')}<div class="two">${btn('study', 'Analizar', '')}${btn('back', 'Listo', '')}</div></div>`) }
  function done(m) {
    b.setMoves(null); b.badge(m.to, 'good', '✓'); const why = !mated && purpose(it.f, sol.slice(0, 3).map(x => x.from + x.to + (x.promotion || '')), es), clean = !miss && !hints && !shown, first = !it.ok; it.ok ||= day(); save(); play('win'); buzz([20, 40, 60]); b.wave(m.to, 5); if (first) reward(clean ? 12 : 6, 't')
    end(clean ? 'Resuelto a la primera.' : 'Resuelto.', `${written()}${why && sol.length > 1 ? `. La clave: ${why}.` : ''}`)
  }
  async function reveal() {
    if (!base?.lines[0]) return; const g = ++gen; E.cancel(); shown = true; it.seen = 1; save(); b.clearSel(); b.setMoves(null); b.badge(); b.arrows([]); foot(''); let r = base, n = 0
    while (r?.lines[0] && n < (left ? 12 : 5)) { const pv = r.lines[0].pv; for (const u of left ? pv.slice(0, 2) : pv.slice(0, 5)) { const mine = c.turn() === me, fen = c.fen(), w = mine && purpose(fen, [u], es), m = c.move(uci(u)); sol.push(m); n++; b.play(m, { check: c.inCheck(), mate: c.isCheckmate() }); text(`<p>${es(m.san)}${w ? `, para ${w}` : ''}.</p>`); if (c.isGameOver()) break; await wait(1150); if (g !== gen) return } if (!left || c.isGameOver()) break; left--; r = await look(c.fen(), left); if (g !== gen) return }
    end('Esta era la idea.', written(), true)
  }
  start()
  return { acts: { flip: () => b.flip(), edit: () => go('armar', { ...it, f: c && it.f }), anyway: () => start('best'), again: () => start(), new: () => go('armar', { fresh: 1 }), study: () => go('revision', { fen: it.f }), reveal,
    hint: () => { const u = base?.lines[0]?.pv[0]; if (!u || c.turn() !== me) return; hints++; b.clearSel(); if (hints === 1) { b.extra([[u.slice(0, 2), 'hint']]); text('<p>La clave está en esta pieza.</p>') } else { b.extra([]); b.arrows([[u.slice(0, 2), u.slice(2, 4), 'g']]) } },
    more: () => sheet(`<h2>Tu ejercicio</h2><label class="lab" for="nom">Nombre</label><input id="nom" maxlength="60" placeholder="${goalName(it.g)}" value="${esc(it.name || '')}"><div class="stack" style="margin-top:18px">${btn('name', 'Guardar nombre', 'ink wide')}${btn('fen', 'Copiar posición (FEN)', 'wide', 'copy')}${btn('vs', 'Jugar desde aquí contra el motor', 'wide', 'play')}${btn('del', 'Eliminar ejercicio', 'txt wide', 'trash')}</div>`, { name: () => { it.name = $('#nom').value.trim(); save(true); closeSheet(); $('.ttl', v).textContent = it.name || 'Tu ejercicio' }, fen: () => copy(it.f), vs: () => go('final', { free: it.f }), del: () => { S.mine = S.mine.filter(x => x !== it); save(true); closeSheet(true); back('aprender'); toast('Ejercicio eliminado') } }) },
    leave() { gen++; E.cancel() } }
})
