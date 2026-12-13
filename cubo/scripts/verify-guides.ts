import { PUZZLES } from '../src/data/catalog'
import { getGeo, applyAlg, solvedState, invertAlg } from '../src/engine/puzzles'
import { st, face } from './lib'
let n = 0, bad = 0
for (const p of PUZZLES) for (const m of p.methods) for (const s of m.steps) {
  const algs = [...(s.algs ?? []), ...(s.parts ?? []).flatMap((x) => (x.demo ? [x.demo] : []))]
  if (s.goalView?.alg && p.sim) { try { applyAlg(getGeo(p.sim.kind, p.sim.size), solvedState(getGeo(p.sim.kind, p.sim.size)), s.goalView.alg) } catch (e: any) { bad++; console.log('✗ goal', p.id, s.id, e.message) } }
  for (const a of algs) {
    n++
    if (!p.sim) continue
    const g = getGeo(p.sim.kind, p.sim.size)
    try {
      let x = solvedState(g); if (a.prep) x = applyAlg(g, x, a.prep)
      x = applyAlg(g, x, a.setup ?? invertAlg(a.moves)); applyAlg(g, x, a.moves)
    } catch (e: any) { bad++; console.log('✗', p.id, s.id, a.name, e.message) }
  }
}
console.log('demos/algs checked', n, 'errors', bad)
// daisy cases: white edges status
const z = st(3, 'z2')
const wEdges = (s: Int32Array) => { const U = face(3, s, 'U'), F = face(3, s, 'F'), R = face(3, s, 'R'); return `UF:${U[2][1]}${F[0][1]} UR:${U[1][2]}${R[0][1]} FR:${F[1][2]}${R[1][0]}` }
console.log('medio start', wEdges(st(3, 'R', z)), '→ end', wEdges(st(3, 'R R', z)))
console.log('voltear start', wEdges(st(3, "R F'", z)), '→ end', wEdges(st(3, "R F' F R", z)))
