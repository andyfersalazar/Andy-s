import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, X } from 'lucide-react'
import { PUZZLES, FAMILY_LABEL } from '../data/catalog'
import { nav } from '../lib/nav'
import { PuzzleArt } from '../components/PuzzleArt'
import { Tap, Difficulty, spring } from '../components/ui'
import { haptic } from '../lib/store'

const FILTERS = [
  { id: 'all', label: 'Todos' },
  { id: 'wca', label: 'Oficiales WCA' },
  { id: 'wca-next', label: 'Nuevo 2027' },
  { id: 'mod', label: 'Shape mods' },
  { id: 'other', label: 'Otros' },
] as const

export function Explore() {
  const [f, setF] = useState<(typeof FILTERS)[number]['id']>('all')
  const [q, setQ] = useState('')
  const list = useMemo(() => {
    const qq = q.trim().toLowerCase()
    return PUZZLES.filter((p) => (f === 'all' || p.family === f) && (!qq || (p.name + ' ' + p.blurb + ' ' + p.short).toLowerCase().includes(qq)))
  }, [f, q])

  return (
    <div className="pt-safe pb-tabbar">
      <div className="px-5 pt-2">
        <div className="text-[13px] font-medium text-fog-400">Catálogo</div>
        <h1 className="font-display text-[28px] font-semibold tracking-tight">Puzzles</h1>
        <p className="mt-1 text-[14px] leading-snug text-fog-400">Los 17 eventos WCA, el nuevo FTO y los puzzles que cambian de forma.</p>
      </div>

      <div className="sticky top-0 z-20 mt-4 space-y-3 bg-ink-950/85 px-4 pb-3 pt-2 backdrop-blur-xl">
        <label className="flex items-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-3 focus-within:border-volt/50">
          <Search size={18} className="text-fog-500" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar: 6x6, pirámide, mirror…" className="w-full bg-transparent text-[15px] outline-none placeholder:text-fog-500" />
          {q && <button onClick={() => setQ('')} aria-label="Borrar"><X size={17} className="text-fog-400" /></button>}
        </label>
        <div className="scroll-x -mx-4 flex gap-2 px-4">
          {FILTERS.map((x) => (
            <button key={x.id} onClick={() => { haptic('tap'); setF(x.id) }} className={`chip relative shrink-0 ${f === x.id ? '!text-ink-950 !border-transparent' : ''}`}>
              {f === x.id && <motion.span layoutId="flt" transition={spring} className="absolute inset-0 rounded-full bg-fog-50" />}
              <span className="relative">{x.label}</span>
            </button>
          ))}
        </div>
      </div>

      <motion.div layout className="grid grid-cols-2 gap-3 px-4 pt-1">
        <AnimatePresence mode="popLayout">
          {list.map((p, i) => (
            <motion.div key={p.id} layout initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1, transition: { delay: Math.min(i, 10) * 0.025, ...spring } }} exit={{ opacity: 0, scale: 0.92 }}>
              <Tap onClick={() => nav.push({ name: 'puzzle', id: p.id })} className="card relative block h-full w-full overflow-hidden p-3.5">
                <div className="pointer-events-none absolute inset-x-0 top-0 h-32" style={{ background: `radial-gradient(80% 90% at 50% 0%, ${p.tint}30, transparent 75%)` }} />
                <div className="relative flex items-start justify-between">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${p.family === 'wca' ? 'bg-white/10 text-fog-100' : p.family === 'wca-next' ? 'bg-orange-500/20 text-orange-300' : 'bg-white/5 text-fog-400'}`}>
                    {p.family === 'wca' ? 'WCA' : FAMILY_LABEL[p.family]}
                  </span>
                  {p.badge && <span className="h-2 w-2 rounded-full bg-orange-400 shadow-[0_0_10px_2px_rgba(251,146,60,0.6)]" />}
                </div>
                <div className="relative mx-auto mt-1 grid place-items-center">
                  <PuzzleArt p={p} size={104} />
                </div>
                <div className="relative mt-2 font-display text-[17px] font-semibold leading-tight">{p.name}</div>
                <div className="relative mt-1 line-clamp-2 text-[12.5px] leading-snug text-fog-400">{p.blurb}</div>
                <div className="relative mt-3"><Difficulty n={p.difficulty} color={p.tint} /></div>
              </Tap>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
      {!list.length && <div className="px-6 py-16 text-center text-fog-500">Nada por aquí. Prueba con otro nombre.</div>}
    </div>
  )
}
