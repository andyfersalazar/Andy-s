// Puerta de entrada a los motores desde la interfaz. El ligero arranca al instante; Stockfish se carga después y toma el relevo para analizar.
import { Uci, type UciPort } from './uci.ts'
import { START, Position, type Move } from '../core/chess.ts'
import { thinkMs } from './rival.ts'
import type { Rival } from '../content/rivals.ts'

export interface Line { uci: string; score: number; mate: number | null; pv: string[]; depth: number }
const base = new URL('./', document.baseURI).href
let w: Worker | null = null, n = 0
const wait = new Map<number, [(v: any) => void, (e: Error) => void]>()
function worker() {
  if (!w) {
    w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module', name: 'motor' })
    w.onmessage = e => { const c = wait.get(e.data.id); wait.delete(e.data.id); if (c) e.data.e ? c[1](new Error(e.data.e)) : c[0](e.data.r) }
    w.postMessage({ id: 0, fn: 'init', a: { base } })
  }
  return w
}
const call = <T>(fn: string, a: unknown) => new Promise<T>((ok, ko) => { const id = ++n; wait.set(id, [ok, ko]); worker().postMessage({ id, fn, a }) })

let sf: Uci | null = null, sfReady = false, sfFail = false
export function warm(strong = true) { worker(); if (strong) loadSf() }
export function loadSf() {
  if (sf || sfFail) return
  try {
    const k = new Worker(base + 'engines/stockfish-19-lite-single.js', { name: 'stockfish' })
    const port: UciPort = { send: s => k.postMessage(s), onLine: () => {}, kill: () => k.terminate() }
    k.onmessage = e => { if (typeof e.data === 'string') for (const l of e.data.split('\n')) if (l) port.onLine(l) }
    k.onerror = () => { sfFail = true; sfReady = false; sf = null }
    sf = new Uci(port, 16); void sf.ready.then(() => { sfReady = true })
  } catch { sfFail = true }
}
export const engineName = () => sfReady ? 'Stockfish 19' : 'Motor ligero'

export interface Ask { start?: string; moves?: string[]; ms?: number; nodes?: number; multi?: number; only?: string[] }
/** Mejores líneas desde el punto de vista de quien mueve. */
export async function lines(a: Ask): Promise<Line[]> {
  if (sfReady && sf) {
    const r = await guard(sf.go(a.start ?? START, { moves: a.moves, ms: a.nodes ? undefined : a.ms ?? 400, nodes: a.nodes, multi: a.multi, only: a.only }))
    if (r) return r.lines.map(l => ({ uci: l.pv[0], score: l.score, mate: l.mate, pv: l.pv, depth: l.depth }))
  }
  return call<Line[]>('analyse', a)
}
/** Si el móvil mata al motor potente (poca memoria), se sigue con el ligero en vez de esperar para siempre. */
const guard = <T>(p: Promise<T>) => new Promise<T | null>(ok => { const t = setTimeout(() => { sfFail = true; sfReady = false; sf = null; ok(null) }, 12000); void p.then(r => { clearTimeout(t); ok(r) }) })
export const stop = () => sf?.stop()
export const strong = () => sfReady
export const policyOf = (start: string, moves: string[], level = 1500) => call<{ uci: string; p: number }[]>('policy', { start, moves, level })
export const preloadNet = (level?: number) => { if (level) worker().postMessage({ id: 0, fn: 'init', a: { base, net: level } }) }

export interface BotMove { uci: string; ev: number; ms: number }
export async function botMove(r: Rival, start: string, moves: string[], left?: number): Promise<BotMove> {
  const t0 = performance.now()
  let k: { uci: string; hard: number; ev: number; book?: boolean; only?: boolean }
  if (r.sf) {
    const bk = await call<string | null>('book', { rival: r, start, moves })
    if (bk) k = { uci: bk, hard: 0, ev: 0, book: true }
    else {
      let ls: { uci: string; score: number }[] = []
      if (sfReady && sf) ls = ((await guard(sf.go(start, { moves, nodes: r.sf.nodes, ms: Math.min(1500, left ? left * .03 : 1500), multi: r.sf.cp ? 8 : 1 })))?.lines ?? []).map(l => ({ uci: l.pv[0], score: l.score }))
      k = await call('pickSf', { rival: { ...r, white: [], black: [] }, start, moves, lines: ls })
    }
  } else k = await call('pick', { rival: r, start, moves })
  const spent = performance.now() - t0, want = thinkMs(r, { m: 0 as Move, hard: k.hard, ev: k.ev, book: k.book }, moves.length, left, k.only)
  return { uci: k.uci, ev: k.ev, ms: Math.max(0, want - spent) }
}
export { Position }
