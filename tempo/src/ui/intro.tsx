import { useState } from 'preact/hooks'
import { Icon } from './kit.tsx'
import { set } from '../state/store.ts'
import { go } from './router.ts'
const L: [string, string, string, number, number, string][] = [
  ['chess', 'Estoy empezando', 'Te enseño a mover las piezas desde cero', 400, 500, 'leccion-peon'],
  ['chess-knight', 'Sé jugar', 'Conozco las reglas y juego de vez en cuando', 800, 900, ''],
  ['chess-queen', 'Juego en un club o en línea', 'Mejor una prueba corta para situarme', 1400, 1500, 'ejercicio-nivel'],
]
export function Intro() {
  const [k, set_] = useState(1)
  const start = () => { const [, , , e, p, to] = L[k]; set(s => { s.intro = true; s.elo = s.peak = e; s.pz = p; s.level = k }); if (to) go(to) }
  return <div class="scr"><div class="wrap" style="display:flex;flex-direction:column;min-height:100%">
    <div style="padding:28px 0 20px"><h1>¿Cuánto ajedrez sabes?</h1><p class="mute" style="margin-top:8px">Así elijo tus rivales y ejercicios. Se irá ajustando solo.</p></div>
    <div role="radiogroup" aria-label="Tu nivel" class="stack" style="flex:1;align-content:start">{L.map(([i, t, d], n) => <button key={t} role="radio" aria-checked={n === k} class="row" style={{ border: '2px solid ' + (n === k ? 'var(--accent)' : 'var(--line)'), borderRadius: 'var(--r)', padding: '14px 16px' }} onClick={() => set_(n)}><Icon n={n === k && i !== 'chess' ? i + '-f' : i} c={n === k ? 'ac' : ''} /><div class="t"><b>{t}</b><span>{d}</span></div></button>)}</div>
    <button class="btn" style="margin-top:20px" onClick={start}>Empezar</button>
    <p class="mute xs cen" style="margin:12px 0 4px">Sin cuentas ni publicidad. Todo se guarda en tu móvil.</p>
  </div></div>
}
