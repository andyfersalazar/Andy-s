import { motion } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Crown, Lock, Play, Shuffle, Users, Zap } from 'lucide-react'
import { BOTS, TIERS, tierFor } from '../data/bots'
import type { Bot } from '../data/types'
import { isBotUnlocked, recommendedBot, useProfile } from '../state/store'
import { haptic, sfx } from '../lib/sound'
import { Avatar, Press, Sheet, TiltCard } from '../ui/kit'
import { TIME_CONTROLS, type GameMode, type TimeControl } from './GameScreen'

const ROW = 92

export function Ladder({ onPlay }: { onPlay: (m: GameMode) => void }) {
  const p = useProfile()
  const [sel, setSel] = useState<Bot | null>(null)
  const meRef = useRef<HTMLDivElement>(null)
  const bots = [...BOTS].reverse() // strongest on top: you climb upward
  const recommended = recommendedBot(p)

  // Player marker position: interpolate between rungs by ELO
  const markerY = useMemo(() => {
    const elos = bots.map(b => b.elo)
    if (p.elo >= elos[0]) return 0
    if (p.elo <= elos[elos.length - 1]) return (elos.length - 1) * ROW + ROW * 0.4
    for (let i = 0; i < elos.length - 1; i++) {
      if (p.elo <= elos[i] && p.elo >= elos[i + 1]) {
        const t = (elos[i] - p.elo) / (elos[i] - elos[i + 1])
        return (i + t) * ROW
      }
    }
    return 0
  }, [p.elo, bots])

  useEffect(() => {
    const t = setTimeout(() => meRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 250)
    return () => clearTimeout(t)
  }, [])

  const tier = tierFor(p.elo)

  return (
    <div className="page ladder">
      <header className="page-head">
        <h1>Jugar</h1>
        <p className="muted">Escala la montaña de rivales. Cada victoria mueve tu ELO.</p>
      </header>

      <div className="quick-grid">
        <TiltCard className="quick-card primary" onClick={() => setSel(recommended)}>
          <div className="quick-ico"><Zap size={22} /></div>
          <b>Partida rápida</b>
          <small>vs {recommended.name} · {recommended.elo}</small>
        </TiltCard>
        <TiltCard className="quick-card" onClick={() => onPlay({ kind: 'local', time: TIME_CONTROLS[0] })}>
          <div className="quick-ico"><Users size={22} /></div>
          <b>Dos jugadores</b>
          <small>En el mismo teléfono</small>
        </TiltCard>
      </div>

      <div className="elo-card" style={{ ['--tc' as string]: tier.color }}>
        <div>
          <small>Tu ELO</small>
          <b>{p.elo}</b>
          <span className="tier-name">{tier.name}</span>
        </div>
        <TierTrack elo={p.elo} />
      </div>

      <h2 className="section-title">Escalera de rivales</h2>
      <div className="ladder-map" style={{ height: bots.length * ROW + 30 }}>
        {/* tier bands */}
        {TIERS.map(t => {
          const inTier = bots.map((b, i) => ({ b, i })).filter(({ b }) => tierFor(b.elo).name === t.name)
          if (!inTier.length) return null
          const top = inTier[0].i * ROW, h = inTier.length * ROW
          return (
            <div key={t.name} className="tier-band" style={{ top, height: h, ['--tc' as string]: t.color }}>
              <span>{t.name}</span>
            </div>
          )
        })}
        <div className="ladder-rail" />

        {bots.map((b, i) => {
          const idx = BOTS.indexOf(b)
          const unlocked = isBotUnlocked(p, idx)
          const beaten = !!p.botsBeaten[b.id]
          return (
            <motion.button
              key={b.id}
              className={`rung${unlocked ? '' : ' locked'}${beaten ? ' beaten' : ''}`}
              style={{ top: i * ROW }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                if (!unlocked) { sfx.illegal(); haptic([10, 30, 10]); return }
                sfx.select(); haptic(8); setSel(b)
              }}
            >
              <div className="rung-av">
                <Avatar hue={unlocked ? b.hue : 0} piece={b.piece} size={52} className={unlocked ? '' : 'grey'} />
                {beaten && <span className="rung-crown"><Crown size={12} fill="currentColor" /></span>}
                {!unlocked && <span className="rung-lock"><Lock size={14} /></span>}
              </div>
              <div className="rung-info">
                <b>{b.name}</b>
                <small>{b.title}</small>
              </div>
              <div className="rung-elo">{b.elo}</div>
            </motion.button>
          )
        })}

        <motion.div
          ref={meRef}
          className="me-marker"
          initial={false}
          animate={{ top: markerY + ROW / 2 - 18 }}
          transition={{ type: 'spring', stiffness: 120, damping: 18 }}
        >
          <Avatar hue={p.avatarHue} piece="k" size={40} ring="var(--gold)" />
          <span>Tú</span>
        </motion.div>
      </div>

      <BotSheet bot={sel} onClose={() => setSel(null)} onPlay={m => { setSel(null); onPlay(m) }} />
    </div>
  )
}

