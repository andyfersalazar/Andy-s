import { motion } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Crown, Lock, Lightbulb, Play, Scroll, Star, Swords, Trophy } from 'lucide-react'
import { REGIONS } from '../data/challenges'
import type { Challenge, Region } from '../data/types'
import { PieceSvg } from '../board/Pieces'
import { isChallengeUnlocked, regionStars, useProfile } from '../state/store'
import { haptic, sfx } from '../lib/sound'
import { Press, Sheet, Stars } from '../ui/kit'
import { MiniBoard } from '../ui/MiniBoard'
import { goalPreview } from '../lib/preview'

const NODE_GAP = 104
const AMP = 78

function NodeIcon({ c }: { c: Challenge }) {
  const g = c.goal
  if (g.type === 'stars') return <PieceSvg piece={g.hero.piece} className="node-piece" />
  if (g.type === 'mate') return <Crown size={28} strokeWidth={2.4} />
  if (g.type === 'tactic') return <Swords size={28} strokeWidth={2.4} />
  if (g.type === 'promote') return <PieceSvg piece="Q" className="node-piece" />
  if (g.type === 'replay') return <Scroll size={28} strokeWidth={2.4} />
  return <Trophy size={28} strokeWidth={2.4} />
}

function Decor({ scenery, side, i }: { scenery: Region['scenery']; side: 'l' | 'r'; i: number }) {
  const style = { [side === 'l' ? 'left' : 'right']: `${6 + (i % 3) * 5}%`, animationDelay: `${i * 0.7}s` } as React.CSSProperties
  const d = {
    garden: <svg viewBox="0 0 60 70"><circle cx="30" cy="26" r="20" fill="hsl(140 45% 34%)" /><circle cx="20" cy="32" r="14" fill="hsl(140 50% 40%)" /><circle cx="42" cy="34" r="12" fill="hsl(140 45% 30%)" /><rect x="27" y="40" width="6" height="26" rx="2" fill="#5b3b22" /><circle cx="24" cy="20" r="2.4" fill="#ffd36a" /><circle cx="40" cy="28" r="2.4" fill="#ff8fb1" /></svg>,
    forest: <svg viewBox="0 0 60 80"><path d="M30 4 L52 40 H40 L56 62 H4 L20 40 H8z" fill="hsl(165 45% 26%)" /><path d="M30 14 L46 40 H14z" fill="hsl(165 50% 32%)" /><rect x="27" y="62" width="6" height="16" fill="#4a2f1a" /></svg>,
    towers: <svg viewBox="0 0 50 90"><path d="M8 88 V30 h34 v58z" fill="hsl(30 35% 34%)" /><path d="M5 30 V18 h7 v5 h6 v-5 h7 v5 h6 v-5 h7 v5 h7 V30z" fill="hsl(30 35% 40%)" /><rect x="20" y="44" width="10" height="16" rx="5" fill="#2a1a0e" /><path d="M25 18 V2 l12 6 -12 6" fill="hsl(10 75% 55%)" /></svg>,
    peaks: <svg viewBox="0 0 90 70"><path d="M0 70 L32 12 L52 44 L64 28 L90 70z" fill="hsl(210 30% 38%)" /><path d="M32 12 L42 30 L36 28 L30 34 L24 26z" fill="#eef6ff" /><path d="M64 28 L70 38 L64 36 L58 40z" fill="#eef6ff" /></svg>,
    citadel: <svg viewBox="0 0 80 80"><path d="M6 78 V40 h12 V28 h10 v12 h24 V28 h10 v12 h12 v38z" fill="hsl(350 30% 30%)" /><path d="M34 40 V14 h12 v26z" fill="hsl(350 30% 36%)" /><path d="M40 14 V2 l10 5 -10 5" fill="#ffc24b" /><rect x="34" y="56" width="12" height="22" rx="6" fill="#1a0a0e" /></svg>,
  }[scenery]
  return <div className="decor" style={style}>{d}</div>
}

