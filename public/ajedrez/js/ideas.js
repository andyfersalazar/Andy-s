// Explica jugadas con hechos comprobables en el tablero. Cada idea lleva un tema para el plan de entrenamiento.
import { Chess } from './vendor/chess.js'
const V = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 }, UN = { p: 'el peón', n: 'el caballo', b: 'el alfil', r: 'la torre', q: 'la dama', k: 'el rey' }, uci = m => ({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }), opp = c => c === 'w' ? 'b' : 'w'
const all = (c, k) => c.board().flat().filter(p => p && (!k || p.color === k)), mat = (c, k) => all(c, k).reduce((a, p) => a + (p.type === 'k' ? 0 : V[p.type]), 0)
export const LABEL = { mate: 'mates', horquilla: 'doble ataque', clavada: 'clavadas', enfilada: 'enfiladas', descubierta: 'ataques a la descubierta', colgada: 'piezas sueltas', pasillo: 'mates en la última fila', rey: 'seguridad del rey', apertura: 'principios de apertura', sacrificio: 'sacrificios', final: 'finales', promocion: 'coronación' }
export const LESSON = { mate: 'mate', horquilla: 'horquilla', clavada: 'clavada', enfilada: 'enfilada', descubierta: 'descubierta', colgada: 'colgadas', pasillo: 'pasillo', rey: 'enroque', apertura: 'desarrollo', sacrificio: 'griego', final: 'oposicion', promocion: 'especial' }

