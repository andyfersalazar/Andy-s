/** Retos diarios: tres niveles que rotan, para que la portada cargue sin el banco completo. */
import raw from './daily.json';
import { decode, type Puzzle, type Raw } from '../train/puzzles';
const bands = raw as unknown as Raw[][];
export function dailyFor(day: number, elo: number): Puzzle { const b = bands[elo < 800 ? 0 : elo < 1400 ? 1 : 2]; return decode(b[day % b.length]); }
