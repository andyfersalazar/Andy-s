import EngineWorker from './worker?worker&inline'
import type { SearchResult, Skill, SearchOptions } from './engine'
import { analyze as analyzeSync, pickMove as pickSync } from './engine'

/**
 * Promise-based engine client. Runs in a dedicated worker so the UI never
 * drops a frame; falls back to the main thread if workers are unavailable.
 */
type Pending = { resolve: (r: SearchResult) => void; reject: (e: unknown) => void }

class EngineClient {
  private worker: Worker | null = null
  private pending = new Map<number, Pending>()
  private seq = 0

  private ensure() {
    if (this.worker) return this.worker
    try {
      this.worker = new EngineWorker()
      this.worker.onmessage = (e: MessageEvent<{ id: number; result?: SearchResult; error?: string }>) => {
        const p = this.pending.get(e.data.id)
        if (!p) return
        this.pending.delete(e.data.id)
        if (e.data.error) p.reject(new Error(e.data.error))
        else p.resolve(e.data.result!)
      }
      this.worker.onerror = () => { this.worker = null }
    } catch {
      this.worker = null
    }
    return this.worker
  }

  private send(msg: Record<string, unknown>, fallback: () => SearchResult): Promise<SearchResult> {
    const w = this.ensure()
    if (!w) return new Promise(res => setTimeout(() => res(fallback()), 0))
    const id = ++this.seq
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      w.postMessage({ ...msg, id })
    })
  }

  analyze(fen: string, opts: SearchOptions, history?: string[]) {
    return this.send({ kind: 'analyze', fen, opts, history }, () => analyzeSync(fen, opts, history))
  }

  pick(fen: string, skill: Skill, history?: string[]) {
    return this.send({ kind: 'pick', fen, skill, history }, () => pickSync(fen, skill, history))
  }

  /** Abort everything in flight (e.g. on leaving a game). */
  reset() {
    if (this.worker) { this.worker.terminate(); this.worker = null }
    for (const p of this.pending.values()) p.reject(new Error('cancelled'))
    this.pending.clear()
  }
}

export const engine = new EngineClient()
