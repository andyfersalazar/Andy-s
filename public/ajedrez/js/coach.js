// Entrenador: lee la posición y la explica con hechos comprobables. El motor decide qué es bueno; aquí se dice por qué.
import { Chess } from './vendor/chess.js'
import { V, all, al, hanging, motif, balance, haul } from './ideas.js'
export { balance, haul }
const UN = { p: 'el peón', n: 'el caballo', b: 'el alfil', r: 'la torre', q: 'la dama', k: 'el rey' }, TU = { p: 'tu peón', n: 'tu caballo', b: 'tu alfil', r: 'tu torre', q: 'tu dama', k: 'tu rey' }
const opp = c => c === 'w' ? 'b' : 'w', uci = m => ({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }), CEN = ['d4', 'e4', 'd5', 'e5'], cap = s => s[0].toUpperCase() + s.slice(1), file = s => s.charCodeAt(0) - 97
const home = (p, r = p.color === 'w' ? '1' : '8') => 'nb'.includes(p.type) && p.square[1] === r && (p.type === 'n' ? 'bg' : 'cf').includes(p.square[0]), king = (c, k) => c.findPiece({ type: 'k', color: k })[0]
export const isEnd = c => all(c).reduce((a, p) => a + ('pk'.includes(p.type) ? 0 : V[p.type]), 0) <= 26
const pawns = (c, k) => all(c, k).filter(p => p.type === 'p'), rights = (c, k) => { const r = c.getCastlingRights(k); return r.k || r.q }
const passed = (c, k) => pawns(c, k).filter(p => !pawns(c, opp(k)).some(q => Math.abs(file(q.square) - file(p.square)) < 2 && (q.square[1] - p.square[1]) * (k === 'w' ? 1 : -1) > 0))
const isolated = (c, k) => pawns(c, k).filter(p => !pawns(c, k).some(q => Math.abs(file(q.square) - file(p.square)) === 1))
const openFiles = c => 'abcdefgh'.split('').filter(f => !all(c).some(p => p.type === 'p' && p.square[0] === f))
export function flip(fen) { const f = fen.split(' '); f[1] = f[1] === 'w' ? 'b' : 'w'; f[3] = '-'; try { const c = new Chess(f.join(' ')); return c.isGameOver() ? null : c.fen() } catch { return null } }
const mob = (c, k) => { const f = c.turn() === k ? c.fen() : flip(c.fen()); return f ? new Chess(f).moves({ verbose: true }).filter(m => m.piece !== 'p' && m.piece !== 'k').length : 0 }

