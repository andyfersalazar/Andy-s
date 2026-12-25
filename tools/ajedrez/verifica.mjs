// Comprueba que todo el contenido es legal y correcto según Stockfish. uso: SF=... node verifica.mjs
import { readFileSync, existsSync } from 'node:fs'
import { Chess } from '../../public/ajedrez/js/vendor/chess.js'
import { UNITS } from '../../public/ajedrez/js/data-lecciones.js'
import { OPENINGS, ENDGAMES, MASTERS, NAMES } from '../../public/ajedrez/js/data-juego.js'
import { Uci } from './uci.mjs'
const sf = new Uci(process.env.SF); let bad = 0; const err = (...a) => { bad++; console.log('✗', ...a) }
const uci = m => ({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] })
const PART = process.argv[2] // 1..3 lecciones, 4 el resto; sin argumento, todo
for (const [ui, u] of UNITS.entries()) if (!PART || PART == ui % 3 + 1) for (const l of u.L) for (const [i, s] of l.steps.entries()) {
  const id = `${u.id}/${l.id}#${i + 1}`
  if (s.theme && !s.fen) continue
  try {
    if (s.stars) { // ¿se pueden recoger? búsqueda en anchura por estrella
      const c = new Chess(s.fen, { skipValidation: true }); if (!c.moves().length) err(id, 'sin jugadas'); continue }
    const c = new Chess(s.fen, { skipValidation: s.q != null }); if (s.q) { if (!(s.a < s.q.length)) err(id, 'respuesta'); if (!s.do && !s.s) continue }
    if (s.free) { for (const m of s.do) c.move(uci(m)), c.undo(); continue }
    const opts = s.do ? s.do.map(m => [m]) : s.s ? [s.s.split(' ')] : []
    const r = s.play || opts.length ? await sf.go(s.fen, { depth: 18, multipv: 3 }) : null
    if (s.play && !(r.lines[0].mate > 0 || r.lines[0].val > 400)) err(id, 'no se gana', r.lines[0].val)
    for (const line of opts) {
      const t = new Chess(s.fen)
      for (const [k, m] of line.entries()) {
        if (k % 2 === 0) { const b = await sf.go(t.fen(), { depth: 16 }); t.move(uci(m)); const a = t.isGameOver() ? { lines: [{ val: t.isCheckmate() ? -10000 : 0 }] } : await sf.go(t.fen(), { depth: 16 }); const loss = Math.min(1500, b.lines[0].val) - Math.min(1500, -a.lines[0].val); if (loss > 60) err(id, m, 'pierde', loss, 'mejor', b.best, b.lines[0].val, '→', -a.lines[0].val) }
        else t.move(uci(m))
      }
    }
  } catch (e) { err(id, e.message) }
}
if (!PART || PART == 4) {
for (const o of OPENINGS) { const c = new Chess(); try { o.m.split(' ').forEach(m => { const x = c.move(m); if (x.san !== m) throw Error(m + '≠' + x.san) }) } catch (e) { err(o.id, e.message); continue }
  const n = o.m.split(' ').length; for (const k in o.n) if (k % 2 !== (o.side === 'w' ? 0 : 1) || k >= n) err(o.id, 'nota', k); for (let k = o.side === 'w' ? 0 : 1; k < n; k += 2) if (!o.n[k]) err(o.id, 'falta nota', k)
  const r = await sf.go(c.fen(), { depth: 16 }), v = r.lines[0].val * (c.turn() === 'w' ? 1 : -1); if (Math.abs(v) > 110) err(o.id, 'eval', v) }
for (const [m, n] of NAMES) { const c = new Chess(); try { m.split(' ').forEach(x => c.move(x)) } catch (e) { err(n, e.message) } }
for (const e of ENDGAMES) { const r = await sf.go(e.fen, { depth: 20 }); const v = r.lines[0].val; if (e.goal === 'win' ? v < 150 : Math.abs(v) > 60) err(e.id, v); else console.log('  final', e.id, v) }
for (const g of MASTERS) { const c = new Chess(); try { g.pgn.split(' ').forEach(m => { const x = c.move(m); if (x.san !== m) throw Error(m + '≠' + x.san) }); if (g.pgn.endsWith('#') && !c.isCheckmate()) err(g.id, 'no es mate'); if ((g.from % 2 === 0) !== (g.side === 'w')) err(g.id, 'from') } catch (e) { err(g.id, e.message) } }
const P = new URL('../../public/ajedrez/data/ejercicios.json', import.meta.url)
if (existsSync(P)) { const z = JSON.parse(readFileSync(P, 'utf8')); let n = 0; for (const p of z) { try { const c = new Chess(p.f); p.s.split(' ').forEach(m => c.move(uci(m))); if (p.t.includes('mate') && !c.isCheckmate()) err('ejercicio', p.f); n++ } catch (e) { err('ejercicio', p.f, e.message) } } console.log('  ejercicios', n)
  for (const u of UNITS) for (const l of u.L) for (const s of l.steps) if (s.theme && z.filter(p => p.t.includes(s.theme)).length < s.n) err(l.id, 'faltan ejercicios de', s.theme) }
}
console.log(bad ? bad + ' fallos' : 'todo correcto'); sf.quit(); process.exit(bad ? 1 : 0)
