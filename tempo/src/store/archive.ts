/** Partidas terminadas y copias automáticas, en IndexedDB. */
import type { Judgement } from '../coach/advise';
import { dayKey } from './days';
import { KEY, fresh, hydrate, type State } from './state';

export interface GameRecord {
  id: string; at: number; start: string; moves: number[]; color: 0 | 1; rival?: string; rivalName: string; rivalElo?: number; result: 0 | 0.5 | 1; why: string;
  rated: boolean; eloAfter?: number; eloDelta?: number; mode: string; review?: Judgement[]; evals?: number[]; opening?: string;
}
let db: Promise<IDBDatabase | null> | null = null;
function open(): Promise<IDBDatabase | null> {
  return (db ??= new Promise(res => {
    try {
      const r = indexedDB.open('tempo', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('partidas', { keyPath: 'id' }).createIndex('at', 'at'); r.result.createObjectStore('copias', { keyPath: 'day' }); };
      r.onsuccess = () => res(r.result);
      r.onerror = () => res(null);
      r.onblocked = () => res(null);
    } catch { res(null); }
  }));
}
const mem = new Map<string, GameRecord>();
function tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  return open().then(d => (d ? new Promise<T | null>(res => { try { const q = fn(d.transaction(store, mode).objectStore(store)); q.onsuccess = () => res(q.result); q.onerror = () => res(null); } catch { res(null); } }) : null));
}
export async function putGame(g: GameRecord): Promise<void> { mem.set(g.id, g); await tx('partidas', 'readwrite', s => s.put(g)); }
export async function getGame(id: string): Promise<GameRecord | null> { return mem.get(id) ?? (await tx<GameRecord>('partidas', 'readonly', s => s.get(id))) ?? null; }
export async function allGames(): Promise<GameRecord[]> {
  const l = (await tx<GameRecord[]>('partidas', 'readonly', s => s.getAll())) ?? [...mem.values()];
  return l.sort((a, b) => b.at - a.at);
}
export async function snapshot(s: State): Promise<void> {
  await tx('copias', 'readwrite', o => o.put({ day: dayKey(), at: Date.now(), state: s }));
  const all = (await tx<IDBValidKey[]>('copias', 'readonly', o => o.getAllKeys())) ?? [];
  for (const k of all.slice(0, Math.max(0, all.length - 7))) await tx('copias', 'readwrite', o => o.delete(k));
}
export async function snapshots(): Promise<{ day: string; at: number; state: State }[]> {
  return ((await tx<{ day: string; at: number; state: State }[]>('copias', 'readonly', o => o.getAll())) ?? []).sort((a, b) => b.at - a.at);
}
/** Si el navegador borró el progreso pero queda una copia, la recupera. */
export async function recoverIfLost(): Promise<State | null> {
  try { if (localStorage.getItem(KEY)) return null; } catch { return null; }
  const [s] = await snapshots();
  return s ? hydrate(s.state) : null;
}
export async function exportAll(s: State): Promise<string> { return JSON.stringify({ app: 'tempo', v: 1, at: new Date().toISOString(), state: s, games: await allGames() }); }
export async function importAll(text: string): Promise<{ state: State; games: number }> {
  let j: any;
  try { j = JSON.parse(text); } catch { throw new Error('El archivo no es una copia de Tempo.'); }
  const st = j?.app === 'tempo' ? hydrate(j.state) : null;
  if (!st) throw new Error('El archivo no es una copia de Tempo.');
  const gs: GameRecord[] = Array.isArray(j.games) ? j.games.filter((g: any) => g && typeof g.id === 'string' && Array.isArray(g.moves)) : [];
  for (const g of gs) await putGame(g);
  return { state: st, games: gs.length };
}
export async function wipe(): Promise<State> {
  mem.clear();
  await tx('partidas', 'readwrite', s => s.clear() as IDBRequest<any>);
  await tx('copias', 'readwrite', s => s.clear() as IDBRequest<any>);
  return fresh();
}