// Para qué sirve una jugada, en infinitivo. who: 'yo' o 'el' (la hace el rival, se habla de «tu caballo»). null si no hay nada concreto que decir
export function idea(fen, u, who = 'yo') {
  const c0 = new Chess(fen), c = new Chess(fen); let m; try { m = c.move(uci(u)) } catch { return null }
  const me = m.color, e = opp(me), N = who === 'el' ? TU : UN, A = t => who === 'el' ? 'a ' + TU[t] : al(t), n = c0.moveNumber(), end = isEnd(c), ty = c.get(m.to).type, f = motif(fen, u)
  if (f && !(m.captured && /clavada|enfilada/.test(f.t) && c.attackers(m.to, e).length)) { if (f.t === 'mate' || f.t === 'pasillo') return 'dar mate'; if (f.t === 'promocion') return 'coronar el peón'; if (f.t === 'descubierta') return 'dar jaque a la descubierta'; if (f.t === 'colgada') return `ganar ${N[m.captured]} de ${m.to}, que está sin defensa`; return f.txt.replace(/^ataca/, 'atacar').replace(/^clava/, 'clavar') }
  if (/[kq]/.test(m.flags)) return 'poner el rey a salvo y activar la torre'
  const was = hanging(c0, me), now = hanging(c, me)
  if (m.captured) return V[m.captured] > V[m.piece] ? `ganar material: ${N[m.captured]} vale más` : c.attackers(m.to, e).some(a => c.get(a).type !== 'k' || !c.attackers(m.to, me).length) ? V[m.piece] > V[m.captured] + 1 ? `sacrificar ${UN[m.piece]} por ${UN[m.captured]}` : `cambiar ${m.piece === m.captured ? (m.piece === 'q' ? 'las damas' : { p: 'peones', n: 'caballos', b: 'alfiles', r: 'torres' }[m.piece]) : `${UN[m.piece]} por ${UN[m.captured]}`}` : `capturar ${N[m.captured]} de ${m.to}`
  if (was.some(p => p.square === m.from) && !now.some(p => p.square === m.to)) return `poner a salvo ${UN[m.piece]}`
  const saved = was.find(p => V[p.type] >= 1 && p.square !== m.from && !now.some(q => q.square === p.square)); if (saved) return `defender ${UN[saved.type]} de ${saved.square}`
  const safe = !now.some(p => p.square === m.to), hit = safe && all(c, e).filter(p => p.type !== 'k' && c.attackers(p.square, me).includes(m.to) && (V[p.type] > V[ty] || !c.attackers(p.square, e).length)).sort((a, b) => V[b.type] - V[a.type])[0]
  if (hit) return `atacar ${A(hit.type)} de ${hit.square}`
  if (c.inCheck()) return 'dar jaque y ganar un tiempo'
  const ctr = ty !== 'q' && ty !== 'k' && CEN.some(s => c.attackers(s, me).includes(m.to))
  if (n <= 14 && home({ type: m.piece, square: m.from, color: me })) return `desarrollar ${UN[m.piece]}${ctr ? ' y controlar el centro' : ''}`
  if (n <= 8 && m.piece === 'p' && 'cdef'.includes(m.to[0])) return CEN.includes(m.to) ? 'ganar espacio en el centro' : 'apoyar el centro'
  if (m.piece === 'p' && passed(c, me).some(p => p.square === m.to)) return 'avanzar el peón pasado'
  if (m.piece === 'r' && openFiles(c).includes(m.to[0]) && !openFiles(c).includes(m.from[0])) return `ocupar la columna ${m.to[0]}, que está abierta`
  if (m.piece === 'r' && m.to[1] === (me === 'w' ? '7' : '2')) return 'entrar en la séptima fila'
  if (m.piece === 'p') { const t = all(c, e).find(p => p.type === 'p' && c.attackers(p.square, me).includes(m.to)); if (t) return `desafiar ${who === 'el' ? TU.p : UN.p} de ${t.square} y abrir líneas`; const k = king(c, me); if (Math.abs(file(k) - file(m.to)) < 2 && 'gh ab'.includes(m.to[0]) && 'gbca'.includes(k[0])) return 'dar una salida al rey' }
  if (m.piece === 'k') return end ? 'activar el rey' : null
  const d = s => Math.abs(file(s) - 3.5) + Math.abs(s[1] - 4.5); return m.piece !== 'p' && d(m.to) < d(m.from) - 1 ? `centralizar ${UN[m.piece]}` : null
}

// Amenaza real del rival: qué haría si moviera él ahora. null = nada serio. base: evaluación con tu turno
export function threat(fen, line, base, es) {
  const f = flip(fen), u = line?.pv?.[0]; if (!f || !u) return null; const me = fen.split(' ')[1], s = me === 'w' ? 1 : -1, c = new Chess(f), x = c.move(uci(u))
  if (line.mate != null && line.mate * s < 0) return { u, k: 'mate', txt: Math.abs(line.mate) === 1 ? `Amenaza mate con ${es(x.san).replace('#', '')}. Páralo antes de nada.` : `Prepara un ataque de mate que empieza con ${es(x.san)}.` }
  if ((base - line.val) * s < 170) return null
  const m = motif(f, u); if (m?.t === 'horquilla' || m?.t === 'enfilada' || m?.t === 'clavada') return { u, k: m.t, txt: `Amenaza ${es(x.san)}, que ${m.txt}. ¿Cómo lo evitas?` }
  if (x.captured && (V[x.captured] >= 3 || !new Chess(f).attackers(x.to, me).length)) return { u, k: 'cap', txt: `Amenaza ${TU[x.captured]} de ${x.to}. ¿Lo mueves, lo defiendes o contraatacas?`.replace(/¿Lo mueves, lo d/, 'rq'.includes(x.captured) ? '¿La mueves, la d' : '¿Lo mueves, lo d') }
  return null
}

