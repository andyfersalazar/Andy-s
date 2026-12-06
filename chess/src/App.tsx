import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'
import { BookOpen, Home as HomeIcon, Map as MapIcon, Swords, User } from 'lucide-react'
import { PieceDefs } from './board/Pieces'
import { ALL_CHALLENGES, REGIONS } from './data/challenges'
import { CHAPTERS } from './data/story'
import type { Challenge } from './data/types'
import { haptic, sfx, unlockAudio } from './lib/sound'
import { useProfile } from './state/store'
import { ChallengeMap } from './screens/ChallengeMap'
import { GameScreen, type GameMode } from './screens/GameScreen'
import { Home } from './screens/Home'
import { Ladder } from './screens/Ladder'
import { Onboarding } from './screens/Onboarding'
import { Profile } from './screens/Profile'
import { PuzzleScreen, type PuzzleContext } from './screens/PuzzleScreen'
import { StoryMap, StoryReader } from './screens/Story'
import { Notices } from './ui/Notices'

type Tab = 'inicio' | 'retos' | 'historia' | 'jugar' | 'perfil'
const TABS: { id: Tab; label: string; Icon: typeof HomeIcon }[] = [
  { id: 'inicio', label: 'Inicio', Icon: HomeIcon },
  { id: 'retos', label: 'Retos', Icon: MapIcon },
  { id: 'jugar', label: 'Jugar', Icon: Swords },
  { id: 'historia', label: 'Historia', Icon: BookOpen },
  { id: 'perfil', label: 'Perfil', Icon: User },
]

type Overlay =
  | { kind: 'game'; mode: GameMode; key: number }
  | { kind: 'puzzle'; challenge: Challenge; context: PuzzleContext; key: number }
  | { kind: 'story'; idx: number; key: number }

const readHash = (): Tab => {
  const h = location.hash.replace('#', '') as Tab
  return TABS.some(t => t.id === h) ? h : 'inicio'
}

export function App() {
  const profile = useProfile()
  const [tab, setTab] = useState<Tab>(readHash)
  const [overlay, setOverlay] = useState<Overlay | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const dir = useRef(1)

  useEffect(() => {
    const onHash = () => setTab(readHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  // First gesture unlocks WebAudio on iOS
  useEffect(() => {
    const u = () => { unlockAudio(); window.removeEventListener('pointerdown', u) }
    window.addEventListener('pointerdown', u)
    return () => window.removeEventListener('pointerdown', u)
  }, [])

  // Android back button closes overlays
  useEffect(() => {
    if (!overlay) return
    try { history.pushState({ overlay: true }, '') } catch { /* sandboxed */ }
    const onPop = () => setOverlay(null)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [overlay?.key]) // eslint-disable-line react-hooks/exhaustive-deps

  const closeOverlay = useCallback(() => {
    setOverlay(null)
    try { if (history.state?.overlay) history.back() } catch { /* ignore */ }
  }, [])

  const go = (t: Tab) => {
    if (t === tab) { scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' }); return }
    dir.current = TABS.findIndex(x => x.id === t) > TABS.findIndex(x => x.id === tab) ? 1 : -1
    sfx.tap(); haptic(5)
    setTab(t)
    try { history.replaceState(history.state, '', '#' + t) } catch { /* ignore */ }
  }

  const openChallenge = (c: Challenge, daily = false) => {
    const region = REGIONS.find(r => r.challenges.includes(c))
    setOverlay({ kind: 'puzzle', challenge: c, context: { daily, label: daily ? 'Reto del día' : region?.name }, key: Date.now() })
  }
  const openStory = (idx: number) => setOverlay({ kind: 'story', idx, key: Date.now() })
  const openGame = (mode: GameMode) => { unlockAudio(); setOverlay({ kind: 'game', mode, key: Date.now() }) }

  const nextChallenge = (c: Challenge) => {
    const i = ALL_CHALLENGES.indexOf(c)
    return i >= 0 ? ALL_CHALLENGES[i + 1] : undefined
  }

  if (!profile.onboarded) {
    return (
      <div className="app">
        <PieceDefs />
        <Onboarding />
      </div>
    )
  }

  return (
    <div className="app">
      <PieceDefs />
      <div className="tab-scroll" ref={scrollRef}>
        <AnimatePresence mode="popLayout" initial={false} custom={dir.current}>
          <motion.div
            key={tab}
            className="tab-page"
            custom={dir.current}
            initial={{ opacity: 0, x: dir.current * 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir.current * -24 }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            onAnimationStart={() => scrollRef.current?.scrollTo({ top: 0 })}
          >
            {tab === 'inicio' && <Home onChallenge={openChallenge} onStory={openStory} onPlay={openGame} goTab={go} />}
            {tab === 'retos' && <ChallengeMap onPlay={c => openChallenge(c)} />}
            {tab === 'jugar' && <Ladder onPlay={openGame} />}
            {tab === 'historia' && <StoryMap onOpen={openStory} />}
            {tab === 'perfil' && <Profile />}
          </motion.div>
        </AnimatePresence>
      </div>

      <nav className="tabbar" aria-label="Navegación">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} className={`tab${tab === id ? ' on' : ''}${id === 'jugar' ? ' center' : ''}`} onClick={() => go(id)} aria-current={tab === id ? 'page' : undefined}>
            {tab === id && <motion.span layoutId="tab-pill" className="tab-pill" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
            <motion.span className="tab-ico" animate={tab === id ? { y: -2, scale: 1.1 } : { y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 22 }}>
              <Icon size={id === 'jugar' ? 26 : 22} strokeWidth={tab === id ? 2.5 : 2} />
            </motion.span>
            <span className="tab-label">{label}</span>
          </button>
        ))}
      </nav>

      <AnimatePresence>
        {overlay && (
          <motion.div
            key={overlay.key}
            className="overlay"
            initial={{ y: '100%', opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.6 }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          >
            {overlay.kind === 'game' && (
              <GameScreen
                key={overlay.key}
                mode={overlay.mode}
                onExit={closeOverlay}
                onRematch={m => setOverlay({ kind: 'game', mode: m, key: Date.now() })}
              />
            )}
            {overlay.kind === 'puzzle' && (
              <PuzzleScreen
                key={overlay.key}
                challenge={overlay.challenge}
                context={overlay.context}
                onExit={closeOverlay}
                onNext={!overlay.context.storyId && !overlay.context.daily && nextChallenge(overlay.challenge)
                  ? () => setOverlay({ kind: 'puzzle', challenge: nextChallenge(overlay.challenge)!, context: { label: REGIONS.find(r => r.challenges.includes(nextChallenge(overlay.challenge)!))?.name }, key: Date.now() })
                  : undefined}
              />
            )}
            {overlay.kind === 'story' && (
              <StoryReader
                idx={overlay.idx}
                onClose={closeOverlay}
                onChallenge={() => {
                  const ch = CHAPTERS[overlay.idx]
                  setOverlay({
                    kind: 'puzzle', challenge: ch.challenge, key: Date.now(),
                    context: { storyId: ch.id, storyIndex: overlay.idx, relic: ch.relic, label: `${ch.era} · ${ch.title}` },
                  })
                }}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <Notices />
    </div>
  )
}
