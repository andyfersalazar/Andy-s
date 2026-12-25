// Genera ejercicios de táctica originales: partidas motor contra motor con errores humanos,
// y se queda con las posiciones donde UNA sola jugada gana, comprobada en cada paso.
// uso: SF=/ruta/stockfish.js node mina.mjs <semilla> <minutos> <aperturas.tsv> >> salida.ndjson
import { readFileSync } from 'node:fs'
import { Chess } from '../../public/ajedrez/js/vendor/chess.js'
import { Uci, win } from './uci.mjs'
let seed = +process.argv[2] || 1
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647
for (let i = 0; i < 20; i++) rnd()
const end = Date.now() + (+process.argv[3] || 5) * 6e4
const books = readFileSync(process.argv[4], 'utf8').split('\n').slice(1).map(l => l.split('\t')[2]).filter(p => p && p.split(' ').length > 5)
const sf = new Uci(process.env.SF)
const uci = m => ({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] })
const V = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
const mat = (c, w) => c.board().flat().reduce((s, p) => s + (p ? (p.color === w ? 1 : -1) * V[p.type] : 0), 0)
const unique = L => { const [a, b] = L; if (!b) return true; if (a.mate > 0 && a.mate <= 5 && !(b.mate > 0)) return true; if (a.mate > 0 && b.mate > 0) return a.mate === 1 && b.mate > 3; return win(a.val) - win(b.val) > 0.5 }