// Pregunta que orienta sin dar la solución (pista 1)
export function ask(fen, u) {
  const c = new Chess(fen), me = c.turn(), f = motif(fen, u), m = new Chess(fen).move(uci(u)), h = hanging(c, me)
  if (c.inCheck()) return 'Estás en jaque. ¿Conviene mover el rey, tapar o capturar?'
  if (f) { const Q = { mate: 'Hay mate. Repasa todos los jaques.', pasillo: 'Hay mate. ¿Qué casillas le quedan a su rey?', horquilla: 'Una de tus piezas puede atacar dos cosas a la vez. ¿Cuál?', clavada: 'Hay dos piezas rivales en la misma línea. ¿Cómo lo aprovechas?', enfilada: 'Hay dos piezas rivales en la misma línea. ¿Cómo lo aprovechas?', descubierta: 'Si apartas una pieza, otra ataca. ¿Cuál?', colgada: 'El rival tiene algo sin defender. ¿Lo ves?', promocion: 'Un peón está a un paso de cambiar la partida.' }; if (Q[f.t]) return Q[f.t] }
  if (h.length && V[h[0].type] >= 3) return h.some(p => p.square === m.from) ? 'Una de tus piezas corre peligro. ¿Cuál es y adónde puede ir?' : 'Tienes una pieza en peligro. ¿Puedes defenderla o responder con algo mayor?'
  if (m.captured) return 'Mira las capturas. ¿Qué cambio te favorece?'
  if (/[kq]/.test(m.flags)) return '¿Está seguro tu rey?'
  if (/\+/.test(m.san)) return 'Hay un jaque que gana tiempo. ¿Cuál?'
  if (home({ type: m.piece, square: m.from, color: me })) return '¿Qué pieza tuya todavía no ha salido?'
  if (m.piece === 'p') return isEnd(c) ? '¿Qué peón puede llegar más lejos?' : 'Un avance de peón mejora tu posición. ¿Cuál gana espacio?'
  if (m.piece === 'r') return 'Tus torres quieren líneas abiertas. ¿Dónde hay una?'
  if (m.piece === 'k') return 'El rey también juega. ¿Dónde sería más útil?'
  return `¿Qué pieza tuya trabaja menos? Búscale una casilla mejor.`
}

// Propósito de una línea: su idea inmediata o, si es de preparación, la jugada propia que prepara
export function purpose(fen, pv, es, who) {
  const i = idea(fen, pv[0], who); if (i || pv.length < 3) return i; const c = new Chess(fen); try { c.move(uci(pv[0])); c.move(uci(pv[1])); const f = c.fen(), x = c.move(uci(pv[2])); return !x.captured && idea(f, pv[2], who) ? `preparar ${es(x.san)}` : null } catch { return null }
}

// Qué conviene hacer. good: jugadas que el motor da por buenas; un consejo solo se da si alguna de ellas lo cumple
export function plan(c, me, good) {
  const e = opp(me), n = c.moveNumber(), A = all(c, me), sleep = A.filter(p => home(p)), k = king(c, me), D = A.reduce((a, p) => a + (p.type === 'k' ? 0 : V[p.type]), 0) - all(c, e).reduce((a, p) => a + (p.type === 'k' ? 0 : V[p.type]), 0), list = L => L.slice(0, 2).map(p => `${UN[p.type]} de ${p.square}`).join(' y ')
  const M = (good || []).map(u => { try { return new Chess(c.fen()).move(uci(u)) } catch { return null } }).filter(Boolean), fit = f => M.some(f), hits = (m, s) => new Chess(m.after).attackers(s, me).includes(m.to), R = []
  const add = (when, txt, f) => { if (when && fit(f)) R.push(txt) }
  if (isEnd(c)) {
    const P = passed(c, me).sort((a, b) => (b.square[1] - a.square[1]) * (me === 'w' ? 1 : -1))[0], Q = passed(c, e)[0]
    add(P, P && `Empuja tu peón pasado de ${P.square} y acompáñalo con el rey.`, m => m.from === P.square || m.piece === 'k')
    add(Q, Q && `Vigila su peón pasado de ${Q.square} antes de que avance.`, m => m.piece === 'k' || m.to[0] === Q.square[0] || m.to === Q.square)
    add(D >= 3, 'Tienes ventaja: cambia piezas y conserva los peones.', m => m.captured || m.piece === 'k')
    add(true, 'Sin tantas piezas, el rey es fuerte. Hazlo trabajar.', m => m.piece === 'k')
    add(true, 'Es momento de avanzar peones: busca crear uno pasado.', m => m.piece === 'p')
  } else {
    const o = openFiles(c).filter(f => !A.some(p => 'rq'.includes(p.type) && p.square[0] === f)), w = isolated(c, e)
    add(n > 3, 'Ya puedes enrocar. Pon tu rey a salvo antes de atacar.', m => /[kq]/.test(m.flags))
    add(n <= 6, 'Ocupa el centro con un peón y abre paso a tus piezas.', m => m.piece === 'p' && CEN.includes(m.to) && !m.captured)
    add(sleep.length && n <= 14, sleep.length === 1 ? `Solo falta sacar ${list(sleep)}.` : `Saca tus piezas: esperan ${list(sleep)}.`, m => sleep.some(p => p.square === m.from))
    add(D >= 3, 'Vas con ventaja: cambia piezas y no te arriesgues.', m => m.captured && m.captured !== 'p')
    add(D <= -3, 'Vas por detrás: evita los cambios y busca complicaciones.', m => !m.captured)
    add('de'.includes(king(c, e)[0]) && n > 8, 'Su rey sigue en el centro. Abre líneas hacia él.', m => m.piece === 'p' && 'cdef'.includes(m.to[0]))
    for (const f of o) add(true, `Lleva una torre a la columna ${f}, que está abierta.`, m => m.piece === 'r' && m.to[0] === f)
    for (const p of w) add(true, `Presiona su peón de ${p.square}: ningún otro peón puede defenderlo.`, m => m.piece !== 'p' && hits(m, p.square))
    add(rights(c, me) && k[0] === 'e', 'Despeja el camino para enrocar.', m => 'nbq'.includes(m.piece) && m.from[1] === k[1])
  }
  return R[0] || (M[0] ? ask(c.fen(), good[0]) : 'Mejora la pieza que menos trabaja.')
}

