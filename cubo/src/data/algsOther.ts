import type { Alg } from './types'

const O2 = { prep: 'z2', mask: 'oll' as const }
const L2 = { prep: 'z2' }

// ---------------------------------------------------------------- 2x2
export const OLL_222: Alg[] = [
  { name: 'Sune', moves: "R U R' U R U2 R'", ...O2 },
  { name: 'Antisune', moves: "R U2 R' U' R U' R'", ...O2 },
  { name: 'H', moves: "R2 U2 R U2 R2", ...O2 },
  { name: 'Pi', moves: "F R U R' U' R U R' U' F'", ...O2 },
  { name: 'U (faros)', moves: "F R U R' U' F'", ...O2 },
  { name: 'T', moves: "R U R' U' R' F R F'", ...O2 },
  { name: 'L (moño)', moves: "F R U' R' U' R U R' F'", ...O2 },
]

export const PBL_222: Alg[] = [
  { name: 'Arriba adyacente', moves: "R U R' U' R' F R2 U' R' U' R U R' F'", ...L2, note: 'Faros atrás. Es la T-perm.' },
  { name: 'Arriba diagonal', moves: "F R U' R' U' R U R' F' R U R' U' R' F R F'", ...L2, note: 'Es la Y-perm.' },
  { name: 'Doble diagonal', moves: "R2 F2 R2", ...L2 },
  { name: 'Doble adyacente', moves: "R2 U' B2 U2 R2 U' R2", ...L2, note: 'Faros arriba y abajo, ambos atrás.' },
  { name: 'Adyacente arriba + diagonal abajo', moves: "R U' R F2 R' U R'", ...L2 },
  { name: 'Diagonal arriba + adyacente abajo', moves: "R' U R' F2 R F' R", ...L2 },
]

export const LBL_222: Alg[] = [
  { name: 'Insertar esquina', moves: "R U R' U' R U R' U' R U R' U'", ...L2, note: 'Repite R U R\' U\' hasta que la esquina blanca quede bien.' },
  { name: 'Orientar (Sune)', moves: "R U R' U R U2 R'", ...O2 },
  { name: 'Permutar esquinas (T)', moves: "R U R' U' R' F R2 U' R' U' R U R' F'", ...L2 },
]

// ---------------------------------------------------------------- 4x4
export const P444: Alg[] = [
  { name: 'Paridad OLL (clásica)', moves: "Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'", ...O2, note: 'Voltea la arista UF completa. Altera un poco la última capa (luego haces PLL).' },
  { name: 'Paridad OLL (pura)', moves: "2R2 B2 U2 2L U2 2R' U2 2R U2 F2 2R F2 2L' B2 2R2", ...L2, note: 'Solo voltea UF. 2R = únicamente la segunda capa.' },
  { name: 'Paridad PLL', moves: "Uw2 Rw2 U2 2R2 U2 Rw2 Uw2", ...L2, note: 'Intercambia las aristas UF y UB.' },
  { name: 'Volteo de emparejado', moves: "R U R' F R' F' R", ...L2, note: 'Voltea la arista de adelante-derecha (FR) sin tocar FL ni los centros.' },
  { name: 'Emparejar (slice-flip-slice)', moves: "Uw R U R' F R' F' R Uw'", ...L2 },
]

// ---------------------------------------------------------------- 5x5 / 7x7
export const P555: Alg[] = [
  { name: 'Paridad de últimas aristas', moves: "2R2 B2 U2 2L U2 2R' U2 2R U2 F2 2R F2 2L' B2 2R2", ...L2, note: 'Voltea las dos "alas" de la arista UF (cuando el centro de la arista está bien pero las alas cruzadas).' },
  { name: 'Volteo de emparejado', moves: "R U R' F R' F' R", ...L2 },
  { name: 'Emparejar (slice-flip-slice)', moves: "Dw R F' U R' F Dw'", ...L2 },
]

export const P777: Alg[] = [
  { name: 'Paridad L2E · alas exteriores', moves: "2R2 B2 U2 2L U2 2R' U2 2R U2 F2 2R F2 2L' B2 2R2", ...L2 },
  { name: 'Paridad L2E · alas interiores', moves: "3R2 B2 U2 3L U2 3R' U2 3R U2 F2 3R F2 3L' B2 3R2", ...L2 },
  { name: 'Volteo de emparejado', moves: "R U R' F R' F' R", ...L2 },
]

