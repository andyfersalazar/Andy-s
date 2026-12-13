import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { RefreshCw, Eye, EyeOff, Trash2, Trophy, ChevronDown, Hourglass, Check } from 'lucide-react'
import { useStore, actions, haptic } from '../lib/store'
import { PUZZLES, getPuzzle } from '../data/catalog'
import { scramble as genScramble } from '../lib/scramble'
import { avgOf, meanOf, best, value, Solve } from '../lib/stats'
import { fmtTime } from '../lib/format'
import { cam } from '../lib/cam'
import { CubeCanvas } from '../components/CubeCanvas'
import { PuzzleArt } from '../components/PuzzleArt'
import { Sheet, Tap, Sparkline, spring } from '../components/ui'

type Phase = 'idle' | 'inspect' | 'holding' | 'ready' | 'running' | 'done'
const HOLD = 300
const timerPuzzles = PUZZLES.filter((p) => p.family === 'wca' || p.family === 'wca-next')

export function TimerScreen() {
  const pid = useStore((s) => s.timerPuzzle)
  const settings = useStore((s) => s.settings)
  const solves = useStore((s) => s.solves[pid]) || []
  const p = getPuzzle(pid)
  const [scr, setScr] = useState(() => genScramble(pid))
  const [phase, setPhase] = useState<Phase>('idle')
  const [last, setLast] = useState<Solve | null>(null)
  const [pb, setPb] = useState(false)
  const [preview, setPreview] = useState(true)
  const [picker, setPicker] = useState(false)
  const [insp, setInsp] = useState(15)
  const disp = useRef<HTMLDivElement>(null)
  const t0 = useRef(0)
  const inspStart = useRef(0)
  const holdT = useRef<number>()
  const raf = useRef(0)
  const phaseRef = useRef<Phase>('idle')
  const tappedAt = useRef(0)
  phaseRef.current = phase

  useEffect(() => { setScr(genScramble(pid)); setLast(null); setPhase('idle') }, [pid])

  const inspPenalty = useRef<0 | 2 | -1>(0)

  // inspection countdown
  useEffect(() => {
    if (phase !== 'inspect' && phase !== 'holding' && phase !== 'ready') return
    if (!inspStart.current) return
    const id = window.setInterval(() => {
      const el = (performance.now() - inspStart.current) / 1000
      setInsp(15 - Math.floor(el))
      if (el > 8 && el < 8.1) haptic('warn')
    }, 100)
    return () => clearInterval(id)
  }, [phase])

  const startRun = useCallback(() => {
    if (inspStart.current) {
      const el = (performance.now() - inspStart.current) / 1000
      inspPenalty.current = el > 17 ? -1 : el > 15 ? 2 : 0
    } else inspPenalty.current = 0
    inspStart.current = 0
    t0.current = performance.now()
    setPhase('running')
    const loop = () => {
      if (disp.current) disp.current.textContent = fmtTime(performance.now() - t0.current)
      raf.current = requestAnimationFrame(loop)
    }
    raf.current = requestAnimationFrame(loop)
  }, [])

  const stopRun = useCallback(() => {
    cancelAnimationFrame(raf.current)
    const t = Math.round(performance.now() - t0.current)
    const s: Solve = { id: Math.random().toString(36).slice(2, 9), t, p: inspPenalty.current, s: scr, d: Date.now() }
    const prev = best(solves)
    actions.addSolve(pid, s)
    const isPb = s.p !== -1 && (prev === null || value(s) < prev) && solves.length > 0
    setPb(isPb)
    haptic(isPb ? 'success' : 'tap')
    setLast(s)
    setPhase('done')
    setScr(genScramble(pid))
  }, [pid, scr, solves])

  const down = useCallback(() => {
    const ph = phaseRef.current
    if (ph === 'running') { stopRun(); return }
    if (ph === 'idle' || ph === 'done' || ph === 'inspect') {
      tappedAt.current = performance.now()
      if (ph !== 'inspect' && settings.inspection) return // decide on release
      setPhase('holding')
      clearTimeout(holdT.current)
      holdT.current = window.setTimeout(() => { setPhase('ready'); haptic('tap') }, HOLD)
    }
  }, [settings.inspection, stopRun])

  const up = useCallback(() => {
    const ph = phaseRef.current
    clearTimeout(holdT.current)
    if (ph === 'ready') { startRun(); return }
    if (ph === 'holding') { setPhase(inspStart.current ? 'inspect' : 'idle'); return }
    if ((ph === 'idle' || ph === 'done') && settings.inspection && performance.now() - tappedAt.current < 600) {
      inspStart.current = performance.now()
      setInsp(15)
      setPhase('inspect')
      haptic('tap')
    }
  }, [settings.inspection, startRun])

  // keyboard: space
  useEffect(() => {
    const kd = (e: KeyboardEvent) => { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); down() } else if (phaseRef.current === 'running') stopRun() }
    const ku = (e: KeyboardEvent) => { if (e.code === 'Space') { e.preventDefault(); up() } }
    window.addEventListener('keydown', kd)
    window.addEventListener('keyup', ku)
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) }
  }, [down, up, stopRun])
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const focus = phase === 'running' || ((phase === 'holding' || phase === 'ready') && settings.hideWhileTiming)
  useEffect(() => { document.body.dataset.focus = focus ? '1' : ''; return () => { document.body.dataset.focus = '' } }, [focus])
  const latest = solves[solves.length - 1]
  const stats = useMemo(() => ({
    ao5: avgOf(solves, 5), ao12: avgOf(solves, 12), mo3: meanOf(solves, 3), best: best(solves), mean: solves.length ? meanOf(solves, solves.length) : null,
  }), [solves])
  const color = phase === 'ready' ? '#D4FF3A' : phase === 'holding' ? '#FF5A5A' : phase === 'inspect' ? (insp <= 3 ? '#FF5A5A' : insp <= 7 ? '#FFC531' : '#F5F6F8') : '#F5F6F8'
  const shown = phase === 'done' && last ? fmtTime(last.t, latest?.id === last.id ? latest.p : last.p) : phase === 'inspect' || ((phase === 'holding' || phase === 'ready') && inspStart.current) ? (insp > 0 ? String(insp) : insp > -2 ? '+2' : 'DNF') : phase === 'running' ? '' : latest ? fmtTime(latest.t, latest.p) : '0.00'

  return (
    <div className="pt-safe pb-tabbar relative min-h-full select-none">
      {/* top bar */}
      <motion.div animate={{ opacity: focus ? 0 : 1, y: focus ? -12 : 0 }} transition={{ duration: 0.2 }} className="flex items-center justify-between px-4 pt-1">
        <Tap onClick={() => setPicker(true)} className="flex items-center gap-2 rounded-2xl bg-white/[0.06] py-1.5 pl-1.5 pr-3">
          <span className="grid h-9 w-9 place-items-center overflow-hidden rounded-xl bg-black/30"><PuzzleArt p={p} size={34} /></span>
          <span className="font-display text-[16px] font-semibold">{p.short}</span>
          <ChevronDown size={16} className="text-fog-400" />
        </Tap>
        <div className="flex items-center gap-2">
          <Tap onClick={() => actions.setSetting('inspection', !settings.inspection)} className={`chip ${settings.inspection ? '!border-volt/40 !text-volt' : ''}`} label="Inspección">
            <Hourglass size={14} /> 15 s {settings.inspection ? 'on' : 'off'}
          </Tap>
        </div>
      </motion.div>

      {/* scramble */}
      <motion.div animate={{ opacity: focus ? 0 : 1 }} transition={{ duration: 0.2 }} className="card mx-4 mt-3 p-4">
        <div className="flex items-center justify-between">
          <span className="label">Mezcla</span>
          <div className="flex gap-1">
            {p.sim && <button onClick={() => setPreview((v) => !v)} className="grid h-8 w-8 place-items-center rounded-full text-fog-400 active:bg-white/10" aria-label="Vista previa">{preview ? <Eye size={16} /> : <EyeOff size={16} />}</button>}
            <motion.button whileTap={{ rotate: 180 }} transition={spring} onClick={() => { haptic('tap'); setScr(genScramble(pid)) }} className="grid h-8 w-8 place-items-center rounded-full text-fog-400 active:bg-white/10" aria-label="Nueva mezcla"><RefreshCw size={16} /></motion.button>
          </div>
        </div>
        <AnimatePresence mode="wait">
          <motion.p key={scr} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className={`alg-font mt-2 whitespace-pre-line leading-relaxed text-fog-100 ${scr.length > 260 ? 'text-[11.5px]' : scr.length > 120 ? 'text-[13px]' : 'text-[16px]'}`}>{scr}</motion.p>
        </AnimatePresence>
        {p.sim && preview && (
          <div className="mt-2 h-[132px]">
            <CubeCanvas sim={p.sim.kind} size={p.sim.size} alg={scr} opts={{ zoom: 0.95, ...cam(p.sim.kind) }} />
          </div>
        )}
      </motion.div>

      {/* timer pad */}
      <div
        onPointerDown={(e) => { e.preventDefault(); down() }}
        onPointerUp={(e) => { e.preventDefault(); up() }}
        onPointerCancel={() => up()}
        className={`${focus ? 'fixed inset-0 z-[60] bg-ink-950' : 'relative mx-4 mt-3 h-[220px] rounded-[32px]'} grid touch-none place-items-center`}
        style={{ WebkitUserSelect: 'none' }}
      >
        {!focus && <div className="pointer-events-none absolute inset-0 rounded-[32px] border border-white/[0.06] bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.05),transparent_70%)]" />}
        <div className="pointer-events-none flex flex-col items-center">
          <motion.div
            animate={{ scale: phase === 'ready' ? 1.04 : phase === 'holding' ? 0.97 : 1, color }}
            transition={spring}
            className={`tnum font-display font-semibold leading-none tracking-tight ${focus ? 'text-[min(22vw,140px)]' : 'text-[72px]'}`}
          >
            {phase === 'running' ? <span ref={disp}>0.00</span> : <span>{shown}</span>}
          </motion.div>
          <AnimatePresence mode="wait">
            <motion.div key={phase + (pb ? 'pb' : '')} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 h-6 text-[13px] font-medium text-fog-400">
              {phase === 'idle' && (settings.inspection ? 'Toca para inspeccionar · mantén para empezar' : 'Mantén presionado y suelta para empezar')}
              {phase === 'inspect' && 'Inspección · mantén presionado para preparar'}
              {phase === 'holding' && 'Sigue presionando…'}
              {phase === 'ready' && '¡Suelta para empezar!'}
              {phase === 'running' && 'Toca para detener'}
              {phase === 'done' && (pb ? <span className="inline-flex items-center gap-1.5 font-bold text-volt"><Trophy size={15} /> ¡Nuevo récord personal!</span> : 'Toca para la siguiente')}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* result actions */}
      <AnimatePresence>
        {phase === 'done' && latest && !focus && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} transition={spring} className="mx-4 mt-3 flex justify-center gap-2">
            {([[0, 'OK'], [2, '+2'], [-1, 'DNF']] as const).map(([pen, l]) => (
              <Tap key={l} onClick={() => actions.updateSolve(pid, latest.id, pen)} className={`chip !px-4 !py-2 ${latest.p === pen ? 'chip-on' : ''}`}>{pen === 0 && latest.p === 0 && <Check size={14} />}{l}</Tap>
            ))}
            <Tap onClick={() => { actions.deleteSolve(pid, latest.id); setPhase('idle') }} className="chip !px-3 !py-2 !text-rose-300" label="Borrar"><Trash2 size={15} /></Tap>
          </motion.div>
        )}
      </AnimatePresence>

      {/* stats */}
      <motion.div animate={{ opacity: focus ? 0 : 1 }} className="mx-4 mt-4 grid grid-cols-4 gap-2">
        {[
          ['Ao5', stats.ao5], ['Ao12', stats.ao12], ['Mo3', stats.mo3], ['Mejor', stats.best],
        ].map(([l, v]) => (
          <div key={l as string} className="card px-3 py-2.5 text-center">
            <div className="label !text-[9.5px]">{l}</div>
            <div className={`tnum mt-0.5 font-display text-[15px] font-semibold ${l === 'Mejor' ? 'text-volt' : ''}`}>{v === null ? '—' : fmtTime(v as number)}</div>
          </div>
        ))}
      </motion.div>

      {solves.length > 1 && !focus && (
        <div className="card mx-4 mt-3 p-4">
          <div className="flex items-center justify-between"><span className="label">Últimas {Math.min(50, solves.length)}</span><span className="text-[12px] text-fog-500">{solves.length} en total</span></div>
          <div className="mt-2"><Sparkline values={solves.slice(-50).map(value)} color={p.tint} /></div>
        </div>
      )}

      {solves.length > 0 && !focus && (
        <div className="mx-4 mt-3">
          <div className="flex items-center justify-between px-1"><span className="label">Sesión</span>
            <button onClick={() => { if (confirm('¿Borrar todas las resoluciones de ' + p.short + '?')) actions.clearSession(pid) }} className="text-[12px] font-semibold text-fog-500">Limpiar</button>
          </div>
          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {solves.slice(-24).reverse().map((s, i) => (
              <motion.div key={s.id} initial={i === 0 ? { scale: 0.7, opacity: 0 } : false} animate={{ scale: 1, opacity: 1 }} transition={spring} className={`tnum rounded-xl bg-white/[0.04] py-2 text-center text-[13px] font-semibold ${value(s) === stats.best ? 'text-volt' : s.p === -1 ? 'text-rose-300' : 'text-fog-200'}`}>
                {fmtTime(s.t, s.p)}
              </motion.div>
            ))}
          </div>
        </div>
      )}

      <Sheet open={picker} onClose={() => setPicker(false)}>
        <div className="px-5 pb-2 pt-1 font-display text-[20px] font-semibold">Elige el puzzle</div>
        <div className="scroll-y grid grid-cols-3 gap-2 px-4 pb-safe pb-6">
          {timerPuzzles.map((x) => (
            <Tap key={x.id} onClick={() => { actions.setTimerPuzzle(x.id); setPicker(false) }} className={`card flex flex-col items-center p-3 ${x.id === pid ? '!border-volt/50 !bg-volt/[0.06]' : ''}`}>
              <PuzzleArt p={x} size={56} />
              <span className="mt-1 text-[13px] font-semibold">{x.short}</span>
              <span className="text-[10.5px] text-fog-500">{x.events[0]?.format.split(' ')[0]}</span>
            </Tap>
          ))}
        </div>
      </Sheet>
    </div>
  )
}
