import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { PuzzleView, ViewOptions } from '../engine/view'
import { getGeo, SimKind, applyAlg, solvedState, tokenize } from '../engine/puzzles'
import { cam } from '../lib/cam'

export interface CubeHandle { view: PuzzleView | null }

export const CubeCanvas = forwardRef<CubeHandle, { sim: SimKind; size?: number; alg?: string; className?: string; opts?: ViewOptions; demo?: boolean }>(function CubeCanvas({ sim, size = 3, alg, className = '', opts, demo }, ref) {
  const cv = useRef<HTMLCanvasElement>(null)
  const view = useRef<PuzzleView | null>(null)
  useImperativeHandle(ref, () => ({ get view() { return view.current } }), [])

  useEffect(() => {
    const geo = getGeo(sim, size)
    const v = new PuzzleView(cv.current!, geo, { ...cam(sim), ...opts })
    view.current = v
    let stop = false
    if (alg) v.setState(applyAlg(geo, solvedState(geo), alg))
    if (demo) {
      // ambient demo: endlessly scramble-and-solve with a few moves
      const pool = sim === 'nxn' ? ['R', 'U', "R'", "U'", 'F', "L'", 'D', 'B'] : sim === 'pyraminx' ? ['R', 'U', 'L', 'B', "R'", "U'"] : sim === 'skewb' ? ['R', 'U', 'L', 'B', "R'", "L'"] : ['R', 'U', 'F', "R'", "U'", 'L']
      const run = async () => {
        await new Promise((r) => setTimeout(r, 600))
        while (!stop) {
          const seq = Array.from({ length: 6 }, () => pool[Math.floor(Math.random() * pool.length)])
          for (const m of seq) { if (stop) return; await v.animate(geo.parse(m)!, 340); await new Promise((r) => setTimeout(r, 60)) }
          await new Promise((r) => setTimeout(r, 700))
          for (const m of tokenize(seq.join(' ')).reverse()) {
            if (stop) return
            const inv = m.endsWith("'") ? m.slice(0, -1) : m + "'"
            await v.animate(geo.parse(inv)!, 240)
          }
          await new Promise((r) => setTimeout(r, 1600))
        }
      }
      run()
    }
    return () => { stop = true; v.dispose(); view.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sim, size, demo])

  useEffect(() => {
    const v = view.current
    if (!v || demo) return
    const geo = getGeo(sim, size)
    try { v.setState(alg ? applyAlg(geo, solvedState(geo), alg) : solvedState(geo)) } catch { /* invalid */ }
  }, [alg, sim, size, demo])

  return <canvas ref={cv} className={`block h-full w-full ${className}`} />
})
