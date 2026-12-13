import { useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, Lightbulb, ArrowRight, Sparkles } from 'lucide-react'
import { getPuzzle, findMethod } from '../data/catalog'
import { nav } from '../lib/nav'
import { useStore, isLearned, actions, haptic } from '../lib/store'
import { Header, Tap, stagger, spring } from '../components/ui'
import { AlgPlayer } from '../components/AlgPlayer'
import { LLDiagram, FaceDiagram } from '../components/Diagrams'
import { snapshot } from '../lib/snapshot'
import { cam } from '../lib/cam'
import { invertAlg } from '../engine/puzzles'
import type { Alg, PuzzleInfo } from '../data/types'

function Thumb({ p, alg }: { p: PuzzleInfo; alg: Alg }) {
  const url = useMemo(() => {
    if (!p.sim || (p.sim.kind === 'nxn' && alg.prep === 'z2')) return null
    try {
      return snapshot({ sim: p.sim.kind, size: p.sim.size, alg: (alg.prep ? alg.prep + ' ' : '') + (alg.setup ?? invertAlg(alg.moves)), w: 72, h: 72, mask: alg.mask, ...cam(p.sim.kind) })
    } catch { return null }
  }, [p, alg])
  if (p.sim?.kind === 'nxn' && alg.prep === 'z2') return <LLDiagram alg={alg} n={p.sim.size} size={64} />
  return url ? <img src={url} width={64} height={64} alt="" className="shrink-0" /> : <div className="h-16 w-16 shrink-0 rounded-xl bg-white/5" />
}

function Burst({ color }: { color: string }) {
  return (
    <div className="pointer-events-none absolute inset-0 grid place-items-center">
      {Array.from({ length: 14 }).map((_, i) => {
        const a = (i / 14) * Math.PI * 2
        return (
          <motion.span
            key={i}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{ x: Math.cos(a) * (70 + (i % 3) * 18), y: Math.sin(a) * (44 + (i % 3) * 12), opacity: 0, scale: 0.4 }}
            transition={{ duration: 0.75, ease: [0.2, 0.7, 0.2, 1] }}
            className="absolute h-2 w-2 rounded-[2px]"
            style={{ background: i % 3 === 0 ? '#fff' : color, rotate: i * 25 }}
          />
        )
      })}
    </div>
  )
}

