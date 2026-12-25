// Táctica: puntuada, contrarreloj, por tema, repaso y reto del día
import { Chess } from './vendor/chess.js'
import { Board } from './board.js'
import { S, save, reward, expected, srsAdd, srsHit, due, day, today, note, setLevel } from './store.js'
import { register, go, back, $, ic, btn, sheet, say, count, layout, uci, esc } from './ui.js'
import { play, buzz } from './fx.js'
import * as E from './engine.js'
import { es, newGame } from './play.js'
import { plan, nextNode } from './path.js'
import { LABEL } from './ideas.js'
export const tag = p => /mate\d/.test(p.t?.join()) ? (p.t.includes('pasillo') ? 'pasillo' : 'mate') : p.t?.find(t => LABEL[t])
// Ejercicios del plan: repaso pendiente, tu punto débil y el resto a tu nivel
const planList = L => { const th = plan()[1].th, out = due().slice(0, 2), add = Z => { Z = Z.filter(p => !out.some(x => x.f === p.f)); if (Z.length) out.push(pick(Z, S.puz.r - 40)) }; for (let k = 0; k < 8 && out.length < 5; k++) add(th && k < 4 ? L.filter(p => tag(p) === th) : L); return out }
export const THEMES = { mate1: 'Mate en 1', mate2: 'Mate en 2', mate3: 'Mate en 3', horquilla: 'Doble ataque', clavada: 'Clavada', enfilada: 'Enfilada', descubierta: 'Descubierta', sacrificio: 'Sacrificio', pasillo: 'Pasillo', colgada: 'Pieza suelta', promocion: 'Coronación', final: 'Finales' }
let data; export const puzzles = () => data ||= fetch('data/ejercicios.json').then(r => r.json()).catch(e => { data = null; throw e })
const seen = p => S.puz.seen.includes(key(p)); const key = p => { let h = 0; for (const c of p.f) h = (h * 31 + c.charCodeAt(0)) | 0; return h }
export const pick = (L, r) => { const free = L.filter(p => !seen(p)), P = (free.length ? free : L).map(p => [Math.abs(p.r - r) + Math.random() * 90, p]).sort((a, b) => a[0] - b[0]); return P[0][1] }
// El reto viene en un archivo aparte y pequeño para no esperar a toda la colección
export const daily = async () => { const L = await fetch('data/reto.json').then(r => r.json()); let h = 7; for (const c of day()) h = (h * 131 + c.charCodeAt(0)) >>> 0; return L[h % L.length] }

// Resuelve un ejercicio sobre un tablero dado. cb: right(paso), wrong(jugada, nº), done()
export function solver(b, p, cb) {
  const c = new Chess(p.f), S0 = p.s.split(' '), me = c.turn(); let i = 0, miss = 0, busy = false, dead = false; const T = []
  const later = (f, ms) => T.push(setTimeout(() => dead || f(), ms)), arm = () => { b.setMoves(c, me) }
  b.onMove = async (mv, dragged) => {
    if (busy || dead) return; const u = mv.from + mv.to + (mv.promotion || ''), fen = c.fen(), m = c.move(mv), mate = c.isCheckmate(); b.arrows([]); b.badge(); busy = true; let ok = u === S0[i] || mate
    b.play(m, { dragged, check: c.inCheck(), mate }); b.setMoves(null)
    if (!ok && p.t?.includes('propio')) { const [x, y] = [await E.search({ fen, depth: 12, first: true }), await E.search({ fen: c.fen(), depth: 12, first: true })]; if (dead) return; const s = me === 'w' ? 1 : -1; ok = !!x && !!y && E.winp(x.lines[0].val * s) - E.winp(y.lines[0].val * s) < 5 }
    if (ok) {
      i++; cb.right?.(i); if (mate || i >= S0.length) { b.badge(m.to, 'good', '✓'); return later(() => cb.done(miss, m), 60) }
      later(() => { const r = c.move(uci(S0[i++])); b.play(r, { check: c.inCheck() }); busy = false; arm() }, 430)
    } else { miss++; b.badge(m.to, 'bad', '✕'); play('bad'); buzz([30, 40, 30]); c.undo(); cb.wrong?.(m, miss); if (!cb.hard) later(() => { b.badge(); b.set(c.fen()); busy = false; arm() }, 620) }
  }
  arm()
  return { me, hint(n) { const m = S0[i]; if (busy || !m) return; b.clearSel(); n > 1 ? b.arrows([[m.slice(0, 2), m.slice(2, 4)]]) : b.extra([[m.slice(0, 2), 'hint']]) }, kill() { dead = true; T.forEach(clearTimeout) },
    reveal(end) { busy = true; b.setMoves(null); b.arrows([]); b.extra([]); const go1 = () => { if (dead) return; if (i >= S0.length) return end(); const m = c.move(uci(S0[i++])); b.play(m, { check: c.inCheck(), mate: c.isCheckmate() }); T.push(setTimeout(go1, 700)) }; later(go1, 250) } }
}

