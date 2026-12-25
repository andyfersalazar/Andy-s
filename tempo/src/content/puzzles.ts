// Acceso a los ejercicios verificados, repartidos por tramos de 200 puntos.
import { THEME_KEYS } from './themes.ts'
export interface Pz { id: string; band: number; fen: string; moves: string[]; rating: number; themes: string[] }
type Raw = [string, string, string, number, number]
const cache = new Map<number, Promise<Pz[]>>()
export const BANDS = [400, 600, 800, 1000, 1200, 1400, 1600, 1800, 2000, 2200, 2400, 2600]
export const bandOf = (r: number) => Math.max(400, Math.min(2600, Math.floor(r / 200) * 200))
export function band(b: number): Promise<Pz[]> {
  let p = cache.get(b)
  if (!p) { p = fetch(new URL(`./data/pz-${b}.json`, document.baseURI)).then(r => { if (!r.ok) throw new Error('sin datos'); return r.json() }).then((a: Raw[]) => a.map(x => ({ id: x[0], band: b, fen: x[1], moves: x[2].split(' '), rating: x[3], themes: THEME_KEYS.filter((_, i) => Math.floor(x[4] / 2 ** i) % 2) }))); p.catch(() => cache.delete(b)); cache.set(b, p) }
  return p
}
export const ref = (p: Pz) => `${p.band}:${p.id}`
export async function byRef(r: string): Promise<Pz | undefined> { const [b, id] = r.split(':'); return (await band(+b)).find(p => p.id === id) }
/** Ejercicio cercano al nivel, sin repetir los vistos; se abre el tramo si faltan de ese tema. */
export async function pick(rating: number, theme?: string, seen: Set<string> = new Set()): Promise<Pz | undefined> {
  const i = BANDS.indexOf(bandOf(rating))
  for (const strict of [true, false]) for (let d = 0; d < BANDS.length; d++) for (const j of d ? [i - d, i + d] : [i]) {
    if (j < 0 || j >= BANDS.length) continue
    const c = (await band(BANDS[j])).filter(p => (!theme || p.themes.includes(theme)) && (!strict || !seen.has(ref(p)))); if (!c.length) continue
    c.sort((a, b) => Math.abs(a.rating - rating) - Math.abs(b.rating - rating)); return c[Math.floor(Math.random() * Math.min(c.length, 14))]
  }
}
