// Pasa el entrenador por cientos de posiciones: que no falle, que no se contradiga y que hable bien. uso: SF=stockfish.js node prueba-coach.mjs <segundos>
import { readFileSync } from 'node:fs'
import { Chess } from '../../public/ajedrez/js/vendor/chess.js'
import { idea, purpose, threat, ask, plan, facts, flip, debrief, say1, trap, spoken, inWords, upper } from '../../public/ajedrez/js/coach.js'
import { whyBad, LABEL } from '../../public/ajedrez/js/ideas.js'
import { Uci } from './uci.mjs'
const nm = inWords, ES = { N: 'C', B: 'A', R: 'T', Q: 'D', K: 'R' }, es = s => s.replace(/[NBRQK]/g, x => ES[x]), Z = JSON.parse(readFileSync(new URL('../../public/ajedrez/data/ejercicios.json', import.meta.url))), sf = new Uci(process.env.SF), end = Date.now() + 1000 * process.argv[2]
let n = 0, bad = 0, thr = 0, empty = 0, traps = 0, soft = 0; const say = new Map(), chk = (t, w) => { if (t == null) return; const k = t.replace(/\b[a-h][1-8]\b/g, 'xx'); if (/undefined|null|NaN|\ba el\b|\bde el\b|  |\.\./.test(t)) { bad++; console.log('✗', w, t) } say.set(w + ' · ' + k, [(say.get(w + ' · ' + k)?.[0] || 0) + 1, t]) }
const line = async (f, o) => { const r = await sf.go(f, o), s = f.split(' ')[1] === 'w' ? 1 : -1; return { best: r.best, lines: r.lines.map(l => ({ ...l, val: l.val * s, mate: l.mate == null ? null : l.mate * s })) } }
while (Date.now() < end) {
  const c = new Chess(Math.random() < .5 ? undefined : Z[Math.floor(Math.random() * Z.length)].f); for (let i = Math.random() * 24; i > 0 && !c.isGameOver(); i--) { const M = c.moves(); if (Math.random() < .35) c.move(M[Math.floor(Math.random() * M.length)]); else { const b = (await sf.go(c.fen(), { depth: 5 })).best; c.move({ from: b.slice(0, 2), to: b.slice(2, 4), promotion: b[4] }) } }
  if (c.isGameOver()) continue; n++; const f = c.fen(), me = c.turn(), r = await line(f, { depth: 10, multipv: 3 }), h = c.history({ verbose: true }).at(-1)
  try {
    chk(ask(f, r.best), 'pregunta'); chk(plan(c, me, r.lines.map(l => l.pv[0])), 'plan'); for (const x of facts(c, me)) chk(x[0] + ': ' + x[1], 'dato'); const p = purpose(f, r.lines[0].pv, es); p ? chk(p, 'idea') : empty++; if (h) chk(idea(h.before, h.from + h.to + (h.promotion || ''), 'el'), 'rival')
    const best = r.lines.map(l => l.pv[0]); chk(say1(f, r.best), 'titular'); const all = await line(f, { depth: 8, multipv: 60 }), tp = trap(f, all.lines, (m, l) => l.pv.length && whyBad(f, m, l, r.best, es), best.slice(0, 1)); if (tp) { traps++; chk(tp.w.txt, 'evitar'); const lo = new Chess(tp.m.after), q = (await line(lo.fen(), { depth: 12 })).lines[0], s = me === 'w' ? 1 : -1; if ((r.lines[0].val - q.val) * s < 100) soft++; chk(spoken(es(tp.m.san)), 'voz') }
    const g = flip(f); if (g) { const t = threat(f, (await line(g, { depth: 9 })).lines[0], r.lines[0].val, es); if (t) { thr++; chk(t.txt, 'amenaza') } }
    const M = c.moves({ verbose: true }), m = M[Math.floor(Math.random() * M.length)]; for (const y of M) idea(f, y.from + y.to + (y.promotion || '')); const d = new Chess(m.after); if (!d.isGameOver()) { const a = (await line(m.after, { depth: 9 })).lines[0], w = whyBad(f, m, a, r.best, es); chk(w.txt, 'error'); chk(upper(whyBad(f, m, a, r.best, nm).txt), 'palabras'); chk(debrief([{ n: 3, san: m.san, drop: 20, theme: w.theme, txt: w.txt }], es, LABEL).key, 'resumen') }
  } catch (e) { bad++; console.log('✗', f, e.stack.split('\n').slice(0, 3).join(' ')) }
}
console.log(`${n} posiciones, ${bad} fallos, ${thr} amenazas, ${empty} jugadas sin idea concreta; ${traps} advertencias, ${soft} que a más profundidad pierden menos de un peón (la app las vuelve a comprobar y descarta)`); if (process.argv[3]) for (const [k, [q, t]] of [...say].sort((a, b) => b[1][0] - a[1][0]).filter(([k]) => !/dato|resumen/.test(k)).slice(0, 70)) console.log(q, k.split(' · ')[0], '|', t)
sf.quit(); process.exit(bad ? 1 : 0)
