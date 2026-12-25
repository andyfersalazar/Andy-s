// Aprender: curso, aperturas, finales y partidas inmortales
import { mineList } from './armar.js'
import { Chess } from './vendor/chess.js'
import { Board } from './board.js'
import { S, save, reward } from './store.js'
import { register, go, back, $, ic, btn, bar, stars, pc, sheet, say, layout, uci, tabs, tabTo, row as line } from './ui.js'
import { play, buzz, reduced } from './fx.js'
import * as E from './engine.js'
import { LESSONS } from './data-lecciones.js'
import { OPENINGS, ENDGAMES, MASTERS } from './data-juego.js'
import { solver, puzzles, THEMES } from './train.js'
import { es } from './play.js'
import { PATH, current, passed, skipped, nextNode, open as openNode } from './path.js'
export const nextLesson = () => LESSONS.find(l => !S.les[l.id])
const TAB = [['curso', 'Camino'], ['explorar', 'Explorar']]
// Sendero de una etapa: nodos en zigzag unidos por una curva; el rival cierra al centro
function trail(s, cur) {
  const X = i => i === s.nodes.length - 1 ? 160 : i % 2 ? 224 : 96, Y = i => 44 + i * 92 + (i === s.nodes.length - 1 ? 18 : 0), sk = skipped(s), nx = s === cur && s.nodes.find(n => !n.done()); let d = ''
  s.nodes.forEach((n, i) => { if (!i) return; const m = (Y(i) + Y(i - 1)) / 2; d += `<path class="${s.nodes[i - 1].done() && (n.done() || n === nx) ? 'on' : ''}" d="M${X(i - 1)} ${Y(i - 1)}C${X(i - 1)} ${m} ${X(i)} ${m} ${X(i)} ${Y(i)}"/>` })
  const at = i => `left:${X(i)}px;top:${Y(i)}px`
  return `<section class="stg" id="et-${s.id}"><header><h2>${s.name}</h2><p>${sk ? 'Convalidada por tu nivel' : passed(s) ? 'Superada' : s.d}</p></header><div class="trail" style="height:${Y(s.nodes.length - 1) + 96}px"><svg class="rd" viewBox="0 0 320 ${Y(s.nodes.length - 1) + 96}" aria-hidden="true">${d}</svg>${s.nodes.map((n, i) => { const L = X(i) > 160, B = n.k === 'boss', ok = n.done(); return `<button class="nd ${ok ? 'ok' : ''} ${n === nx ? 'now' : ''} ${B ? 'boss' : ''}" style="${at(i)}${B && !ok && n !== nx ? '' : B ? ';--c:' + n.bot.c : ''}" data-a="${B ? 'boss' : n.k}:${n.id}" aria-label="${n.kind}: ${n.name}${ok ? ', hecho' : ''}">${ok && !B ? ic('check') : ic(n.pc[1])}${B && ok ? `<span class="cw">${ic('crown', 'fill')}</span>` : ''}</button><span class="nl ${B ? 'b' : L ? 'l' : ''}" style="top:${Y(i) + (B ? 68 : 0)}px;left:${B ? 96 : L ? X(i) - 176 : X(i) + 48}px">${n.name}<small>${n.stars?.() ? stars(n.stars()) : n.kind}</small></span>` }).join('')}</div></section>`
}

