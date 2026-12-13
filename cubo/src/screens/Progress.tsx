import { motion } from 'framer-motion'
import { Flame, Trophy, BookCheck, Timer as TimerIcon, ArrowRight } from 'lucide-react'
import { useStore, isLearned } from '../lib/store'
import { PUZZLES, getPuzzle, findGoal } from '../data/catalog'
import { nav } from '../lib/nav'
import { PuzzleArt } from '../components/PuzzleArt'
import { Tap, stagger, Sparkline, Ring } from '../components/ui'
import { best, avgOf, meanOf, value, formatMetric } from '../lib/stats'
import { fmtTime, fmtTarget } from '../lib/format'

export function Progress() {
  const state = useStore((s) => s)
  const totalSolves = Object.values(state.solves).reduce((a, b) => a + b.length, 0)
  const totalLearned = Object.keys(state.learned).length
  const active = PUZZLES.filter((p) => (state.solves[p.id]?.length ?? 0) > 0 || p.methods.some((m) => m.steps.some((s) => isLearned(state, p.id, s.id))))
  const plan = state.plan
  const pp = plan ? getPuzzle(plan.puzzleId) : null
  const goal = pp && plan ? findGoal(pp, plan.goalId) : null
  const metric = pp && goal ? formatMetric(state.solves[pp.id] || [], goal.format) : null
  const pct = goal?.target && metric && isFinite(metric) ? Math.min(1, (goal.target * 1000) / metric) : 0
  const routeDone = pp && goal ? goal.learn.filter((sid) => isLearned(state, pp.id, sid)).length / Math.max(1, goal.learn.length) : 0

  return (
    <motion.div variants={stagger.container} initial="hidden" animate="show" className="pt-safe pb-tabbar">
      <motion.div variants={stagger.item} className="px-5 pt-2">
        <div className="text-[13px] font-medium text-fog-400">Tu evolución</div>
        <h1 className="font-display text-[28px] font-semibold tracking-tight">Progreso</h1>
      </motion.div>

      <motion.div variants={stagger.item} className="mx-4 mt-4 grid grid-cols-3 gap-2">
        <Big icon={<Flame size={16} />} color="#FF8B1F" label="Racha" value={`${state.streak.count} d`} />
        <Big icon={<TimerIcon size={16} />} color="#2F9BFF" label="Resoluciones" value={String(totalSolves)} />
        <Big icon={<BookCheck size={16} />} color="#D4FF3A" label="Pasos" value={String(totalLearned)} />
      </motion.div>

      {pp && goal && (
        <motion.div variants={stagger.item} className="mx-4 mt-3">
          <Tap onClick={() => nav.push({ name: 'goal', id: pp.id, goal: goal.id })} className="card-hi flex w-full items-center gap-4 p-4">
            <Ring value={goal.target ? pct : routeDone} size={72} stroke={7} color={pp.tint}>
              <Trophy size={20} style={{ color: pp.tint }} />
            </Ring>
            <div className="min-w-0 flex-1">
              <div className="label" style={{ color: pp.tint }}>Meta activa · {pp.short}</div>
              <div className="mt-1 font-display text-[19px] font-semibold">{goal.title}</div>
              <div className="tnum mt-0.5 text-[13px] text-fog-400">
                {goal.target ? <>Tu {goal.format}: <b className="text-fog-100">{metric === null ? '—' : fmtTime(metric)}</b> · objetivo {fmtTarget(goal.target)}</> : 'Completa la ruta de pasos'}
              </div>
            </div>
            <ArrowRight size={18} className="text-fog-500" />
          </Tap>
        </motion.div>
      )}

      <motion.h2 variants={stagger.item} className="mt-7 px-5 font-display text-[19px] font-semibold">Por puzzle</motion.h2>
      {active.length === 0 && (
        <motion.div variants={stagger.item} className="card mx-4 mt-3 p-6 text-center">
          <div className="text-[15px] font-semibold">Aún no hay datos</div>
          <p className="mt-1 text-[13.5px] text-fog-400">Marca pasos como dominados o cronometra resoluciones y aquí verás tu evolución.</p>
          <Tap onClick={() => nav.openTab('timer')} className="btn-primary mt-4 !py-3">Ir al cronómetro</Tap>
        </motion.div>
      )}
      <div className="mt-3 space-y-3 px-4">
        {active.map((p) => {
          const sv = state.solves[p.id] || []
          const steps = p.methods.flatMap((m) => m.steps)
          const learned = steps.filter((s) => isLearned(state, p.id, s.id)).length
          const isBig = p.events[0]?.format === 'Mo3'
          return (
            <motion.div variants={stagger.item} key={p.id}>
              <Tap onClick={() => nav.push({ name: 'puzzle', id: p.id })} className="card block w-full overflow-hidden p-4">
                <div className="flex items-center gap-3">
                  <PuzzleArt p={p} size={46} />
                  <div className="flex-1">
                    <div className="font-semibold">{p.name}</div>
                    <div className="text-[12px] text-fog-500">{sv.length} resoluciones · {learned}/{steps.length} pasos</div>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <Mini label="Mejor" v={fmtTime(best(sv))} accent />
                  <Mini label={isBig ? 'Mo3' : 'Ao5'} v={fmtTime(isBig ? meanOf(sv, 3) : avgOf(sv, 5))} />
                  <Mini label="Ao12" v={fmtTime(avgOf(sv, 12))} />
                </div>
                {sv.length > 1 && <div className="mt-3"><Sparkline values={sv.slice(-40).map(value)} color={p.tint} h={46} /></div>}
              </Tap>
            </motion.div>
          )
        })}
      </div>
    </motion.div>
  )
}

function Big({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) {
  return (
    <div className="card px-3.5 py-3">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold" style={{ color }}>{icon}{label}</div>
      <div className="tnum mt-1.5 font-display text-[22px] font-semibold">{value}</div>
    </div>
  )
}
function Mini({ label, v, accent }: { label: string; v: string; accent?: boolean }) {
  return (
    <div className="rounded-2xl bg-white/[0.04] py-2">
      <div className="label !text-[9.5px]">{label}</div>
      <div className={`tnum mt-0.5 text-[14px] font-semibold ${accent ? 'text-volt' : ''}`}>{v}</div>
    </div>
  )
}
