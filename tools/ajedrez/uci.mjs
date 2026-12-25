// Cliente UCI mínimo para las herramientas (Node). SF = ruta al .js de stockfish.
import { spawn } from 'node:child_process'
export class Uci {
  constructor(path) {
    this.p = spawn('node', [path], { stdio: ['pipe', 'pipe', 'ignore'] }); this.buf = ''; this.cb = null
    this.p.stdout.on('data', d => { this.buf += d; let i; while ((i = this.buf.indexOf('\n')) >= 0) { const l = this.buf.slice(0, i).trim(); this.buf = this.buf.slice(i + 1); this.cb?.(l) } })
    this.send('uci'); this.send('setoption name Hash value 64')
  }
  send(s) { this.p.stdin.write(s + '\n') }
  // Puntuación desde el bando que mueve. val: cp, o ±(10000 - n) si es mate
  go(fen, { depth, nodes, multipv = 1, skill } = {}) {
    return new Promise(ok => {
      const L = []
      this.cb = l => {
        if (l.startsWith('bestmove')) { this.cb = null; ok({ best: l.split(' ')[1], lines: L.filter(Boolean) }); return }
        const m = /^info .*?depth (\d+) .*?multipv (\d+) score (cp|mate) (-?\d+) (?:(?:upper|lower)bound )?.*? pv (.+)/.exec(l)
        if (!m || /bound/.test(l)) return
        const v = +m[4]
        L[m[2] - 1] = { depth: +m[1], mate: m[3] === 'mate' ? v : null, val: m[3] === 'cp' ? v : v > 0 ? 10000 - v : -10000 - v, pv: m[5].trim().split(' ') }
      }
      if (skill != null) this.send('setoption name Skill Level value ' + skill)
      this.send('setoption name MultiPV value ' + multipv)
      this.send('position fen ' + fen)
      this.send('go' + (depth ? ' depth ' + depth : '') + (nodes ? ' nodes ' + nodes : ''))
    })
  }
  quit() { this.p.kill() }
}
export const win = v => 2 / (1 + Math.exp(-0.00368208 * Math.max(-1500, Math.min(1500, v)))) - 1
