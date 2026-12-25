import { type ComponentType } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { Icon, toast } from './kit.tsx'
import { useRoute, type Route } from './router.ts'
import { Today } from './today.tsx'
import { onAch } from '../state/progress.ts'

type Scr = ComponentType<{ arg: string }>
const LAZY: Record<string, () => Promise<Scr>> = {
  jugar: () => import('./play.tsx').then(m => m.Play), partida: () => import('./game.tsx').then(m => m.GameScreen), entrenar: () => import('./train.tsx').then(m => m.Train), progreso: () => import('./progress.tsx').then(m => m.Progress),
  revision: () => import('./review.tsx').then(m => m.Review), ejercicio: () => import('./puzzle.tsx').then(m => m.Puzzle), leccion: () => import('./lesson.tsx').then(m => m.LessonScreen), apertura: () => import('./opening.tsx').then(m => m.OpeningScreen),
  maestra: () => import('./master.tsx').then(m => m.Master), editor: () => import('./editor.tsx').then(m => m.Editor), ajustes: () => import('./settings.tsx').then(m => m.SettingsScreen), amigo: () => import('./friend.tsx').then(m => m.Friend), p: () => import('./friend.tsx').then(m => m.Friend),
}
const TABS = [['hoy', 'Hoy', 'sun'], ['jugar', 'Jugar', 'chess-knight'], ['entrenar', 'Entrenar', 'barbell'], ['progreso', 'Progreso', 'chart-line']] as const
const loaded: Record<string, Scr> = {}
export function preload(...n: string[]) { for (const k of n) if (!loaded[k]) void LAZY[k]().then(c => { loaded[k] = c }).catch(() => {}) }

function Screen({ r }: { r: Route }) {
  const [, tick] = useState(0), [err, setErr] = useState(false), C = r.name === 'hoy' || !LAZY[r.name] ? Today : loaded[r.name]
  useEffect(() => { setErr(false); if (!C) LAZY[r.name]().then(c => { loaded[r.name] = c; tick(n => n + 1) }).catch(() => setErr(true)) }, [r.name])
  if (err) return <div class="scr"><div class="wrap gap cen" style="padding-top:30vh"><p>No se pudo cargar esta pantalla. Comprueba la conexión.</p><button class="btn" onClick={() => location.reload()}>Reintentar</button></div></div>
  return C ? <C arg={r.arg} key={r.name + r.arg} /> : <div class="scr" aria-busy="true" />
}
export function App() {
  const r = useRoute(), tab = TABS.some(t => t[0] === r.name) || !LAZY[r.name] ? (LAZY[r.name] ? r.name : 'hoy') : null
  useEffect(() => { onAch.f = a => toast(`Logro: ${a.name}`, a.icon) }, [])
  useEffect(() => { document.title = (TABS.find(t => t[0] === r.name)?.[1] ?? 'Tempo') + (tab ? ' · Tempo' : '') }, [r.name])
  return <><main style="display:contents"><Screen r={r} /></main>
    {tab && <nav class="tabs" aria-label="Principal">{TABS.map(([k, t, i]) => <a key={k} href={'#' + k} aria-current={k === tab ? 'page' : undefined}><Icon n={k === tab && (i === 'sun' || i === 'chess-knight') ? i + '-f' : i} />{t}</a>)}</nav>}</>
}
