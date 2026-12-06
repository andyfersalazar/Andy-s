import { motion } from 'framer-motion'
import { useMemo } from 'react'
import { BookOpen, Check, ChevronRight, Flame, Gem, Map as MapIcon, Swords, Target, Trophy, Zap, Users } from 'lucide-react'
import { ALL_CHALLENGES, REGIONS } from '../data/challenges'
import { CHAPTERS } from '../data/story'
import { tierFor } from '../data/bots'
import type { Challenge } from '../data/types'
import { MISSIONS, actions, dailyChallenge, isChallengeUnlocked, levelInfo, liveStreak, recommendedBot, today, useProfile } from '../state/store'
import { goalPreview } from '../lib/preview'
import { Avatar, Press, Progress, Ring, Stars, TiltCard } from '../ui/kit'
import { MiniBoard } from '../ui/MiniBoard'
import { PieceSvg } from '../board/Pieces'
import { Scene } from '../ui/Scenes'
import { TIME_CONTROLS, type GameMode } from './GameScreen'

const MISSION_ICON = { win: Trophy, play: Swords, puzzles: Target, stars: Zap, checks: Swords, captures: Target, story: BookOpen, daily: Target } as const

export function Home({ onChallenge, onStory, onPlay, goTab }: {
  onChallenge: (c: Challenge, daily?: boolean) => void
  onStory: (idx: number) => void
  onPlay: (m: GameMode) => void
  goTab: (t: 'retos' | 'historia' | 'jugar' | 'perfil') => void
}) {
  const p = useProfile()
  const lv = levelInfo(p.xp)
  const tier = tierFor(p.elo)
  const next = ALL_CHALLENGES.find(c => isChallengeUnlocked(p, c.id) && !p.stars[c.id])
  const nextRegion = next ? REGIONS.find(r => r.challenges.includes(next)) : null
  const chapterIdx = CHAPTERS.findIndex(c => !p.story[c.id])
  const daily = useMemo(() => dailyChallenge(), [])
  const dailyPrev = useMemo(() => goalPreview(daily.goal), [daily])
  const dailyDone = p.daily === today()
  const opponent = recommendedBot(p)
  const streak = liveStreak(p)
  const hour = new Date().getHours()
  const greet = hour < 6 ? 'Buenas noches' : hour < 13 ? 'Buenos días' : hour < 20 ? 'Buenas tardes' : 'Buenas noches'

  return (
    <div className="page home">
      <header className="home-head">
        <button className="home-me" onClick={() => goTab('perfil')}>
          <Ring pct={lv.pct} size={54} stroke={4}>
            <Avatar hue={p.avatarHue} piece="k" size={42} />
          </Ring>
          <span className="lvl-badge">{lv.level}</span>
        </button>
        <div className="home-greet">
          <small>{greet},</small>
          <b>{p.name}</b>
        </div>
        <div className="home-chips">
          <span className={`chip flame${streak.todayDone ? ' lit' : ''}`}><Flame size={15} fill="currentColor" />{streak.count}</span>
          <span className="chip gem"><Gem size={14} />{p.gems}</span>
        </div>
      </header>

      {/* Continue adventure */}
      {next && nextRegion ? (
        <TiltCard className="hero-card" onClick={() => onChallenge(next)}>
          <div className="hero-bg" style={{ ['--h' as string]: nextRegion.hue }} />
          <div className="hero-pieces" aria-hidden="true">
            <PieceSvg piece="N" /><PieceSvg piece="q" /><PieceSvg piece="P" />
          </div>
          <small>Continúa tu aventura · {nextRegion.name}</small>
          <h2>{next.title}</h2>
          <p>{next.brief}</p>
          <span className="hero-cta">Jugar <ChevronRight size={18} /></span>
        </TiltCard>
      ) : (
        <TiltCard className="hero-card" onClick={() => goTab('retos')}>
          <div className="hero-bg" style={{ ['--h' as string]: 45 }} />
          <small>¡Mapa completado!</small>
          <h2>Leyenda de los retos</h2>
          <p>Vuelve a por las 3 estrellas en cada reto.</p>
        </TiltCard>
      )}

      <div className="tile-grid">
        <TiltCard className={`tile daily${dailyDone ? ' done' : ''}`} onClick={() => onChallenge(daily, true)}>
          <div className="tile-top">
            <span className="tile-label"><Target size={14} /> Reto del día</span>
            {dailyDone && <span className="tick"><Check size={14} strokeWidth={3} /></span>}
          </div>
          <MiniBoard position={dailyPrev.position} orientation={dailyPrev.orientation} theme={p.settings.board} />
          <b>{daily.title}</b>
          <small>{daily.brief}</small>
        </TiltCard>
        <div className="tile-col">
          <TiltCard className="tile play" onClick={() => onPlay({ kind: 'bot', botId: opponent.id, color: Math.random() < 0.5 ? 'w' : 'b', time: TIME_CONTROLS[0] })}>
            <span className="tile-label"><Swords size={14} /> Partida rápida</span>
            <div className="tile-opp">
              <Avatar hue={opponent.hue} piece={opponent.piece} size={36} />
              <div><b>{opponent.name}</b><small>{opponent.elo}</small></div>
            </div>
            <span className="tile-go">Jugar <ChevronRight size={14} /></span>
          </TiltCard>
          <TiltCard className="tile local" onClick={() => onPlay({ kind: 'local', time: TIME_CONTROLS[0] })}>
            <span className="tile-label"><Users size={14} /> 2 jugadores</span>
            <small>Mismo teléfono</small>
            <span className="tile-go">Abrir <ChevronRight size={14} /></span>
          </TiltCard>
        </div>
      </div>

      {/* Daily missions */}
      <section className="card missions">
        <div className="card-head">
          <h3>Misiones diarias</h3>
          <small className="muted">Se renuevan a medianoche</small>
        </div>
        {p.missions.items.map((m, i) => {
          const def = MISSIONS[m.id]
          const ready = m.progress >= def.target && !m.claimed
          const Icon = MISSION_ICON[m.id]
          return (
            <motion.div key={m.id} className={`mission${m.claimed ? ' claimed' : ''}${ready ? ' ready' : ''}`} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}>
              <span className="mission-ico"><Icon size={18} /></span>
              <div className="mission-body">
                <b>{def.label}</b>
                <div className="mission-prog">
                  <Progress value={m.progress} max={def.target} color={m.claimed ? 'var(--muted)' : 'var(--gold)'} height={7} />
                  <small>{m.progress}/{def.target}</small>
                </div>
              </div>
              {m.claimed ? (
                <span className="mission-done"><Check size={16} strokeWidth={3} /></span>
              ) : (
                <Press className={`claim${ready ? ' ready' : ''}`} disabled={!ready} onClick={() => actions.claimMission(m.id)}>
                  <Gem size={13} />{def.gems}
                </Press>
              )}
            </motion.div>
          )
        })}
      </section>

      {/* Streak */}
      <section className="card streak">
        <div className={`streak-flame${streak.todayDone ? ' lit' : ''}`}><Flame size={34} fill="currentColor" /><b>{streak.count}</b></div>
        <div className="streak-body">
          <h3>{streak.count === 0 ? 'Empieza tu racha hoy' : !streak.todayDone ? '¡Juega hoy para no perderla!' : streak.count === 1 ? '¡1 día de racha!' : `¡${streak.count} días de racha!`}</h3>
          <div className="streak-week">
            {Array.from({ length: 7 }, (_, i) => {
              const d = new Date(); d.setDate(d.getDate() - (6 - i))
              const lit = i <= streak.end && i > streak.end - streak.count
              return <span key={i} className={`${lit ? 'lit' : ''}${i === 6 ? ' today' : ''}`}>{'DLMXJVS'[d.getDay()]}</span>
            })}
          </div>
          <small className="muted">Mejor racha: {p.streak.best} días</small>
        </div>
      </section>

      {/* Story teaser */}
      {chapterIdx >= 0 && (
        <TiltCard className="story-teaser" onClick={() => onStory(chapterIdx)}>
          <Scene scene={CHAPTERS[chapterIdx].scene} />
          <div className="story-teaser-fade" />
          <div className="story-teaser-text">
            <small>{CHAPTERS[chapterIdx].era} · {CHAPTERS[chapterIdx].year}</small>
            <b>{CHAPTERS[chapterIdx].title}</b>
          </div>
          <span className="chip gold"><BookOpen size={13} /> Historia</span>
        </TiltCard>
      )}

      {/* Rating card */}
      <section className="card rating" onClick={() => goTab('jugar')}>
        <div className="card-head">
          <h3>Tu ELO</h3>
          <span className="tier-pill" style={{ ['--tc' as string]: tier.color }}>{tier.name}</span>
        </div>
        <div className="rating-row">
          <b className="rating-num">{p.elo}</b>
          <Sparkline data={p.eloHistory} />
        </div>
        <div className="rating-foot muted">
          <span>Récord {p.peakElo}</span>
          <span>{p.stats.wins}V · {p.stats.draws}T · {p.stats.losses}D</span>
          <span className="link">Escalera <MapIcon size={13} /></span>
        </div>
      </section>

      <div className="stars-summary">
        <Stars n={3} size={14} /> <span>{Object.values(p.stars).reduce((a, b) => a + b, 0)} estrellas reunidas</span>
      </div>
    </div>
  )
}

export function Sparkline({ data, w = 170, h = 48 }: { data: number[]; w?: number; h?: number }) {
  const pts = data.length > 1 ? data : [data[0] ?? 0, data[0] ?? 0]
  const min = Math.min(...pts) - 10, max = Math.max(...pts) + 10
  const xy = pts.map((v, i) => [(i / (pts.length - 1)) * w, h - ((v - min) / (max - min)) * h] as const)
  const d = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  const up = pts[pts.length - 1] >= pts[0]
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id="spark-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={up ? '#35d07f' : '#ff6b6b'} stopOpacity=".35" /><stop offset="1" stopColor={up ? '#35d07f' : '#ff6b6b'} stopOpacity="0" /></linearGradient>
      </defs>
      <path d={`${d} L${w} ${h} L0 ${h}z`} fill="url(#spark-g)" />
      <path className="spark-line" pathLength={1} d={d} fill="none" stroke={up ? '#35d07f' : '#ff6b6b'} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={xy[xy.length - 1][0]} cy={xy[xy.length - 1][1]} r="3.5" fill={up ? '#35d07f' : '#ff6b6b'} />
    </svg>
  )
}