// Tres catálogos con la misma forma: nombre, entrada, filas
const FIN = { torre: 'R', peon: 'P', lucena: 'R', philidor: 'R', alfiles: 'B', peones: 'P', calidad: 'R' }
const opRow = o => line('op:' + o.id, 'P', o.name, o.d, S.op[o.id] ? stars(S.op[o.id]) : undefined), finRow = e => line('fin:' + e.id, FIN[e.id] || 'Q', e.name, `${e.goal === 'win' ? 'Gana' : 'Haz tablas'}. ${e.d}`, S.eg[e.id] ? ic('check') : undefined), masRow = m => line('mas:' + m.id, 'K', m.name, `${m.who}. ${m.y}`, S.mas[m.id] != null ? `<b class="num">${S.mas[m.id]} %</b>` : undefined), lesRow = l => line('les:' + l.id, 'entrenar', l.name, 'Lección', S.les[l.id] ? stars(S.les[l.id]) : undefined)
const group = (h, L) => `<div class="sec"><h2>${h}</h2></div>${L.join('')}`
const CAT = {
  aperturas: ['Aperturas', 'Aprende las ideas de cada línea y después repítela de memoria.', () => [['w', 'blancas'], ['b', 'negras']].map(([s, n]) => group('Con ' + n, OPENINGS.filter(o => o.side === s).map(opRow))).join('')],
  finales: ['Finales', 'El motor defiende al máximo. Demuestra la técnica.', () => ['Imprescindibles', 'Intermedios', 'Avanzados'].map((n, i) => group(n, ENDGAMES.filter(e => e.lv === i + 1).map(finRow))).join('')],
  maestras: ['Partidas maestras', 'Ponte en el lugar del genio: adivina cada jugada del ganador.', () => `<div style="margin-top:20px">${MASTERS.map(masRow).join('')}</div>`],
}
const ACTS = { les: id => go('leccion', { id }), op: id => go('linea', { id }), fin: id => go('final', { id }), mas: id => go('maestra', { id }), th: t => go('tactica', { mode: 'theme', theme: t }), tac: m => go('tactica', { mode: m }), arm: () => go('armar'), mio: i => go('resolver', { f: S.mine[+i].f }), cat: k => go('catalogo', { k }) }
register('catalogo', (v, P) => { const [t, d, f] = CAT[P.k] || CAT.aperturas; v.innerHTML = `<div><div class="top"><button class="ibtn" data-a="back" aria-label="Volver">${ic('back')}</button><div class="ttl">${t}</div><span style="width:34px"></span></div><p class="lead1" style="margin-bottom:0">${d}</p>${f()}</div>`; if (P.y) v.scrollTop = P.y; return { acts: ACTS, leave() { P.y = v.scrollTop } } })

