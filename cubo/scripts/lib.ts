import { getGeo, applyAlg, solvedState } from '../src/engine/puzzles'
const L = 'WRGYOB'
const FACES = ['U','R','F','D','L','B']
export function st(n: number, alg: string, from?: Int32Array) { const g = getGeo('nxn', n); return applyAlg(g, from ?? solvedState(g), alg) }
export function face(n: number, s: Int32Array, f: string) {
  const g = getGeo('nxn', n); const fi = FACES.indexOf(f); const out: string[] = []
  for (let r = 0; r < n; r++) { let row = ''; for (let c = 0; c < n; c++) row += L[g.color[s[fi*n*n + r*n + c]]]; out.push(row) }
  return out
}
export function show(n: number, s: Int32Array, faces = FACES) {
  const blocks = faces.map((f) => face(n, s, f))
  const lines: string[] = [faces.map((f) => f.padEnd(n + 2)).join('')]
  for (let r = 0; r < n; r++) lines.push(blocks.map((b) => b[r].padEnd(n + 2)).join(''))
  return lines.join('\n')
}
export function changed(n: number, a: Int32Array, b: Int32Array) {
  const g = getGeo('nxn', n); const res: string[] = []
  a.forEach((v, i) => { if (g.color[v] !== g.color[b[i]]) { const fi = Math.floor(i / (n*n)); const k = i % (n*n); res.push(`${FACES[fi]}${Math.floor(k/n)}${k%n}`) } })
  return res
}
