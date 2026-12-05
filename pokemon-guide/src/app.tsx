import { useEffect, useState } from 'preact/hooks'
import type { FunctionComponent } from 'preact'
import { route } from './lib/router'
import { refreshRates } from './lib/currency'
import { ccyOpen } from './components/TopBar'
import { Icon } from './components/Icon'
import { Toasts } from './components/ui'
import { CurrencySheet } from './components/CurrencySheet'
import { Home } from './routes/Home'

// Carga diferida por ruta: el primer render solo descarga Inicio.
function lazy(load: () => Promise<{ default: FunctionComponent<any> }>) {
  let C: FunctionComponent<any> | null = null
  let p: Promise<unknown> | null = null
  const prefetch = () => (p ??= load().then((m) => (C = m.default)))
  const L: FunctionComponent<any> & { prefetch?: () => void } = (props) => {
    const [, force] = useState(0)
    useEffect(() => { if (!C) prefetch().then(() => force(1)) }, [])
    return C ? <C {...props} /> : <div class="page" aria-busy="true"><div class="spin" style="margin:40px auto" /></div>
  }
  L.prefetch = prefetch
  return L
}
const Explore = lazy(() => import('./routes/Explore'))
const SetPage = lazy(() => import('./routes/SetPage'))
const CardDetail = lazy(() => import('./routes/CardDetail'))
const Buy = lazy(() => import('./routes/Buy'))
const Guide = lazy(() => import('./routes/Guide'))
const Tools = lazy(() => import('./routes/Tools'))
const Portfolio = lazy(() => import('./routes/Portfolio'))

const TABS = [
  { id: '', label: 'Inicio', icon: 'home' },
  { id: 'explorar', label: 'Explorar', icon: 'search' },
  { id: 'productos', label: 'Comprar', icon: 'bag' },
  { id: 'guia', label: 'Guía', icon: 'book' },
  { id: 'portafolio', label: 'Portafolio', icon: 'wallet' },
]
const TAB_OF: Record<string, string> = { set: 'explorar', herramientas: 'productos' }

let base = route.value.path[0] === 'carta' ? { path: [] as string[], raw: '' } : route.value

export function App() {
  useEffect(() => {
    refreshRates()
    const onVis = () => document.visibilityState === 'visible' && refreshRates()
    document.addEventListener('visibilitychange', onVis)
    // Precarga en reposo de las rutas principales para navegación instantánea.
    const idle = (window as any).requestIdleCallback ?? ((f: () => void) => setTimeout(f, 1200))
    idle(() => [Explore, Buy, Guide, Portfolio, CardDetail].forEach((c: any) => c.prefetch()))
    let raf = 0
    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const s = scrollY > 4
        document.querySelectorAll('[data-top]').forEach((el) => el.classList.toggle('scrolled', s))
      })
    }
    addEventListener('scroll', onScroll, { passive: true })
    return () => { removeEventListener('scroll', onScroll); document.removeEventListener('visibilitychange', onVis) }
  }, [])

  const r = route.value
  const overlay = r.path[0] === 'carta' ? r.path.slice(1).join('/') : null
  if (!overlay) base = r
  const [p0, p1, p2] = base.path
  const tab = TAB_OF[p0] ?? p0 ?? ''
  const tabIdx = Math.max(0, TABS.findIndex((t) => t.id === (tab || '')))

  let page
  switch (p0) {
    case undefined: case '': page = <Home />; break
    case 'explorar': page = <Explore tab={p1} />; break
    case 'set': page = <SetPage id={p1} key={p1} />; break
    case 'productos': page = <Buy />; break
    case 'herramientas': page = <Tools tool={p1} arg={p2} key={p1} />; break
    case 'guia': page = <Guide chapter={p1} key={p1 ?? 'idx'} />; break
    case 'portafolio': page = <Portfolio />; break
    default: page = <Home />
  }

  return (
    <div class="app">
      <main key={base.raw}>{page}</main>
      <nav class="tabs" aria-label="Secciones">
        <span class="tab-ind" style={{ transform: `translateX(${tabIdx * 100}%)` }} />
        {TABS.map((t, i) => (
          <a key={t.id} href={`#/${t.id}`} class={`tab${i === tabIdx ? ' on' : ''}`} aria-current={i === tabIdx ? 'page' : undefined}
            onClick={(e) => { if (i === tabIdx && base.path.length <= 1) { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }) } }}>
            <Icon n={t.icon} s={22} w={i === tabIdx ? 2 : 1.7} />
            <span>{t.label}</span>
          </a>
        ))}
      </nav>
      {overlay ? <CardDetail id={overlay} key={overlay} /> : null}
      {ccyOpen.value ? <CurrencySheet onClose={() => (ccyOpen.value = false)} /> : null}
      <Toasts />
    </div>
  )
}
