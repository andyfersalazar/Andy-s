/** Stockfish 19 lite en Node, el mismo binario que usa la aplicación. */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

export interface PvLine { score: number; mate?: number; pv: string[]; depth: number }

export class SF {
  private buf: PvLine[] = [];
  private done: ((l: PvLine[]) => void) | null = null;
  private eng: any;
  private multi = 1;
  static async create(): Promise<SF> {
    const s = new SF();
    await new Promise<void>(res => {
      s.eng = require('stockfish')('lite-single', (line: string) => {
        if (line === 'readyok') res();
        else s.onLine(line);
      });
      Promise.resolve(s.eng).then((e: any) => { s.eng = e; e.processCommand('uci'); e.processCommand('isready'); });
    });
    return s;
  }
  private onLine(l: string): void {
    const m = /^info depth (\d+) .*?multipv (\d+) score (cp|mate) (-?\d+)\b(?! (?:lower|upper)bound).* pv (.+)$/.exec(l);
    if (m) {
      const v = +m[4];
      this.buf[+m[2] - 1] = { depth: +m[1], score: m[3] === 'cp' ? v : v > 0 ? 30000 - 2 * v + 1 : -30000 - 2 * v, mate: m[3] === 'mate' ? v : undefined, pv: m[5].split(' ') };
    } else if (l.startsWith('bestmove') && this.done) { const d = this.done; this.done = null; d(this.buf.filter(Boolean)); }
  }
  cmd(c: string): void { this.eng.processCommand(c); }
  option(n: string, v: string | number): void { this.cmd(`setoption name ${n} value ${v}`); }
  newGame(): void { this.cmd('ucinewgame'); }
  go(o: { fen: string; moves?: string[]; nodes?: number; depth?: number; ms?: number; multipv?: number; mate?: number }): Promise<PvLine[]> {
    if ((o.multipv ?? 1) !== this.multi) { this.multi = o.multipv ?? 1; this.option('MultiPV', this.multi); }
    this.buf = [];
    this.cmd(`position fen ${o.fen}${o.moves?.length ? ' moves ' + o.moves.join(' ') : ''}`);
    return new Promise(r => {
      this.done = r;
      this.cmd('go' + (o.depth ? ' depth ' + o.depth : '') + (o.nodes ? ' nodes ' + o.nodes : '') + (o.ms ? ' movetime ' + o.ms : '') + (o.mate ? ' mate ' + o.mate : ''));
    });
  }
  quit(): void { this.eng.terminate?.(); }
}
