// Notación: SAN internacional, SAN en español y jugadas dichas con palabras.
import { Position, type Move, from, to, promo, isCapture, isCastle, sqName, typeOf, P, K, B, EP } from './chess.ts'

const EN = ['', '', 'N', 'B', 'R', 'Q', 'K'], ES = ['', '', 'C', 'A', 'T', 'D', 'R']
export const NAMES = ['', 'peón', 'caballo', 'alfil', 'torre', 'dama', 'rey']
export const PLURAL = ['', 'peones', 'caballos', 'alfiles', 'torres', 'damas', 'reyes']
export const FEM = [false, false, false, false, true, true, false]
export const el = (t: number) => (FEM[t] ? 'la ' : 'el ') + NAMES[t]
export const un = (t: number) => (FEM[t] ? 'una ' : 'un ') + NAMES[t]
export const tu = (t: number) => 'tu ' + NAMES[t]
export const del = (t: number) => (FEM[t] ? 'de la ' : 'del ') + NAMES[t]
export const al = (t: number) => (FEM[t] ? 'a la ' : 'al ') + NAMES[t]
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function san(p: Position, m: Move, letters = EN): string {
  const f = from(m), t = to(m), k = typeOf(p.b[f])
  let s: string
  if (isCastle(m)) s = (t & 7) === 6 ? 'O-O' : 'O-O-O'
  else if (k === P) s = (isCapture(m) ? sqName(f)[0] + 'x' : '') + sqName(t) + (promo(m) ? '=' + letters[promo(m)] : '')
  else {
    let dis = ''
    if (k !== K) {
      const same = p.legal().filter(x => x !== m && to(x) === t && typeOf(p.b[from(x)]) === k && from(x) !== f)
      if (same.length) {
        if (!same.some(x => (from(x) & 7) === (f & 7))) dis = sqName(f)[0]
        else if (!same.some(x => from(x) >> 4 === f >> 4)) dis = sqName(f)[1]
        else dis = sqName(f)
      }
    }
    s = letters[k] + dis + (isCapture(m) ? 'x' : '') + sqName(t)
  }
  p.make(m)
  if (p.inCheck()) s += p.hasLegal() ? '+' : '#'
  p.unmake(m)
  return s
}
export const sanEs = (p: Position, m: Move) => san(p, m, ES)

export function parseSan(p: Position, s: string): Move | 0 {
  const clean = s.replace(/[+#!?]/g, '').replace(/0/g, 'O')
  for (const m of p.legal()) if (san(p, m).replace(/[+#]/g, '') === clean) return m
  return 0
}

/** «caballo toma en f7», «enroque corto», «peón a e4». */
export function words(p: Position, m: Move): string {
  if (isCastle(m)) return (to(m) & 7) === 6 ? 'enroque corto' : 'enroque largo'
  const k = typeOf(p.b[from(m)])
  let s = NAMES[k]
  if (k !== K && k !== P) {
    const same = p.legal().filter(x => x !== m && to(x) === to(m) && typeOf(p.b[from(x)]) === k && from(x) !== from(m))
    if (same.length) s += ' de ' + sqName(from(m))
  }
  s += (isCapture(m) ? ' toma en ' : ' a ') + sqName(to(m))
  if (m & EP) s += ' al paso'
  if (promo(m)) s += ' y corona ' + NAMES[promo(m)]
  return s
}
export function say(p: Position, m: Move, notation: 'palabras' | 'notacion' | 'ambas' = 'palabras') {
  if (notation === 'palabras') return words(p, m)
  if (notation === 'notacion') return sanEs(p, m)
  return `${words(p, m)} (${sanEs(p, m)})`
}
export { B }
