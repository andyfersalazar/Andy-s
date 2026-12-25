// Cómo decide un rival. No tira dados: mira el tablero como una persona de su nivel.
// Cada jugada vale una mezcla de lo que se ve a simple vista (material, piezas atacadas, costumbres) y de lo que
// dice el motor. Cuanto más nivel, más pesa el motor. Los errores salen de lo que se pasa por alto, no del azar.
import { Chess } from './vendor/chess.js'
const VAL = { p: 100, n: 310, b: 320, r: 500, q: 930, k: 20000 }, other = k => k === 'w' ? 'b' : 'w'
const uci = m => m.from + m.to + (m.promotion || ''), F = s => s.charCodeAt(0) - 97, R = s => +s[1] - 1, far = (a, b) => Math.max(Math.abs(F(a) - F(b)), Math.abs(R(a) - R(b)))
const mid = s => 3.5 - Math.max(Math.abs(F(s) - 3.5), Math.abs(R(s) - 3.5))

// elo: cuánto entiende (k), hasta dónde calcula, cuánto duda y cuánto se le escapa de lo que está a la vista
const TAB = [[300, .04, 3, 68, .62], [600, .14, 4, 58, .4], [850, .26, 4, 54, .25], [1100, .39, 5, 47, .15], [1350, .5, 6, 41, .1], [1600, .62, 7, 34, .06], [1850, .74, 8, 27, .032], [2100, .86, 10, 18, .012], [2450, .96, 12, 9, 0], [2800, 1, 14, 4, 0]]
export function level(elo) {
  const e = Math.max(300, Math.min(2800, elo)), i = Math.max(1, TAB.findIndex(x => x[0] >= e)), [a, b] = [TAB[i - 1], TAB[i]], t = (e - a[0]) / (b[0] - a[0]), [, k, depth, temp, miss] = a.map((x, j) => x + (b[j] - x) * t)
  return { k, depth: Math.round(depth), temp, miss, wide: e < 1700 ? 60 : e < 2200 ? 14 : 6 }
}
// Cambio en una casilla: lo que gana quien captura si los dos siguen capturando mientras les conviene
function swap(c, sq, by, v = VAL[c.get(sq).type]) {
  const side = k => c.attackers(sq, k).map(s => VAL[c.get(s).type]).sort((a, b) => a - b), A = side(by); if (!A.length) return 0; const B = side(other(by))
  const run = (i, j, t, on) => { const L = on ? A : B, n = on ? i : j; if (n >= L.length) return 0; if (L[n] === VAL.k && (on ? j < B.length : i < A.length)) return 0; return Math.max(0, t - run(on ? i + 1 : i, on ? j : j + 1, L[n], !on)) }
  return run(0, 0, v, true)
}
// Estilo de cada rival, en centipeones. Solo inclina la balanza entre jugadas que a él le parecen buenas.
const near = (a, b) => 7 - far(a, b)
export const STYLES = {
  jaques: m => (/[+#]/.test(m.san) ? 60 : 0) + (m.captured ? 10 : 0),
  caballos: m => m.piece === 'n' ? 32 : 0,
  desarrollo: (m, k, n) => n < 24 && 'nb'.includes(m.piece) && m.from[1] === (m.color === 'w' ? '1' : '8') ? 30 : /[kq]/.test(m.flags) ? 50 : 0,
  ataque: (m, k, n) => (/[+#]/.test(m.san) ? 25 : 0) + ('nbq'.includes(m.piece) && k ? Math.max(0, near(m.to, k) - near(m.from, k)) * 7 : 0) + (m.piece === 'p' && 'fgh'.includes(m.to[0]) && n > 16 ? 14 : 0),
  solido: (m, k, n) => (/[kq]/.test(m.flags) ? 50 : 0) + (m.captured ? -15 : 0) + (m.piece === 'p' && n > 12 && Math.abs(m.to[1] - m.from[1]) === 1 ? 8 : 0),
  cambios: m => m.captured && m.captured !== 'p' ? 34 : 0,
  posicional: m => (m.piece === 'r' ? 12 : 0) + (m.piece !== 'p' && 'cdef'.includes(m.to[0]) && '3456'.includes(m.to[1]) ? 10 : 0),
}
// Costumbres que tiene cualquiera que haya jugado unas cuantas partidas
function habit(c, m, n, last, back, end, o = {}) {
  let s = 0; const w = m.color === 'w', home = w ? '1' : '8', piece = m.piece, cap = !!m.captured, check = /\+/.test(m.san)
  if (cap) s += 14; if (check) s += 12; if (last && last.captured && last.to === m.to) s += 70 // recapturar es casi un reflejo
  if (back && back.to === m.from && !cap) s -= m.to === back.from ? 90 : n < 24 ? 32 : 12
  if (/[kq]/.test(m.flags)) return s + 85
  const adv = (R(m.to) - R(m.from)) * (w ? 1 : -1); if (adv < 0 && !cap && !check && !end && 'nbqr'.includes(piece) && !o.hit) s -= m.to[1] === home ? 52 : 24 // nadie retrocede sin que lo molesten
  if (n < 24) {
    if (piece === 'p') s += { d: 26, e: 30, c: 6, f: -26, g: -14, b: -16, a: -30, h: -26 }[m.from[0]] * (cap ? 0 : 1) + (n < 4 && 'de'.includes(m.from[0]) && far(m.from, m.to) === 2 ? 34 : 0)
    if (piece === 'n') s += m.from[1] === home ? ('cf'.includes(m.to[0]) ? 40 : 'ah'.includes(m.to[0]) ? -34 : 14) : 0
    if (piece === 'b') s += m.from[1] === home ? 26 : m.to[1] === home ? -30 : 0
    if (piece === 'q' && !cap) s -= n < 12 ? 34 : 8
    if (piece === 'r' && !cap) s -= 26
  } else if (piece === 'p' && !end && !cap) s += 'ah'.includes(m.from[0]) ? -4 : 0
  if (piece === 'k') s += end ? (mid(m.to) - mid(m.from)) * 10 : -46
  else if (piece !== 'p' && piece !== 'r') s += (mid(m.to) - mid(m.from)) * 6
  if (end && piece === 'p') s += 8 + (w ? R(m.to) : 7 - R(m.to)) * 3
  return s
}
// lines: jugadas valoradas por el motor, desde las blancas. o: { style, blind, last, back, rnd, breathe }
export async function decide(fen, lines, elo, o = {}) {
  const c = new Chess(fen), me = c.turn(), him = other(me), g = me === 'w' ? 1 : -1, rnd = o.rnd || Math.random, P = level(elo), n = (c.moveNumber() - 1) * 2 + (me === 'b' ? 1 : 0), clamp = v => Math.max(-1200, Math.min(1200, v))
  const force = c.board().flat().reduce((a, p) => (p && 'nbrq'.includes(p.type) && (a[p.color] += VAL[p.type]), a), { w: 0, b: 0 }), end = force.w + force.b < 2700, king = c.findPiece({ type: 'k', color: him })[0], bare = force[him] < 200 && force[me] >= 500
  const k = bare ? Math.max(P.k, elo < 500 ? .45 : .7) : P.k, M = new Map(c.moves({ verbose: true }).map(m => [uci(m), m])), top = clamp(lines[0].val * g)
  // ¿Se le pasa esta captura? Cerca y evidente, casi nunca; de lejos, en diagonal o de caballo, más a menudo.
  const eye = new Map(), sees = (from, to, type, v, fresh) => { const id = from + to; if (!eye.has(id)) { let q = P.miss * (fresh ? .1 : 1) * (v >= 900 ? .13 : v >= 500 ? .5 : 1) * (type === 'p' || far(from, to) < 2 ? .4 : far(from, to) > 3 ? 1.7 : 1) * (type === 'n' ? 1.3 : type === 'b' ? 1.25 : 1); if (o.blind === type || (o.blind === 'lejos' && far(from, to) > 3)) q *= 2.1; eye.set(id, rnd() >= q) } return eye.get(id) }
  const mates = rnd() < Math.min(1, .72 + elo / 3500), danger = rnd() < Math.min(1, .4 + elo / 2200) - (o.blind === 'rey' ? .25 : 0), T = []; let i = 0
  for (const l of lines) {
    const m = M.get(l.pv[0]); if (!m) continue; if (o.breathe && ++i % 6 === 0) await o.breathe()
    let see = 0; if (m.captured) { const v = VAL[m.captured]; if (sees(m.from, m.to, m.piece, v, o.last?.to === m.to)) see += v } if (m.promotion) see += VAL[m.promotion] - 100
    const hit = c.attackers(m.from, him).length > 0; c.move(m); let worst = 0, rest = 0
    if (P.k < .97 && !c.isGameOver()) for (const row of c.board()) for (const p of row) if (p && p.color === me && p.type !== 'k') { const A = c.attackers(p.square, him); if (!A.length) continue; const v = swap(c, p.square, him); if (v < 60) continue; const moved = p.square === m.to, a = A.map(s => [s, c.get(s).type]).sort((x, y) => VAL[x[1]] - VAL[y[1]])[0]; if (!sees(a[0], p.square, a[1], VAL[p.type], moved)) continue; if (v > worst) { rest += worst; worst = v } else rest += v }
    const stale = c.isStalemate(), won = c.isCheckmate(); c.undo(); see -= worst + rest * .2
    const val = clamp(l.val * g), lost = l.mate != null && l.mate * g < 0 && Math.abs(l.mate) <= 1
    T.push({ u: l.pv[0], m, hit, val, see, won, bad: (lost && danger ? 900 : 0) + (stale && top > 200 ? 500 : 0) })
  }
  if (!T.length) return lines[0].pv[0]; const w = T.find(x => x.won); if (w && mates) return w.u
  const best = Math.max(...T.map(x => x.see)), taste = STYLES[o.style], loose = Math.abs(top) > 700 ? 1.3 : 1
  for (const x of T) { x.t = k * (x.val - top) + (1 - k) * Math.max(-900, x.see - best) + (1.08 - k) * (n < 16 ? 1.7 : 1) * habit(c, x.m, n, o.last, o.back, end, { hit: x.hit }) - x.bad }
  const hi = Math.max(...T.map(x => x.t)); if (taste) for (const x of T) if (x.t > hi - 70 && x.see > best - 90) x.t += taste(x.m, king, n) * (1.25 - k)
  const mx = Math.max(...T.map(x => x.t)), W = T.map(x => mx - x.t > P.temp * 4 ? 0 : Math.exp((x.t - mx) / (P.temp * loose * .62))); let r = rnd() * W.reduce((a, b) => a + b), j = 0; while ((r -= W[j]) > 0 && j < W.length - 1) j++; return T[j].u
}
// Cuánto piensa: responde rápido a lo forzado y se detiene cuando hay mucho que mirar
export const pause = (legal, recapture, ply, check) => ply < 8 ? 350 + Math.random() * 350 : legal < 3 || recapture ? 420 + Math.random() * 300 : (check ? 700 : 800) + Math.random() ** 2 * 1700