export function StepScreen({ id, methodId, stepId }: { id: string; methodId: string; stepId: string }) {
  const p = getPuzzle(id)
  const m = findMethod(p, methodId)
  const idx = m.steps.findIndex((s) => s.id === stepId)
  const s = m.steps[Math.max(0, idx)]
  const next = m.steps[idx + 1]
  const learned = useStore((st) => isLearned(st, id, s.id))
  const [sel, setSel] = useState(0)
  const [burst, setBurst] = useState(0)
  const playerRef = useRef<HTMLDivElement>(null)
  const algs = s.algs ?? []
  const cur = algs[sel]

  const choose = (i: number) => {
    setSel(i)
    haptic('tap')
    playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="pb-tabbar relative">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[300px]" style={{ background: `radial-gradient(100% 70% at 50% 0%, ${p.tint}26, transparent 70%)` }} />
      <Header title={s.title} subtitle={`${p.short} · ${m.name}`} />
      <motion.div variants={stagger.container} initial="hidden" animate="show" className="relative px-5">
        <motion.div variants={stagger.item} className="flex items-center gap-2 text-[12px] font-semibold text-fog-400">
          <span className="rounded-full bg-white/[0.06] px-2.5 py-1">Paso {idx + 1} de {m.steps.length}</span>
          <span className="truncate">{m.name}</span>
        </motion.div>
        <motion.h1 variants={stagger.item} className="mt-3 font-display text-[30px] font-semibold leading-[1.08] tracking-tight">{s.title}</motion.h1>
        <motion.p variants={stagger.item} className="mt-2 text-[16px] leading-relaxed" style={{ color: p.tint }}>{s.summary}</motion.p>

        {cur && p.sim && (
          <motion.div variants={stagger.item} ref={playerRef} className="card-hi mt-5 scroll-mt-24 overflow-hidden px-3 pb-4 pt-3">
            <div className="flex items-center justify-between px-2">
              <div>
                <div className="label !text-[10px]">Algoritmo {algs.length > 1 ? `${sel + 1}/${algs.length}` : ''}</div>
                <AnimatePresence mode="wait">
                  <motion.div key={cur.name} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.15 }} className="font-display text-[17px] font-semibold">{cur.name}</motion.div>
                </AnimatePresence>
              </div>
            </div>
            <AlgPlayer key={`${cur.name}-${cur.moves}`} sim={p.sim.kind} size={p.sim.size} alg={cur} />
            {cur.note && <p className="mx-2 mt-2 rounded-2xl bg-white/[0.04] px-3.5 py-2.5 text-[13.5px] leading-snug text-fog-300">{cur.note}</p>}
          </motion.div>
        )}

        {s.diagram && <motion.div variants={stagger.item} className="mt-5"><FaceDiagram {...s.diagram} legend /></motion.div>}

        <motion.div variants={stagger.item} className="mt-6 space-y-3.5">
          {s.body.map((b, i) => (
            <p key={i} className="text-[15.5px] leading-[1.65] text-fog-200">{b}</p>
          ))}
        </motion.div>

        {s.tips?.length ? (
          <motion.div variants={stagger.item} className="mt-5 rounded-3xl border border-amber-300/15 bg-amber-300/[0.06] p-4">
            <div className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-amber-200"><Lightbulb size={14} /> Consejos</div>
            {s.tips.map((t) => <p key={t} className="mt-2 text-[14.5px] leading-snug text-amber-50/90">{t}</p>)}
          </motion.div>
        ) : null}

        {algs.length > 1 && (
          <motion.div variants={stagger.item} className="mt-7">
            <div className="flex items-end justify-between">
              <h2 className="font-display text-[19px] font-semibold">Algoritmos</h2>
              <span className="text-[12px] text-fog-500">Toca para verlo en 3D</span>
            </div>
            <div className="mt-3 space-y-2">
              {algs.map((a, i) => (
                <Tap key={a.name + i} onClick={() => choose(i)} className={`card flex w-full items-center gap-3 p-3 transition-colors ${i === sel ? '!border-volt/40 !bg-volt/[0.05]' : ''}`}>
                  {p.sim ? <Thumb p={p} alg={a} /> : null}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-[14px] font-semibold">{a.name}{i === sel && <span className="h-1.5 w-1.5 rounded-full bg-volt" />}</div>
                    <div className="alg-font mt-1 text-[13px] leading-snug text-fog-300">{a.moves}</div>
                  </div>
                </Tap>
              ))}
            </div>
          </motion.div>
        )}

        {algs.length > 0 && !p.sim && (
          <motion.div variants={stagger.item} className="mt-6 space-y-2">
            {algs.map((a) => (
              <div key={a.name} className="card p-4"><div className="font-semibold">{a.name}</div><div className="alg-font mt-1 text-fog-300">{a.moves}</div></div>
            ))}
          </motion.div>
        )}

        <motion.div variants={stagger.item} className="relative mt-8">
          {burst > 0 && <Burst key={burst} color={p.tint} />}
          <Tap
            onClick={() => { actions.toggleLearned(id, s.id); if (!learned) { setBurst((b) => b + 1); haptic('success') } }}
            className={`btn w-full !py-4 !text-[16px] ${learned ? 'border border-white/10 bg-white/[0.05] text-fog-200' : 'text-ink-950'}`}
          >
            <motion.span layout transition={spring} className="flex items-center gap-2" style={learned ? undefined : {}}>
              {learned ? <><Check size={18} strokeWidth={3} className="text-volt" /> Dominado</> : <><Sparkles size={18} /> Marcar como dominado</>}
            </motion.span>
          </Tap>
          {!learned && <div className="pointer-events-none absolute inset-0 -z-10 rounded-2xl" style={{ background: p.tint, boxShadow: `0 12px 36px -10px ${p.tint}` }} />}
        </motion.div>

        {next && (
          <motion.div variants={stagger.item} className="mt-3">
            <Tap onClick={() => nav.push({ name: 'step', id, method: m.id, step: next.id })} className="card flex w-full items-center gap-3 p-4">
              <div className="flex-1">
                <div className="text-[12px] text-fog-500">Siguiente paso</div>
                <div className="font-semibold">{next.title}</div>
              </div>
              <ArrowRight size={18} className="text-fog-400" />
            </Tap>
          </motion.div>
        )}
      </motion.div>
    </div>
  )
}
