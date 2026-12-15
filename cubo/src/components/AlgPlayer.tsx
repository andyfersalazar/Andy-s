import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Play, Pause, SkipBack, ChevronLeft, ChevronRight, Rotate3d, Copy, Check, Gauge } from 'lucide-react'
import { PuzzleView } from '../engine/view'
import { getGeo, applyAlg, solvedState, tokenize, invertToken, invertAlg, SimKind } from '../engine/puzzles'
import { maskFn } from '../lib/snapshot'
import { describeMove } from '../engine/describe'
import { MoveIcon } from './MoveIcon'
import { cam } from '../lib/cam'
import type { Alg } from '../data/types'
import { haptic } from '../lib/store'
import { spring } from './ui'

const SPEEDS = [0.5, 1, 1.6]

export function AlgPlayer({ sim, size = 3, alg, autoplay = true, tall, explain = true }: { sim: SimKind; size?: number; alg: Alg; autoplay?: boolean; tall?: boolean; explain?: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null)
  const view = useRef<PuzzleView | null>(null)
  const geo = useMemo(() => getGeo(sim, size), [sim, size])
  const toks = useMemo(() => tokenize(alg.moves), [alg.moves])
  const [idx, setIdx] = useState(0)
  const [active, setActive] = useState(-1)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [done, setDone] = useState(false)
  const [copied, setCopied] = useState(false)
  const run = useRef(0)
  const idxRef = useRef(0)
  const isLL = alg.prep === 'z2'

  const base = useMemo(() => {
    let s = solvedState(geo)
    if (alg.prep) s = applyAlg(geo, s, alg.prep)
    return s
  }, [geo, alg.prep])
  const start = useMemo(() => applyAlg(geo, base, alg.setup ?? invertAlg(alg.moves)), [geo, base, alg])

  const setI = (i: number) => { idxRef.current = i; setIdx(i) }

  const jump = useCallback((i: number) => {
    run.current++
    setPlaying(false)
    setActive(-1)
    const v = view.current
    if (!v) return
    let s = start
    for (let k = 0; k < i; k++) s = applyAlg(geo, s, toks[k])
    v.setState(s)
    setI(i)
    setDone(i === toks.length)
  }, [geo, start, toks])

  useEffect(() => {
    const v = new PuzzleView(cv.current!, geo, { ...cam(sim), ...(isLL ? { pitch: 0.78 } : {}), zoom: sim === 'nxn' && size >= 6 ? 1.02 : 1 })
    view.current = v
    v.setMask(maskFn(geo, base, alg.mask))
    v.setState(start)
    setI(0); setDone(false); setActive(-1)
    let t: number | undefined
    if (autoplay) t = window.setTimeout(() => play(), 650)
    return () => { run.current++; clearTimeout(t); v.dispose(); view.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geo, start])

  const dur = (tok: string) => (/2/.test(tok) ? 520 : 340) / speedRef.current
  const speedRef = useRef(speed)
  speedRef.current = speed

  const play = useCallback(async () => {
    const v = view.current
    if (!v) return
    const my = ++run.current
    if (idxRef.current >= toks.length) { jump(0); run.current = my; await new Promise((r) => setTimeout(r, 380)) }
    setPlaying(true)
    setDone(false)
    while (idxRef.current < toks.length && run.current === my) {
      const i = idxRef.current
      setActive(i)
      const spec = geo.parse(toks[i])
      if (!spec) break
      // pre-roll: show which layer turns and where, then turn it
      v.setHint(spec)
      await new Promise((r) => setTimeout(r, 330 / speedRef.current))
      if (run.current !== my) { v.setHint(null); return }
      v.setHint(null)
      await v.animate(spec, dur(toks[i]))
      if (run.current !== my) return
      setI(i + 1)
      await new Promise((r) => setTimeout(r, 70 / speedRef.current))
    }
    if (run.current === my) {
      setPlaying(false)
      setActive(-1)
      if (idxRef.current >= toks.length) { setDone(true); haptic('success') }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geo, toks, jump])

  // when idle, preview the next move on the cube
  useEffect(() => {
    const v = view.current
    if (!v) return
    if (playing || active >= 0 || idx >= toks.length) v.setHint(null)
    else v.setHint(geo.parse(toks[idx]))
  }, [idx, playing, active, toks, geo])

  const pause = () => { run.current++; setPlaying(false); setActive(-1) }
  const step = async (d: 1 | -1) => {
    const v = view.current
    if (!v) return
    run.current++
    setPlaying(false)
    const i = idxRef.current
    if (d === 1 && i < toks.length) {
      setActive(i)
      await v.animate(geo.parse(toks[i])!, dur(toks[i]))
      setI(i + 1); setActive(-1)
      if (i + 1 === toks.length) { setDone(true); haptic('success') }
    } else if (d === -1 && i > 0) {
      setActive(i - 1)
      setDone(false)
      await v.animate(geo.parse(invertToken(toks[i - 1]))!, dur(toks[i - 1]))
      setI(i - 1); setActive(-1)
    }
  }

  const copy = async () => {
    try { await navigator.clipboard.writeText(alg.moves); setCopied(true); haptic('success'); setTimeout(() => setCopied(false), 1400) } catch { /* noop */ }
  }

  return (
    <div className="flex flex-col">
      <div className={`relative mx-auto w-full ${tall ? 'h-[min(46vh,380px)]' : 'h-[min(38vh,300px)]'}`}>
        <div className="pointer-events-none absolute inset-0 rounded-[36px] bg-[radial-gradient(circle_at_50%_45%,rgba(13,19,33,0.07),transparent_62%)]" />
        <canvas ref={cv} className="relative block h-full w-full cursor-grab active:cursor-grabbing" />
        <AnimatePresence>
          {done && alg.name !== 'demo' && (
            <motion.div initial={{ opacity: 0, y: 8, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }} transition={spring} className="absolute left-1/2 top-2 -translate-x-1/2 rounded-full bg-volt px-3 py-1 text-xs font-bold text-ink-950">
              ✓ Caso resuelto
            </motion.div>
          )}
        </AnimatePresence>
        <button onClick={() => view.current?.resetCamera()} className="absolute bottom-1 right-1 grid h-9 w-9 place-items-center rounded-full bg-line/[0.06] text-fog-300" aria-label="Recentrar vista">
          <Rotate3d size={17} />
        </button>
        <div className="pointer-events-none absolute bottom-2 left-2 text-[11px] text-fog-500">Arrastra para girar la vista</div>
      </div>

      <div className="mt-3 flex flex-wrap justify-center gap-1.5 px-1">
        {toks.map((t, i) => (
          <motion.button
            key={i}
            onClick={() => { haptic('tap'); jump(i) }}
            animate={{ scale: active === i ? 1.12 : 1 }}
            transition={spring}
            className={`alg-font min-w-[34px] rounded-lg px-2 py-1 text-[15px] font-bold transition-colors ${active === i ? 'bg-volt text-ink-950' : i < idx ? 'bg-line/[0.08] text-fog-200' : 'bg-line/[0.03] text-fog-400'}`}
          >
            {t}
          </motion.button>
        ))}
      </div>

      {explain && (() => {
        const e = active >= 0 ? active : idx < toks.length ? idx : -1
        return (
          <div className="mx-1 mt-3 min-h-[58px] rounded-2xl bg-line/[0.04] px-3.5 py-2.5 text-[13.5px] leading-snug text-fog-300" aria-live="polite">
            {e >= 0 ? (
              <>
                <div className="flex items-start gap-3">
                  {sim === 'nxn' && <MoveIcon tok={toks[e]} size={46} />}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-fog-500">{active >= 0 ? 'Ahora' : idx === 0 ? 'Primer movimiento' : 'Siguiente'}</span>
                      <span className="alg-font rounded-md bg-volt px-1.5 py-0.5 text-[13px] font-bold text-white">{toks[e]}</span>
                    </div>
                    <p className="mt-1">{describeMove(sim, size, toks[e])}</p>
                  </div>
                </div>
              </>
            ) : (
              <span className="text-volt">Listo. Pulsa reproducir para verlo otra vez, o toca cualquier movimiento para saltar a él.</span>
            )}
          </div>
        )
      })()}

      <div className="mt-4 flex items-center justify-center gap-3">
        <CtrlBtn label="Reiniciar" onClick={() => jump(0)}><SkipBack size={18} /></CtrlBtn>
        <CtrlBtn label="Anterior" onClick={() => step(-1)}><ChevronLeft size={22} /></CtrlBtn>
        <motion.button whileTap={{ scale: 0.9 }} transition={spring} onClick={() => { haptic('tap'); playing ? pause() : play() }} className="grid h-16 w-16 place-items-center rounded-full bg-fog-50 text-ink-950 shadow-[0_10px_30px_-8px_rgba(13,19,33,0.4)]" aria-label={playing ? 'Pausa' : 'Reproducir'}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={playing ? 'p' : 'r'} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} transition={{ duration: 0.12 }}>
              {playing ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="translate-x-[2px]" />}
            </motion.span>
          </AnimatePresence>
        </motion.button>
        <CtrlBtn label="Siguiente" onClick={() => step(1)}><ChevronRight size={22} /></CtrlBtn>
        <CtrlBtn label="Velocidad" onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])}>
          <span className="flex items-center gap-0.5 text-[12px] font-bold"><Gauge size={14} />{speed}×</span>
        </CtrlBtn>
      </div>
      <div className="mt-3 flex justify-center">
        <button onClick={copy} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium text-fog-400 active:text-fog-50">
          {copied ? <Check size={14} className="text-volt" /> : <Copy size={14} />} {copied ? 'Copiado' : 'Copiar algoritmo'}
        </button>
      </div>
    </div>
  )
}

function CtrlBtn({ children, onClick, label }: { children: React.ReactNode; onClick: () => void; label: string }) {
  return (
    <motion.button whileTap={{ scale: 0.88 }} transition={spring} onClick={() => { haptic('tap'); onClick() }} aria-label={label} className="grid h-12 w-12 place-items-center rounded-full bg-line/[0.06] text-fog-100">
      {children}
    </motion.button>
  )
}
