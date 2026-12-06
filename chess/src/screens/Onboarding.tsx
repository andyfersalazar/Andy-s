import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { PieceSvg } from '../board/Pieces'
import type { PieceChar } from '../data/types'
import { actions } from '../state/store'
import { haptic, sfx, unlockAudio } from '../lib/sound'
import { Avatar, Press } from '../ui/kit'

const LEVELS = [
  { elo: 400, title: 'Soy nuevo', desc: 'Estoy aprendiendo cómo se mueven las piezas.', piece: 'P' },
  { elo: 800, title: 'Conozco las reglas', desc: 'Juego de vez en cuando con amigos.', piece: 'N' },
  { elo: 1200, title: 'Juego a menudo', desc: 'Conozco aperturas y tácticas básicas.', piece: 'B' },
  { elo: 1600, title: 'Soy fuerte', desc: 'Juego torneos o compito en línea.', piece: 'Q' },
] as const
const HUES = [145, 200, 30, 330, 260, 48]
const FLOAT: PieceChar[] = ['K', 'q', 'N', 'b', 'R', 'p', 'Q', 'n']

export function Onboarding() {
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [lvl, setLvl] = useState(1)
  const [hue, setHue] = useState(145)

  const next = () => { unlockAudio(); sfx.whoosh(); haptic(8); setStep(s => s + 1) }
  const finish = () => { sfx.success(); haptic([20, 40, 20]); actions.onboard(name, LEVELS[lvl].elo, hue) }

  return (
    <div className="onboard">
      <div className="onboard-bg" aria-hidden="true">
        {FLOAT.map((p, i) => (
          <motion.div
            key={i}
            className="float-piece"
            style={{ left: `${(i * 13 + 5) % 92}%`, top: `${(i * 23 + 8) % 80}%` }}
            animate={{ y: [0, -18, 0], rotate: [0, i % 2 ? 8 : -8, 0] }}
            transition={{ duration: 5 + (i % 3), repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 }}
          >
            <PieceSvg piece={p} />
          </motion.div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {step === 0 && (
          <motion.div key="s0" className="onboard-step" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -30 }}>
            <motion.div className="logo" initial={{ scale: 0.5, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 12 }}>
              <PieceSvg piece="N" />
            </motion.div>
            <h1 className="brand">Gambito</h1>
            <p className="lead">Aprende, juega y escala. Retos, historia y rivales que crecen contigo.</p>
            <Press className="btn primary block lg" onClick={next}>Empezar <ChevronRight size={20} /></Press>
          </motion.div>
        )}
        {step === 1 && (
          <motion.form key="s1" className="onboard-step" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} onSubmit={e => { e.preventDefault(); next() }}>
            <h2>¿Cómo te llamas?</h2>
            <p className="muted">Así te saludarán tus rivales.</p>
            <input className="big-input" autoFocus value={name} maxLength={18} placeholder="Tu nombre" onChange={e => setName(e.target.value)} aria-label="Tu nombre" />
            <div className="hue-row">
              {HUES.map(h => (
                <motion.button type="button" key={h} whileTap={{ scale: 0.85 }} className={`hue-opt${hue === h ? ' on' : ''}`} onClick={() => { setHue(h); sfx.select(); haptic(5) }} aria-label={`Color ${h}`}>
                  <Avatar hue={h} piece="k" size={44} />
                </motion.button>
              ))}
            </div>
            <Press className="btn primary block lg" type="submit" disabled={!name.trim()}>Continuar <ChevronRight size={20} /></Press>
          </motion.form>
        )}
        {step === 2 && (
          <motion.div key="s2" className="onboard-step" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}>
            <h2>¿Cuál es tu nivel?</h2>
            <p className="muted">Fijaremos tu ELO inicial. Se ajustará solo al jugar.</p>
            <div className="level-list">
              {LEVELS.map((l, i) => (
                <motion.button
                  key={l.elo}
                  className={`level-opt${lvl === i ? ' on' : ''}`}
                  whileTap={{ scale: 0.97 }}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  onClick={() => { setLvl(i); sfx.select(); haptic(5) }}
                >
                  <span className="level-piece"><PieceSvg piece={l.piece} /></span>
                  <span className="level-txt"><b>{l.title}</b><small>{l.desc}</small></span>
                  <span className="level-elo">{l.elo}</span>
                </motion.button>
              ))}
            </div>
            <Press className="btn primary block lg" onClick={finish}>¡A jugar!</Press>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="onboard-dots">{[0, 1, 2].map(i => <span key={i} className={i === step ? 'on' : ''} />)}</div>
    </div>
  )
}
