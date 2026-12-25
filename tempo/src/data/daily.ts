/** Retos diarios: tres niveles que rotan, para que la portada cargue sin el banco completo. */
import raw from './daily.json';
import { decode, type Puzzle, type Raw } from '../train/puzzles';
const bands = raw as unknown as Raw[][];
export function dailyFor(day: number, elo: number): Puzzle { const b = bands[elo < 900 ? 0 : elo < 1450 ? 1 : 2]; return decode(b[day % b.length]); }
