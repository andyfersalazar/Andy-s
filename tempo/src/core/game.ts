// Una partida: posición inicial, jugadas y resultado según las reglas oficiales.
import { Position, START, type Move, type Color, uci, isCapture, typeOf, to } from './chess.ts'
import { san, parseSan } from './notation.ts'

export type End = 'mate' | 'ahogado' | 'material' | 'repeticion' | 'cincuenta' | 'abandono' | 'tiempo' | 'acuerdo'
export interface Outcome { winner: Color | null; why: End }

export class Game {
  pos: Position
  moves: Move[] = []
  fens: string[]
  start: string
  constructor(fen = START, ucis: string[] = []) {
    this.start = fen; this.pos = new Position(fen); this.fens = [this.pos.fen()]
    for (const u of ucis) { const m = this.pos.find(u); if (!m) break; this.push(m) }
  }
  push(m: Move) { if (!this.pos.make(m)) return false; this.moves.push(m); this.fens.push(this.pos.fen()); return true }
  pop() { const m = this.moves.pop(); if (m) { this.pos.unmake(m); this.fens.pop() } return m }
  get ply() { return this.moves.length }
  ucis() { return this.moves.map(uci) }
  sans() { const p = new Position(this.start); return this.moves.map(m => { const s = san(p, m); p.make(m); return s }) }
  /** Final automático. La triple repetición y las 50 jugadas se reclaman; a la quinta o a las 75 son automáticas. */
  outcome(): Outcome | null {
    const p = this.pos
    if (!p.hasLegal()) return p.inCheck() ? { winner: (p.turn ^ 1) as Color, why: 'mate' } : { winner: null, why: 'ahogado' }
    if (p.insufficient()) return { winner: null, why: 'material' }
    if (p.repetitions() >= 5) return { winner: null, why: 'repeticion' }
    if (p.half >= 150) return { winner: null, why: 'cincuenta' }
    return null
  }
  claimable(): End | null { return this.pos.repetitions() >= 3 ? 'repeticion' : this.pos.half >= 100 ? 'cincuenta' : null }
  captured(): number[][] { // piezas capturadas a cada color
    const out: number[][] = [[], []], p = new Position(this.start)
    for (const m of this.moves) { if (isCapture(m)) { const c = p.turn ^ 1; out[c].push(m & (1 << 18) ? 1 : typeOf(p.b[to(m)])) } p.make(m) }
    return out
  }
  pgn(tags: Record<string, string> = {}) {
    const res = tags.Result || '*'
    const head = Object.entries({ Event: 'Tempo', ...tags, ...(this.start !== START ? { SetUp: '1', FEN: this.start } : {}) }).map(([k, v]) => `[${k} "${v}"]`).join('\n')
    let s = '', n = new Position(this.start)
    this.sans().forEach((x, i) => { if (!n.turn) s += n.full + '. '; else if (!i) s += n.full + '... '; s += x + ' '; n.make(this.moves[i]) })
    return `${head}\n\n${s}${res}\n`
  }
  static fromSans(text: string, fen = START) {
    const g = new Game(fen)
    for (const t of text.replace(/\{[^}]*\}|\([^)]*\)|\d+\.(\.\.)?|\$\d+/g, ' ').split(/\s+/)) {
      if (!t || /^(1-0|0-1|1\/2-1\/2|\*)$/.test(t)) continue
      const m = parseSan(g.pos, t); if (!m) throw new Error(`Jugada no válida: ${t} (${g.ply})`)
      g.push(m)
    }
    return g
  }
}