// Radiografía de la posición: [aspecto, frase, signo a tu favor]
export function facts(c, me) {
  const e = opp(me), sum = k => all(c, k).reduce((a, p) => a + (p.type === 'k' ? 0 : V[p.type]), 0), D = sum(me) - sum(e), out = [['Material', D ? `${Math.abs(D)} ${Math.abs(D) === 1 ? 'punto' : 'puntos'} ${D > 0 ? 'a tu favor' : 'en contra'}` : 'Igualado', Math.sign(D)]]
  if (!isEnd(c)) {
    const exp = k => { const s = king(c, k), up = k === 'w' ? 1 : -1; let h = 0; for (const d of [-1, 0, 1]) { const f = String.fromCharCode(s.charCodeAt(0) + d); if (f < 'a' || f > 'h') { h++; continue } if ([1, 2].some(i => { const p = c.get(f + (+s[1] + up * i)); return p?.type === 'p' && p.color === k })) h++ } return 3 - h + ('de'.includes(s[0]) ? 1 : 0) }, x = exp(e) - exp(me)
    out.push(['Seguridad del rey', x > 0 ? 'El tuyo está más seguro' : x < 0 ? 'El suyo está más seguro' : exp(me) > 1 ? 'Los dos, algo expuestos' : 'Pareja', Math.sign(x)])
    if (c.moveNumber() <= 14) { const s = k => all(c, k).filter(p => home(p)).length, y = s(e) - s(me); out.push(['Desarrollo', y ? `${Math.abs(y)} ${Math.abs(y) === 1 ? 'pieza' : 'piezas'} ${y > 0 ? 'de ventaja' : 'de retraso'}` : 'Igualado', Math.sign(y)]) }
  }
  const a = mob(c, me) - mob(c, e); out.push(['Actividad', Math.abs(a) < 5 ? 'Pareja' : a > 0 ? 'Tus piezas dominan más casillas' : 'Sus piezas dominan más casillas', Math.abs(a) < 5 ? 0 : Math.sign(a)])
  const p = passed(c, me).length - passed(c, e).length, i = isolated(c, e).length - isolated(c, me).length; out.push(['Peones', p ? (p > 0 ? 'Tienes un peón pasado de más' : 'El rival tiene un peón pasado de más') : i ? (i > 0 ? 'Su estructura es más débil' : 'Tu estructura es más débil') : 'Sin diferencias', Math.sign(p || i)]); return out
}
export const verdict = (w, turn) => w > 93 ? 'Posición ganada' : w > 75 ? 'Clara ventaja tuya' : w > 58 ? 'Estás algo mejor' : w >= 42 ? 'Posición igualada' : w >= 25 ? 'Estás algo peor' : w >= 7 ? 'Clara ventaja rival' : 'Posición muy difícil'

// Resumen al terminar a partir del registro de tus jugadas
export function debrief(log, es, LABEL) {
  if (!log?.length) return null; const worst = log.filter(x => x.drop >= 11).sort((a, b) => b.drop - a.drop)[0], fine = Math.round(log.filter(x => x.drop < 6 && !x.redo).length / log.length * 100), T = {}; log.forEach(x => { if (x.theme && x.drop >= 11) T[x.theme] = (T[x.theme] || 0) + 1 }); const th = Object.entries(T).sort((a, b) => b[1] - a[1])[0]?.[0]
  return { fine, key: worst && `Jugada ${worst.n}, ${es(worst.san)}. ${worst.txt}`, theme: LABEL[th] ? th : null }
}

