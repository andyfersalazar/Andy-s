import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Check, Info } from 'lucide-react'
import { onNotice, type Notice } from '../state/store'
import { haptic, sfx } from '../lib/sound'
import { Confetti, ICONS, Press } from './kit'

let nid = 0

/** Global layer for toasts (achievements, missions) and the level-up celebration. */
export function Notices() {
  const [toasts, setToasts] = useState<(Notice & { id: number })[]>([])
  const [level, setLevel] = useState<number | null>(null)
  const [fire, setFire] = useState(0)

  useEffect(() => onNotice(n => {
    if (n.kind === 'level') {
      // let any result screen settle first
      setTimeout(() => { setLevel(n.level); setFire(f => f + 1); sfx.levelUp(); haptic([20, 40, 20, 40, 60]) }, 900)
      return
    }
    const id = ++nid
    setTimeout(() => {
      setToasts(t => [...t, { ...n, id }])
      if (n.kind === 'achievement') { sfx.success(); haptic([15, 30, 15]) } else sfx.coin()
    }, n.kind === 'achievement' ? 1300 : 200)
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4600)
  }), [])

  return (
    <>
      <div className="toasts" aria-live="polite">
        <AnimatePresence>
          {toasts.map(t => {
            const Icon = t.kind === 'achievement' ? ICONS[t.a.icon] ?? Check : t.kind === 'mission' ? Check : Info
            return (
              <motion.div
                key={t.id}
                layout
                className={`toast ${t.kind}`}
                initial={{ y: -60, opacity: 0, scale: 0.9 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: -40, opacity: 0, scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                onClick={() => setToasts(x => x.filter(y => y.id !== t.id))}
              >
                <span className="toast-ico"><Icon size={20} /></span>
                <span className="toast-txt">
                  <small>{t.kind === 'achievement' ? 'Logro desbloqueado' : t.kind === 'mission' ? 'Misión completada' : 'Aviso'}</small>
                  <b>{t.kind === 'achievement' ? t.a.name : t.kind === 'mission' ? t.label : t.kind === 'info' ? t.text : ''}</b>
                </span>
                {t.kind === 'achievement' && <span className="toast-shine" />}
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {level != null && (
          <motion.div className="levelup" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setLevel(null)}>
            <Confetti fire={fire} />
            <motion.div className="levelup-card" initial={{ scale: 0.6, y: 40 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }}>
              <div className="levelup-rays" />
              <small>¡Subes de nivel!</small>
              <motion.div className="levelup-num" initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.25, type: 'spring', stiffness: 260, damping: 12 }}>
                {level}
              </motion.div>
              <p>Cada nivel te acerca a la leyenda.</p>
              <Press className="btn primary" onClick={() => setLevel(null)}>¡Genial!</Press>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
