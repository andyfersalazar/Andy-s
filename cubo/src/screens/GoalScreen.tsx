import { motion, AnimatePresence } from 'framer-motion'
import { Check, ChevronRight, Crosshair, Flag, Sparkles } from 'lucide-react'
import { getPuzzle, goalSteps } from '../data/catalog'
import { nav } from '../lib/nav'
import { useStore, isLearned, actions, haptic } from '../lib/store'
import { Header, LevelPill, Tap, stagger, Ring , deep } from '../components/ui'
import { PuzzleArt } from '../components/PuzzleArt'
import { formatMetric } from '../lib/stats'
import { fmtTime, fmtTarget } from '../lib/format'

export function GoalScreen({ id, goalId }: { id: string; goalId: string }) {
  const p = getPuzzle(id)
  const { goal, method, steps } = goalSteps(p, goalId)
  const state = useStore((s) => s)
  const active = state.plan?.puzzleId === id && state.plan.goalId === goal.id
  const done = steps.filter((s) => isLearned(state, id, s.id)).length
  const metric = formatMetric(state.solves[id] || [], goal.format)
  const reached = goal.target && metric !== null && isFinite(metric) && metric <= goal.target * 1000

  return (
    <div className="pb-tabbar relative">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[360px]" style={{ background: `radial-gradient(100% 70% at 80% 0%, ${p.tint}30, transparent 70%)` }} />
      <Header title={goal.title} subtitle={p.name} />
      <motion.div variants={stagger.container} initial="hidden" animate="show" className="relative px-5">
        <motion.div variants={stagger.item} className="flex items-start justify-between gap-3">
          <div>
            <div className="label" style={{ color: deep(p.tint) }}>{p.name} · Meta</div>
            <h1 className="mt-1.5 font-display text-[32px] font-semibold leading-[1.05] tracking-tight">{goal.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <LevelPill level={goal.level} />
              <span className="rounded-full bg-line/[0.06] px-2.5 py-1 text-[11px] font-semibold text-fog-200">Formato {goal.format}</span>
            </div>
          </div>
          <PuzzleArt p={p} size={78} />
        </motion.div>
        <motion.p variants={stagger.item} className="mt-4 text-[15px] leading-relaxed text-fog-300">{goal.summary}</motion.p>

        <motion.div variants={stagger.item} className="card mt-5 flex items-center gap-4 p-4">
          <Ring value={steps.length ? done / steps.length : 0} size={68} stroke={7} color={p.tint}>
            <span className="tnum font-display text-[15px] font-bold">{Math.round((done / Math.max(1, steps.length)) * 100)}%</span>
          </Ring>
          <div className="flex-1">
            <div className="text-[12px] text-fog-400">Método recomendado</div>
            <Tap onClick={() => nav.push({ name: 'method', id, method: method.id })} className="flex items-center gap-1 font-display text-[18px] font-semibold">
              {method.name} <ChevronRight size={17} className="text-fog-500" />
            </Tap>
            {goal.target ? (
              <div className="mt-1 flex items-center gap-1.5 text-[13px]">
                <Crosshair size={14} className="text-fog-500" />
                <span className="text-fog-400">Objetivo</span>
                <span className="tnum font-semibold">{fmtTarget(goal.target)}</span>
                <span className="text-fog-600">·</span>
                <span className="text-fog-400">tú</span>
                <span className={`tnum font-semibold ${reached ? 'text-volt' : ''}`}>{metric === null ? '—' : fmtTime(metric)}</span>
              </div>
            ) : null}
          </div>
        </motion.div>

        <AnimatePresence>
          {reached && (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="mt-3 flex items-center gap-2 rounded-2xl bg-volt/10 px-4 py-3 text-[14px] font-semibold text-volt">
              <Sparkles size={17} /> ¡Meta alcanzada! Es hora de subir de nivel.
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div variants={stagger.item} className="mt-5">
          {active ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-volt/30 bg-volt/[0.06] py-3.5 text-[14px] font-semibold text-volt"><Flag size={16} /> Es tu meta activa</div>
          ) : (
            <Tap onClick={() => { actions.setPlan(id, goal.id); haptic('success') }} className="btn-primary w-full">
              <Flag size={17} /> Fijar como mi meta
            </Tap>
          )}
        </motion.div>

        <motion.h2 variants={stagger.item} className="mt-8 font-display text-[19px] font-semibold">Ruta de aprendizaje</motion.h2>
        <motion.ol variants={stagger.item} className="relative mt-4">
          <div className="absolute bottom-4 left-[19px] top-4 w-[2px] rounded-full bg-line/[0.07]" />
          {steps.map((s, i) => {
            const ok = isLearned(state, id, s.id)
            return (
              <li key={s.id} className="relative mb-3 flex gap-3.5">
                <button
                  onClick={() => { actions.toggleLearned(id, s.id); haptic(ok ? 'tap' : 'success') }}
                  aria-label={ok ? 'Marcar como pendiente' : 'Marcar como aprendido'}
                  className={`relative z-10 mt-3 grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 transition-colors ${ok ? 'border-transparent text-ink-950' : 'border-line/15 bg-ink-950 text-fog-400'}`}
                  style={ok ? { background: p.tint } : undefined}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {ok ? (
                      <motion.span key="ok" initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 20 }}><Check size={18} strokeWidth={3} /></motion.span>
                    ) : (
                      <motion.span key="n" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="tnum font-display text-[14px] font-bold">{i + 1}</motion.span>
                    )}
                  </AnimatePresence>
                </button>
                <Tap onClick={() => nav.push({ name: 'step', id, method: method.id, step: s.id })} className="card flex min-w-0 flex-1 items-center gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <div className={`font-semibold ${ok ? 'text-fog-300' : ''}`}>{s.title}</div>
                    <div className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-fog-400">{s.summary}</div>
                    {s.algs?.length ? <div className="mt-2 text-[11.5px] font-semibold text-fog-500">{s.algs.length} algoritmo{s.algs.length > 1 ? 's' : ''} en 3D</div> : null}
                  </div>
                  <ChevronRight size={18} className="shrink-0 text-fog-500" />
                </Tap>
              </li>
            )
          })}
        </motion.ol>

        <motion.div variants={stagger.item} className="card mt-4 p-4">
          <div className="label">En qué enfocarte</div>
          <ul className="mt-3 space-y-2.5">
            {goal.focus.map((f) => (
              <li key={f} className="flex gap-2.5 text-[14.5px] leading-snug text-fog-200">
                <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: p.tint }} />{f}
              </li>
            ))}
          </ul>
        </motion.div>

        {p.goals.length > 1 && (
          <motion.div variants={stagger.item} className="mt-6">
            <div className="label mb-2 px-1">Otras metas de {p.short}</div>
            <div className="scroll-x -mx-5 flex gap-2 px-5">
              {p.goals.filter((g) => g.id !== goal.id).map((g) => (
                <Tap key={g.id} onClick={() => nav.push({ name: 'goal', id, goal: g.id })} className="chip shrink-0 !py-2">{g.title}</Tap>
              ))}
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  )
}
