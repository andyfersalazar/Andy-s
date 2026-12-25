// Juegos alternativos: el clásico de los diagramas (Cburnett) y uno de trazo con los iconos de Tabler.
import { CB } from './cburnett.ts'
import { uri } from './pieces.ts'
import { ICONS } from '../ui/icons.ts'
const N: Record<string, string> = { p: 'chess', n: 'chess-knight', b: 'chess-bishop', r: 'chess-rook', q: 'chess-queen', k: 'chess-king' }
export function extra(name: 'clasico' | 'icono'): Record<string, string> {
  if (name === 'clasico') return Object.fromEntries(Object.entries(CB).map(([k, v]) => [k, uri(v)]))
  const o: Record<string, string> = {}
  for (const k in N) for (const c of ['w', 'b']) { const w = c === 'w', d = ICONS[N[k]]; o[c + k] = uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="1 .7 22 22" stroke-linecap="round" stroke-linejoin="round"><g fill="none" stroke="${w ? '#27332f' : '#f4f7f5'}" stroke-width="3.400">${d}</g><g fill="${w ? '#fffdf8' : '#27332f'}" stroke="${w ? '#27332f' : '#27332f'}" stroke-width="${w ? 1.5 : 1.9}">${d}</g></svg>`) }
  return o
}
