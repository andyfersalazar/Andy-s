// Dos motores en Web Workers con cola propia. Stockfish 10 arranca al instante y mueve a los rivales;
// Stockfish 18 (ligero) se carga aparte y se encarga del análisis serio. Puntuaciones desde las blancas.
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
// Parámetros de fuerza: menos profundidad, más ruido y despistes cuanto más bajo es el nivel
export function strength(elo) { const e = Math.max(250, elo); return { depth: Math.max(1, Math.min(14, Math.round((e - 100) / 200))), multipv: e < 1300 ? 8 : e < 2100 ? 5 : 3, temp: 18 + 225 * Math.exp(-(e - 300) / 620), slip: e > 2000 ? 0 : .34 * Math.exp(-(e - 300) / 480) } }
// Estilos: cuánto le gusta a cada rival un tipo de jugada, en centipeones. Solo decide entre jugadas razonables.
const near = (a, b) => 7 - Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(a[1] - b[1]))
export const STYLES = {
  jaques: m => (/[+#]/.test(m.san) ? 90 : 0) + (m.captured ? 15 : 0),
  caballos: m => m.piece === 'n' ? 45 : 0,
  desarrollo: (m, c, k, n) => n < 24 && 'nb'.includes(m.piece) && m.from[1] === (m.color === 'w' ? '1' : '8') ? 45 : /[kq]/.test(m.flags) ? 60 : 0,
  ataque: (m, c, k, n) => (/[+#]/.test(m.san) ? 40 : 0) + ('pnbq'.includes(m.piece) && k ? Math.max(0, near(m.to, k) - near(m.from, k)) * 9 : 0) + (m.piece === 'p' && 'fgh'.includes(m.to[0]) && n > 10 ? 25 : 0) + (m.captured && 'pn'.includes(m.captured) && 'br'.includes(m.piece) ? 12 : 0),
  solido: (m, c, k, n) => (/[kq]/.test(m.flags) ? 70 : 0) + (m.captured ? -25 : 0) + (m.piece === 'p' && Math.abs(m.to[1] - m.from[1]) === 1 ? 14 : 0) + (m.piece === 'p' && 'fgh'.includes(m.to[0]) && n > 10 ? -30 : 0),
  cambios: m => m.captured && m.captured !== 'p' ? 40 : 0,
  posicional: (m, c, k) => (m.piece === 'r' ? 18 : 0) + (m.piece !== 'p' && 'cdef'.includes(m.to[0]) && '3456'.includes(m.to[1]) ? 16 : 0),
}
export function choose(lines, moves, s, black, rnd = Math.random, taste) {
  if (rnd() < s.slip) return moves[Math.floor(rnd() * moves.length)]
  const g = black ? -1 : 1, top = lines[0].val * g, W = lines.map(l => Math.exp(Math.max(-900, l.val * g - top + (taste && l.val * g - top > -s.temp - 45 ? taste(l.pv[0]) : 0)) / s.temp)); let x = rnd() * W.reduce((a, b) => a + b), i = 0; while ((x -= W[i]) > 0 && i < W.length - 1) i++
  return lines[i].pv[0]
}
export function tasteOf(chess, style) {
  const f = STYLES[style]; if (!f) return null; const M = new Map(chess.moves({ verbose: true }).map(m => [m.from + m.to + (m.promotion || ''), m])), k = chess.findPiece({ type: 'k', color: chess.turn() === 'w' ? 'b' : 'w' })[0], n = chess.moveNumber() * 2
  return u => { const m = M.get(u); return m ? f(m, chess, k, n) : 0 }
}
export async function botMove(chess, elo, style) {
  const fen = chess.fen(), full = elo >= 2800, s = strength(elo); if (style) s.multipv = Math.max(s.multipv, 5); if (full) await Promise.race([bootDeep(), new Promise(r => setTimeout(r, 2500))])
  const r = await search({ fen, tag: 'bot', first: true, strong: full, ...(full ? { time: 1000 } : { depth: s.depth, multipv: s.multipv }) }), all = chess.moves({ verbose: true }).map(m => m.from + m.to + (m.promotion || ''))
  if (!r) return isDown() ? all[Math.floor(Math.random() * all.length)] : null
  return full ? r.best : choose(r.lines, all, s, chess.turn() === 'b', Math.random, tasteOf(chess, style))
}
