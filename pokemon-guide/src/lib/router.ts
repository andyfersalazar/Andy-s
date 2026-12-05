import { signal } from '@preact/signals'

export type Route = { path: string[]; raw: string }
const parse = (): Route => {
  const raw = decodeURIComponent(location.hash.replace(/^#\/?/, ''))
  return { raw, path: raw.split('/').filter(Boolean) }
}
export const route = signal<Route>(parse())

let last = route.value.raw
let depth = 0 // navegaciones dentro de la app (para saber si "atrás" sigue en Holo)
const scrollMem = new Map<string, number>()

function apply() {
  const next = parse()
  if (next.raw === last) return
  scrollMem.set(last, window.scrollY)
  const isOverlay = (r: string) => r.startsWith('carta/')
  const commit = () => {
    route.value = next
    if (!isOverlay(next.raw) && !isOverlay(last)) {
      const y = scrollMem.get(next.raw) ?? 0
      requestAnimationFrame(() => window.scrollTo(0, y))
    }
    last = next.raw
    depth++
  }
  const doc = document as any
  const overlay = isOverlay(next.raw) || isOverlay(last)
  if (!overlay && doc.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) doc.startViewTransition(commit)
  else commit()
}
window.addEventListener('hashchange', apply)

export const go = (to: string) => {
  const h = to.startsWith('#') ? to : '#/' + to.replace(/^\//, '')
  if (location.hash !== h) location.hash = h
}
/** Vuelve atrás si la navegación previa fue dentro de la app; si no, a la ruta base. */
export const back = (fallback = '#/') => {
  if (depth > 0) { depth -= 2; history.back() } else go(fallback)
}
