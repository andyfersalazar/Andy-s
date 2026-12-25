import { S, save, sync, onReward, guard, streak, week, monday, weak } from './store.js'
import { $, ic, pc, look, show, toast, sheet, btn, refresh, here, TABS } from './ui.js'
import { play } from './fx.js'
import * as E from './engine.js'
import './play.js'; import './mail.js'; import './review.js'; import { puzzles } from './train.js'; import './armar.js'; import './learn.js'; import { recap } from './progreso.js'; import './home.js'
import { rankUp, stageDone, streakUp } from './scenes.js'
import { fresh, closePlan } from './path.js'
$('#nav').innerHTML = TABS.map(t => `<a href="#${t}"><b>${ic(t)}${ic(t, 'fill')}</b><span>${t[0].toUpperCase() + t.slice(1)}</span></a>`).join('')
let nested = false
onReward(({ up, won, first, ice, from }) => {
  if (up) up.piece !== from.piece ? setTimeout(() => rankUp(from, up), 1400) : setTimeout(() => { play('win'); toast(`${ic(up.piece)}Nuevo nivel: ${up.name}`, '', 3400) }, 900)
  const n = first ? streak() : 0; if (n === 3 || (n && n % 7 === 0) || n === 30 || n === 100) setTimeout(() => streakUp(n, ice), 1500)
  const f = fresh(); if (f) setTimeout(() => stageDone(f.s.name, f.next?.name), 1600)
  if (!nested) { nested = true; if (closePlan()) setTimeout(() => { play('win'); toast(`${ic('check')}Plan del día completo. +30 XP`, '', 3400) }, 2400); nested = false }
  won.forEach((a, i) => setTimeout(() => { play('star'); toast(`${ic('star', 'fill')}Logro: ${a[1]}`, '', 3400) }, 1500 + i * 700))
})
const start = () => show(location.hash.slice(1) || 'hoy')
look(); const saved = guard(); start() // las piezas y el resto llegan mientras ya se ve la pantalla
if (saved) toast(`${ic('ice')}Un protector salvó tu racha`, '', 3800)
if (S.wk !== monday()) { const had = S.wk; S.wk = monday(); save(); if (had && week(1).days && here() === 'hoy') setTimeout(() => here() === 'hoy' && !$('.sheet') && recap(1), 900) }
// El motor se prepara en un momento libre para que la primera jugada sea inmediata
;addEventListener('load', () => setTimeout(() => (window.requestIdleCallback || setTimeout)(() => { E.boot(); puzzles().catch(() => {}) }), 1800))
if (document.readyState === 'complete') dispatchEvent(new Event('load'))
sync(() => { look(); if (TABS.includes(here())) refresh() })
if (location.hostname.endsWith('github.io') || location.hostname === 'localhost') navigator.serviceWorker?.register('sw.js').catch(() => {})