export function ChallengeMap({ onPlay }: { onPlay: (c: Challenge) => void }) {
  const p = useProfile()
  const [open, setOpen] = useState<Challenge | null>(null)
  const curRef = useRef<HTMLButtonElement>(null)

  const flat = REGIONS.flatMap(r => r.challenges)
  const currentId = flat.find(c => isChallengeUnlocked(p, c.id) && !p.stars[c.id])?.id

  useEffect(() => {
    const t = setTimeout(() => curRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 250)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="page cmap">
      <header className="page-head">
        <h1>Mapa de retos</h1>
        <p className="muted">Cinco regiones, de mover las piezas a las combinaciones de los grandes maestros.</p>
      </header>

      {REGIONS.map((r, ri) => {
        const rs = regionStars(p, r.id)
        const regionOpen = isChallengeUnlocked(p, r.challenges[0].id)
        const height = r.challenges.length * NODE_GAP + 40
        return (
          <section key={r.id} className={`region scenery-${r.scenery}${regionOpen ? '' : ' locked'}`} style={{ ['--h' as string]: r.hue }}>
            <div className="region-banner">
              <div>
                <small>Región {ri + 1}</small>
                <h2>{r.name}</h2>
                <p>{r.blurb}</p>
              </div>
              <div className="region-stars"><Star size={16} fill="currentColor" /> {rs.got}/{rs.max}</div>
            </div>
            <div className="path-area" style={{ height }}>
              {[0, 1, 2].map(i => <Decor key={'l' + i} scenery={r.scenery} side="l" i={i} />)}
              {[0, 1, 2].map(i => <Decor key={'r' + i} scenery={r.scenery} side="r" i={i + 3} />)}
              <RegionPath region={r} height={height} />
              {r.challenges.map((c, i) => {
                const unlocked = isChallengeUnlocked(p, c.id)
                const st = p.stars[c.id] ?? 0
                const isCur = c.id === currentId
                const x = Math.sin(i * 1.05 + ri * 0.6) * AMP
                return (
                  <div key={c.id} className="node-slot" style={{ top: 20 + i * NODE_GAP, transform: `translateX(${x}px)` }}>
                    {isCur && (
                      <motion.div className="node-tip" initial={{ y: 6, opacity: 0 }} animate={{ y: [0, -5, 0], opacity: 1 }} transition={{ y: { repeat: Infinity, duration: 1.6, ease: 'easeInOut' }, opacity: { duration: 0.3 } }}>
                        ¡Empieza!
                      </motion.div>
                    )}
                    <motion.button
                      ref={isCur ? curRef : undefined}
                      className={`node${c.boss ? ' boss' : ''}${unlocked ? '' : ' locked'}${st ? ' done' : ''}${isCur ? ' current' : ''}`}
                      whileTap={{ scale: 0.9, y: 4 }}
                      transition={{ type: 'spring', stiffness: 600, damping: 22 }}
                      onClick={() => {
                        if (!unlocked) { sfx.illegal(); haptic([10, 30, 10]); return }
                        sfx.select(); haptic(8); setOpen(c)
                      }}
                      aria-label={c.title}
                    >
                      <span className="node-face">{unlocked ? <NodeIcon c={c} /> : <Lock size={24} />}</span>
                      {c.boss && <span className="node-crown"><Crown size={14} fill="currentColor" /></span>}
                    </motion.button>
                    {st > 0 && <Stars n={st} size={13} className="node-stars" />}
                  </div>
                )
              })}
            </div>
          </section>
        )
      })}

      <ChallengeSheet c={open} onClose={() => setOpen(null)} onPlay={c => { setOpen(null); onPlay(c) }} />
    </div>
  )
}

function RegionPath({ region, height }: { region: Region; height: number }) {
  const p = useProfile()
  const ri = REGIONS.indexOf(region)
  const pts = region.challenges.map((_, i) => [Math.sin(i * 1.05 + ri * 0.6) * AMP, 20 + i * NODE_GAP + 38] as const)
  const d = (upto: number) => {
    let s = ''
    for (let i = 0; i <= upto && i < pts.length; i++) {
      const [x, y] = pts[i]
      if (i === 0) s += `M ${x} ${y}`
      else {
        const [px, py] = pts[i - 1]
        s += ` C ${px} ${py + NODE_GAP / 2}, ${x} ${y - NODE_GAP / 2}, ${x} ${y}`
      }
    }
    return s
  }
  const doneUpto = region.challenges.reduce((a, c, i) => ((p.stars[c.id] ?? 0) > 0 ? i : a), -1)
  return (
    <svg className="region-path" viewBox={`-200 0 400 ${height}`} preserveAspectRatio="xMidYMin meet" style={{ height }}>
      <path d={d(pts.length - 1)} className="rp-base" />
      {doneUpto > 0 && <path d={d(Math.min(doneUpto + 1, pts.length - 1))} className="rp-done" pathLength={1} />}
    </svg>
  )
}

function ChallengeSheet({ c, onClose, onPlay }: { c: Challenge | null; onClose: () => void; onPlay: (c: Challenge) => void }) {
  const p = useProfile()
  const preview = useMemo(() => (c ? goalPreview(c.goal) : null), [c])
  return (
    <Sheet open={!!c} onClose={onClose}>
      {c && preview && (
        <div className="sheet-body">
          <div className="csheet">
            <MiniBoard position={preview.position} markers={preview.markers} orientation={preview.orientation} theme={p.settings.board} />
            <div className="csheet-info">
              {c.boss && <span className="chip gold"><Crown size={12} /> Jefe</span>}
              <h3>{c.title}</h3>
              <p>{c.brief}</p>
              <Stars n={p.stars[c.id] ?? 0} size={18} />
            </div>
          </div>
          <div className="tip"><Lightbulb size={16} /> <span>{c.tip}</span></div>
          <Press className="btn primary block" onClick={() => onPlay(c)}><Play size={18} fill="currentColor" /> {p.stars[c.id] ? 'Jugar otra vez' : 'Comenzar'}</Press>
        </div>
      )}
    </Sheet>
  )
}
