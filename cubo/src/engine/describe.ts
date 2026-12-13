import type { SimKind } from './puzzles'

/** Plain-Spanish explanation of a single move token. */
export function describeMove(sim: SimKind, size: number, tok: string): string {
  if (sim === 'nxn') return nxn(size, tok)
  if (sim === 'pyraminx') return pyra(tok)
  if (sim === 'skewb') return skewb(tok)
  return minx(tok)
}

const FACE: Record<string, [string, string]> = {
  R: ['la cara derecha', 'derechas'],
  L: ['la cara izquierda', 'izquierdas'],
  U: ['la cara de arriba', 'de arriba'],
  D: ['la cara de abajo', 'de abajo'],
  F: ['la cara del frente', 'del frente'],
  B: ['la cara de atrás', 'de atrás'],
}

/** direction when the token is clockwise (cw) or counter-clockwise */
const DIR: Record<string, [string, string]> = {
  R: ['hacia arriba (lo que ves al frente sube)', 'hacia abajo (lo que ves al frente baja)'],
  L: ['hacia abajo (lo que ves al frente baja)', 'hacia arriba (lo que ves al frente sube)'],
  U: ['hacia la izquierda (lo del frente se va a la izquierda)', 'hacia la derecha (lo del frente se va a la derecha)'],
  D: ['hacia la derecha (lo del frente se va a la derecha)', 'hacia la izquierda (lo del frente se va a la izquierda)'],
  F: ['como las agujas del reloj, mirándola de frente', 'contra las agujas del reloj, mirándola de frente'],
  B: ['de modo que lo de arriba se va hacia la izquierda (visto desde el frente parece contra reloj)', 'de modo que lo de arriba se va hacia la derecha (visto desde el frente parece a favor del reloj)'],
}

function nxn(N: number, tok: string): string {
  const m = /^(\d*)([URFDLBurfdlbMESxyz])(w?)(\d*)('?)$/.exec(tok)
  if (!m) return tok
  const [, pre, f, w, amt, prime] = m
  const half = amt === '2'
  const ccw = !!prime
  const up = f.toUpperCase()
  const turn = (like: string) => (half ? 'media vuelta (180°); la dirección da igual' : `un cuarto de vuelta ${DIR[like][ccw ? 1 : 0]}`)

  if (f === 'x' || f === 'y' || f === 'z') {
    const like = f === 'x' ? 'R' : f === 'y' ? 'U' : 'F'
    return `Rota TODO el cubo en tu mano (no se desarma nada): ${turn(like)}, en la misma dirección que ${like}.`
  }
  if (f === 'M') return `Gira solo la capa del medio vertical (entre izquierda y derecha), en la dirección de L: ${turn('L')}.`
  if (f === 'E') return `Gira solo la capa del medio horizontal, en la dirección de D: ${turn('D')}.`
  if (f === 'S') return `Gira solo la capa del medio entre frente y atrás, en la dirección de F: ${turn('F')}.`

  const [one, pl] = FACE[up]
  let what: string
  if (f !== up) what = `las 2 capas ${pl} juntas (la cara + la capa interna pegada a ella)`
  else if (w) {
    const k = pre ? parseInt(pre, 10) : 2
    what = `las ${k} capas ${pl} juntas${N % 2 === 0 && k === N / 2 ? ' (exactamente medio cubo)' : ''}`
  } else if (pre) {
    const k = parseInt(pre, 10)
    what = `SOLO la capa interna n.º ${k} contando desde ${one} (la cara exterior no se mueve)`
  } else what = `solo ${one}`
  return `Gira ${what}: ${turn(up)}.`
}

function pyra(tok: string): string {
  const m = /^([ULRBulrb])(2?)('?)$/.exec(tok)
  if (!m) return tok
  const v: Record<string, string> = { U: 'de arriba', L: 'izquierda', R: 'derecha', B: 'de atrás' }
  const k = m[1].toUpperCase()
  const dir = m[3] ? 'contra las agujas del reloj' : 'a favor de las agujas del reloj'
  if (m[1] !== k) return `Gira solo la PUNTA ${v[k]} (la piecita de la esquina) 1/3 de vuelta ${dir}, mirándola desde esa punta.`
  return `Gira la punta ${v[k]} junto con la capa que hay debajo de ella (2 niveles) 1/3 de vuelta ${dir}, mirándola desde esa punta.`
}

function skewb(tok: string): string {
  const r = /^([xyz])(2?)('?)$/.exec(tok)
  if (r) return `Rota todo el Skewb en tu mano (como x/y/z en el cubo).`
  const m = /^([RULB])('?)$/.exec(tok)
  if (!m) return tok
  const c: Record<string, string> = {
    R: 'la esquina de abajo-derecha-atrás',
    U: 'la esquina de arriba-izquierda-atrás',
    L: 'la esquina de abajo-izquierda-frente',
    B: 'la esquina de abajo-izquierda-atrás',
  }
  return `Gira la mitad del Skewb que contiene ${c[m[1]]}: 1/3 de vuelta ${m[2] ? 'contra' : 'a favor de'} las agujas del reloj, mirando esa esquina de frente.`
}

function minx(tok: string): string {
  let m = /^([RD])(\+\+|--)$/.exec(tok)
  if (m) {
    const plus = m[2] === '++'
    return m[1] === 'R'
      ? `Gira todo menos la cara izquierda 2/5 de vuelta ${plus ? 'hacia arriba' : 'hacia abajo'} (notación de mezcla).`
      : `Gira toda la mitad de abajo 2/5 de vuelta ${plus ? 'hacia la derecha' : 'hacia la izquierda'} (notación de mezcla).`
  }
  m = /^y(\d?)('?)$/.exec(tok)
  if (m) return 'Rota todo el Megaminx en la mano alrededor del eje vertical.'
  m = /^(DBL|DBR|BR|BL|DL|DR|U|F|R|L|D|B)(\d?)('?)$/.exec(tok)
  if (!m) return tok
  const n: Record<string, string> = { U: 'de arriba', F: 'del frente', R: 'derecha', L: 'izquierda', D: 'de abajo', B: 'de atrás', BR: 'de atrás-derecha', BL: 'de atrás-izquierda', DR: 'de abajo-derecha', DL: 'de abajo-izquierda', DBR: 'de abajo-atrás-derecha', DBL: 'de abajo-atrás-izquierda' }
  const k = m[2] === '2' ? '2/5 de vuelta (144°)' : '1/5 de vuelta (72°)'
  return `Gira la cara ${n[m[1]]} ${k} ${m[3] ? 'contra' : 'a favor de'} las agujas del reloj, mirándola de frente.`
}
