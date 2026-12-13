import type { Alg } from './types'

const LL = { prep: 'z2' } as const
const O = { prep: 'z2', mask: 'oll' as const }

export const OLL_FULL: Alg[] = [
  { name: 'OLL 1 · Punto', moves: "R U2 R2 F R F' U2 R' F R F'", ...O },
  { name: 'OLL 2 · Punto', moves: "F R U R' U' F' f R U R' U' f'", ...O },
  { name: 'OLL 3 · Punto', moves: "f R U R' U' f' U' F R U R' U' F'", ...O },
  { name: 'OLL 4 · Punto', moves: "f R U R' U' f' U F R U R' U' F'", ...O },
  { name: 'OLL 5 · Cuadrado', moves: "r' U2 R U R' U r", ...O },
  { name: 'OLL 6 · Cuadrado', moves: "r U2 R' U' R U' r'", ...O },
  { name: 'OLL 7 · Rayo pequeño', moves: "r U R' U R U2 r'", ...O },
  { name: 'OLL 8 · Rayo pequeño', moves: "r' U' R U' R' U2 r", ...O },
  { name: 'OLL 9 · Pez', moves: "R U R' U' R' F R2 U R' U' F'", ...O },
  { name: 'OLL 10 · Pez', moves: "R U R' U R' F R F' R U2 R'", ...O },
  { name: 'OLL 11 · Rayo', moves: "r U R' U R' F R F' R U2 r'", ...O },
  { name: 'OLL 12 · Rayo', moves: "M' R' U' R U' R' U2 R U' R r'", ...O },
  { name: 'OLL 13 · Caballo', moves: "F U R U' R2 F' R U R U' R'", ...O },
  { name: 'OLL 14 · Caballo', moves: "R' F R U R' F' R F U' F'", ...O },
  { name: 'OLL 15 · Caballo', moves: "r' U' r R' U' R U r' U r", ...O },
  { name: 'OLL 16 · Caballo', moves: "r U r' R U R' U' r U' r'", ...O },
  { name: 'OLL 17 · Punto', moves: "F R' F' R2 r' U R U' R' U' M'", ...O },
  { name: 'OLL 18 · Punto', moves: "r U R' U R U2 r2 U' R U' R' U2 r", ...O },
  { name: 'OLL 19 · Punto', moves: "r' R U R U R' U' M' R' F R F'", ...O },
  { name: 'OLL 20 · Punto', moves: "r U R' U' M2 U R U' R' U' M'", ...O },
  { name: 'OLL 21 · Cruz H', moves: "R U2 R' U' R U R' U' R U' R'", ...O },
  { name: 'OLL 22 · Cruz Pi', moves: "R U2 R2 U' R2 U' R2 U2 R", ...O },
  { name: 'OLL 23 · Faros', moves: "R2 D' R U2 R' D R U2 R", ...O },
  { name: 'OLL 24 · T (Camaleón)', moves: "r U R' U' r' F R F'", ...O },
  { name: 'OLL 25 · Moño', moves: "F' r U R' U' r' F R", ...O },
  { name: 'OLL 26 · Antisune', moves: "R U2 R' U' R U' R'", ...O },
  { name: 'OLL 27 · Sune', moves: "R U R' U R U2 R'", ...O },
  { name: 'OLL 28 · Esquinas listas', moves: "r U R' U' r' R U R U' R'", ...O },
  { name: 'OLL 29 · Incómodo', moves: "R U R' U' R U' R' F' U' F R U R'", ...O },
  { name: 'OLL 30 · Incómodo', moves: "F R' F R2 U' R' U' R U R' F2", ...O },
  { name: 'OLL 31 · P', moves: "R' U' F U R U' R' F' R", ...O },
  { name: 'OLL 32 · P', moves: "L U F' U' L' U L F L'", ...O },
  { name: 'OLL 33 · T', moves: "R U R' U' R' F R F'", ...O },
  { name: 'OLL 34 · C', moves: "R U R2 U' R' F R U R U' F'", ...O },
  { name: 'OLL 35 · Pez', moves: "R U2 R2 F R F' R U2 R'", ...O },
  { name: 'OLL 36 · W', moves: "L' U' L U' L' U L U L F' L' F", ...O },
  { name: 'OLL 37 · Pez', moves: "F R' F' R U R U' R'", ...O },
  { name: 'OLL 38 · W', moves: "R U R' U R U' R' U' R' F R F'", ...O },
  { name: 'OLL 39 · Rayo grande', moves: "L F' L' U' L U F U' L'", ...O },
  { name: 'OLL 40 · Rayo grande', moves: "R' F R U R' U' F' U R", ...O },
  { name: 'OLL 41 · Incómodo', moves: "R U R' U R U2 R' F R U R' U' F'", ...O },
  { name: 'OLL 42 · Incómodo', moves: "R' U' R U' R' U2 R F R U R' U' F'", ...O },
  { name: 'OLL 43 · P', moves: "F' U' L' U L F", ...O },
  { name: 'OLL 44 · P', moves: "F U R U' R' F'", ...O },
  { name: 'OLL 45 · T', moves: "F R U R' U' F'", ...O },
  { name: 'OLL 46 · C', moves: "R' U' R' F R F' U R", ...O },
  { name: 'OLL 47 · L', moves: "R' U' R' F R F' R' F R F' U R", ...O },
  { name: 'OLL 48 · L', moves: "F R U R' U' R U R' U' F'", ...O },
  { name: 'OLL 49 · L', moves: "r U' r2 U r2 U r2 U' r", ...O },
  { name: 'OLL 50 · L', moves: "r' U r2 U' r2 U' r2 U r'", ...O },
  { name: 'OLL 51 · Línea', moves: "F U R U' R' U R U' R' F'", ...O },
  { name: 'OLL 52 · Línea', moves: "R U R' U R U' B U' B' R'", ...O },
  { name: 'OLL 53 · L', moves: "r' U' R U' R' U R U' R' U2 r", ...O },
  { name: 'OLL 54 · L', moves: "r U R' U R U' R' U R U2 r'", ...O },
  { name: 'OLL 55 · Línea', moves: "R' F R U R U' R2 F' R2 U' R' U R U R'", ...O },
  { name: 'OLL 56 · Línea', moves: "r' U' r U' R' U R U' R' U R r' U r", ...O },
  { name: 'OLL 57 · H (centros)', moves: "R U R' U' M' U R U' r'", ...O },
]

