// Partida por mensaje: toda la partida viaja en el propio enlace, sin servidor. Dos letras por jugada: su puesto en la lista ordenada de jugadas legales.
// Preparado para partidas en línea: basta con otro transporte que entregue el mismo código.
import { Game } from '../core/game.ts'
import { uci } from '../core/chess.ts'
const list = (g: Game) => g.pos.legal().slice().sort((a, b) => uci(a) < uci(b) ? -1 : 1)
export function encode(id: string, g: Game): string { const h = new Game(); let s = id; for (const m of g.moves) { s += list(h).findIndex(x => uci(x) === uci(m)).toString(36).padStart(2, '0'); h.push(h.pos.find(uci(m)) as number) } return s }
export function decode(code: string): { id: string; g: Game } | null {
  const c = code.trim().replace(/^.*#p-/, '').replace(/[^a-z0-9]/gi, '').toLowerCase(); if (c.length < 4 || c.length % 2) return null
  const g = new Game(); for (let i = 4; i < c.length; i += 2) { const m = list(g)[parseInt(c.slice(i, i + 2), 36)]; if (m === undefined || g.outcome()) return null; g.push(m) }
  return { id: c.slice(0, 4), g }
}
export const newId = () => Math.floor(Math.random() * 36 ** 4).toString(36).padStart(4, '0')
