// IndexedDB: partidas, espejo del estado y una copia por día (las 7 últimas). Exportar e importar como archivo o texto.
import { S, replace, valid, dayKey, type State, type GameRec } from './store.ts'
let dbp: Promise<IDBDatabase | null> | null = null
const mem = new Map<string, GameRec>()
function db() {
  return dbp ??= new Promise(ok => {
    try {
      const r = indexedDB.open('tempo', 1)
      r.onupgradeneeded = () => { r.result.createObjectStore('games', { keyPath: 'id' }); r.result.createObjectStore('kv') }
      r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); r.onblocked = () => ok(null)
    } catch { ok(null) }
  })
}
const run = async <T>(store: string, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> => {
  const d = await db(); if (!d) return undefined
  return new Promise(ok => { try { const r = f(d.transaction(store, mode).objectStore(store)); r.onsuccess = () => ok(r.result); r.onerror = () => ok(undefined) } catch { ok(undefined) } })
}
export async function mirror(s: State) { await run('kv', 'readwrite', o => o.put(s, 'state')); await run('kv', 'readwrite', o => o.put(s, 'dia:' + dayKey())); const ks = (await run('kv', 'readonly', o => o.getAllKeys()) ?? []) as string[]; const old = ks.filter(k => String(k).startsWith('dia:')).sort().slice(0, -7); for (const k of old) await run('kv', 'readwrite', o => o.delete(k)) }
export async function saveGame(g: GameRec) { mem.set(g.id, g); await run('games', 'readwrite', o => o.put(g)) }
export async function games(): Promise<GameRec[]> { const a = (await run('games', 'readonly', o => o.getAll()) ?? [...mem.values()]) as GameRec[]; return a.sort((x, y) => y.at - x.at) }
export async function game(id: string) { return mem.get(id) ?? await run('games', 'readonly', o => o.get(id)) as GameRec | undefined }
export async function copies(): Promise<{ day: string; state: State }[]> {
  const ks = ((await run('kv', 'readonly', o => o.getAllKeys()) ?? []) as string[]).filter(k => String(k).startsWith('dia:')).sort().reverse(), out = []
  for (const k of ks) { const st = await run('kv', 'readonly', o => o.get(k)); if (valid(st)) out.push({ day: k.slice(4), state: st }) }
  return out
}
/** Si localStorage se perdió o se dañó, vuelve al último espejo. */
export async function recover(): Promise<boolean> { const st = await run('kv', 'readonly', o => o.get('state')); if (valid(st) && st.games + st.pzN > S.games + S.pzN) { replace(st); return true } return false }
export async function exportText() { return JSON.stringify({ app: 'tempo', at: new Date().toISOString(), state: S, games: await games() }) }
export async function importText(t: string): Promise<{ games: number }> {
  const o = JSON.parse(t); if (o?.app !== 'tempo' || !valid(o.state)) throw new Error('Este archivo no es una copia de Tempo.')
  for (const g of Array.isArray(o.games) ? o.games : []) if (g && typeof g.id === 'string' && Array.isArray(g.moves)) await saveGame(g)
  replace(o.state); return { games: (o.games ?? []).length }
}
export async function wipe() { await run('games', 'readwrite', o => o.clear()); await run('kv', 'readwrite', o => o.clear()); mem.clear() }
