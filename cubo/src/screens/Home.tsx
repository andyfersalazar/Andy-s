import { motion } from 'framer-motion'
import { ArrowRight, Flame, BookOpen, Sparkles, Settings2, Timer, Check } from 'lucide-react'
import { useStore, isLearned } from '../lib/store'
import { nav } from '../lib/nav'
import { PUZZLES, getPuzzle, goalSteps } from '../data/catalog'
import { PuzzleArt } from '../components/PuzzleArt'
import { CubeCanvas } from '../components/CubeCanvas'
import { Tap, Ring, LevelPill, stagger, Stat , deep } from '../components/ui'
import { formatMetric, best } from '../lib/stats'
import { fmtTime, fmtTarget } from '../lib/format'

function greeting() {
  const h = new Date().getHours()
  return h < 6 ? 'Buenas noches' : h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'
}

export function Home() {
  const plan = useStore((s) => s.plan)
  const state = useStore((s) => s)
  const p = getPuzzle(plan?.puzzleId ?? '333')
  const { goal, method, steps } = goalSteps(p, plan?.goalId ?? p.goals[0].id)
  const done = steps.filter((st) => isLearned(state, p.id, st.id)).length
  const next = steps.find((st) => !isLearned(state, p.id, st.id))
  const solves = state.solves[p.id] || []
  const metric = formatMetric(solves, goal.format)
  const featured = ['666', '333', 'pyram', 'minx', 'skewb', 'fto', '444', 'sq1'].map(getPuzzle)

  return (
    <motion.div variants={stagger.container} initial="hidden" animate="show" className="pt-safe pb-tabbar relative">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px]" style={{ background: `radial-gradient(120% 70% at 70% 0%, ${p.tint}33 0%, transparent 60%)` }} />

      <motion.header variants={stagger.item} className="relative flex items-center justify-between px-5 pt-2">
        <div>
          <div className="text-[13px] font-medium text-fog-400">{greeting()}</div>
          <h1 className="font-display text-[28px] font-semibold leading-tight tracking-tight">Tu plan de hoy</h1>
        </div>
        <div className="flex items-center gap-2">
          {state.streak.count > 0 && (
            <div className="flex items-center gap-1 rounded-full bg-orange-500/15 px-2.5 py-1.5 text-[13px] font-bold text-orange-300">
              <Flame size={15} fill="currentColor" /> {state.streak.count}
            </div>
          )}
          <Tap label="Ajustes" onClick={() => nav.push({ name: 'settings' })} className="grid h-10 w-10 place-items-center rounded-full bg-line/[0.06]">
            <Settings2 size={19} />
          </Tap>
        </div>
      </motion.header>

      {/* Plan card */}
      <motion.section variants={stagger.item} className="relative mx-4 mt-5">
        <div className="card-hi relative overflow-hidden p-5">
          <div className="absolute -right-10 -top-8 h-48 w-48 opacity-90">
            {p.sim ? <CubeCanvas sim={p.sim.kind} size={p.sim.size} opts={{ interactive: false, autoRotate: true, zoom: 0.92 }} demo /> : <PuzzleArt p={p} size={180} />}
          </div>
          <div className="relative max-w-[62%]">
            <div className="label" style={{ color: deep(p.tint) }}>{p.name}</div>
            <div className="mt-1.5 font-display text-[24px] font-semibold leading-[1.1]">{goal.title}</div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <LevelPill level={goal.level} />
              <span className="text-[12px] text-fog-400">{method.name}</span>
            </div>
          </div>
          <div className="relative mt-5 flex items-center gap-4">
            <Ring value={steps.length ? done / steps.length : 0} size={58} stroke={6} color={p.tint}>
              <span className="tnum text-[13px] font-bold">{done}/{steps.length}</span>
            </Ring>
            <div className="min-w-0 flex-1">
              <div className="text-[12px] text-fog-400">{next ? 'Siguiente paso' : '¡Ruta completada!'}</div>
              <div className="truncate font-semibold">{next ? next.title : 'Ahora a bajar tiempos'}</div>
            </div>
          </div>
          <div className="relative mt-4 grid grid-cols-2 gap-2">
            <Tap onClick={() => next ? nav.push({ name: 'step', id: p.id, method: method.id, step: next.id }) : nav.push({ name: 'goal', id: p.id, goal: goal.id })} className="btn-primary !py-3 !text-[15px]">
              {next ? 'Continuar' : 'Ver ruta'} <ArrowRight size={17} />
            </Tap>
            <Tap onClick={() => nav.openTab('timer')} className="btn-ghost !py-3 !text-[15px]">
              <Timer size={17} /> Entrenar
            </Tap>
          </div>
        </div>
      </motion.section>

      {/* Stats */}
      <motion.section variants={stagger.item} className="mx-4 mt-3 grid grid-cols-3 gap-2">
        <div className="card px-4 py-3"><Stat label={goal.format === 'Mo3' ? 'Media 3' : 'Media 5'} value={metric === null ? '—' : fmtTime(metric)} accent /></div>
        <div className="card px-4 py-3"><Stat label="Mejor" value={fmtTime(best(solves))} /></div>
        <div className="card px-4 py-3"><Stat label="Meta" value={goal.target ? fmtTarget(goal.target) : '✓'} /></div>
      </motion.section>

      {/* Roadmap preview */}
      <motion.section variants={stagger.item} className="mt-7 px-5">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-[19px] font-semibold">Tu ruta</h2>
          <button onClick={() => nav.push({ name: 'goal', id: p.id, goal: goal.id })} className="text-[13px] font-semibold text-volt">Ver todo</button>
        </div>
      </motion.section>
      <motion.div variants={stagger.item} className="scroll-x mt-3 flex gap-3 px-4 pb-1">
        {steps.map((st, i) => {
          const ok = isLearned(state, p.id, st.id)
          return (
            <Tap key={st.id} onClick={() => nav.push({ name: 'step', id: p.id, method: method.id, step: st.id })} className="card w-[200px] shrink-0 snap-start p-4">
              <div className="flex items-center justify-between">
                <span className="tnum font-display text-[13px] font-bold text-fog-500">Paso {i + 1}</span>
                {ok ? <span className="grid h-6 w-6 place-items-center rounded-full bg-volt text-ink-950"><Check size={14} strokeWidth={3} /></span> : <span className="h-6 w-6 rounded-full border border-line/15" />}
              </div>
              <div className="mt-3 line-clamp-1 font-semibold">{st.title}</div>
              <div className="mt-1 line-clamp-2 text-[13px] leading-snug text-fog-400">{st.summary}</div>
            </Tap>
          )
        })}
      </motion.div>

      {/* News */}
      <motion.section variants={stagger.item} className="mx-4 mt-7">
        <Tap onClick={() => nav.push({ name: 'puzzle', id: 'fto' })} className="card relative flex w-full items-center gap-4 overflow-hidden p-4">
          <div className="absolute inset-0 bg-[linear-gradient(110deg,rgba(255,139,31,0.18),transparent_60%)]" />
          <PuzzleArt p={getPuzzle('fto')} size={64} className="relative" />
          <div className="relative min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-orange-300"><Sparkles size={13} /> Novedad WCA</div>
            <div className="mt-1 font-semibold leading-snug">FTO será oficial en 2027 y Clock se despide</div>
            <div className="mt-0.5 text-[12.5px] text-fog-400">Prepárate para el primer evento nuevo desde 2014.</div>
          </div>
        </Tap>
      </motion.section>

      {/* Explore carousel */}
      <motion.section variants={stagger.item} className="mt-7 px-5">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-[19px] font-semibold">Explora puzzles</h2>
          <button onClick={() => nav.tab('explore')} className="text-[13px] font-semibold text-volt">{PUZZLES.length} puzzles</button>
        </div>
      </motion.section>
      <motion.div variants={stagger.item} className="scroll-x mt-3 flex gap-3 px-4 pb-1">
        {featured.map((fp) => (
          <Tap key={fp.id} onClick={() => nav.push({ name: 'puzzle', id: fp.id })} className="card w-[132px] shrink-0 snap-start p-3">
            <div className="grid place-items-center rounded-2xl py-2" style={{ background: `radial-gradient(circle at 50% 40%, ${fp.tint}2A, transparent 70%)` }}>
              <PuzzleArt p={fp} size={84} />
            </div>
            <div className="mt-2 font-semibold">{fp.short}</div>
            <div className="text-[12px] text-fog-500">{fp.methods.length} métodos</div>
          </Tap>
        ))}
      </motion.div>

      <motion.section variants={stagger.item} className="mx-4 mt-7">
        <Tap onClick={() => nav.push({ name: 'notation' })} className="card flex w-full items-center gap-4 p-4">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-line/[0.06] text-volt"><BookOpen size={22} /></div>
          <div className="flex-1">
            <div className="font-semibold">Guía de notación</div>
            <div className="text-[13px] text-fog-400">R, U', Rw, 3Rw, R++, (3,0)/… todo explicado</div>
          </div>
          <ArrowRight size={18} className="text-fog-500" />
        </Tap>
      </motion.section>
    </motion.div>
  )
}