// ---------------------------------------------------------------- 6x6
export const P666: Alg[] = [
  { name: 'Paridad OLL · arista completa', moves: "3Rw U2 x 3Rw U2 3Rw U2 3Rw' U2 3Lw U2 3Rw' U2 3Rw U2 3Rw' U2 3Rw'", ...O2, note: 'La misma del 4x4 pero con 3Rw (tres capas). Voltea las 4 alas de UF.' },
  { name: 'Paridad OLL · solo alas exteriores', moves: "2R2 B2 U2 2L U2 2R' U2 2R U2 F2 2R F2 2L' B2 2R2", ...L2, note: 'Usa la capa 2 sola. Para cuando solo un par de alas está volteado.' },
  { name: 'Paridad OLL · solo alas interiores', moves: "3R2 B2 U2 3L U2 3R' U2 3R U2 F2 3R F2 3L' B2 3R2", ...L2, note: 'Igual, pero con la capa 3 sola.' },
  { name: 'Paridad PLL', moves: "3Uw2 3Rw2 U2 3Rw2 R2 U2 3Rw2 3Uw2", ...L2, note: '"3Rw2 R2" = gira 180° solo las capas 2 y 3. Intercambia UF y UB completas.' },
  { name: 'Volteo de emparejado', moves: "R U R' F R' F' R", ...L2, note: 'Pieza clave del emparejado de aristas.' },
  { name: 'Emparejar alas (slice-flip-slice)', moves: "3Uw R U R' F R' F' R 3Uw'", ...L2, note: 'Mueve tres capas para traer las alas, voltea y deshaz.' },
]

// ---------------------------------------------------------------- Pyraminx (top layer = vertex U)
export const PYRA: Alg[] = [
  { name: 'Ciclo de 3 aristas (izq.)', moves: "R U R' U R U R'" },
  { name: 'Ciclo de 3 aristas (der.)', moves: "R' U' R U' R' U' R" },
  { name: 'Voltear 2 aristas', moves: "R' L R L' U L' U' L" },
  { name: 'Voltear 2 aristas (alt.)', moves: "R U R' U' R' L R L'" },
]

// ---------------------------------------------------------------- Skewb (capa resuelta ARRIBA, se trabaja abajo)
export const SKEWB: Alg[] = [
  { name: 'Sledge (mazo)', moves: "B R' B' R", note: 'Conserva la capa de arriba. Repítelo para resolver esquinas de abajo.' },
  { name: 'Sledge espejo', moves: "B' L B L'", note: 'Conserva la capa de arriba.' },
  { name: 'Ciclo de 3 centros', moves: "R U R' U' L B R' B'", note: 'Solo mueve 3 centros; todas las esquinas quedan intactas.' },
  { name: 'Intercambio doble de centros', moves: "R U R U' R' L' R' L", note: 'Intercambia dos pares de centros.' },
]

// ---------------------------------------------------------------- Megaminx (cara U = última capa)
export const MINX: Alg[] = [
  { name: 'Orientar aristas (línea/L)', moves: "F R U R' U' F'" },
  { name: 'Orientar aristas (variante)', moves: "F U R U' R' F'" },
  { name: 'Sune', moves: "R U R' U R U2' R'", note: 'En megaminx U2 = 2/5 de vuelta (144°).' },
  { name: 'Antisune', moves: "R U2 R' U' R U' R'" },
  { name: 'Ciclo de 3 esquinas', moves: "R U2' L' U2 R' U2' L U2", note: 'Variante de Niklas adaptada a 5 lados.' },
  { name: 'T-perm', moves: "R U R' U' R' F R2 U' R' U' R U R' F'", note: 'La misma del 3x3: intercambia 2 esquinas y 2 aristas.' },
  { name: 'Girar esquina (R\' DR\' R DR)', moves: "R' DR' R DR R' DR' R DR", note: 'Igual que R\' D\' R D del 3x3: repite de 2 en 2.' },
]