// ¿Se puede ganar material capturando esa pieza? (mira al atacante más barato y si hay defensa)
export function hanging(c, k) { const e = opp(k); return all(c, k).filter(p => p.type !== 'k').map(p => { const A = c.attackers(p.square, e); if (!A.length) return null; const low = Math.min(...A.map(a => V[c.get(a).type])), D = c.attackers(p.square, k); return !D.length ? { ...p, free: true, by: A } : low < V[p.type] ? { ...p, free: false, by: A } : null }).filter(Boolean).sort((a, b) => V[b.type] - V[a.type]) }
// Motivo táctico de una jugada
export function motif(fen, u) {
  const c = new Chess(fen), me = c.turn(), e = opp(me); let m; try { m = c.move(uci(u)) } catch { return null } if (c.isCheckmate()) { const back = m.to[1] === (me === 'w' ? '8' : '1') && 'rq'.includes(c.get(m.to).type); return { t: back ? 'pasillo' : 'mate', m, txt: 'es jaque mate' } }
  if (m.promotion) return { t: 'promocion', m, txt: 'corona' }
  const king = c.findPiece({ type: 'k', color: e })[0], ty = c.get(m.to).type
  if (c.inCheck() && c.attackers(king, me).some(a => a !== m.to)) return { t: 'descubierta', m, txt: 'descubre un jaque' }
  const hit = all(c, e).filter(p => c.attackers(p.square, me).includes(m.to) && (p.type === 'k' || V[p.type] > V[ty] || (V[p.type] >= 3 && !c.attackers(p.square, e).length))); if (hit.length > 1 && !(c.attackers(m.to, e).length && !c.inCheck() && V[ty] > 1)) return { t: 'horquilla', m, txt: `ataca a la vez ${hit.slice(0, 2).map(p => al(p.type)).join(' y ')}` }
  if ('brq'.includes(ty)) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const dg = dx && dy; if ((ty === 'b' && !dg) || (ty === 'r' && dg)) continue; const h = []; let x = m.to.charCodeAt(0) - 97, y = +m.to[1] - 1; while (h.length < 2) { x += dx; y += dy; if (x < 0 || y < 0 || x > 7 || y > 7) break; const p = c.get(String.fromCharCode(97 + x) + (y + 1)); if (p) { if (p.color === me) break; h.push(p) } }
    if (h.length === 2 && V[h[0].type] >= 3 && V[h[1].type] >= 3) { if (V[h[1].type] > V[h[0].type] && V[h[1].type] > V[ty]) return { t: 'clavada', m, txt: `clava ${UN[h[0].type]} contra ${UN[h[1].type]}` }; if (V[h[0].type] > V[h[1].type] && V[h[0].type] > V[ty]) return { t: 'enfilada', m, txt: `ataca ${al(h[0].type)} y, detrás, ${al(h[1].type)}` } } }
  if (m.captured && !new Chess(fen).attackers(m.to, e).length) return { t: 'colgada', m, txt: `captura ${UN[m.captured]}, que no tenía defensa` }
  return null
}
const al = t => UN[t].replace(/^el /, 'al ').replace(/^la /, 'a la ')
const castled = (c, k) => { const s = c.findPiece({ type: 'k', color: k })[0]; return 'gh'.includes(s[0]) ? 'fgh' : 'abc'.includes(s[0]) ? 'abc' : '' }
// Por qué fue mala: { txt, theme }. after y best son líneas del motor (tras la jugada y antes de ella)
export function whyBad(fen, m, after, bestU, es) {
  const me = m.color, c = new Chess(m.after), rep = after?.pv?.[0], mt = after?.mate
  if (mt != null && (mt > 0) !== (me === 'w')) { const back = rep && motif(m.after, rep); return { txt: `Permite mate en ${Math.abs(mt)}.`, theme: back?.t === 'pasillo' ? 'pasillo' : 'mate' } }
  if (bestU) { const b = motif(fen, bestU); if (b && ['mate', 'pasillo'].includes(b.t)) return { txt: `Tenías mate: ${es(b.m.san)}.`, theme: b.t } }
  if (rep) {
    const r = motif(m.after, rep), cap = c.get(rep.slice(2, 4)); let net = 0, low = 0; const d = new Chess(m.after); after.pv.slice(0, 5).forEach((u, i) => { try { const x = d.move(uci(u)); if (x.captured) net += (x.color === me ? 1 : -1) * V[x.captured]; if (i % 2 || i === 0) low = Math.min(low, net) } catch {} }); const loses = net <= -2 || low <= -2 && after.pv.length < 3
    if (r && r.t === 'horquilla' && loses) return { txt: `${es(r.m.san)} ${r.txt}.`, theme: r.t }
    if (r && ['clavada', 'enfilada', 'descubierta'].includes(r.t) && loses) return { txt: `${es(r.m.san)} ${r.txt}.`, theme: r.t }
    if (cap && cap.color === me && loses) { const free = !c.attackers(rep.slice(2, 4), me).length, own = rep.slice(2, 4) === m.to, was = new Chess(fen), guard = free && !own && was.get(rep.slice(2, 4)) && was.attackers(rep.slice(2, 4), me).includes(m.from); return { txt: guard ? `${cap1(UN[cap.type])} de ${rep.slice(2, 4)} quedó sin defensa: ${UN[m.piece]} la protegía.` : free ? `${cap1(UN[cap.type])} ${own ? 'llega a una casilla atacada' : 'de ' + rep.slice(2, 4) + ' está sin defensa'}.` : `Pierdes ${UN[cap.type]} de ${rep.slice(2, 4)}: vale más que la pieza que lo ataca.`, theme: 'colgada' } }
    if (loses) return { txt: `Con ${es(r?.m.san || new Chess(m.after).move(uci(rep)).san)} pierdes material.`, theme: r?.t || 'colgada' }
  }
  if (bestU) { const b = motif(fen, bestU); if (b && ['horquilla', 'clavada', 'enfilada', 'descubierta', 'colgada'].includes(b.t)) return { txt: `Se te escapó ${es(b.m.san)}: ${b.txt}.`, theme: b.t } }
  const side = castled(c, me), n = +fen.split(' ')[5]
  if (m.piece === 'p' && side && side.includes(m.from[0]) && m.from[1] === (me === 'w' ? '2' : '7')) return { txt: 'Debilitaste los peones que protegen a tu rey.', theme: 'rey' }
  if (m.piece === 'k' && !/[kq]/.test(m.flags) && (me === 'w' ? /[KQ]/ : /[kq]/).test(fen.split(' ')[2]) && n < 20) return { txt: 'Tu rey pierde el derecho a enrocar.', theme: 'rey' }
  if (n <= 10 && m.piece === 'q' && all(c, me).filter(p => 'nb'.includes(p.type) && p.square[1] === (me === 'w' ? '1' : '8')).length >= 3) return { txt: 'La dama sale antes que tus piezas menores y será perseguida.', theme: 'apertura' }
  if (all(c).filter(p => !'pk'.includes(p.type)).length <= 4) return { txt: 'En los finales cada tiempo cuenta: activa el rey y los peones pasados.', theme: 'final' }
  return { txt: rep ? `La respuesta ${es(new Chess(m.after).move(uci(rep)).san)} te complica.` : 'Había algo mejor.', theme: null }
}
const cap1 = s => s[0].toUpperCase() + s.slice(1)
// Qué tiene de bueno una jugada correcta
export function whyGood(fen, m) {
  const f = motif(fen, m.from + m.to + (m.promotion || '')), c = new Chess(m.after), me = m.color, n = +fen.split(' ')[5]; if (f && f.t !== 'promocion') return `Bien: ${f.txt}.`
  if (/[kq]/.test(m.flags)) return 'Rey a salvo y torre en juego.'
  const before = hanging(new Chess(fen), me), now = hanging(c, me); if (before.length > now.length && V[before[0].type] >= 3 && !now.some(p => V[p.type] >= 3)) return `Pones a salvo ${UN[before[0].type]}.`
  if (m.piece === 'r' && !all(c).some(p => p.type === 'p' && p.square[0] === m.to[0])) return 'La torre domina una columna abierta.'
  if (n <= 12 && 'nb'.includes(m.piece) && m.from[1] === (me === 'w' ? '1' : '8')) return 'Desarrollas una pieza.'
  if (n <= 6 && m.piece === 'p' && 'de'.includes(m.to[0]) && '45'.includes(m.to[1])) return 'Ganas espacio en el centro.'
  if (m.piece === 'p') { const x = m.to.charCodeAt(0), y = +m.to[1], fwd = me === 'w' ? 1 : -1; if ((me === 'w' ? y >= 5 : y <= 4) && !all(c, opp(me)).some(p => p.type === 'p' && Math.abs(p.square.charCodeAt(0) - x) <= 1 && (p.square[1] - y) * fwd > 0)) return 'Avanza tu peón pasado.' }
  return 'Buena jugada.'
}
