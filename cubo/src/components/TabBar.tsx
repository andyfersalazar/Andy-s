import { motion } from 'framer-motion'
import { Home, Compass, Timer, Activity } from 'lucide-react'
import { useNav, nav, Tab } from '../lib/nav'
import { haptic } from '../lib/store'
import { spring } from './ui'

const TABS: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Inicio', icon: Home },
  { id: 'explore', label: 'Puzzles', icon: Compass },
  { id: 'timer', label: 'Cronómetro', icon: Timer },
  { id: 'progress', label: 'Progreso', icon: Activity },
]

export function TabBar() {
  const n = useNav()
  return (
    <nav className="pointer-events-none absolute inset-x-0 bottom-0 z-40 flex justify-center px-4" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}>
      <div className="glass pointer-events-auto flex w-full max-w-[420px] items-stretch gap-1 rounded-[26px] border border-white/[0.08] p-1.5 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.9)]">
        {TABS.map(({ id, label, icon: Icon }) => {
          const on = n.tab === id
          return (
            <button key={id} onClick={() => { haptic('tap'); nav.tab(id) }} className="relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-[20px] py-2" aria-label={label} aria-current={on ? 'page' : undefined}>
              {on && <motion.span layoutId="tab-pill" transition={spring} className="absolute inset-0 rounded-[20px] bg-white/[0.09]" />}
              <motion.span animate={{ y: on ? -1 : 0, scale: on ? 1.06 : 1 }} transition={spring} className={`relative ${on ? 'text-volt' : 'text-fog-400'}`}>
                <Icon size={21} strokeWidth={on ? 2.4 : 2} />
              </motion.span>
              <span className={`relative text-[10.5px] font-semibold tracking-tight ${on ? 'text-fog-50' : 'text-fog-500'}`}>{label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