function TierTrack({ elo }: { elo: number }) {
  const max = 2700
  return (
    <div className="tier-track">
      {TIERS.map((t, i) => {
        const next = TIERS[i + 1]?.min ?? max
        return <span key={t.name} style={{ flex: next - t.min, background: t.color, opacity: elo >= t.min ? 1 : 0.22 }} />
      })}
      <motion.i initial={{ left: 0 }} animate={{ left: `${Math.min(100, (elo / max) * 100)}%` }} transition={{ duration: 1, ease: [0.2, 0.8, 0.2, 1] }} />
    </div>
  )
}

function BotSheet({ bot, onClose, onPlay }: { bot: Bot | null; onClose: () => void; onPlay: (m: GameMode) => void }) {
  const p = useProfile()
  const [color, setColor] = useState<'w' | 'r' | 'b'>('w')
  const [tc, setTc] = useState<TimeControl>(TIME_CONTROLS[0])
  if (!bot) return <Sheet open={false} onClose={onClose}>{null}</Sheet>
  const exp = 1 / (1 + Math.pow(10, (bot.elo - p.elo) / 400))
  const start = () => {
    const c: 'w' | 'b' = color === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : color
    onPlay({ kind: 'bot', botId: bot.id, color: c, time: tc })
  }
  return (
    <Sheet open={!!bot} onClose={onClose}>
      <div className="sheet-body">
        <div className="bot-head">
          <motion.div initial={{ scale: 0.6, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 15 }}>
            <Avatar hue={bot.hue} piece={bot.piece} size={84} ring={tierFor(bot.elo).color} />
          </motion.div>
          <div>
            <h3>{bot.name}</h3>
            <small style={{ color: tierFor(bot.elo).color }}>{bot.title} · {bot.elo}</small>
            <p className="bot-quote">«{bot.lines.hello[0]}»</p>
          </div>
        </div>
        <p className="muted">{bot.bio}</p>
        <div className="odds">
          <span>Probabilidad de ganar</span>
          <div className="odds-bar"><motion.i initial={{ width: 0 }} animate={{ width: `${exp * 100}%` }} transition={{ duration: 0.8 }} /></div>
          <b>{Math.round(exp * 100)}%</b>
        </div>

        <label className="seg-label">Color</label>
        <div className="seg">
          {([['w', 'Blancas'], ['r', 'Aleatorio'], ['b', 'Negras']] as const).map(([k, l]) => (
            <button key={k} className={color === k ? 'on' : ''} onClick={() => { setColor(k); sfx.tap(); haptic(4) }}>
              {k === 'r' ? <Shuffle size={14} /> : <span className={`turn-dot ${k}`} />} {l}
              {color === k && <motion.span layoutId="seg-color" className="seg-bg" />}
            </button>
          ))}
        </div>
        <label className="seg-label">Ritmo</label>
        <div className="seg">
          {TIME_CONTROLS.map(t => (
            <button key={t.id} className={tc.id === t.id ? 'on' : ''} onClick={() => { setTc(t); sfx.tap(); haptic(4) }}>
              {t.label}
              {tc.id === t.id && <motion.span layoutId="seg-tc" className="seg-bg" />}
            </button>
          ))}
        </div>
        <Press className="btn primary block" onClick={start}><Play size={18} fill="currentColor" /> Jugar contra {bot.name}</Press>
      </div>
    </Sheet>
  )
}
