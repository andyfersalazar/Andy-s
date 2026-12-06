import { motion } from 'framer-motion'
import { useState } from 'react'
import { Check, Lock, Pencil, RotateCcw } from 'lucide-react'
import { CHAPTERS } from '../data/story'
import { tierFor } from '../data/bots'
import { ACHIEVEMENTS, actions, levelInfo, liveStreak, totalStars, useProfile, type BoardTheme } from '../state/store'
import { haptic, sfx, unlockAudio } from '../lib/sound'
import { Avatar, CountUp, ICONS, Press, Progress, RELIC_ICONS, Sheet } from '../ui/kit'
import { MiniBoard } from '../ui/MiniBoard'
import { Sparkline } from './Home'

const THEMES: { id: BoardTheme; name: string }[] = [
  { id: 'esmeralda', name: 'Esmeralda' },
  { id: 'nogal', name: 'Nogal' },
  { id: 'oceano', name: 'Océano' },
  { id: 'grafito', name: 'Grafito' },
  { id: 'coral', name: 'Coral' },
]
const PREVIEW = { e4: 'P' as const, d5: 'p' as const, f3: 'N' as const, c6: 'n' as const }
const HUES = [145, 200, 30, 330, 260, 0, 48, 175]

export function Profile() {
  const p = useProfile()
  const lv = levelInfo(p.xp)
  const tier = tierFor(p.elo)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(p.name)
  const [confirmReset, setConfirmReset] = useState(false)
  const winRate = p.stats.games ? Math.round((p.stats.wins / p.stats.games) * 100) : 0
  const streak = liveStreak(p)

  const toggle = (k: 'sound' | 'haptics' | 'coords' | 'legal' | 'evalBar') => {
    actions.setSettings({ [k]: !p.settings[k] })
    if (k === 'sound') unlockAudio()
    sfx.tap(); haptic(6)
  }

  const stats = [
    { label: 'Partidas', v: p.stats.games },
    { label: 'Victorias', v: p.stats.wins },
    { label: '% victorias', v: winRate, suffix: '%' },
    { label: 'Retos', v: p.stats.puzzles },
    { label: 'Estrellas', v: totalStars(p) },
    { label: 'Racha máx.', v: p.streak.best },
  ]

  return (
    <div className="page profile">
      <section className="profile-card" style={{ ['--tc' as string]: tier.color }}>
        <motion.button
          className="profile-av"
          whileTap={{ scale: 0.9, rotate: -8 }}
          onClick={() => {
            const i = HUES.indexOf(p.avatarHue)
            actions.setAvatar(HUES[(i + 1) % HUES.length])
            sfx.select(); haptic(8)
          }}
          aria-label="Cambiar color"
        >
          <Avatar hue={p.avatarHue} piece="k" size={84} ring={tier.color} />
        </motion.button>
        {editing ? (
          <form className="name-edit" onSubmit={e => { e.preventDefault(); actions.rename(name); setEditing(false); sfx.success() }}>
            <input autoFocus value={name} maxLength={18} onChange={e => setName(e.target.value)} onBlur={() => { actions.rename(name); setEditing(false) }} aria-label="Nombre" />
            <button type="submit" aria-label="Guardar"><Check size={18} /></button>
          </form>
        ) : (
          <button className="profile-name" onClick={() => { setName(p.name); setEditing(true) }}>
            {p.name} <Pencil size={14} />
          </button>
        )}
        <span className="tier-pill" style={{ ['--tc' as string]: tier.color }}>{tier.name} · {p.elo}</span>
        <div className="xp-line">
          <span className="lvl">Nivel {lv.level}</span>
          <Progress value={lv.into} max={lv.span} color="var(--gold)" />
          <small>{lv.into}/{lv.span} XP</small>
        </div>
      </section>

      <div className="stat-grid">
        {stats.map((s, i) => (
          <motion.div key={s.label} className="stat" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
            <b><CountUp value={s.v} from={0} duration={0.9} />{s.suffix}</b>
            <small>{s.label}</small>
          </motion.div>
        ))}
      </div>

      <section className="card">
        <div className="card-head"><h3>Evolución del ELO</h3><small className="muted">Récord {p.peakElo} · racha {streak.count}</small></div>
        <div className="elo-chart"><Sparkline data={p.eloHistory} w={320} h={90} /></div>
      </section>

      <section className="card">
        <div className="card-head"><h3>Logros</h3><small className="muted">{Object.keys(p.achievements).length}/{ACHIEVEMENTS.length}</small></div>
        <div className="badge-grid">
          {ACHIEVEMENTS.map(a => {
            const got = !!p.achievements[a.id]
            const Icon = ICONS[a.icon]
            return (
              <div key={a.id} className={`badge${got ? ' got' : ''}`} title={a.desc}>
                <span className="badge-ico">{got ? <Icon size={22} /> : <Lock size={16} />}</span>
                <b>{a.name}</b>
                <small>{a.desc}</small>
              </div>
            )
          })}
        </div>
      </section>

      <section className="card">
        <div className="card-head"><h3>Reliquias de la crónica</h3><small className="muted">{Object.keys(p.story).length}/{CHAPTERS.length}</small></div>
        <div className="relic-list">
          {CHAPTERS.map((c, i) => {
            const got = !!p.story[c.id]
            const Icon = RELIC_ICONS[i % RELIC_ICONS.length]
            return (
              <div key={c.id} className={`relic-row${got ? ' got' : ''}`}>
                <span className="relic-ico"><Icon size={18} /></span>
                <div><b>{got ? c.relic.name : 'Reliquia oculta'}</b><small>{got ? c.relic.desc : `${c.era}: ${c.title}`}</small></div>
              </div>
            )
          })}
        </div>
      </section>

      <section className="card settings">
        <div className="card-head"><h3>Ajustes</h3></div>
        {([
          ['sound', 'Sonido'],
          ['haptics', 'Vibración'],
          ['coords', 'Coordenadas del tablero'],
          ['legal', 'Mostrar jugadas legales'],
          ['evalBar', 'Barra de evaluación en partidas'],
        ] as const).map(([k, l]) => (
          <button key={k} className="toggle-row" onClick={() => toggle(k)} role="switch" aria-checked={p.settings[k]}>
            <span>{l}</span>
            <span className={`switch${p.settings[k] ? ' on' : ''}`}><motion.i layout transition={{ type: 'spring', stiffness: 600, damping: 32 }} /></span>
          </button>
        ))}
        <div className="theme-label">Tablero</div>
        <div className="theme-picker">
          {THEMES.map(t => (
            <button key={t.id} className={`theme-opt${p.settings.board === t.id ? ' on' : ''}`} onClick={() => { actions.setSettings({ board: t.id }); sfx.select(); haptic(6) }}>
              <MiniBoard position={PREVIEW} theme={t.id} className="theme-mini" />
              <span>{t.name}</span>
            </button>
          ))}
        </div>
        <Press className="btn ghost danger-text block" onClick={() => setConfirmReset(true)}><RotateCcw size={16} /> Borrar progreso</Press>
      </section>

      <p className="credits muted">Gambito · motor de ajedrez propio en el navegador · sin anuncios, sin cuentas.</p>

      <Sheet open={confirmReset} onClose={() => setConfirmReset(false)}>
        <div className="sheet-body center">
          <div className="sheet-icon warn"><RotateCcw size={26} /></div>
          <h3>¿Borrar todo el progreso?</h3>
          <p className="muted">Perderás ELO, estrellas, logros y reliquias. No se puede deshacer.</p>
          <div className="row gap">
            <Press className="btn ghost" onClick={() => setConfirmReset(false)}>Cancelar</Press>
            <Press className="btn danger" onClick={() => { actions.reset(); setConfirmReset(false) }}>Borrar</Press>
          </div>
        </div>
      </Sheet>
    </div>
  )
}
