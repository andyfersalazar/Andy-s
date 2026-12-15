import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowRight, ChevronLeft, Target, Trophy, Hand, Check } from 'lucide-react'
import { CubeCanvas } from '../components/CubeCanvas'
import { PuzzleArt } from '../components/PuzzleArt'
import { PUZZLES, getPuzzle } from '../data/catalog'
import { actions, haptic } from '../lib/store'
import { Tap, LevelPill, spring , deep } from '../components/ui'
import { fmtTarget } from '../lib/format'

const pick = PUZZLES.filter((p) => p.family !== 'other')

export function Onboarding() {
  const [step, setStep] = useState(0)
  const [pid, setPid] = useState<string | null>(null)
  const [gid, setGid] = useState<string | null>(null)
  const [dir, setDir] = useState(1)
  const go = (s: number) => { setDir(s > step ? 1 : -1); setStep(s); haptic('tap') }
  const p = pid ? getPuzzle(pid) : null

  return (
    <div className="noise relative mx-auto flex h-full max-w-[560px] flex-col overflow-hidden bg-ink-950">
      <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(90% 55% at 50% 22%, ${p?.tint ?? '#3D5AFE'}26, transparent 70%)`, transition: 'background 0.6s' }} />
      <div className="pt-safe relative flex items-center gap-3 px-4">
        <div className="w-10">
          {step > 0 && <Tap label="Atrás" onClick={() => go(step - 1)} className="grid h-10 w-10 place-items-center rounded-full bg-line/[0.06]"><ChevronLeft size={22} /></Tap>}
        </div>
        <div className="flex flex-1 justify-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <motion.span key={i} animate={{ width: i === step ? 26 : 8, opacity: i <= step ? 1 : 0.3 }} transition={spring} className="h-2 rounded-full bg-fog-50" />
          ))}
        </div>
        <div className="w-10" />
      </div>

      <div className="relative flex-1">
        <AnimatePresence custom={dir} mode="popLayout" initial={false}>
          <motion.div
            key={step}
            custom={dir}
            variants={{ in: (d: number) => ({ x: d * 60, opacity: 0 }), c: { x: 0, opacity: 1 }, out: (d: number) => ({ x: -d * 60, opacity: 0 }) }}
            initial="in" animate="c" exit="out" transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            className="scroll-y absolute inset-0 flex flex-col"
          >
            {step === 0 && (
              <div className="flex flex-1 flex-col px-6 pb-safe">
                <div className="relative mx-auto mt-2 h-[min(48vh,380px)] w-full">
                  <CubeCanvas sim="nxn" size={3} demo opts={{ autoRotate: true, interactive: true, zoom: 0.9 }} />
                </div>
                <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                  <div className="label !text-volt">Giro · coach de cubos</div>
                  <h1 className="mt-3 font-display text-[40px] font-semibold leading-[1.02] tracking-tight">Arma cualquier cubo.<br /><span className="text-fog-400">A tu ritmo.</span></h1>
                  <p className="mt-4 text-[16px] leading-relaxed text-fog-300">Del 2x2 al 7x7, pirámides, dodecaedros y cubos que se deforman. Elige tu meta y te guiamos paso a paso con algoritmos en 3D.</p>
                </motion.div>
                <div className="mt-auto pt-6">
                  <Tap onClick={() => go(1)} className="btn-primary w-full !py-4 !text-[17px]">Empezar <ArrowRight size={19} /></Tap>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="flex flex-1 flex-col px-5 pb-safe">
                <h1 className="mt-6 font-display text-[30px] font-semibold leading-tight tracking-tight">¿Qué puzzle tienes en la mano?</h1>
                <p className="mt-2 text-[15px] text-fog-400">Puedes cambiarlo cuando quieras.</p>
                <div className="mt-5 grid grid-cols-3 gap-2.5 pb-28">
                  {pick.map((x) => {
                    const on = pid === x.id
                    return (
                      <Tap key={x.id} onClick={() => { setPid(x.id); setGid(null) }} className={`card relative flex flex-col items-center p-2.5 transition-colors ${on ? '!border-volt/60 !bg-volt/[0.07]' : ''}`}>
                        <AnimatePresence>{on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-volt text-ink-950"><Check size={12} strokeWidth={3.5} /></motion.span>}</AnimatePresence>
                        <PuzzleArt p={x} size={64} />
                        <span className="mt-1 text-center text-[12.5px] font-semibold leading-tight">{x.short}</span>
                      </Tap>
                    )
                  })}
                </div>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-950 via-ink-950/95 to-transparent px-5 pb-safe pt-10">
                  <Tap disabled={!pid} onClick={() => go(2)} className="btn-primary pointer-events-auto w-full !py-4 !text-[17px]">Continuar <ArrowRight size={19} /></Tap>
                </div>
              </div>
            )}

            {step === 2 && p && (
              <div className="flex flex-1 flex-col px-5 pb-safe">
                <div className="mt-4 flex items-center gap-3">
                  <PuzzleArt p={p} size={56} />
                  <div className="label" style={{ color: deep(p.tint) }}>{p.name}</div>
                </div>
                <h1 className="mt-3 font-display text-[30px] font-semibold leading-tight tracking-tight">¿Cuál es tu meta?</h1>
                <p className="mt-2 text-[15px] text-fog-400">Metas reconocidas por la comunidad y la WCA.</p>
                <div className="mt-5 space-y-2.5 pb-28">
                  {p.goals.map((g) => {
                    const on = gid === g.id
                    const Icon = g.kind === 'first' ? Target : g.kind === 'time' ? Trophy : Hand
                    return (
                      <Tap key={g.id} onClick={() => setGid(g.id)} className={`card flex w-full items-center gap-3.5 p-4 transition-colors ${on ? '!border-volt/60 !bg-volt/[0.07]' : ''}`}>
                        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl" style={{ background: p.tint + '22', color: deep(p.tint) }}>
                          {g.kind === 'time' && g.target ? <span className="tnum font-display text-[12px] font-bold">{fmtTarget(g.target)}</span> : <Icon size={20} />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold">{g.title}</div>
                          <div className="mt-1"><LevelPill level={g.level} /></div>
                        </div>
                        <span className={`grid h-6 w-6 place-items-center rounded-full border-2 ${on ? 'border-volt bg-volt text-ink-950' : 'border-line/20'}`}>{on && <Check size={13} strokeWidth={3.5} />}</span>
                      </Tap>
                    )
                  })}
                </div>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-950 via-ink-950/95 to-transparent px-5 pb-safe pt-10">
                  <Tap disabled={!gid} onClick={() => { haptic('success'); actions.finishOnboarding(p.id, gid!) }} className="btn-primary pointer-events-auto w-full !py-4 !text-[17px]">Crear mi plan <ArrowRight size={19} /></Tap>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
