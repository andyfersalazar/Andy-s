import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createInterface } from 'node:readline'
import { Uci, type UciPort } from '../src/engine/uci.ts'
/** Stockfish (el mismo .wasm que usa la app) como proceso de Node. */
export function stockfish(hash = 16): Uci {
  const c = spawn(process.execPath, [fileURLToPath(new URL('../public/engines/stockfish-19-lite-single.js', import.meta.url))], { stdio: ['pipe', 'pipe', 'ignore'] })
  const port: UciPort = { send: s => { c.stdin.write(s + '\n') }, onLine: () => {}, kill: () => c.kill() }
  createInterface({ input: c.stdout }).on('line', l => port.onLine(l))
  return new Uci(port, hash)
}
