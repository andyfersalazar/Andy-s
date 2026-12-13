import { motion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNav, nav, Route, Tab } from './lib/nav'
import { useStore } from './lib/store'
import { TabBar } from './components/TabBar'
import { Home } from './screens/Home'
import { Explore } from './screens/Explore'
import { TimerScreen } from './screens/Timer'
import { Progress } from './screens/Progress'
import { PuzzleScreen } from './screens/PuzzleScreen'
import { GoalScreen } from './screens/GoalScreen'
import { MethodScreen } from './screens/MethodScreen'
import { StepScreen } from './screens/StepScreen'
import { Notation } from './screens/Notation'
import { Settings } from './screens/Settings'
import { Onboarding } from './screens/Onboarding'

function renderRoute(r: Route) {
  switch (r.name) {
    case 'puzzle': return <PuzzleScreen id={r.id} />
    case 'goal': return <GoalScreen id={r.id} goalId={r.goal} />
    case 'method': return <MethodScreen id={r.id} methodId={r.method} />
    case 'step': return <StepScreen id={r.id} methodId={r.method} stepId={r.step} />
    case 'notation': return <Notation focus={r.focus} />
    case 'settings': return <Settings />
  }
}
function renderTab(t: Tab) {
  switch (t) {
    case 'home': return <Home />
    case 'explore': return <Explore />
    case 'timer': return <TimerScreen />
    case 'progress': return <Progress />
  }
}

type Desc = { key: string; tab: Tab; route?: Route; dir: number; leaving: boolean; first: boolean }

const VARIANTS = {
  enter: (d: number) => (d === 0 ? { opacity: 0, x: 0, scale: 0.985 } : { x: d > 0 ? '100%' : '-28%', opacity: d > 0 ? 1 : 0.6, scale: 1 }),
  center: { x: 0, opacity: 1, scale: 1 },
  exit: (d: number) => (d === 0 ? { opacity: 0, x: 0, scale: 1, transition: { duration: 0.12 } } : { x: d > 0 ? '-28%' : '100%', opacity: d > 0 ? 0.6 : 1 }),
}

function Page({ desc, onGone }: { desc: Desc; onGone: (k: string) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (desc.leaving) return
    const on = () => ref.current?.scrollTo({ top: 0, behavior: 'smooth' })
    window.addEventListener('tab-reselect', on)
    return () => window.removeEventListener('tab-reselect', on)
  }, [desc.leaving])
  return (
    <motion.div
      ref={ref}
      custom={desc.dir}
      variants={VARIANTS}
      initial={desc.first ? false : 'enter'}
      animate={desc.leaving ? 'exit' : 'center'}
      transition={{ type: 'spring', stiffness: 420, damping: 44, mass: 0.9 }}
      onAnimationComplete={(def) => { if (def === 'exit') onGone(desc.key) }}
      className="scroll-y absolute inset-0 bg-ink-950"
      style={{ zIndex: desc.leaving ? (desc.dir < 0 ? 2 : 0) : 1, pointerEvents: desc.leaving ? 'none' : undefined, boxShadow: '-20px 0 40px -20px rgba(0,0,0,0.7)' }}
      aria-hidden={desc.leaving || undefined}
    >
      {desc.route ? renderRoute(desc.route) : renderTab(desc.tab)}
    </motion.div>
  )
}

export default function App() {
  const n = useNav()
  const onboarded = useStore((s) => s.onboarded)
  const stack = n.stacks[n.tab]
  const top = stack[stack.length - 1]
  const key = `${n.tab}:${stack.length}:${top ? JSON.stringify(top) : 'root'}`
  const [pages, setPages] = useState<Desc[]>(() => [{ key, tab: n.tab, route: top, dir: 0, leaving: false, first: true }])

  useEffect(() => {
    setPages((prev) => {
      const cur = prev.find((p) => !p.leaving)
      if (cur?.key === key) return prev
      return [
        ...prev.filter((p) => p.key !== key).map((p) => (p.leaving ? p : { ...p, leaving: true, dir: n.dir })),
        { key, tab: n.tab, route: top, dir: n.dir, leaving: false, first: false },
      ]
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const gone = useCallback((k: string) => setPages((prev) => prev.filter((p) => !(p.key === k && p.leaving))), [])

  if (!onboarded) return <Onboarding />

  return (
    <div className="noise relative mx-auto h-full max-w-[560px] overflow-hidden bg-ink-950">
      {pages.map((d) => <Page key={d.key} desc={d} onGone={gone} />)}
      <TabBar />
    </div>
  )
}

export { nav }
