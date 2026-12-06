/// <reference lib="webworker" />
import { analyze, pickMove, type Skill, type SearchOptions } from './engine'

export type EngineRequest =
  | { id: number; kind: 'analyze'; fen: string; opts: SearchOptions; history?: string[] }
  | { id: number; kind: 'pick'; fen: string; skill: Skill; history?: string[] }

self.onmessage = (e: MessageEvent<EngineRequest>) => {
  const r = e.data
  try {
    const result = r.kind === 'analyze' ? analyze(r.fen, r.opts, r.history) : pickMove(r.fen, r.skill, r.history)
    ;(self as unknown as Worker).postMessage({ id: r.id, result })
  } catch (err) {
    ;(self as unknown as Worker).postMessage({ id: r.id, error: String(err) })
  }
}
