import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Lock, MapPin, Swords, X, Check } from 'lucide-react'
import { CHAPTERS } from '../data/story'
import { isChapterUnlocked, useProfile } from '../state/store'
import { haptic, sfx } from '../lib/sound'
import { Press, Progress, RELIC_ICONS, Stars } from '../ui/kit'
import { Scene } from '../ui/Scenes'

// ============================================================================
// Map — "La Crónica de las 64 Casillas"
// ============================================================================

export function StoryMap({ onOpen }: { onOpen: (idx: number) => void }) {
  const p = useProfile()
  const done = CHAPTERS.filter(c => p.story[c.id]).length
  const current = CHAPTERS.findIndex(c => !p.story[c.id])
  const curRef = useRef<HTMLDivElement>(null)
  useEffect(() => { curRef.current?.scrollIntoView({ block: 'center', behavior: 'auto' }) }, [])

  return (
    <div className="page story-map">
      <header className="page-head">
        <h1>La Crónica de las 64 Casillas</h1>
        <p className="muted">Quince siglos de ajedrez, de la India a tu pantalla. Cada capítulo guarda una reliquia.</p>
        <div className="chronicle-progress">
          <Progress value={done} max={CHAPTERS.length} color="var(--gold)" />
          <span>{done}/{CHAPTERS.length}</span>
        </div>
        <div className="relic-shelf">
          {CHAPTERS.map((c, i) => {
            const Icon = RELIC_ICONS[i % RELIC_ICONS.length]
            const got = !!p.story[c.id]
            return (
              <motion.div key={c.id} className={`relic${got ? ' got' : ''}`} title={got ? c.relic.name : '???'} initial={false} animate={got ? { scale: [1, 1.15, 1] } : {}}>
                <Icon size={18} />
              </motion.div>
            )
          })}
        </div>
      </header>

      <div className="timeline">
        <div className="timeline-line" />
        {CHAPTERS.map((c, i) => {
          const unlocked = isChapterUnlocked(p, i)
          const complete = !!p.story[c.id]
          const isCur = i === current
          return (
            <motion.div
              key={c.id}
              ref={isCur ? curRef : undefined}
              className={`chapter-card${unlocked ? '' : ' locked'}${isCur ? ' current' : ''}${complete ? ' complete' : ''}`}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ type: 'spring', stiffness: 200, damping: 24 }}
              whileTap={unlocked ? { scale: 0.98 } : { x: [0, -6, 6, -4, 4, 0] }}
              onClick={() => {
                if (unlocked) { sfx.whoosh(); haptic(8); onOpen(i) } else { sfx.illegal(); haptic([10, 30, 10]) }
              }}
            >
              <div className="timeline-dot">{complete ? <Check size={14} strokeWidth={3} /> : unlocked ? <span /> : <Lock size={12} />}</div>
              <div className="chapter-scene">
                <Scene scene={c.scene} />
                <span className="year-badge">{c.year}</span>
                {!unlocked && <div className="chapter-lock"><Lock size={22} /><small>Completa el capítulo anterior</small></div>}
              </div>
              <div className="chapter-info">
                <small>{c.era} · <MapPin size={11} /> {c.place}</small>
                <h3>{c.title}</h3>
                <div className="chapter-foot">
                  {complete ? <Stars n={p.stars[c.challenge.id] ?? 0} size={14} /> : isCur ? <span className="chip gold pulse">Siguiente capítulo</span> : <span className="muted small">{c.challenge.title}</span>}
                  {unlocked && <ChevronRight size={18} className="muted" />}
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

// ============================================================================
// Reader
// ============================================================================

export function StoryReader({ idx, onClose, onChallenge }: { idx: number; onClose: () => void; onChallenge: () => void }) {
  const ch = CHAPTERS[idx]
  const [page, setPage] = useState(0)
  const [interlude, setInterlude] = useState(false)
  const total = ch.pages.length
  const last = page === total - 1

  const next = () => {
    sfx.tap(); haptic(6)
    if (!last) setPage(p => p + 1)
    else if (ch.interlude && !interlude) setInterlude(true)
    else onChallenge()
  }

  return (
    <div className={`screen reader${interlude ? ' compact' : ''}`}>
      <div className="reader-scene">
        <Scene scene={ch.scene} />
        <div className="reader-scene-fade" />
        <Press className="icon-btn floating" onClick={onClose} ariaLabel="Cerrar"><X size={22} /></Press>
        <motion.div className="reader-title" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <small>{ch.era} · {ch.year} · {ch.place}</small>
          <h1>{ch.title}</h1>
        </motion.div>
      </div>

      <div className="reader-body">
        {interlude ? (
          <Grains onDone={onChallenge} />
        ) : (
          <>
            <div className="reader-dots">
              {ch.pages.map((_, i) => <span key={i} className={i === page ? 'on' : i < page ? 'past' : ''} />)}
            </div>
            <AnimatePresence mode="wait">
              <motion.div
                key={page}
                className="reader-page"
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.3}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -60) next()
                  else if (info.offset.x > 60 && page > 0) { setPage(p => p - 1); sfx.tap() }
                }}
              >
                <h2>{ch.pages[page].heading}</h2>
                <p>{ch.pages[page].text}</p>
              </motion.div>
            </AnimatePresence>
            <div className="reader-nav">
              <Press className="icon-btn" onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0} ariaLabel="Anterior"><ChevronLeft size={22} /></Press>
              <Press className="btn primary grow" onClick={next}>
                {last ? (ch.interlude ? 'Haz la cuenta' : <><Swords size={18} /> {ch.challenge.title}</>) : <>Continuar <ChevronRight size={18} /></>}
              </Press>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// ============================================================================
// Interlude: Sissa's wheat — exponential growth you can feel
// ============================================================================

function Grains({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(0) // squares filled
  const [auto, setAuto] = useState(false)
  useEffect(() => {
    if (!auto || n >= 64) return
    const t = setTimeout(() => { setN(x => x + 1); sfx.tick(); if (n % 8 === 7) haptic(6) }, Math.max(28, 140 - n * 3))
    return () => clearTimeout(t)
  }, [auto, n])
  useEffect(() => { if (n === 64) { sfx.success(); haptic([20, 40, 20]) } }, [n])

  const onSquare = n > 0 ? 2n ** BigInt(n - 1) : 0n
  const total = 2n ** BigInt(n) - 1n
  const fmt = (b: bigint) => b.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')

  return (
    <div className="grains">
      <p className="muted">Toca para colocar el trigo. Cada casilla, el doble que la anterior.</p>
      <div className="grains-board" onClick={() => { if (n < 64) { setN(x => x + 1); sfx.tick(); haptic(4) } }}>
        {Array.from({ length: 64 }, (_, i) => {
          const r = 7 - Math.floor(i / 8), f = i % 8
          const k = r * 8 + (r % 2 ? 7 - f : f) // boustrophedon from a1
          const lit = k < n
          return (
            <div key={i} className={`gsq${(r + f) % 2 ? ' l' : ' d'}${lit ? ' lit' : ''}`} style={lit ? { ['--g' as string]: Math.min(1, 0.2 + k / 64) } : undefined}>
              {lit && <span className="grain" />}
            </div>
          )
        })}
      </div>
      <div className="grains-stats">
        <div><small>Casilla {Math.max(1, n)}</small><b>{fmt(onSquare)}</b></div>
        <div><small>Total</small><b className={n === 64 ? 'gold' : ''}>{fmt(total)}</b></div>
      </div>
      <AnimatePresence mode="wait">
        {n === 64 ? (
          <motion.p key="end" className="grains-final" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            Más de mil años de toda la cosecha mundial de trigo actual. El rey no pudo pagar.
          </motion.p>
        ) : null}
      </AnimatePresence>
      <div className="row gap">
        {n < 64 && <Press className="btn ghost" onClick={() => setAuto(true)} disabled={auto}>Llenar el tablero</Press>}
        <Press className="btn primary grow" onClick={onDone}><Swords size={18} /> Al desafío</Press>
      </div>
    </div>
  )
}
