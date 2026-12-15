import { motion } from 'framer-motion'
import { ChevronRight, Plus, Minus, Check, Layers, Timer } from 'lucide-react'
import { getPuzzle, findMethod } from '../data/catalog'
import { nav } from '../lib/nav'
import { useStore, isLearned } from '../lib/store'
import { Header, LevelPill, Tap, stagger, onTint } from '../components/ui'

export function MethodScreen({ id, methodId }: { id: string; methodId: string }) {
  const p = getPuzzle(id)
  const m = findMethod(p, methodId)
  const state = useStore((s) => s)
  return (
    <div className="pb-tabbar relative">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[320px]" style={{ background: `radial-gradient(100% 70% at 20% 0%, ${p.tint}2A, transparent 70%)` }} />
      <Header title={m.name} subtitle={p.name} />
      <motion.div variants={stagger.container} initial="hidden" animate="show" className="relative px-5">
        <motion.div variants={stagger.item}><LevelPill level={m.level} /></motion.div>
        <motion.h1 variants={stagger.item} className="mt-3 font-display text-[32px] font-semibold leading-[1.05] tracking-tight">{m.name}</motion.h1>
        {m.aka && <motion.div variants={stagger.item} className="mt-1 text-[13px] text-fog-500">También conocido como {m.aka}</motion.div>}
        <motion.p variants={stagger.item} className="mt-3 text-[15px] leading-relaxed text-fog-300">{m.description}</motion.p>
        <motion.div variants={stagger.item} className="mt-4 grid grid-cols-2 gap-2">
          <div className="card px-4 py-3"><div className="label !text-[10px] flex items-center gap-1"><Layers size={11} /> Algoritmos</div><div className="mt-1 font-display text-[15px] font-semibold">{m.algs}</div></div>
          <div className="card px-4 py-3"><div className="label !text-[10px] flex items-center gap-1"><Timer size={11} /> Tiempos típicos</div><div className="mt-1 font-display text-[15px] font-semibold">{m.typical}</div></div>
        </motion.div>
        <motion.div variants={stagger.item} className="mt-3 grid grid-cols-1 gap-2">
          <div className="card p-4">
            <div className="label !text-emerald-400">A favor</div>
            {m.pros.map((x) => <div key={x} className="mt-2 flex gap-2 text-[14px] text-fog-200"><Plus size={16} className="mt-0.5 shrink-0 text-emerald-400" />{x}</div>)}
          </div>
          <div className="card p-4">
            <div className="label !text-rose-400">En contra</div>
            {m.cons.map((x) => <div key={x} className="mt-2 flex gap-2 text-[14px] text-fog-200"><Minus size={16} className="mt-0.5 shrink-0 text-rose-400" />{x}</div>)}
          </div>
        </motion.div>
        <motion.h2 variants={stagger.item} className="mt-8 font-display text-[19px] font-semibold">Pasos</motion.h2>
        <motion.div variants={stagger.item} className="mt-3 space-y-2">
          {m.steps.map((s, i) => {
            const ok = isLearned(state, id, s.id)
            return (
              <Tap key={s.id} onClick={() => nav.push({ name: 'step', id, method: m.id, step: s.id })} className="card flex w-full items-center gap-3.5 p-4">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl font-display text-[14px] font-bold" style={ok ? { background: p.tint, color: onTint(p.tint) } : { background: 'rgba(13,19,33,0.06)' }}>
                  {ok ? <Check size={16} strokeWidth={3} /> : i + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{s.title}</div>
                  <div className="mt-0.5 line-clamp-1 text-[13px] text-fog-400">{s.summary}</div>
                </div>
                {s.algs?.length ? <span className="rounded-full bg-line/[0.06] px-2 py-0.5 text-[11px] font-bold text-fog-300">{s.algs.length}</span> : null}
                <ChevronRight size={18} className="shrink-0 text-fog-500" />
              </Tap>
            )
          })}
        </motion.div>
      </motion.div>
    </div>
  )
}
