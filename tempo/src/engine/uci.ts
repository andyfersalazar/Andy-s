// Cliente UCI para Stockfish; sirve igual con un Worker del navegador o con un proceso de Node.
export interface UciLine { score: number; mate: number | null; pv: string[]; depth: number }
export interface UciPort { send(s: string): void; onLine: (l: string) => void; kill(): void }
export interface GoOpts { nodes?: number; ms?: number; depth?: number; multi?: number; elo?: number; moves?: string[]; only?: string[]; onInfo?: (l: UciLine[]) => void }

export class Uci {
  private wait: { test: (l: string) => boolean; ok: () => void } | null = null
  private chain: Promise<unknown> = Promise.resolve()
  private lines: UciLine[] = []
  private info?: (l: UciLine[]) => void
  private best = ''
  private opts: Record<string, string> = {}
  private busy = false
  private port: UciPort
  ready: Promise<void>
  constructor(port: UciPort, hash = 16) {
    this.port = port
    port.onLine = l => this.line(l)
    this.ready = this.ask('uci', l => l === 'uciok').then(() => this.option('Hash', String(hash))).then(() => this.ask('isready', l => l === 'readyok'))
  }
  private ask(cmd: string, test: (l: string) => boolean) { return new Promise<void>(ok => { this.wait = { test, ok }; this.port.send(cmd) }) }
  private option(k: string, v: string) { if (this.opts[k] !== v) { this.opts[k] = v; this.port.send(`setoption name ${k} value ${v}`) } }
  private line(l: string) {
    if (l.startsWith('info') && l.includes(' pv ') && !l.includes('bound')) {
      const n = +(/ multipv (\d+)/.exec(l)?.[1] ?? 1), s = / score (cp|mate) (-?\d+)/.exec(l)!, d = +(/ depth (\d+)/.exec(l)?.[1] ?? 0)
      const mate = s[1] === 'mate' ? +s[2] : null
      this.lines[n - 1] = { mate, score: mate === null ? +s[2] : mate > 0 ? 30000 - mate * 2 : -30000 - mate * 2, pv: l.split(' pv ')[1].trim().split(' '), depth: d }
      if (this.info) this.info(this.lines.filter(Boolean))
    } else if (l.startsWith('bestmove')) this.best = l.split(' ')[1]
    if (this.wait?.test(l)) { const w = this.wait; this.wait = null; w.ok() }
  }
  /** Las peticiones se encolan; `stop()` termina la que está en curso. */
  go(fen: string, o: GoOpts = {}): Promise<{ best: string; lines: UciLine[] }> {
    const run = async () => {
      await this.ready
      this.option('MultiPV', String(o.multi ?? 1))
      this.option('UCI_LimitStrength', o.elo ? 'true' : 'false'); if (o.elo) this.option('UCI_Elo', String(o.elo))
      this.lines = []; this.best = ''; this.info = o.onInfo; this.busy = true
      this.port.send(`position fen ${fen}${o.moves?.length ? ' moves ' + o.moves.join(' ') : ''}`)
      const lim = [o.nodes && `nodes ${o.nodes}`, o.ms && `movetime ${o.ms}`, o.depth && `depth ${o.depth}`].filter(Boolean).join(' ')
      await this.ask(`go ${lim || 'depth 12'}${o.only?.length ? ' searchmoves ' + o.only.join(' ') : ''}`, l => l.startsWith('bestmove'))
      this.busy = false
      return { best: this.best, lines: this.lines.filter(Boolean) }
    }
    const r = this.chain.then(run); this.chain = r.catch(() => {}); return r
  }
  newGame() { this.chain = this.chain.then(() => { this.port.send('ucinewgame'); return this.ask('isready', l => l === 'readyok') }) }
  stop() { if (this.busy) this.port.send('stop') }
  kill() { this.port.kill() }
}
/** Probabilidad de ganar (0–1) a partir de centipeones, con la curva de Lichess. */
export const winP = (cp: number) => 1 / (1 + Math.exp(-0.00368208 * Math.max(-1500, Math.min(1500, cp))))
