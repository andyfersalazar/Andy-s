import { useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, Lightbulb, ArrowRight, Sparkles, Hand, Target, Box, Eye, TriangleAlert, ListChecks, BookOpen, Play } from 'lucide-react'
import { getPuzzle, findMethod } from '../data/catalog'
import { nav } from '../lib/nav'
import { useStore, isLearned, actions, haptic } from '../lib/store'
import { Header, Tap, stagger, spring , deep, onTint } from '../components/ui'
import { AlgPlayer } from '../components/AlgPlayer'
import { LLDiagram, FaceDiagram } from '../components/Diagrams'
import { snapshot } from '../lib/snapshot'
import { cam } from '../lib/cam'
import { invertAlg } from '../engine/puzzles'
import type { Alg, Part, PuzzleInfo, Step } from '../data/types'

function Thumb({ p, alg }: { p: PuzzleInfo; alg: Alg }) {
  const url = useMemo(() => {
    if (!p.sim || (p.sim.kind === 'nxn' && alg.prep === 'z2' && !alg.mask)) return null
    try {
      return snapshot({ sim: p.sim.kind, size: p.sim.size, alg: (alg.prep ? alg.prep + ' ' : '') + (alg.setup ?? invertAlg(alg.moves)), w: 72, h: 72, mask: alg.mask, ...cam(p.sim.kind) })
    } catch { return null }
  }, [p, alg])
  if (p.sim?.kind === 'nxn' && alg.prep === 'z2' && !alg.mask) return <LLDiagram alg={alg} n={p.sim.size} size={64} />
  return url ? <img src={url} width={64} height={64} alt="" className="shrink-0" /> : <div className="h-16 w-16 shrink-0 rounded-xl bg-line/5" />
}

function GoalImage({ p, s }: { p: PuzzleInfo; s: Step }) {
  const url = useMemo(() => {
    if (!p.sim || !s.goalView) return null
    try {
      return snapshot({ sim: p.sim.kind, size: p.sim.size, alg: s.goalView.alg, w: 132, h: 132, mask: s.goalView.mask, ...cam(p.sim.kind) })
    } catch { return null }
  }, [p, s])
  return url ? <img src={url} width={112} height={112} alt="Así debe verse al terminar" className="shrink-0" /> : null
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

function SectionTitle({ icon, children, aside }: { icon: React.ReactNode; children: React.ReactNode; aside?: string }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <h2 className="flex items-center gap-2 font-display text-[19px] font-semibold">{icon}{children}</h2>
      {aside && <span className="pb-0.5 text-[12px] text-fog-500">{aside}</span>}
    </div>
  )
}

function Stepper({ steps, cur, pid, tint, onGo }: { steps: Step[]; cur: number; pid: string; tint: string; onGo: (id: string) => void }) {
  const learned = useStore((st) => st.learned)
  return (
    <div className="mt-2 flex gap-[3px]" role="list" aria-label="Progreso del método">
      {steps.map((st, i) => {
        const done = !!learned[`${pid}:${st.id}`]
        const here = i === cur
        return (
          <button key={st.id} role="listitem" aria-label={`Paso ${i + 1}: ${st.title}`} onClick={() => !here && (haptic('tap'), onGo(st.id))} className="group relative h-6 flex-1">
            <span className="absolute inset-x-0 top-1/2 h-[6px] -translate-y-1/2 rounded-full transition-all group-active:h-[9px]" style={{ background: here ? tint : done ? deep(tint) : 'rgba(13,19,33,0.09)', opacity: done && !here ? 0.45 : 1 }} />
            {here && <motion.span layoutId="stepper-dot" className="absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-md" style={{ background: tint }} />}
          </button>
        )
      })}
    </div>
  )
}