function themes(fen, sol) {
  const c = new Chess(fen), me = c.turn(), t = new Set(), op = me === 'w' ? 'b' : 'w'
  const start = mat(c, me); let low = 0
  sol.forEach((m, i) => {
    const mine = i % 2 === 0, before = new Chess(c.fen()), mv = c.move(uci(m))
    if (!mine) { low = Math.min(low, mat(c, me) - start); return }
    if (mv.promotion) t.add('promocion')
    const slide = sq => c.attackers(sq, me).filter(a => a !== mv.to)
    const k = c.board().flat().find(p => p && p.type === 'k' && p.color === op).square
    if (c.inCheck()) { const ch = c.attackers(k, me); if (ch.length > 1) t.add('doble'); if (ch.some(a => a !== mv.to)) t.add('descubierta') }
    const targets = c.board().flat().filter(p => p && p.color === op && c.attackers(p.square, me).includes(mv.to) &&
      (p.type === 'k' || V[p.type] > V[mv.piece] || (V[p.type] >= 3 && !c.attackers(p.square, op).length)))
    if (targets.length > 1 && i < sol.length - 1) t.add('horquilla')
    // clavadas y enfiladas: dos piezas rivales alineadas con la que acaba de mover
    if ('brq'.includes(c.get(mv.to).type)) for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
      const diag = dx && dy, ty = c.get(mv.to).type; if ((ty === 'b' && !diag) || (ty === 'r' && diag)) continue
      const hit = []; let x = mv.to.charCodeAt(0) - 97, y = +mv.to[1] - 1
      while (hit.length < 2) { x += dx; y += dy; if (x < 0 || y < 0 || x > 7 || y > 7) break; const p = c.get(String.fromCharCode(97 + x) + (y + 1)); if (p) { if (p.color === me) break; hit.push(p) } }
      if (hit.length === 2 && i < sol.length - 1) { const v = p => p.type === 'k' ? 99 : V[p.type]; if (v(hit[0]) > v(hit[1]) && V[hit[1].type] >= 3) t.add('enfilada'); else if (v(hit[1]) > v(hit[0]) && V[hit[0].type] >= 3 && V[hit[1].type] !== 3) t.add('clavada') }
    }
    if (i === 0 && mv.captured && !before.attackers(mv.to, op).length && sol.length < 4) t.add('colgada')
    if (c.isCheckmate()) { t.add('mate'); t.add('mate' + (i / 2 + 1)); const r = me === 'w' ? '8' : '1'; if (k[1] === r && 'rq'.includes(c.get(mv.to).type) && mv.to[1] === r) t.add('pasillo'); if (mv.piece === 'n' && !c.moves().length && c.attackers(k, me).length === 1) t.add('ahogado') }
  })
  if (low <= -3 || (low <= -2 && c.isCheckmate())) t.add('sacrificio')
  if (new Chess(fen).board().flat().filter(p => p && !'pk'.includes(p.type)).length <= 4) t.add('final')
  return [...t]
}
async function tryPuzzle(fen) {
  let r = await sf.go(fen, { depth: 16, multipv: 2 })
  if (!r.lines[0] || r.lines[0].val < 200 || !unique(r.lines)) return null
  const c = new Chess(fen), sol = [], first = r
  // a qué profundidad ve el motor la jugada: buena medida de dificultad
  let seen = 1; for (const d of [1, 2, 3, 5, 7, 9]) { const q = await sf.go(fen, { depth: d }); seen = d; if (q.best === r.best) break; seen = 12 }
  while (sol.length < 11) {
    if (!r.lines[0] || r.lines[0].val < 200 || !unique(r.lines)) break
    sol.push(r.best); c.move(uci(r.best)); if (c.isGameOver()) break
    const d = await sf.go(c.fen(), { depth: 14 }); if (!d.best || d.best === '(none)') break
    sol.push(d.best); c.move(uci(d.best)); if (c.isGameOver()) break
    r = await sf.go(c.fen(), { depth: 15, multipv: 2 })
  }
  if (sol.length % 2 === 0) sol.pop()
  const e = new Chess(fen), me = e.turn(), m0 = mat(e, me); let quiet = 0
  sol.forEach((m, i) => { const mv = e.move(uci(m)); if (i % 2 === 0 && !mv.captured && !e.inCheck()) quiet++ })
  const mate = e.isCheckmate(), n = (sol.length + 1) / 2
  if (first.lines[0].mate > 0 && first.lines[0].mate <= 5 && !mate) return null
  // Golpe de una jugada: se etiqueta mirando cómo seguiría, pero solo se pide la jugada clave
  const one = !mate && n === 1, ext = one ? first.lines[0].pv.slice(0, 5) : sol, t = themes(fen, ext).filter(x => !one || !/mate|pasillo|ahogado/.test(x))
  if (one && !t.length) return null
  const x = new Chess(fen); ext.forEach(m => x.move(uci(m)))
  if (!mate && mat(x, me) - m0 < 1.5 && !t.includes('promocion')) return null
  const pcs = new Chess(fen).moves().length
  const R = Math.round((mate && n === 1 ? 480 : 620) + (n - 1) * 260 + seen * 48 + quiet * 150 + (t.includes('sacrificio') ? 180 : 0) + pcs * 4 - (t.includes('colgada') ? 150 : 0) + rnd() * 60)
  return { f: fen, s: sol.join(' '), r: Math.min(2700, R), t }
}
const got = new Set()
while (Date.now() < end) {
  const c = new Chess(); c.loadPgn(books[Math.floor(rnd() * books.length)])
  const temp = 25 + rnd() * 60, eye = 2 + Math.floor(rnd() * 3) // motor miope: ve capturas, no combinaciones
    let prev = 0, took = 0
  while (!c.isGameOver() && c.history().length < 130 && Date.now() < end) {
    const r = await sf.go(c.fen(), { depth: 9, multipv: 2 }), L = r.lines; if (!L.length) break
    const mateIn = L[0].mate > 0 && L[0].mate <= 4 && !(L[1]?.mate > 0)
    const b = uci(L[0].pv[0]), loose = c.get(b.to) && !c.attackers(b.to, c.turn() === 'w' ? 'b' : 'w').length // captura gratis: ya hay de sobra
    if (((mateIn && (L[0].mate > 1 || rnd() < .12)) || (L[0].val >= 200 && -prev < 130 && unique(L) && (!loose || rnd() < .06))) && c.moves().length > 4) {
      const p = await tryPuzzle(c.fen())
      if (p && !got.has(p.f) && took++ < 3) { got.add(p.f); console.log(JSON.stringify(p)) }
    }
    if (Math.abs(L[0].val) > 1200 && Math.abs(L[0].val) < 9900 && c.history().length > 90) break
    const M = (await sf.go(c.fen(), { depth: eye, multipv: 3 })).lines, w = M.map(l => Math.exp((l.val - M[0].val) / temp)); let x = rnd() * w.reduce((a, b) => a + b), i = 0
    while ((x -= w[i]) > 0 && i < w.length - 1) i++
    let mv = M[i].pv[0], v = M[i].val
    if (rnd() < 0.01) { const all = c.moves({ verbose: true }).filter(m => !m.captured || rnd() < .5); if (all.length) { const m = all[Math.floor(rnd() * all.length)]; mv = m.from + m.to + (m.promotion || ''); v = L[0].val } }
    prev = L[0].val; c.move(uci(mv))
  }
}
sf.quit(); process.exit()
