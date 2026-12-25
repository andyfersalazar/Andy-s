import './ui/style.css'
import { render } from 'preact'
import { App, preload } from './ui/app.tsx'
import { applySettings } from './ui/kit.tsx'
import { prepare } from './board/sound.ts'
import { damaged, S } from './state/store.ts'

void applySettings()
const root = document.getElementById('app')!
root.textContent = ''
render(<App />, root)
document.documentElement.dataset.ready = '1'
performance.mark('lista')

const idle = (f: () => void, t: number) => 'requestIdleCallback' in window ? setTimeout(() => requestIdleCallback(f, { timeout: 2000 }), t) : setTimeout(f, t)
idle(() => {
  preload('jugar', 'partida', 'ejercicio', 'entrenar', 'progreso')
  void import('./state/backup.ts').then(b => { if (damaged || S.games + S.pzN === 0) void b.recover() })
  setTimeout(prepare, 600)
}, 700)
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
  addEventListener('load', () => setTimeout(() => navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(r => r.active?.postMessage('todo')).catch(() => { /* alojamiento sin service worker */ }), 1200))
}
