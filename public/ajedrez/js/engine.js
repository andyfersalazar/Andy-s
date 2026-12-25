// Stockfish en un Web Worker con cola de búsquedas. Puntuaciones desde el punto de vista de las blancas.
let w = null, cur = null, booting = null, failed = false; const queue = []
const get = u => fetch(new URL('../engine/' + u, import.meta.url)).then(r => { if (!r.ok) throw Error(u); return r.blob() })
export function boot() {
  return booting ||= (async () => {
    try {
      const [js, b64] = await Promise.all([get('stockfish.js'), get('stockfish-wasm.txt')])
      const wk = new Worker(URL.createObjectURL(new Blob(['{const b=Uint8Array.from(atob("', b64, '"),c=>c.charCodeAt(0));self.fetch=async()=>new Response(b,{headers:{"Content-Type":"application/wasm"}})}\n', js], { type: 'text/javascript' })))
      await new Promise((ok, no) => { const t = setTimeout(() => no(Error('tiempo')), 20000); wk.onerror = no; wk.onmessage = e => { if (e.data === 'uciok') { clearTimeout(t); ok() } }; wk.postMessage('uci') })
      wk.onmessage = e => line(String(e.data)); wk.onerror = null; wk.postMessage('setoption name Hash value 32'); wk.postMessage('setoption name Contempt value 0'); w = wk; next()
    } catch (e) { failed = true; queue.splice(0).forEach(j => j.ok(null)); console.warn('motor', e) }
    return !failed
  })()
}
function line(l) {
  if (!cur) return
  if (l.startsWith('bestmove')) { const j = cur; cur = null; j.ok(j.dead || !j.L[0] ? null : { best: l.split(' ')[1], lines: j.L.filter(Boolean) }); return next() }
  const m = /^info .*?depth (\d+) .*?multipv (\d+) score (cp|mate) (-?\d+) .*?pv (.+)/.exec(l); if (!m || /(upper|lower)bound/.test(l) || cur.dead) return
  const s = cur.fen.split(' ')[1] === 'b' ? -1 : 1, v = +m[4], cp = m[3] === 'cp' ? v : v > 0 ? 10000 - v : -10000 - v
  cur.L[m[2] - 1] = { depth: +m[1], mate: m[3] === 'mate' ? v * s : null, val: cp * s, pv: m[5].trim().split(' ') }
  if (cur.info && +m[2] === 1) cur.info(cur.L)
}
function next() {
  if (!w || cur || !queue.length) return; const j = cur = queue.shift(); j.L = []
  w.postMessage('setoption name MultiPV value ' + (j.multipv || 1)); w.postMessage('position fen ' + j.fen); w.postMessage('go' + (j.depth ? ' depth ' + j.depth : '') + (j.time ? ' movetime ' + j.time : ''))
}
export function search(o) { boot(); if (failed) return Promise.resolve(null); return new Promise(ok => { const j = { ...o, ok }; if (o.first) { queue.unshift(j); if (cur && cur.tag === 'bg') halt(cur) } else queue.push(j); next() }) }
const halt = j => { if (!j.dead) { j.dead = true; w.postMessage('stop') } }
export function cancel(tag) { for (let i = queue.length - 1; i >= 0; i--) if (!tag || queue[i].tag === tag) queue.splice(i, 1)[0].ok(null); if (cur && (!tag || cur.tag === tag)) halt(cur) }
export const isDown = () => failed

export const winp = v => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * Math.max(-1200, Math.min(1200, v)))) - 1)
export const fmt = l => !l ? '' : l.mate != null ? (l.mate < 0 ? '−' : '') + 'M' + Math.abs(l.mate) : (l.val > 0 ? '+' : l.val < 0 ? '−' : '') + (Math.abs(l.val) / 100).toFixed(1)
// Parámetros de fuerza: menos profundidad, más ruido y despistes cuanto más bajo es el nivel
export function strength(elo) { const e = Math.max(250, elo); return { depth: Math.max(1, Math.min(14, Math.round((e - 100) / 200))), multipv: e < 1300 ? 8 : e < 2100 ? 5 : 3, temp: 240 * Math.exp(-(e - 300) / 620), slip: e > 2000 ? 0 : .34 * Math.exp(-(e - 300) / 480) } }
export function choose(lines, moves, s, black, rnd = Math.random) {
  if (rnd() < s.slip) return moves[Math.floor(rnd() * moves.length)]
  const g = black ? -1 : 1, top = lines[0].val * g, W = lines.map(l => Math.exp(Math.max(-900, l.val * g - top) / s.temp)); let x = rnd() * W.reduce((a, b) => a + b), i = 0; while ((x -= W[i]) > 0 && i < W.length - 1) i++
  return lines[i].pv[0]
}
export async function botMove(chess, elo) {
  const fen = chess.fen(), full = elo >= 2800, s = strength(elo), r = await search({ fen, tag: 'bot', first: true, ...(full ? { time: 900 } : { depth: s.depth, multipv: s.multipv }) }), all = chess.moves({ verbose: true }).map(m => m.from + m.to + (m.promotion || ''))
  if (!r) return isDown() ? all[Math.floor(Math.random() * all.length)] : null
  return full ? r.best : choose(r.lines, all, s, chess.turn() === 'b')
}
