// Buscador de Explorar: ignora tildes, mayúsculas y plurales.
import { LESSONS } from './lessons.ts'
import { ENDGAMES } from './endgames.ts'
import { OPENINGS } from './openings.ts'
import { MASTERS } from './masters.ts'
import { THEMES } from './themes.ts'
export const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ')
export const stem = (w: string) => { if (/ces$/.test(w) && w.length > 4) return w.slice(0, -3) + 'z'; if (/(ones|enes|ores|ales|iles|ices|eles|yes|ades)$/.test(w) && w.length > 4) return w.slice(0, -2); if (/s$/.test(w) && !/ss$/.test(w) && w.length > 3) return w.slice(0, -1); return w }
const STOP = new Set(['de', 'la', 'el', 'los', 'las', 'en', 'con', 'un', 'una', 'y', 'a', 'del', 'al', 'por', 'para'])
export const terms = (s: string) => fold(s).split(/\s+/).filter(w => w && !STOP.has(w)).map(stem)
export interface Item { title: string; sub: string; go: string; icon: string; kind: string; words: string }
export const ITEMS: Item[] = [
  ...LESSONS.map(l => ({ title: l.title, sub: l.sub, go: 'leccion-' + l.id, icon: 'book', kind: 'Lección', words: l.words + ' ' + l.group })),
  ...Object.entries(THEMES).filter(([, t]) => t.train).map(([k, t]) => ({ title: t.name, sub: 'Ejercicios a tu nivel', go: 'ejercicio-tema.' + k, icon: 'puzzle', kind: 'Ejercicios', words: (t.words ?? '') + ' tactica problema puzzle' })),
  ...OPENINGS.map(o => ({ title: o.name, sub: o.sub, go: 'apertura-' + o.id, icon: 'chess', kind: 'Apertura', words: o.words + ' apertura ' + (o.side ? 'negras' : 'blancas') })),
  ...ENDGAMES.map(e => ({ title: e.title, sub: e.sub, go: 'entrenar-final.' + e.id, icon: 'target', kind: 'Final', words: e.words + ' final mate tablas' })),
  ...MASTERS.map(m => ({ title: m.title, sub: `${m.who}, ${m.year}`, go: 'maestra-' + m.id, icon: 'crown', kind: 'Partida maestra', words: m.sub + ' maestro historica' })),
  { title: 'Contrarreloj', sub: 'Tres minutos, tres vidas', go: 'ejercicio-carrera', icon: 'bolt', kind: 'Ejercicios', words: 'rapido tiempo reloj racha' },
  { title: 'Prueba de nivel', sub: 'Diez ejercicios para situarte', go: 'ejercicio-nivel', icon: 'stairs-up', kind: 'Ejercicios', words: 'elo test examen' },
  { title: 'Editor de posiciones', sub: 'Copia un ejercicio de una revista o de redes', go: 'editor', icon: 'pencil', kind: 'Herramienta', words: 'fen crear colocar resolver diagrama' },
]
const IDX = ITEMS.map(i => ({ i, t: terms(i.title), w: terms(i.words + ' ' + i.sub + ' ' + i.kind) }))
export function search(q: string): Item[] {
  const ts = terms(q); if (!ts.length) return []
  return IDX.map(({ i, t, w }) => { let s = 0; for (const x of ts) { const a = t.some(k => k === x) ? 6 : t.some(k => k.startsWith(x)) ? 4 : w.some(k => k === x) ? 3 : w.some(k => k.startsWith(x)) ? 2 : x.length > 4 && [...t, ...w].some(k => near(k, x)) ? 1 : 0; if (!a) return { i, s: 0 }; s += a } return { i, s } }).filter(x => x.s > 0).sort((a, b) => b.s - a.s).map(x => x.i).slice(0, 24)
}
/** Una errata de diferencia. */
function near(a: string, b: string) { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, d = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++ } else { if (++d > 1) return false; if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++ } } } return d + (a.length - i) + (b.length - j) <= 1 }
