// Tablero de práctica: posición + tablero + sonido. Lo usan ejercicios, lecciones, aperturas, partidas maestras y revisión.
import { Position, uci, from, to, promo, isCapture, isCastle, sqName, type Move } from '../core/chess.ts'
import { words } from '../core/notation.ts'
import { fenMap, type Arrow, type Board, type Callbacks } from '../board/board.ts'
import { play } from '../board/sound.ts'
import { S } from '../state/store.ts'
import { announce } from './kit.tsx'
export class Stage {
  p = new Position(); board: Board | null = null; locked = false; solo = false
  last: string[] = []; askPromo: (c: 0 | 1) => Promise<string | null> = async () => 'q'
  onMove: (m: Move, before: Position) => void = () => {}
  onTap: ((sq: string) => boolean) | null = null
  attach(b: Board) { this.board = b; b.set(fenMap(this.p.fen()), 0); this.mark() }
  load(fen: string, ms = 0) { this.p = new Position(fen); this.last = []; this.locked = false; this.board?.select(null); this.board?.set(fenMap(fen), ms); this.board?.setArrows([]); this.mark({ hint: [], bad: [] }) }
  mark(o: { hint?: string[]; bad?: string[] } = {}) { this.board?.mark({ last: this.last, check: this.p.kings[this.p.turn] >= 0 && this.p.inCheck() ? sqName(this.p.kings[this.p.turn]) : null, ...o }) }
  arrows(a: Arrow[]) { this.board?.setArrows(a) }
  play(m: Move, ms = 220, quiet = false) {
    const cap = isCapture(m), said = words(this.p, m); this.p.make(m)
    if (this.solo) { this.p.makeNull() }
    this.last = [sqName(from(m)), sqName(to(m))]; const chk = !this.solo && this.p.inCheck(), mate = chk && !this.p.hasLegal()
    this.board?.set(fenMap(this.p.fen()), ms); this.board?.setArrows([]); this.mark({ hint: [], bad: [] })
    if (!quiet) { play(mate ? 'mate' : chk ? 'check' : isCastle(m) ? 'castle' : cap ? 'capture' : 'move'); announce(said) }
  }
  back(fen: string, ms = 240) { this.p = new Position(fen); this.last = []; this.board?.set(fenMap(fen), ms); this.board?.setArrows([]); this.mark({ hint: [], bad: [] }) }
  callbacks(): Callbacks {
    return {
      canPick: s => !this.locked && this.board?.position[s]?.[0] === (this.p.turn ? 'b' : 'w'),
      dests: s => this.locked ? [] : [...new Set(this.p.legal().filter(m => sqName(from(m)) === s).map(m => sqName(to(m))))],
      illegal: s => { play('illegal'); this.board?.shake(s) }, tap: s => this.onTap?.(s) ?? false,
      move: async (a, b, drag) => {
        const c = this.p.legal().filter(m => sqName(from(m)) === a && sqName(to(m)) === b); let m = c[0]; if (!m) return
        if (promo(m)) { const k = S.settings.autoQueen ? 'q' : await this.askPromo(this.p.turn); if (!k) { this.board?.set(fenMap(this.p.fen()), 120); return } m = c.find(x => promo(x) === ' nbrq'.indexOf(k) + 1)! }
        const before = this.p.clone(); this.play(m, drag ? 90 : 190); this.onMove(m, before)
      },
    }
  }
}
export { uci }