export const PLL_FULL: Alg[] = [
  { name: 'Aa', moves: "x R' U R' D2 R U' R' D2 R2 x'", ...LL, note: 'Ciclo de 3 esquinas (horario).' },
  { name: 'Ab', moves: "x R2 D2 R U R' D2 R U' R x'", ...LL, note: 'Ciclo de 3 esquinas (antihorario).' },
  { name: 'E', moves: "x' R U' R' D R U R' D' R U R' D R U' R' D' x", ...LL },
  { name: 'F', moves: "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R", ...LL },
  { name: 'Ga', moves: "R2 U R' U R' U' R U' R2 U' D R' U R D'", ...LL },
  { name: 'Gb', moves: "R' U' R U D' R2 U R' U R U' R U' R2 D", ...LL },
  { name: 'Gc', moves: "R2 U' R U' R U R' U R2 U D' R U' R' D", ...LL },
  { name: 'Gd', moves: "R U R' U' D R2 U' R U' R' U R' U R2 D'", ...LL },
  { name: 'H', moves: "M2 U M2 U2 M2 U M2", ...LL, note: 'Intercambia aristas opuestas.' },
  { name: 'Ja', moves: "x R2 F R F' R U2 r' U r U2 x'", ...LL },
  { name: 'Jb', moves: "R U R' F' R U R' U' R' F R2 U' R'", ...LL },
  { name: 'Na', moves: "R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'", ...LL },
  { name: 'Nb', moves: "R' U R U' R' F' U' F R U R' F R' F' R U' R", ...LL },
  { name: 'Ra', moves: "R U' R' U' R U R D R' U' R D' R' U2 R'", ...LL },
  { name: 'Rb', moves: "R2 F R U R U' R' F' R U2 R' U2 R", ...LL },
  { name: 'T', moves: "R U R' U' R' F R2 U' R' U' R U R' F'", ...LL, note: 'La PLL más famosa: también es la base de Old Pochmann (a ciegas).' },
  { name: 'Ua', moves: "M2 U M U2 M' U M2", ...LL },
  { name: 'Ub', moves: "M2 U' M U2 M' U' M2", ...LL },
  { name: 'V', moves: "R' U R' U' R D' R' D R' U D' R2 U' R2 D R2", ...LL },
  { name: 'Y', moves: "F R U' R' U' R U R' F' R U R' U' R' F R F'", ...LL },
  { name: 'Z', moves: "M' U M2 U M2 U M' U2 M2", ...LL },
]

const pll = (n: string) => PLL_FULL.find((a) => a.name === n)!

