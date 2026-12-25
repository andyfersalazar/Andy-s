// Genera una partida entre dos rivales sin red, para las pruebas. Uso: node tools/make-game.ts blancas negras semilla
import { Game } from '../src/core/game.ts'
import { humanPick } from '../src/engine/rival.ts'
import { rivalById } from '../src/content/rivals.ts'
const [w, b, seed] = process.argv.slice(2); let s = +seed || 1; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32 }
const g = new Game(), hist = [g.pos.clone()]; while (!g.outcome() && g.ply < 160) { g.push(humanPick(rivalById(g.pos.turn ? b : w)!, hist, g.moves, null, rnd).m); hist.push(g.pos.clone()) }
console.log(JSON.stringify({ res: g.outcome(), ply: g.ply, moves: g.ucis() }))
