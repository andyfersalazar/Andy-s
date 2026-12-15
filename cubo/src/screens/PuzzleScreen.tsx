import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowRight, Hand, Target, Trophy, Layers, Check, Info, BookOpen, Timer } from 'lucide-react'
import { getPuzzle, FAMILY_LABEL } from '../data/catalog'
import { nav } from '../lib/nav'
import { useStore, isLearned } from '../lib/store'
import { Header, Segmented, LevelPill, Tap, stagger, Difficulty , deep } from '../components/ui'
import { CubeCanvas } from '../components/CubeCanvas'
import { PuzzleArt } from '../components/PuzzleArt'
import { fmtTarget } from '../lib/format'
import { cam } from '../lib/cam'

export function PuzzleScreen({ id }: { id: string }) {
  const p = getPuzzle(id)
  const [tab, setTab] = useState<'goals' | 'methods' | 'info'>('goals')
  const state = useStore((s) => s)
  const plan = state.plan

  return (
    <div className="pb-tabbar relative">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px]" style={{ background: `radial-gradient(90% 60% at 50% 18%, ${p.tint}38, transparent 70%)` }} />
      <Header title={p.name} subtitle={FAMILY_LABEL[p.family]} />
      <div className="relative -mt-4 h-[300px]">
        {p.sim ? (
          <CubeCanvas sim={p.sim.kind} size={p.sim.size} opts={{ autoRotate: true, ...cam(p.sim.kind), zoom: 0.9 }} />
        ) : (
          <motion.div initial={{ scale: 0.8, opacity: 0, rotate: -8 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 160, damping: 16 }} className="grid h-full place-items-center">
            <PuzzleArt p={p} size={220} />
          </motion.div>
        )}
        {p.sim && <div className="pointer-events-none absolute bottom-1 w-full text-center text-[11px] text-fog-500">Arrastra para girarlo</div>}
      </div>

      <motion.div variants={stagger.container} initial="hidden" animate="show" className="relative px-5">
        <motion.div variants={stagger.item} className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-line/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider">{FAMILY_LABEL[p.family]}</span>
          {p.badge && <span className="rounded-full bg-orange-500/15 px-2.5 py-1 text-[11px] font-bold text-orange-300">{p.badge}</span>}
          <span className="ml-auto"><Difficulty n={p.difficulty} color={p.tint} /></span>
        </motion.div>
        <motion.h1 variants={stagger.item} className="mt-3 font-display text-[34px] font-semibold leading-none tracking-tight">{p.name}</motion.h1>
        <motion.p variants={stagger.item} className="mt-2 text-[15px] leading-relaxed text-fog-300">{p.blurb}</motion.p>

        <motion.div variants={stagger.item} className="mt-5 grid grid-cols-2 gap-2">
          {p.facts.map((f) => (
            <div key={f.label} className="card px-4 py-3">
              <div className="label !text-[10px]">{f.label}</div>
              <div className="mt-1 font-display text-[16px] font-semibold leading-tight">{f.value}</div>
            </div>
          ))}
        </motion.div>

        <motion.div variants={stagger.item} className="sticky top-[calc(env(safe-area-inset-top)+60px)] z-20 mt-6">
          <div className="glass rounded-2xl">
            <Segmented id={`pz-${id}`} value={tab} onChange={setTab} options={[{ value: 'goals', label: 'Metas' }, { value: 'methods', label: 'Métodos' }, { value: 'info', label: 'Info' }]} />
          </div>
        </motion.div>

        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }} className="mt-4 space-y-3">
            {tab === 'goals' && (
              <>
                <p className="px-1 text-[13px] text-fog-400">Elige qué quieres lograr. Te armamos la ruta con el método recomendado.</p>
                {p.goals.map((g) => {
                  const m = p.methods.find((x) => x.id === g.methodId)!
                  const learned = g.learn.filter((sid) => isLearned(state, p.id, sid)).length
                  const active = plan?.puzzleId === p.id && plan.goalId === g.id
                  const Icon = g.kind === 'first' ? Target : g.kind === 'time' ? Trophy : Hand
                  return (
                    <Tap key={g.id} onClick={() => nav.push({ name: 'goal', id: p.id, goal: g.id })} className={`card flex w-full items-center gap-3.5 p-4 ${active ? '!border-volt/50 !bg-volt/[0.06]' : ''}`}>
                      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl" style={{ background: p.tint + '22', color: deep(p.tint) }}>
                        {g.kind === 'time' && g.target ? <span className="tnum font-display text-[13px] font-bold">{fmtTarget(g.target)}</span> : <Icon size={21} />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-semibold">{g.title}</span>
                          {active && <span className="rounded-full bg-volt px-1.5 py-0.5 text-[9px] font-black uppercase text-ink-950">Tu meta</span>}
                        </div>
                        <div className="mt-0.5 truncate text-[12.5px] text-fog-400">{m.name} · {g.format}</div>
                        <div className="mt-2 h-1 overflow-hidden rounded-full bg-line/[0.07]">
                          <motion.div initial={{ width: 0 }} animate={{ width: `${(learned / Math.max(1, g.learn.length)) * 100}%` }} className="h-full rounded-full" style={{ background: p.tint }} />
                        </div>
                      </div>
                      <ArrowRight size={18} className="shrink-0 text-fog-500" />
                    </Tap>
                  )
                })}
              </>
            )}
            {tab === 'methods' && p.methods.map((m) => (
              <Tap key={m.id} onClick={() => nav.push({ name: 'method', id: p.id, method: m.id })} className="card block w-full p-4">
                <div className="flex items-center justify-between gap-2">
                  <LevelPill level={m.level} />
                  <span className="text-[12px] text-fog-500">{m.steps.length} pasos</span>
                </div>
                <div className="mt-3 font-display text-[19px] font-semibold leading-tight">{m.name}</div>
                {m.aka && <div className="text-[12px] text-fog-500">También: {m.aka}</div>}
                <p className="mt-1.5 text-[13.5px] leading-snug text-fog-300">{m.tagline}</p>
                <div className="mt-3 flex gap-2 text-[12px]">
                  <span className="inline-flex items-center gap-1 rounded-full bg-line/[0.05] px-2.5 py-1 text-fog-300"><Layers size={13} /> {m.algs}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-line/[0.05] px-2.5 py-1 text-fog-300"><Timer size={13} /> {m.typical}</span>
                </div>
              </Tap>
            ))}
            {tab === 'info' && (
              <div className="space-y-3">
                <div className="card p-4">
                  <div className="label flex items-center gap-1.5"><Info size={13} /> Sobre el puzzle</div>
                  {p.about.map((a, i) => <p key={i} className="mt-2.5 text-[14.5px] leading-relaxed text-fog-200">{a}</p>)}
                </div>
                <div className="card divide-y divide-line/[0.06]">
                  <Row k="Piezas" v={p.pieces} />
                  <Row k="Combinaciones" v={p.states} />
                  {p.events.map((e) => <Row key={e.name} k={e.name} v={e.format} />)}
                </div>
                <Tap onClick={() => nav.push({ name: 'notation', focus: p.sim?.kind ?? p.id })} className="card flex w-full items-center gap-3 p-4">
                  <BookOpen size={20} className="text-volt" />
                  <span className="flex-1 font-semibold">Ver notación</span>
                  <ArrowRight size={18} className="text-fog-500" />
                </Tap>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
        {tab !== 'info' && plan?.puzzleId === p.id && (
          <div className="mt-4 flex items-center gap-2 px-1 text-[12.5px] text-fog-500"><Check size={14} className="text-volt" /> Este es tu puzzle activo</div>
        )}
      </motion.div>
    </div>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-3">
      <span className="text-[13px] text-fog-400">{k}</span>
      <span className="text-right text-[13.5px] font-medium">{v}</span>
    </div>
  )
}