register('tactica', (v, P) => {
  const mode = P.mode || 'rated', rush = mode === 'rush', rated = mode === 'rated', test = mode === 'test', prac = mode === 'prac', STEP = [340, 280, 220, 170, 130, 100, 80, 60]; let est = 950, list = mode === 'srs' ? due() : P.list ? [...P.list] : null; const T0 = 180000
  layout(v, { chrome: 290, head: rush ? `<div class="ttl num rs">0</div>` : `<div class="ttl">${esc(P.title || { test: 'Prueba de nivel', srs: 'Repaso', daily: 'Reto del día', theme: THEMES[P.theme] }[mode] || 'Táctica')}</div>`,
    pre: rush ? '<div class="who" style="height:38px"><span class="lives g"><i></i><i></i><i></i></span><b class="num tm">3:00</b></div><div class="rush" style="margin-bottom:10px"><i></i></div>' : `<div class="who" style="height:50px"><span class="g inf"></span>${rated ? `<b class="num rt">${S.puz.r}</b>` : list || test || prac || mode === 'plan' ? '<span class="mut num ct"></span>' : ''}</div>`, side: '<div class="lesson"></div><div class="foot"></div>' })
  const b = new Board($('.bw', v), { coords: S.set.coords, onSay: say }); let sv = null, combo = 0, alive = true, idx = 0, L = [], score = 0, lives = 3, tEnd = 0, tick, hinted = 0, first = true, done = 0, clean = 0, cur
  const foot = h => $('.foot', v).innerHTML = h, text = h => $('.lesson', v).innerHTML = h
  const tools = () => foot(rush ? '' : test ? btn('pass', 'No lo veo', 'wide') : `<div class="acts"><button class="act" data-a="hint">${ic('hint')}Pista</button><button class="act" data-a="reveal">${ic('play')}Solución</button><button class="act" data-a="flip">${ic('flip')}Girar</button></div>`)
  async function next() {
    if (!alive) return; sv?.kill(); b.badge(); hinted = 0
    try { L = L.length ? L : await puzzles() } catch { return text('<p>No se pudieron cargar los ejercicios. Comprueba la conexión.</p>') } if (!alive) return
    if (mode === 'plan' && !list) list = planList(L); if ((test && idx >= 8) || (prac && (P.free ? idx : clean) >= 5)) return fin(); const ct = $('.ct', v); if (test) ct.textContent = `${idx + 1} de 8`; if (prac) ct.textContent = P.free ? `${idx + 1} de 5` : `${clean} de 5`
    let p; if (test) { idx++; p = pick(L, est) } else if (list) { if (idx >= list.length) return fin(); p = list[idx++]; const e = $('.ct', v); if (e) e.textContent = `${idx} de ${list.length}` } else if (mode === 'daily') p = await daily(); else if (mode === 'theme' || prac) { idx++; p = pick(L.filter(x => x.t.includes(P.theme)), S.puz.r) } else p = pick(L, rush ? 480 + score * 62 : S.puz.r)
    if (!alive) return; cur = p; const w = p.f.split(' ')[1] === 'w', k = p.t?.find(t => /^mate\d/.test(t)); if (b.white !== w) { b.white = w; b.coords() } b.set(p.f, { animate: !first }); if (first) b.deal(); first = false
    if (!rush) $('.inf', v).innerHTML = test ? '<span class="mut">Sin pistas ni reloj</span>' : combo > 1 ? `<span class="combo pop">${combo} seguidos</span>` : `<span class="mut">${p.t?.includes('propio') ? 'De tus partidas' : 'Nivel ' + p.r}</span>`
    text(`<p>Juegan <b>${w ? 'blancas' : 'negras'}</b>${rush ? '' : k ? '. Hay mate.' : '. Encuentra la mejor jugada.'}</p>`); tools(); let failed = false
    sv = solver(b, p, {
      hard: rush || test, right: i => { if (i < p.s.split(' ').length) text('<p>Bien. Sigue.</p>') },
      wrong: (m, n) => { if (test) { grade(false); return setTimeout(next, 700) } if (rush) { lives--; $(`.lives i:nth-child(${lives + 1})`, v).className = 'x'; srsAdd(p); return setTimeout(() => lives ? next() : fin(), 650) } if (!failed) { failed = true; settle(false) } combo = 0; text(`<p>${es(m.san)} no es. ${n > 1 ? 'Mira los jaques y las capturas.' : 'Prueba otra vez.'}</p>`) },
      done: () => { S.puz.seen.push(key(p)); S.puz.seen = S.puz.seen.slice(-600); if (rush) { score++; $('.rs', v).textContent = score; play('combo', score); return setTimeout(next, 260) } if (test) { grade(true); play('combo', idx); return setTimeout(next, 420) } if (!failed) settle(!hinted); won(!failed && !hinted) },
    })
    function settle(ok) {
      note(tag(p), ok); done++; S.puz.n++; if (p.srs) srsHit(p.f, ok); else if (!ok) srsAdd(p)
      if (ok) { S.puz.ok++; combo++; clean++; S.puz.combo = Math.max(S.puz.combo, combo) } else combo = 0
      if (rated && !(hinted && !failed)) { const d = Math.round(28 * ((ok ? 1 : 0) - expected(S.puz.r, p.r))), r0 = S.puz.r; S.puz.r = Math.max(300, r0 + d); S.puz.h.push(S.puz.r); S.puz.h = S.puz.h.slice(-60); count($('.rt', v), S.puz.r, r0, 600) } save()
    }
    function won(ok) {
      play('combo', combo); buzz([10, 30, 20]); const x = ok ? 6 + Math.min(6, combo) + Math.round(p.r / 400) : 3, name = p.t?.map(t => THEMES[t]).filter(Boolean).slice(0, 2).join(' · '), dd = mode === 'daily' && S.daily !== day()
      if (dd) S.daily = day(); reward(dd ? x + 15 : x, 't'); text(''); foot(`<div class="fb"><span class="dotk">${ic('check')}</span><div class="g"><b>${ok ? (combo > 2 ? `${combo} seguidos` : 'Correcto') : 'Resuelto'}</b><p class="mut sm">${name || 'Buena jugada'}</p></div><b class="num" style="margin-left:auto">+${dd ? x + 15 : x} XP</b></div>${btn(mode === 'daily' ? 'back' : 'next', mode === 'daily' ? 'Listo' : 'Siguiente', 'pri wide')}`); $('.foot .btn', v).focus({ preventScroll: true })
    }
  }
  const grade = ok => { est = Math.max(350, Math.min(2300, est + (ok ? 1 : -1) * STEP[Math.min(7, idx - 1)])); note(tag(cur), ok) }
  function fin() {
    if (test) { b.setMoves(null); text(''); foot(''); const r = Math.round(Math.max(400, Math.min(2000, est - 80)) / 10) * 10; setLevel(r); S.set.tested = 1; reward(25, 't'); play('win'); b.wave(); const nx = nextNode(); sheet(`<div class="big"><h2>Tu punto de partida</h2></div><div class="kpis"><div class="kpi"><b class="sc">0</b><span>Elo estimado</span></div></div><p class="mut" style="text-align:center;margin-bottom:18px">Rivales, ejercicios y camino ya están ajustados. Se afinará con cada partida.</p>${btn('exit', nx ? 'Ver mi plan' : 'Continuar', 'pri wide')}`, { exit: () => go('hoy') }, { lock: true }); return count($('.sheet .sc'), r, 0, 1200) }
    if (mode === 'plan') { S.plan.ej = 1; reward(10) } if (prac) { if (P.free) reward(10); else { S.set['prac_' + P.theme] = 1; reward(15, 'l') } } save()
    clearInterval(tick); sv?.kill(); b.setMoves(null)
    if (rush) { const rec = score > S.puz.rush; if (rec) S.puz.rush = score; S.puz.ok += score; S.puz.n += score + 3 - lives; reward(score * 3 + 5); const t = today(); t.t += score; save(); play(rec ? 'win' : 'draw'); rec && b.celebrate(); sheet(`<div class="big"><h2>${rec ? 'Nuevo récord' : lives ? 'Tiempo' : 'Fin de la serie'}</h2></div><div class="kpis"><div class="kpi"><b class="sc">0</b><span>Resueltos</span></div><div class="kpi"><b>${S.puz.rush}</b><span>Récord</span></div></div><div class="stack">${btn('again', 'Otra vez', 'pri wide', 'repeat')}${btn('exit', 'Salir', 'wide')}</div>`, { again: () => go('tactica', P), exit: () => go('hoy') }, { lock: true }); count($('.sheet .sc'), score) }
    else { play('win'); b.wave(); text(''); foot(`<div class="fb"><span class="dotk">${ic('check')}</span><div><b>Serie completa</b><p class="mut sm">${prac ? (P.free ? `${clean} de 5 a la primera` : '5 resueltos sin ayuda') : list.length ? `${clean} de ${list.length} a la primera` : 'No hay ejercicios pendientes'}</p></div></div>${P.free ? `<div class="stack">${btn('replay', S.live ? 'Volver a la partida' : 'Jugar otra vez', 'pri wide')}${btn('back', 'Listo', 'wide')}</div>` : btn('back', 'Listo', 'pri wide')}`) }
  }
  if (rush) { tEnd = performance.now() + T0; const bar = $('.rush i', v); tick = setInterval(() => { const l = tEnd - performance.now(), s = Math.max(0, Math.ceil(l / 1000)); bar.style.transform = `scaleX(${Math.max(0, l / T0)})`; $('.tm', v).textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (l <= 0) fin() }, 200) }
  next()
  return { acts: { next, replay: () => S.live ? go('partida') : newGame(), pass: () => { grade(false); next() }, flip: () => b.flip(), hint: () => sv?.hint(++hinted), reveal: () => { hinted = 9; const p = cur; srsAdd(p); if (p.srs) srsHit(p.f, false); combo = 0; note(tag(p), false); sv.reveal(() => { text('<p>Volverá en tu repaso para que lo resuelvas tú.</p>'); foot(btn(mode === 'daily' ? 'back' : 'next', mode === 'daily' ? 'Listo' : 'Siguiente', 'pri wide')) }) } }, leave() { alive = false; clearInterval(tick); sv?.kill(); E.cancel() } }
})
