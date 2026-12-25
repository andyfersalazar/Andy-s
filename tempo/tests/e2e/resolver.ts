// Resuelve el ejercicio que hay en pantalla con la solución de la base.
import { readFileSync } from 'node:fs'
import { mv, st, until, type Page } from './lib.ts'
export function puzzleOf(ref: string): { id: string; fen: string; moves: string[] } {
  const [b, id] = ref.split(':'), x = (JSON.parse(readFileSync(new URL(`../../public/data/pz-${b}.json`, import.meta.url), 'utf8')) as [string, string, string][]).find(r => r[0] === id)!
  return { id, fen: x[1], moves: x[2].split(' ') }
}
export async function solve(p: Page) {
  await p.waitForSelector('.panel >> text=/Juegan (blancas|negras)/', { timeout: 8000 }); const s = await until(async () => { const x = await st(p); return x.seen.length && x }), z = puzzleOf(s.seen.at(-1))
  await p.waitForTimeout(420)
  for (let i = 1; i < z.moves.length; i += 2) { await mv(p, z.moves[i]); await p.waitForTimeout(820) }
  await p.waitForSelector('text=/Correcto|Así era/', { timeout: 5000 })
}