// ---- voz del entrenador: hábitos, memoria de la partida y elección de ejemplos ----
export const HABIT = { colgada: 'Antes de soltar la pieza, mira qué dejas sin defensa.', mate: 'Antes de mover, revisa los jaques de los dos.', pasillo: 'Dale una salida a tu rey.', horquilla: 'Vigila los saltos de caballo y los ataques dobles.', clavada: 'No alinees tus piezas con tu rey o tu dama.', enfilada: 'No alinees tus piezas con tu rey o tu dama.', descubierta: 'Mira qué hay detrás de cada pieza.', rey: 'Primero la seguridad de tu rey.', apertura: 'Desarrolla, enroca y después ataca.', final: 'En el final, activa el rey.' }
const PRE = { colgada: 'las piezas sueltas', mate: 'los mates', pasillo: 'la última fila', horquilla: 'los ataques dobles', clavada: 'las clavadas', enfilada: 'las enfiladas', descubierta: 'los ataques a la descubierta', rey: 'la seguridad del rey', apertura: 'la apertura', final: 'los finales' }
export const hello = th => PRE[th] ? `Hoy nos fijamos en ${PRE[th]}. ${HABIT[th]}` : 'Jugamos juntos. Tú decides; yo te explico el porqué.'
const one = L => L[Math.floor(Math.random() * L.length)]
export const praise = (best, run) => run && run % 3 === 0 ? `Llevas ${run} buenas seguidas.` : one(best ? ['La mejor.', 'Excelente.', 'Justo esa.'] : ['Bien.', 'Eso es.', 'Buena elección.'])
export const again = (log, th) => { const k = log.filter(x => x.theme === th).length; return k > 1 && HABIT[th] ? `${k === 2 ? 'Segunda' : k === 3 ? 'Tercera' : 'Otra'} vez que te pasa. ${HABIT[th]}` : '' }

// La jugada tentadora que conviene evitar: natural a la vista, mala de verdad y con un motivo que se pueda enseñar
export function trap(fen, lines, why, good) {
  const c = new Chess(fen), me = c.turn(), s = me === 'w' ? 1 : -1, top = lines[0].val * s, from = good.map(g => g.slice(0, 2)), out = []
  for (const l of lines) {
    const u = l.pv[0], drop = top - l.val * s; if (drop < 180 || good.includes(u)) continue; const p = c.get(u.slice(0, 2)), to = u.slice(2, 4), x = c.get(to)
    out.push([(x ? 3 + V[x.type] / 3 : 0) + (CEN.includes(to) ? 1.5 : 0) + ('nb'.includes(p.type) && !'ah'.includes(to[0]) ? 1 : 0) + (from.includes(u.slice(0, 2)) ? 1.2 : 0) - (p.type === 'k' ? 3 : 0), l, p])
  }
  // Lo caro (jaques, ataques y motivo) solo se mira en las más vistosas
  const near = out.sort((a, b) => b[0] - a[0]).slice(0, 7).map(([q, l, p]) => { const m = c.move(uci(l.pv[0])); q += (c.inCheck() ? 4 : 0) + (all(c, opp(me)).some(t => t.type !== 'k' && V[t.type] > V[p.type] && c.attackers(t.square, me).includes(m.to)) ? 2.5 : 0); const end = c.isGameOver(); c.undo(); return end ? null : [q, l, m] }).filter(Boolean).sort((a, b) => b[0] - a[0])
  for (const [, l, m] of near.slice(0, 4)) { const w = why(m, { ...l, pv: l.pv.slice(1) }); if (w && !w.weak) return { u: l.pv[0], m, l, w } }
  return null
}