export const OLL_2LOOK_EDGES: Alg[] = [
  { name: 'Línea → cruz', moves: "F R U R' U' F'", ...O, note: 'Línea horizontal frente a ti.' },
  { name: 'L (gancho) → cruz', moves: "f R U R' U' f'", ...O, note: 'La L apuntando atrás-izquierda.' },
  { name: 'Punto → cruz', moves: "F R U R' U' F' f R U R' U' f'", ...O, note: 'Combina las dos anteriores.' },
]

export const OLL_2LOOK_CORNERS: Alg[] = [
  { name: 'Sune', moves: "R U R' U R U2 R'", ...O },
  { name: 'Antisune', moves: "R U2 R' U' R U' R'", ...O },
  { name: 'H', moves: "R U R' U R U' R' U R U2 R'", ...O },
  { name: 'Pi', moves: "R U2 R2 U' R2 U' R2 U2 R", ...O },
  { name: 'Faros (U)', moves: "R2 D R' U2 R D' R' U2 R'", ...O },
  { name: 'T', moves: "r U R' U' r' F R F'", ...O },
  { name: 'Moño (L)', moves: "F' r U R' U' r' F R", ...O },
]

export const PLL_2LOOK: Alg[] = [
  { ...pll('Aa'), name: 'Esquinas · Faros (Aa)', note: 'Si ves "faros" (2 esquinas iguales en una cara) ponlos atrás.' },
  { ...pll('Y'), name: 'Esquinas · Diagonal (Y)', note: 'Ninguna cara tiene faros: intercambio diagonal.' },
  { ...pll('Ua'), name: 'Aristas · Ua' },
  { ...pll('Ub'), name: 'Aristas · Ub' },
  { ...pll('H'), name: 'Aristas · H' },
  { ...pll('Z'), name: 'Aristas · Z' },
]

export const F2L_BASIC: Alg[] = [
  { name: 'Par directo (derecha)', moves: "U R U' R'", prep: 'z2' },
  { name: 'Par directo (frente)', moves: "U' F' U F", prep: 'z2' },
  { name: 'Inserción simple', moves: "R U R'", prep: 'z2' },
  { name: 'Inserción simple (frente)', moves: "F' U' F", prep: 'z2' },
  { name: 'Esquina arriba, separar y emparejar', moves: "R U' R' U R U' R' U2 R U' R'", prep: 'z2' },
  { name: 'Blanco hacia arriba', moves: "R U2 R' U' R U R'", prep: 'z2' },
  { name: 'Par mal emparejado', moves: "R U' R' U' F' U F", prep: 'z2' },
  { name: 'Arista en su lugar, esquina arriba', moves: "R U R' U' R U R' U' R U R'", prep: 'z2' },
]

export const BEGINNER_ALGS = {
  corner: { name: 'Insertar esquina blanca', moves: "R U R' U' R U R' U' R U R' U'", prep: 'z2', note: 'Es el "sexy move" (R U R\' U\') repetido: hazlo 1, 3 o 5 veces hasta que la esquina quede bien.' } as Alg,
  edgeR: { name: 'Arista a la derecha', moves: "U R U' R' U' F' U F", prep: 'z2' } as Alg,
  edgeL: { name: 'Arista a la izquierda', moves: "U' L' U L U F U' F'", prep: 'z2' } as Alg,
  cross: { name: 'Cruz amarilla', moves: "F R U R' U' F'", prep: 'z2', mask: 'oll' } as Alg,
  edges: { name: 'Ordenar aristas amarillas', moves: "R U R' U R U2 R' U", prep: 'z2' } as Alg,
  cornersPos: { name: 'Colocar esquinas', moves: "U R U' L' U R' U' L", prep: 'z2' } as Alg,
  cornersOri: { name: 'Girar esquinas', moves: "R' D' R D R' D' R D", prep: 'z2', note: 'R\' D\' R D de 2 en 2 hasta que el amarillo mire arriba. Entre esquinas gira solo U. ¡No te asustes: el resto se arregla solo!' } as Alg,
}

export const BLD_ALGS: Alg[] = [
  { name: 'Aristas · T-perm', moves: "R U R' U' R' F R2 U' R' U' R U R' F'", note: 'Buffer en UR, intercambia con UL. Mueve cada objetivo a UL con setup moves.' },
  { name: 'Esquinas · Y modificada', moves: "R U' R' U' R U R' F' R U R' U' R' F R", note: 'Buffer en ULB, intercambia con RDF.' },
  { name: 'Paridad (Ra modificada)', moves: "R U R' F' R U2 R' U2 R' F R U R U2 R'", note: 'Cuando hay un número impar de objetivos de esquinas.' },
]