function PartCard({ part, n, p, open, onToggle }: { part: Part; n: number; p: PuzzleInfo; open: boolean; onToggle: () => void }) {
  return (
    <div className="card relative overflow-hidden p-4">
      <div className="flex gap-3">
        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full font-display text-[15px] font-bold" style={{ background: p.tint, color: onTint(p.tint) }}>{n}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-3">
            <h3 className="flex-1 pt-1 font-display text-[17px] font-semibold leading-snug">{part.title}</h3>
            {part.demo && p.sim && (
              <button onClick={onToggle} aria-label="Ver demostración" className="relative -mr-1 -mt-1 shrink-0 rounded-2xl bg-ink-800 p-1 transition-transform active:scale-95">
                <Thumb p={p} alg={part.demo} />
                <span className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full border-2 border-white bg-volt text-white shadow"><Play size={11} fill="currentColor" /></span>
              </button>
            )}
          </div>
          {part.text?.map((t, i) => <p key={i} className="mt-2 text-[15px] leading-[1.6] text-fog-200">{t}</p>)}
          {part.do && (
            <ol className="mt-3 space-y-2">
              {part.do.map((d, i) => (
                <li key={i} className="flex gap-2.5 text-[15px] leading-[1.55] text-fog-100">
                  <span className="mt-[3px] grid h-[18px] min-w-[18px] place-items-center rounded-md bg-line/[0.08] px-1 text-[11px] font-bold text-fog-300">{String.fromCharCode(97 + i)}</span>
                  <span>{d}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
      {part.diagram && <div className="mt-3"><FaceDiagram {...part.diagram} legend /></div>}
      {part.see && (
        <div className="mt-3 flex gap-2 rounded-2xl bg-volt/[0.07] px-3.5 py-2.5 text-[14px] leading-snug text-fog-100">
          <Eye size={16} className="mt-0.5 shrink-0 text-volt" /><span><b className="font-semibold text-volt">Qué debes ver: </b>{part.see}</span>
        </div>
      )}
      {part.warn && (
        <div className="mt-2 flex gap-2 rounded-2xl bg-amber-50 px-3.5 py-2.5 text-[14px] leading-snug text-amber-950">
          <TriangleAlert size={16} className="mt-0.5 shrink-0 text-amber-600" /><span>{part.warn}</span>
        </div>
      )}
      {part.demo && p.sim && (
        <>
          <Tap onClick={onToggle} className={`mt-3 flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-[14px] font-semibold transition-colors ${open ? 'bg-line/[0.08] text-fog-100' : 'bg-line/[0.04] text-fog-200'}`}>
            <Box size={16} /> {open ? 'Ocultar demostración' : 'Ver demostración en 3D'}
          </Tap>
          <AnimatePresence initial={false}>
            {open && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }} className="overflow-hidden">
                <div className="pt-3">
                  {part.demo.note && <p className="mb-2 px-1 text-[13.5px] leading-snug text-fog-400">{part.demo.note}</p>}
                  <AlgPlayer sim={p.sim.kind} size={p.sim.size} alg={part.demo} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </div>
  )
}

function Checklist({ items, color }: { items: string[]; color: string }) {
  const [on, setOn] = useState<boolean[]>(() => items.map(() => false))
  const all = on.every(Boolean)
  return (
    <div className={`card p-2 transition-colors ${all ? '!border-volt/30' : ''}`}>
      {items.map((t, i) => (
        <button key={i} onClick={() => { haptic('tap'); setOn((o) => o.map((v, k) => (k === i ? !v : v))) }} className="flex w-full items-start gap-3 rounded-2xl px-2.5 py-2.5 text-left active:bg-line/[0.04]">
          <motion.span animate={{ scale: on[i] ? [1, 1.25, 1] : 1, backgroundColor: on[i] ? color : 'rgba(13,19,33,0.06)' }} transition={{ duration: 0.25 }} className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md">
            {on[i] && <Check size={14} strokeWidth={3.2} style={{ color: onTint(color) }} />}
          </motion.span>
          <span className={`text-[14.5px] leading-snug transition-colors ${on[i] ? 'text-fog-400 line-through decoration-fog-600' : 'text-fog-100'}`}>{t}</span>
        </button>
      ))}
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
  const [openPart, setOpenPart] = useState(-1)
  const [burst, setBurst] = useState(0)
  const playerRef = useRef<HTMLDivElement>(null)
  const algs = s.algs ?? []
  const cur = algs[sel]
  const rich = !!s.parts?.length

  const choose = (i: number) => {
    setSel(i)
    haptic('tap')
    playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const player = cur && p.sim && (
    <motion.div variants={stagger.item} ref={playerRef} className="card-hi mt-5 scroll-mt-24 overflow-hidden px-3 pb-4 pt-3">
      <div className="flex items-center justify-between px-2">
        <div>
          <div className="label !text-[10px]">Algoritmo {algs.length > 1 ? `${sel + 1}/${algs.length}` : ''}</div>
          <AnimatePresence mode="wait">
            <motion.div key={cur.name} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.15 }} className="font-display text-[17px] font-semibold">{cur.name}</motion.div>
          </AnimatePresence>
        </div>
      </div>
      <AlgPlayer key={`${cur.name}-${cur.moves}`} sim={p.sim.kind} size={p.sim.size} alg={cur} autoplay={!rich} />
      {cur.note && <p className="mx-2 mt-2 rounded-2xl bg-line/[0.04] px-3.5 py-2.5 text-[13.5px] leading-snug text-fog-300">{cur.note}</p>}
    </motion.div>
  )

  return (
    <div className="pb-tabbar relative">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[300px]" style={{ background: `radial-gradient(100% 70% at 50% 0%, ${p.tint}26, transparent 70%)` }} />
      <Header title={s.title} subtitle={`${p.short} · ${m.name}`} />
      <motion.div variants={stagger.container} initial="hidden" animate="show" className="relative px-5">
        <motion.div variants={stagger.item}>
          <div className="flex items-center justify-between text-[12px] font-semibold text-fog-400">
            <span>Paso <b className="text-fog-100">{idx + 1}</b> de {m.steps.length}</span>
            <span className="truncate pl-3">{m.name}</span>
          </div>
          <Stepper steps={m.steps} cur={idx} pid={id} tint={p.tint} onGo={(sid) => nav.push({ name: 'step', id, method: m.id, step: sid })} />
        </motion.div>
        <motion.h1 variants={stagger.item} className="mt-3 font-display text-[30px] font-semibold leading-[1.08] tracking-tight">{s.title}</motion.h1>
        <motion.p variants={stagger.item} className="mt-2 text-[16px] leading-relaxed" style={{ color: deep(p.tint) }}>{s.summary}</motion.p>

        {s.goal && (
          <motion.div variants={stagger.item} className="card-hi mt-5 flex items-center gap-3 p-4">
            {s.goalView && p.sim && (
              <div className="relative shrink-0 rounded-3xl p-1" style={{ background: `radial-gradient(70% 70% at 50% 45%, ${p.tint}30, transparent 75%)` }}>
                <motion.div animate={{ y: [0, -4, 0] }} transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}><GoalImage p={p} s={s} /></motion.div>
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-fog-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Meta</span>
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-fog-400"><Target size={13} /> Objetivo del paso</div>
              <p className="mt-1.5 text-[15px] leading-snug text-fog-100">{s.goal}</p>
            </div>
          </motion.div>
        )}

        {!rich && player}

        {s.diagram && <motion.div variants={stagger.item} className="mt-5"><FaceDiagram {...s.diagram} legend /></motion.div>}

        {s.body.length > 0 && (
          <motion.div variants={stagger.item} className="mt-6 space-y-3.5">
            {s.body.map((b, i) => <p key={i} className="text-[15.5px] leading-[1.65] text-fog-200">{b}</p>)}
          </motion.div>
        )}

        {s.hold?.length ? (
          <motion.div variants={stagger.item} className="mt-5 rounded-3xl border border-sky-200 bg-sky-50 p-4">
            <div className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-sky-700"><Hand size={14} /> Cómo sostenerlo</div>
            {s.hold.map((t) => <p key={t} className="mt-2 text-[14.5px] leading-snug text-sky-950">{t}</p>)}
          </motion.div>
        ) : null}

        {rich && (
          <motion.div variants={stagger.item} className="mt-8">
            <SectionTitle icon={<ListChecks size={18} className="text-fog-400" />} aside={`${s.parts!.length} partes`}>Paso a paso</SectionTitle>
            <div className="mt-3 space-y-3">
              {s.parts!.map((pt, i) => (
                <PartCard key={i} part={pt} n={i + 1} p={p} open={openPart === i} onToggle={() => { haptic('tap'); setOpenPart((o) => (o === i ? -1 : i)) }} />
              ))}
            </div>
          </motion.div>
        )}

        {s.tips?.length ? (
          <motion.div variants={stagger.item} className="mt-5 rounded-3xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-amber-700"><Lightbulb size={14} /> Consejos</div>
            {s.tips.map((t) => <p key={t} className="mt-2 text-[14.5px] leading-snug text-amber-950">{t}</p>)}
          </motion.div>
        ) : null}

        {rich && algs.length > 0 && (
          <motion.div variants={stagger.item} className="mt-8">
            <SectionTitle icon={<Box size={18} className="text-fog-400" />}>{algs.length > 1 ? 'Algoritmos de este paso' : 'El algoritmo de este paso'}</SectionTitle>
            {player}
          </motion.div>
        )}

        {algs.length > 1 && (
          <motion.div variants={stagger.item} className={rich ? 'mt-3' : 'mt-7'}>
            {!rich && (
              <div className="flex items-end justify-between">
                <h2 className="font-display text-[19px] font-semibold">Algoritmos</h2>
                <span className="text-[12px] text-fog-500">Toca para verlo en 3D</span>
              </div>
            )}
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
              <div key={a.name} className="card p-4">
                <div className="font-semibold">{a.name}</div>
                <div className="alg-font mt-1 text-fog-300">{a.moves}</div>
                {a.note && <p className="mt-2 text-[13.5px] leading-snug text-fog-400">{a.note}</p>}
              </div>
            ))}
          </motion.div>
        )}

        {s.mistakes?.length ? (
          <motion.div variants={stagger.item} className="mt-8">
            <SectionTitle icon={<TriangleAlert size={18} className="text-rose-600" />}>Errores comunes</SectionTitle>
            <div className="mt-3 space-y-2">
              {s.mistakes.map((t) => (
                <div key={t} className="flex gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-[14.5px] leading-snug text-rose-950">
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />{t}
                </div>
              ))}
            </div>
          </motion.div>
        ) : null}

        {s.check?.length ? (
          <motion.div variants={stagger.item} className="mt-8">
            <SectionTitle icon={<Check size={18} className="text-volt" />} aside="Toca para marcar">¿Terminaste? Revisa</SectionTitle>
            <div className="mt-3"><Checklist key={s.id} items={s.check} color={p.tint} /></div>
          </motion.div>
        ) : null}

        {s.link && (
          <motion.div variants={stagger.item} className="mt-5">
            <Tap onClick={() => nav.push(s.link!.step ? { name: 'step', id: s.link!.id, method: s.link!.method, step: s.link!.step } : { name: 'method', id: s.link!.id, method: s.link!.method })} className="card flex w-full items-center gap-3 p-4">
              <BookOpen size={20} className="shrink-0 text-fog-300" />
              <div className="flex-1 text-left font-semibold">{s.link.label}</div>
              <ArrowRight size={18} className="text-fog-400" />
            </Tap>
          </motion.div>
        )}

        <motion.div variants={stagger.item} className="relative mt-8">
          {burst > 0 && <Burst key={burst} color={p.tint} />}
          <Tap
            onClick={() => { actions.toggleLearned(id, s.id); if (!learned) { setBurst((b) => b + 1); haptic('success') } }}
            className={`btn w-full !py-4 !text-[16px] ${learned ? 'border border-line/10 bg-ink-900 text-fog-200' : ''}`}
            style={learned ? undefined : { color: onTint(p.tint) }}
          >
            <motion.span layout transition={spring} className="flex items-center gap-2">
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
