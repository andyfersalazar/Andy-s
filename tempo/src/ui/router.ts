// Rutas en el hash (#hoy, #tema-fork…): funcionan en cualquier servidor estático y con el botón atrás del móvil.
import { useEffect, useState } from 'preact/hooks'
export interface Route { name: string; arg: string }
export const parse = (h = location.hash): Route => { const t = decodeURIComponent(h.replace(/^#/, '')) || 'hoy', i = t.indexOf('-'); return i < 0 ? { name: t, arg: '' } : { name: t.slice(0, i), arg: t.slice(i + 1) } }
let depth = 0
export function go(to: string, replace = false) { if (replace) { history.replaceState(history.state, '', '#' + to); dispatchEvent(new HashChangeEvent('hashchange')) } else { depth++; location.hash = to } }
export function back(fallback = 'hoy') { if (depth > 0) { depth--; history.back() } else go(fallback, true) }
export function useRoute() { const [r, s] = useState(parse); useEffect(() => { const f = () => s(parse()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, []); return r }