// Buscador: sin tildes ni mayúsculas, todas las palabras, primero lo que empieza igual
const plain = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const esc1 = t => t.replace(/[<>&"]/g, '')
function index() {
  const X = []; const add = (name, more, html) => X.push([plain(name), plain(name + ' ' + more), html])
  LESSONS.forEach(l => add(l.name, 'leccion ' + l.unit.name, () => lesRow(l))); Object.entries(THEMES).forEach(([k, n]) => add(n, 'ejercicios tema tactica', () => line('th:' + k, 'target', n, 'Ejercicios')))
  OPENINGS.forEach(o => add(o.name, `apertura defensa ${o.side === 'w' ? 'blancas' : 'negras'} ${o.d}`, () => opRow(o))); ENDGAMES.forEach(e => add(e.name, 'final finales ' + e.d, () => finRow(e))); MASTERS.forEach(m => add(m.name, `partida maestra inmortal ${m.who} ${m.y}`, () => masRow(m)))
  ;[['rush', 'bolt', 'Contrarreloj', '3 minutos, 3 vidas', 'rapido tiempo'], ['test', 'gauge', 'Prueba de nivel', '8 ejercicios', 'elo examen'], ['srs', 'repeat', 'Repaso', 'Ejercicios que fallaste', 'errores fallos']].forEach(([k, i, n, d, m]) => add(n, m, () => line('tac:' + k, i, n, d))); add('Arma tu ejercicio', 'crear editor posicion revista periodico', () => line('arm', 'edit', 'Arma tu ejercicio', 'Copia uno que hayas visto'));
  (S.mine || []).forEach((m, i) => m.name && add(m.name, 'mis ejercicios', () => line('mio:' + i, 'puzzle', esc1(m.name), 'Tu ejercicio'))); return X
}
const find = (X, q) => { const W = plain(q).split(/\s+/).filter(Boolean).map(w => w.length > 4 ? w.replace(/s$/, '') : w), one = plain(q).trim(); return X.filter(x => W.every(w => x[1].includes(w))).map(x => [x[0].startsWith(one) ? 0 : x[0].includes(one) ? 1 : 2, x]).sort((a, b) => a[0] - b[0]).slice(0, 20).map(x => x[1][2]()) }

register('entrenar', (v, P) => {
  let tab = (P.tab || S.set.learn || 'curso') === 'curso' ? 'curso' : 'explorar', X = null
  const body = {
    curso: () => { const c = current(); return PATH.map(s => trail(s, c)).join('') },
    explorar: () => `<label class="find">${ic('find')}<input type="text" enterkeyhint="search" autocomplete="off" placeholder="Siciliana, clavada, torres…" aria-label="Buscar en Entrenar" value="${esc1(P.q || '')}"><button class="ibtn" data-a="clr" aria-label="Borrar búsqueda" hidden>${ic('close')}</button></label><div class="hits" aria-live="polite" hidden></div><div class="all">
      <div class="sec" style="margin-top:28px"><h2>Ejercicios</h2></div>${line('tac:rated', 'target', 'A tu nivel', 'Puntuados', `<b class="num">${S.puz.r}</b>`)}${line('tac:rush', 'bolt', 'Contrarreloj', '3 minutos, 3 vidas', S.puz.rush ? `<b class="num">${S.puz.rush}</b>` : undefined)}${line('tac:test', 'gauge', 'Prueba de nivel', S.set.tested ? 'Repetir cuando quieras' : '8 ejercicios')}
      <div class="chips themes">${Object.entries(THEMES).map(([k, n]) => `<button class="chip" data-a="th:${k}">${n}</button>`).join('')}</div>
      <div class="sec"><h2>Estudio</h2></div>${line('cat:aperturas', 'P', 'Aperturas', `${OPENINGS.length} líneas con sus ideas`)}${line('cat:finales', 'K', 'Finales', `${ENDGAMES.length} contra el motor`)}${line('cat:maestras', 'Q', 'Partidas maestras', 'Adivina la jugada del genio')}
      <div class="sec"><h2>Tus ejercicios</h2></div>${mineList()}</div>`,
  }
  v.innerHTML = `<div><div class="top"><h1>Entrenar</h1></div>${tabs(TAB, tab)}<div class="tb"></div></div>`; const T = $('.tabs', v), box = $('.tb', v)
  const search = () => { const i = $('.find input', v), q = P.q = i.value, on = q.trim().length > 1; $('.find .ibtn', v).hidden = !q; $('.all', v).hidden = on; const h = $('.hits', v); h.hidden = !on; if (!on) return; const L = find(X ||= index(), q); h.innerHTML = L.join('') || `<p class="mut" style="padding:28px 0 16px">No hay nada con «${esc1(q)}». Prueba con el nombre de una apertura, un tema o un final.</p>` }
  const draw = d => { box.innerHTML = body[tab](); tabTo(T, tab, !d); if (d && !reduced()) box.animate([{ opacity: 0, transform: `translateX(${d * 24}px)` }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' }); const n = $('.nd.now', v); v.scrollTop = n ? Math.max(0, n.getBoundingClientRect().top - v.getBoundingClientRect().top + v.scrollTop - v.clientHeight * .42) : 0; const i = $('.find input', v); if (i) { i.oninput = search; i.onkeydown = e => { if (e.key === 'Enter') i.blur(); if (e.key === 'Escape') { i.value = ''; search() } }; if (P.q) search() } }
  draw(); return { acts: { ...ACTS, clr: () => { const i = $('.find input', v); i.value = ''; search(); i.focus() }, all: () => { S.allMine = !S.allMine; const y = v.scrollTop; draw(); v.scrollTop = y }, tab: t => { if (t === tab) return; const d = t === 'curso' ? -1 : 1; tab = S.set.learn = t; P.tab = null; save(); play('tick'); draw(d) }, prac: t => go(...openNode({ k: 'prac', id: t })), boss: id => go('jugar', { rival: id }) } }
})

// Partida corta contra el motor con un objetivo. cb(ok, motivo)
function duel(b, fen, { goal = 'mate', max = 60 }, cb, note = () => {}) {
  const c = new Chess(fen), me = c.turn(); let dead = false, n = 0, hist = []
  const last = () => { const m = c.history({ verbose: true }).at(-1); return m && [m.from, m.to] }
  const check = () => { if (c.isCheckmate()) { cb(c.turn() !== me, c.turn() !== me ? 'Jaque mate' : 'Te dieron mate'); return true } if (c.isDraw()) { cb(goal === 'draw', c.isStalemate() ? 'Rey ahogado' : c.isThreefoldRepetition() ? 'Triple repetición' : 'Tablas'); return true } if (goal === 'draw' && n >= 25) { cb(true, 'Fortaleza sólida'); return true } if (goal === 'mate' && n >= max) { cb(false, 'Demasiadas jugadas'); return true } }
  b.onMove = async (mv, dragged) => {
    if (dead) return; const m = c.move(mv); n++; b.play(m, { dragged, check: c.inCheck(), mate: c.isCheckmate() }); b.setMoves(null); note(n); if (check()) return
    const t = performance.now(), r = await E.search({ fen: c.fen(), time: 350, tag: 'duel', first: true }); if (dead || !r) return dead || cb(false, 'El motor no respondió'); await new Promise(x => setTimeout(x, Math.max(0, 480 - performance.now() + t))); if (dead) return
    const x = c.move(uci(r.best)); b.play(x, { check: c.inCheck(), mate: c.isCheckmate() }); if (!check()) b.setMoves(c, me)
  }
  b.setMoves(c, me)
  return { undo() { if (c.turn() !== me || dead || c.history().length < 2) return; c.undo(); c.undo(); n--; b.set(c.fen(), { last: last() }); b.setMoves(c, me); note(n) }, async hint() { if (c.turn() !== me || dead) return; const r = await E.search({ fen: c.fen(), time: 600, tag: 'duel', first: true }); if (r && !dead) b.arrows([[r.best.slice(0, 2), r.best.slice(2, 4)]]) }, kill() { dead = true; E.cancel('duel') } }
}

register('leccion', (v, P) => {
  const l = LESSONS.find(x => x.id === P.id) || nextLesson() || LESSONS[0]; let steps = [], i = -1, miss = 0, sv = null, alive = true, tries = 0
  layout(v, { chrome: 270, head: `<div style="flex:1">${bar(0)}</div>`, right: '<span style="width:34px"></span>', pre: '<div class="lesson" style="margin-bottom:6px"></div>', side: '<div class="foot"></div>' })
  const b = new Board($('.bw', v), { coords: S.set.coords, onSay: say }), text = h => $('.lesson', v).innerHTML = `<p>${h}</p>`, foot = h => $('.foot', v).innerHTML = h
  const good = (t, x = '') => { play('combo', i); buzz([8, 30, 16]); foot(`<div class="fb"><span class="dotk">${ic('check')}</span><p>${t || 'Correcto.'}</p></div>${btn('next', i + 1 >= steps.length ? 'Terminar' : 'Continuar', 'pri wide')}`); $('.foot .btn', v).focus({ preventScroll: true }) }
  const no = t => { miss++; tries++; play('bad'); buzz([30, 40, 30]); foot(`<div class="fb no"><span class="dotk">${ic('close')}</span><p>${t}</p></div>`) }
  const help = () => foot(`<div class="acts"><button class="act" data-a="hint">${ic('hint')}Pista</button></div>`)
  async function next() {
    i++; tries = 0; sv?.kill?.(); sv = null; $('.pbar i', v).style.transform = `scaleX(${i / steps.length})`; b.badge(); b.onTap = null; if (i >= steps.length) return fin()
    const s = steps[i], w = s.fen.split(' ')[1] === 'w'; if (b.white !== w) { b.white = w; b.coords() } b.set(s.fen, { animate: i > 0 }); if (!i) b.deal(); text(s.t); foot('')
    b.extra(s.hl || []); b.arrows(s.ar || []); b.setMoves(null)
    if (s.stars) return starsStep(s)
    if (s.q) return foot(`<div class="opts">${s.q.map((q, k) => btn('ans:' + k, q)).join('')}</div>`)
    if (s.play) { let d; const start = () => { b.set(s.fen); d = sv = duel(b, s.fen, { goal: 'mate', max: s.max }, (ok, m) => { sv.kill(); if (ok) { b.wave(); good(`${m}.`) } else { no(`${m}. Inténtalo de nuevo.`); setTimeout(() => alive && steps[i] === s && start(), 1100) } }); foot(`<div class="acts"><button class="act" data-a="undo">${ic('undo')}Deshacer</button><button class="act" data-a="hint">${ic('hint')}Pista</button></div>`) }; return start() }
    help()
    if (s.s) { sv = solver(b, { f: s.fen, s: s.s }, { right: k => k < s.s.split(' ').length && foot('<div class="fb"><p class="mut">Bien. Sigue.</p></div>'), wrong: (m, n) => { no('No es esa. Prueba otra vez.'); if (n > 1) setTimeout(() => sv?.hint(2), 800) }, done: () => good(s.ok) }); return }
    const c = new Chess(s.fen), me = c.turn(); b.onMove = (mv, dragged) => { const u = mv.from + mv.to + (mv.promotion || ''), m = c.move(mv), ok = s.do.includes(u); b.play(m, { dragged, check: c.inCheck(), mate: c.isCheckmate() }); b.setMoves(null); if (ok) { b.badge(m.to, 'good', '✓'); return good(s.ok) } b.badge(m.to, 'bad', '✕'); no('Prueba otra vez.'); c.undo(); setTimeout(() => { if (!alive || steps[i] !== s) return; b.badge(); b.set(s.fen); b.extra(s.hl || []); b.setMoves(c, me); if (tries > 1) b.arrows([[s.do[0].slice(0, 2), s.do[0].slice(2, 4)]]); help() }, 700) }
    sv = { hint() { b.arrows([[s.do[0].slice(0, 2), s.do[0].slice(2, 4)]]) } }; b.setMoves(c, me)
  }
  function starsStep(s) {
    const left = new Set(s.stars), c = new Chess(s.fen, { skipValidation: true }), paint = () => b.extra([...left].map(q => [q, 'star'])); paint(); let n = 0
    b.onMove = (mv, dragged) => {
      const m = c.move(mv); n++; b.play(m, { dragged }); const f = c.fen().split(' '); f[1] = 'w'; f[3] = '-'; c.load(f.join(' '), { skipValidation: true })
      if (left.delete(m.to)) { play('star'); buzz(12); const [x, y] = b.px(m.to); b.fx.burst(x, y, ['#e7a917', '#ffd45e', '#fff'], { n: 14 }) } paint(); if (left.size) b.setMoves(c, 'w'); else { b.setMoves(null); good(`Conseguido en ${n} jugadas.`) }
    }; b.setMoves(c, 'w')
  }
  function fin() {
    const n = miss === 0 ? 3 : miss <= 2 ? 2 : 1, old = S.les[l.id] || 0; S.les[l.id] = Math.max(old, n); const x = old ? 8 : 20 + n * 5; play('win'); b.wave(); const nx = nextNode()
    sheet(`<div class="big">${stars(n)}<h2>${n === 3 ? 'Perfecta' : 'Lección completa'}</h2><p class="mut">${l.name} · +${x} XP</p></div><div class="stack">${nx ? btn('more', `Siguiente: ${nx.name}`, 'pri wide') : ''}${n < 3 ? btn('redo', 'Repetir para mejorar', 'wide', 'repeat') : ''}${btn('exit', 'Volver al camino', 'wide')}</div>`, { more: () => nx.k === 'boss' ? go('jugar', { rival: nx.id }) : go(...openNode(nx)), redo: () => go('leccion', { id: l.id }), exit: () => go('entrenar') }, { lock: true }); reward(x, 'l')
  }
  (async () => { const Z = l.steps.some(s => s.theme) ? await puzzles().catch(() => []) : []; if (!alive) return; const top = Math.max(1000, S.puz.r + 150); for (const s of l.steps) { if (!s.theme) { steps.push(s); continue } const L = Z.filter(p => p.t.includes(s.theme) && p.r <= top), G = L.length >= s.n ? L : Z.filter(p => p.t.includes(s.theme)); for (let k = 0; k < s.n && G.length; k++) { const j = Math.min(G.length - 1, Math.floor((k + Math.random()) / s.n * Math.min(G.length, 40))); const p = G.splice(j, 1)[0]; steps.push({ t: s.t, fen: p.f, s: p.s, ok: THEMES[s.theme] + '. Muy bien.' }) } } next() })()
  return { acts: { next, hint: () => { miss += tries ? 0 : 1; tries++; sv?.hint?.(2) }, undo: () => sv?.undo?.(), ans: (k, e) => { const s = steps[i]; if (e.parentNode.querySelector('.ok')) return; if (+k === s.a) { e.classList.add('ok'); setTimeout(() => good(s.ok), 380) } else { e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); miss++; play('bad'); buzz(30) } } }, leave() { alive = false; sv?.kill?.() } }
})

register('linea', (v, P) => {
  const o = OPENINGS.find(x => x.id === P.id) || OPENINGS[0], M = o.m.split(' '), quiz = P.quiz ?? S.op[o.id] >= 1, c = new Chess(); let miss = 0, alive = true
  layout(v, { chrome: 280, title: o.name, pre: `<div style="padding:2px 0 12px">${bar(0)}</div>`, side: '<div class="lesson"></div><div class="foot"></div>' })
  const b = new Board($('.bw', v), { white: o.side === 'w', coords: S.set.coords, onSay: say }); b.set(c.fen(), { animate: false }); b.deal(); const text = h => $('.lesson', v).innerHTML = `<p>${h}</p>`
  const turn = () => {
    const i = c.history().length; $('.pbar i', v).style.transform = `scaleX(${i / M.length})`; if (i >= M.length) return fin()
    if (c.turn() !== o.side) { setTimeout(() => { if (!alive) return; const m = c.move(M[i]); b.play(m, { check: c.inCheck() }); turn() }, i ? 520 : 700); return }
    const m = new Chess(c.fen()).move(M[i]); if (!quiz) { text(`<b>${es(m.san)}</b>. ${o.n[i]}`); setTimeout(() => alive && b.arrows([[m.from, m.to]]), 260) } else text(i < 2 ? 'De memoria: juega la línea completa.' : 'Tu jugada.'); b.setMoves(c, o.side)
  }
  b.onMove = (mv, dragged) => {
    const i = c.history().length, m = c.move(mv), ok = m.san === M[i]; b.play(m, { dragged, check: c.inCheck() }); b.setMoves(null)
    if (ok) { if (quiz) { b.badge(m.to, 'good', '✓'); setTimeout(() => b.badge(), 420); text(o.n[i]) } return turn() }
    miss++; play('bad'); buzz([30, 40, 30]); b.badge(m.to, 'bad', '✕'); c.undo(); text(quiz ? `Aquí no. ${o.n[i]}` : 'Sigue la flecha para aprender la idea.'); setTimeout(() => { if (!alive) return; b.badge(); b.set(c.fen()); b.setMoves(c, o.side); const x = new Chess(c.fen()).move(M[i]); b.arrows([[x.from, x.to]]) }, 700)
  }
  function fin() { const lv = quiz ? (miss ? 2 : 3) : 1, old = S.op[o.id] || 0; S.op[o.id] = Math.max(old, lv); play('win'); b.wave(); const x = lv > old ? 12 + lv * 4 : 5; text(quiz ? (miss ? `Línea completa con ${miss} ${miss === 1 ? 'fallo' : 'fallos'}.` : 'Sin un solo fallo.') : 'Línea aprendida. Ahora repítela de memoria.'); $('.foot', v).innerHTML = `<div class="stack">${!quiz || miss ? btn('quiz', 'Hacerla de memoria', 'pri wide') : btn('vs', 'Jugar desde aquí', 'pri wide')}${btn('learn', 'Repasar las ideas', 'wide')}</div>`; reward(x, 'l') }
  turn()
  return { acts: { quiz: () => go('linea', { id: o.id, quiz: true }), learn: () => go('linea', { id: o.id, quiz: false }), vs: () => go('final', { free: c.fen(), side: o.side }) }, leave() { alive = false } }
})

register('final', (v, P) => {
  const e = P.free ? { id: '', name: 'Contra el motor', goal: 'free', fen: P.free, d: 'Juega esta posición hasta el final.' } : ENDGAMES.find(x => x.id === P.id) || ENDGAMES[0]; let d, used = 0
  layout(v, { title: e.name, chrome: 290, pre: `<div class="who" style="height:48px"><span class="g mut">${{ win: 'Gana', draw: 'Consigue tablas', free: 'Practica' }[e.goal]}</span><b class="num nm">0</b></div>`, side: `<div class="lesson"><p>${e.d}</p></div><div class="foot"></div>` })
  const w = e.fen.split(' ')[1] === 'w', b = new Board($('.bw', v), { white: w, coords: S.set.coords, onSay: say }), foot = h => $('.foot', v).innerHTML = h
  function start() {
    b.set(e.fen); used = 0; $('.nm', v).textContent = 0; foot(`<div class="acts"><button class="act" data-a="undo">${ic('undo')}Deshacer</button><button class="act" data-a="hint">${ic('hint')}Pista</button><button class="act" data-a="start">${ic('repeat')}Reiniciar</button><button class="act" data-a="flip">${ic('flip')}Girar</button></div>`); d?.kill()
    d = duel(b, e.fen, { goal: e.goal === 'draw' ? 'draw' : e.goal === 'free' ? 'free' : 'mate', max: 80 }, (ok, m) => { d.kill(); b.setMoves(null); if (ok) { b.wave(); play('win'); buzz([20, 40, 60]) } else play('lose'); $('.lesson', v).innerHTML = `<p>${ok ? (e.goal === 'draw' ? 'Tablas conseguidas' : 'Lo lograste') : e.goal === 'win' ? 'No esta vez' : 'Fin'}. ${m}.</p>`; if (ok && e.id) { const f = !S.eg[e.id]; S.eg[e.id] = 1; reward(f ? 35 : 10, 'l') } foot(btn('start', ok ? 'Otra vez' : 'Reintentar', 'pri wide', 'repeat')) }, n => $('.nm', v).textContent = n)
  }
  start(); return { acts: { start: () => { $('.lesson', v).innerHTML = `<p>${e.d}</p>`; start() }, undo: () => d.undo(), hint: () => d.hint(), flip: () => b.flip() }, leave: () => d?.kill() }
})

register('maestra', (v, P) => {
  const g = MASTERS.find(x => x.id === P.id) || MASTERS[0], M = g.pgn.split(' '), c = new Chess(); let pts = 0, tot = 0, tries = 0, alive = true
  layout(v, { title: g.name, chrome: 300, pre: `<div class="who" style="height:48px"><span class="g mut sm">${g.who}. ${g.y}</span><b class="num pt">0 %</b></div>`, side: `<div class="lesson"></div><div class="moves"></div><div class="foot"><div class="acts"><button class="act" data-a="hint">${ic('hint')}Pista</button><button class="act" data-a="skip">${ic('next')}Ver jugada</button><button class="act" data-a="flip">${ic('flip')}Girar</button></div></div>` })
  const b = new Board($('.bw', v), { white: g.side === 'w', coords: S.set.coords, onSay: say }), text = h => $('.lesson', v).innerHTML = `<p>${h}</p>`, mv = () => { const e = $('.moves', v); e.innerHTML = c.history().map((s, i) => (i % 2 ? '' : `<span>${i / 2 + 1}.</span>`) + `<button tabindex="-1">${es(s)}</button>`).join(''); e.scrollLeft = 1e6 }
  M.slice(0, g.from).forEach(m => c.move(m)); b.set(c.fen(), { animate: false }); b.deal(); mv()
  const turn = () => { const i = c.history().length; if (i >= M.length) return fin(); if (c.turn() !== g.side) return setTimeout(() => { if (!alive) return; b.play(c.move(M[i]), { check: c.inCheck(), mate: c.isCheckmate() }); mv(); turn() }, 620); tries = 0; b.setMoves(c, g.side) }
  const score = p => { tot++; pts += p; $('.pt', v).textContent = Math.round(pts / tot * 100) + ' %' }
  text(`Juegas con ${g.side === 'w' ? 'blancas' : 'negras'}. ¿Qué jugó el maestro?`)
  b.onMove = (m0, dragged) => {
    const i = c.history().length, m = c.move(m0), ok = m.san === M[i] || c.isCheckmate(); b.play(m, { dragged, check: c.inCheck(), mate: c.isCheckmate() }); b.setMoves(null)
    if (ok) { score([1, .5, .2][tries] ?? 0); b.badge(m.to, 'good', '✓'); setTimeout(() => alive && b.badge(), 500); play('good'); text(tries ? `Sí: <b>${es(m.san)}</b>.` : `<b>${es(m.san)}</b>. Como el maestro.`); mv(); if (c.isCheckmate()) return fin(); return turn() }
    c.undo(); tries++; play('deny'); b.badge(m.to, 'inac', '…'); text(tries > 2 ? 'Mira la flecha.' : 'Jugable, pero el maestro vio otra cosa.'); setTimeout(() => { if (!alive) return; b.badge(); b.set(c.fen()); b.setMoves(c, g.side); if (tries > 1) b.extra([[new Chess(c.fen()).move(M[i]).from, 'hint']]); if (tries > 2) act.hint() }, 600)
  }
  function fin() { const p = Math.round(pts / Math.max(1, tot) * 100), old = S.mas[g.id]; S.mas[g.id] = Math.max(old || 0, p); play('win'); b.wave(); text(`Acertaste el ${p} % como ${g.side === 'w' ? g.who.split(' – ')[0] : g.who.split(' – ')[1]}.`); $('.foot', v).innerHTML = `<div class="stack">${btn('rev', 'Analizar la partida', 'pri wide', 'chart')}${btn('again', 'Repetir', 'wide', 'repeat')}</div>`; reward(old == null ? 40 : 12, 'l') }
  const act = { hint: () => { if (c.turn() !== g.side) return; tries = Math.max(tries, 2); const m = new Chess(c.fen()).move(M[c.history().length]); b.arrows([[m.from, m.to]]) }, skip: () => { if (c.turn() !== g.side || c.history().length >= M.length) return; score(0); const m = c.move(M[c.history().length]); b.setMoves(null); b.play(m, { check: c.inCheck(), mate: c.isCheckmate() }); text(`<b>${es(m.san)}</b>.`); mv(); turn() }, flip: () => b.flip(), rev: () => go('revision', { san: M }), again: () => go('maestra', { id: g.id }) }
  turn(); return { acts: act, leave() { alive = false } }
})
