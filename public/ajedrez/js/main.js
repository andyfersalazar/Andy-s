import { S, save, sync, onReward } from './store.js'
import { $, ic, pc, look, show, toast, sheet, btn, refresh, here, TABS } from './ui.js'
import { play } from './fx.js'
import * as E from './engine.js'
import './play.js'; import './review.js'; import './train.js'; import './learn.js'; import './home.js'
$('#nav').innerHTML = TABS.map(t => `<a href="#${t}">${ic(t)}<span>${t[0].toUpperCase() + t.slice(1)}</span></a>`).join('')
onReward(({ up, won, first }) => {
  if (up) setTimeout(() => { play('win'); toast(`${pc('w' + up.piece)}Nuevo nivel: ${up.name}`, '', 3400) }, 900)
  won.forEach((a, i) => setTimeout(() => { play('star'); toast(`${ic('star')}Logro: ${a[1]}`, '', 3400) }, 1500 + i * 700))
})
const start = () => show(location.hash.slice(1) || 'hoy')
await Promise.race([look(), new Promise(r => setTimeout(r, 1500))]); start()
// El motor se prepara en un momento libre para que la primera jugada sea inmediata
;(window.requestIdleCallback || (f => setTimeout(f, 1200)))(() => E.boot(), { timeout: 4000 })
sync(() => { look(); if (TABS.includes(here())) refresh() })
if (location.hostname.endsWith('github.io') || location.hostname === 'localhost') navigator.serviceWorker?.register('sw.js').catch(() => {})
