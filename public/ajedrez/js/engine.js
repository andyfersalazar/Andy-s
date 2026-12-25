// Dos motores en Web Workers con cola propia. Stockfish 10 arranca al instante y mueve a los rivales;
// Stockfish 18 (ligero) se carga aparte y se encarga del análisis serio. Puntuaciones desde las blancas.
import { decide, level } from './rival.js'
const get = u => fetch(new URL('../engine/' + u, import.meta.url)).then(r => { if (!r.ok) throw Error(u); return r.blob() })
class Motor {
  constructor(name, files, hash) { this.name = name; this.files = files; this.hash = hash; this.w = this.cur = null; this.queue = []; this.failed = false }
  boot() {
    return this.booting ||= (async () => {
      try {
        const [js, bin] = await Promise.all(this.files.map(get)), gz = /gz/.test(this.files[1])
        const dec = gz ? 'new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip")),{headers:{"Content-Type":"application/wasm"}})' : 'new Response(b,{headers:{"Content-Type":"application/wasm"}})'
        const wk = new Worker(URL.createObjectURL(new Blob(['{const b=Uint8Array.from(atob("', bin, `"),c=>c.charCodeAt(0));self.fetch=async()=>${dec}}\n`, js], { type: 'text/javascript' })))
        await new Promise((ok, no) => { const t = setTimeout(() => { wk.terminate(); no(Error('tiempo')) }, 25000); wk.onerror = e => { clearTimeout(t); wk.terminate(); no(Error(e.message || 'worker')) }; wk.onmessage = e => { if (String(e.data).startsWith('uciok')) { clearTimeout(t); ok() } }; wk.postMessage('uci') })
        wk.onmessage = e => this.line(String(e.data)); wk.onerror = null; wk.postMessage('setoption name Hash value ' + this.hash); this.w = wk; this.next()
      } catch (e) { this.failed = true; this.queue.splice(0).forEach(j => j.ok(null)); console.warn(this.name, e.message) }
      return !this.failed
    })()
  }
  line(l) {
    const c = this.cur; if (!c) return
    if (l.startsWith('bestmove')) { this.cur = null; c.ok(c.dead || !c.L[0] ? null : { best: l.split(' ')[1], lines: c.L.filter((x, i, A) => x && A.findIndex(y => y?.pv[0] === x.pv[0]) === i) }); return this.next() }
    const m = /^info .*?depth (\d+) .*?multipv (\d+) score (cp|mate) (-?\d+) .*?pv (.+)/.exec(l); if (!m || /(upper|lower)bound/.test(l) || c.dead) return
    const s = c.fen.split(' ')[1] === 'b' ? -1 : 1, v = +m[4], cp = m[3] === 'cp' ? v : v > 0 ? 10000 - v : -10000 - v
    c.L[m[2] - 1] = { depth: +m[1], mate: m[3] === 'mate' ? v * s : null, val: cp * s, pv: m[5].trim().split(' ') }
    if (c.mate && +m[2] === 1 && m[3] === 'mate' && Math.abs(v) <= c.mate && !c.met) { c.met = 1; this.w.postMessage('stop') } // mate pedido ya encontrado
    if (c.info && +m[2] === 1) c.info(c.L)
  }
  next() {
    if (!this.w || this.cur || !this.queue.length) return; const j = this.cur = this.queue.shift(); j.L = []
    this.w.postMessage('setoption name MultiPV value ' + (j.multipv || 1)); this.w.postMessage('position fen ' + j.fen); this.w.postMessage('go' + (j.depth ? ' depth ' + j.depth : '') + (j.time ? ' movetime ' + j.time : ''))
  }
  add(j) { if (j.first) { this.queue.unshift(j); if (this.cur?.tag === 'bg') this.halt() } else this.queue.push(j); this.next() }
  halt() { if (this.cur && !this.cur.dead) { this.cur.dead = true; this.w.postMessage('stop') } }
  cancel(tag) { for (let i = this.queue.length - 1; i >= 0; i--) if (!tag || this.queue[i].tag === tag) this.queue.splice(i, 1)[0].ok(null); if (this.cur && (!tag || this.cur.tag === tag)) this.halt() }
}
const fast = new Motor('Stockfish 10', ['stockfish.js', 'stockfish-wasm.txt'], 32), deep = new Motor('Stockfish 18', ['sf18.js', 'sf18-gz.txt'], 32)
export const boot = () => fast.boot()
export const canDeep = () => 'DecompressionStream' in self && !navigator.connection?.saveData && (navigator.deviceMemory || 4) > 2 && !deep.failed
export const hasDeep = () => !!deep.w
export const bootDeep = () => canDeep() ? deep.boot() : Promise.resolve(false)
const pickMotor = strong => strong && deep.w ? deep : fast
export const nameOf = strong => pickMotor(strong).name
// Memoria de lo ya calculado: volver a una posición es instantáneo
const seen = new Map()
export async function search(o) {
  boot(); const m = pickMotor(o.strong); if (m.failed) return null; const k = [m.name, o.fen, o.depth, o.time, o.multipv, o.mate].join('|'), hit = seen.get(k); if (hit) { seen.delete(k); seen.set(k, hit); o.info?.(hit.lines); return hit }
  const r = await new Promise(ok => m.add({ ...o, ok })); if (r && o.tag !== 'bot') { seen.set(k, r); if (seen.size > 400) seen.delete(seen.keys().next().value) } return r
}
export function cancel(tag) { fast.cancel(tag); deep.cancel(tag) }
export const isDown = () => fast.failed

export const winp = v => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * Math.max(-1200, Math.min(1200, v)))) - 1)
export const fmt = l => !l ? '' : l.mate != null ? (l.mate < 0 ? '−' : '') + 'M' + Math.abs(l.mate) : (l.val > 0 ? '+' : l.val < 0 ? '−' : '') + (Math.abs(l.val) / 100).toFixed(1)
// Jugada de un rival: el motor valora todas las opciones y rival.js decide como lo haría una persona de ese nivel
const yieldTo = () => self.scheduler?.yield ? scheduler.yield() : new Promise(r => setTimeout(r))
export async function botMove(chess, elo, { style, blind, last, back } = {}) {
  const fen = chess.fen(), n = chess.moves().length, full = elo >= 2800, g = chess.turn() === 'w' ? 1 : -1, p = level(elo); if (full) await Promise.race([bootDeep(), new Promise(r => setTimeout(r, 2500))])
  const r = await search({ fen, tag: 'bot', first: true, strong: full, ...(full ? { time: 1000 } : { depth: p.depth, time: 1500, multipv: Math.min(p.wide, n) }) })
  if (!r) { if (!isDown()) return null; const all = chess.moves({ verbose: true }); all.sort((a, b) => 'pnbrqk'.indexOf(b.captured) - 'pnbrqk'.indexOf(a.captured)); const m = all[0]; return { u: m.from + m.to + (m.promotion || ''), val: 0 } }
  return { u: full ? r.best : await decide(fen, r.lines, elo, { style, blind, last, back, breathe: yieldTo }), val: r.lines[0].val * g }
}