// Lectura en voz alta: la notación se convierte en palabras
const PZ = { C: 'caballo', A: 'alfil', T: 'torre', D: 'dama', R: 'rey' }
export const spoken = t => t.replace(/O-O-O/g, 'enroque largo').replace(/O-O/g, 'enroque corto').replace(/\b([CATDR])([a-h]?[1-8]?)(x?)([a-h][1-8])([+#]?)/g, (_, p, q, x, s, k) => `${PZ[p]}${q ? ' de ' + q : ''}${x ? ' por ' : ' '}${s}${k === '+' ? ', jaque' : k ? ', mate' : ''}`).replace(/\b([a-h])x([a-h][1-8])/g, 'peón $1 por $2')
export function speak(t) { try { speechSynthesis.cancel(); if (!t) return; const u = new SpeechSynthesisUtterance(spoken(t)); u.lang = 'es-ES'; u.rate = 1.04; const v = speechSynthesis.getVoices().filter(v => /^es/i.test(v.lang)); if (v.length) u.voice = v.find(v => /natural|google|mónica|paulina/i.test(v.name)) || v[0]; speechSynthesis.speak(u) } catch {} }
export const canSpeak = () => 'speechSynthesis' in window
// Rostro: dos ojos que miran a la casilla de la que se habla, parpadean y cambian con el tono
export const FACE = '<svg class="face" viewBox="0 0 48 48" aria-hidden="true"><circle class="hd" cx="24" cy="24" r="23"/><g class="ey"><g class="bl"><rect x="14" y="16" width="6.500" height="12" rx="3.250"/><rect x="27.500" y="16" width="6.500" height="12" rx="3.250"/></g></g><path class="mo" d="M19 35q5 3 10 0"/></svg>'

// Titular cuando no hay un plan claro: a qué se parece la mejor jugada
export function say1(fen, u) {
  const c = new Chess(fen), me = c.turn(), hot = c.attackers(u.slice(0, 2), opp(me)).length, m = c.move(uci(u)); if (m.captured) return hot || c.attackers(m.to, opp(me)).length ? 'Hay un cambio que te conviene.' : 'Hay material para ganar.'
  if (c.inCheck()) return 'Un jaque te da la iniciativa.'; if (/[kq]/.test(m.flags)) return 'Es buen momento para enrocar.'
  return { p: 'Un avance de peón mejora tu posición.', n: 'Tu caballo puede hacer más.', b: 'Tu alfil puede hacer más.', r: 'Dale trabajo a tu torre.', q: 'Tu dama tiene una casilla mejor.', k: 'Cuida la casilla de tu rey.' }[m.piece]
}

// ---- mirar atrás: qué cambió, qué cuesta y de dónde viene ----
const PN = { N: 'caballo', B: 'alfil', R: 'torre', Q: 'dama', K: 'rey' }
// La jugada en palabras: Nxe5+ → «caballo toma en e5 con jaque»
export function inWords(san) {
  const end = /#$/.test(san) ? ' y es mate' : /\+$/.test(san) ? ' con jaque' : ''; if (/^O-O/.test(san)) return (/^O-O-O/.test(san) ? 'enroque largo' : 'enroque corto') + end
  const m = /^([NBRQK])?([a-h])?([1-8])?(x)?([a-h][1-8])(?:=([NBRQ]))?/.exec(san); if (!m) return san; const from = m[1] ? (m[2] || '') + (m[3] || '') : ''
  return `${PN[m[1]] || 'peón'}${from ? ' de ' + from : ''} ${m[4] ? 'toma en' : 'a'} ${m[5]}${m[6] ? ' y corona ' + PN[m[6]] : ''}${end}`
}
// Mayúscula al empezar frase, también tras una etiqueta de negrita
export const upper = t => t.replace(/(^|[.!?] )(<b>)?([a-záéíóúñ])/g, (_, a, b, c) => a + (b || '') + c.toUpperCase())
const ST = [[75, 'ir ganando'], [58, 'estar mejor'], [42, 'estar igualado'], [25, 'estar peor'], [-1, 'ir perdiendo']], stOf = w => ST.findIndex(x => w > x[0])
export function shift(w0, w1) { const a = stOf(w0), b = stOf(w1); return a !== b ? `Pasaste de ${ST[a][1]} a ${ST[b][1]}.` : w0 > 58 ? 'Tu ventaja se redujo.' : w0 < 42 ? 'La posición se puso más difícil.' : 'Cediste terreno.' }
export const verdict2 = w => w > 93 ? 'Las blancas ganan' : w > 75 ? 'Clara ventaja blanca' : w > 58 ? 'Blancas algo mejor' : w >= 42 ? 'Igualdad' : w >= 25 ? 'Negras algo mejor' : w >= 7 ? 'Clara ventaja negra' : 'Las negras ganan'
// La causa: tu error más reciente cuyo castigo previsto incluye justo la jugada que acaba de ocurrir
export const cause = (errs, ply, u) => errs.filter(e => e.ply < ply && ply - e.ply <= 7 && e.pv?.[ply - e.ply - 1] === u).at(-1) || null
