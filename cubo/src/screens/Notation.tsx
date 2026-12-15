import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Header, Segmented, stagger } from '../components/ui'
import { AlgPlayer } from '../components/AlgPlayer'
import type { SimKind } from '../engine/puzzles'
import { MoveIcon } from '../components/MoveIcon'
import { Tap } from '../components/ui'

type Sec = 'nxn' | 'big' | 'pyraminx' | 'skewb' | 'megaminx' | 'other'
const DEMOS: Record<Sec, { sim?: SimKind; size?: number; moves: { m: string; d: string }[]; intro: string; demo?: string; grid?: string[] }> = {
  nxn: {
    sim: 'nxn', size: 3, grid: ['R', "R'", 'R2', 'L', "L'", 'U', "U'", 'D', "D'", 'F', "F'", 'B', "B'", 'M', 'E', 'S', 'x', 'y', 'z', 'r'], demo: "R U R' U' F2 M x",
    intro: 'Cada letra es una cara vista de frente. Sin símbolo = 90° en sentido horario. Apóstrofe (\') = antihorario. 2 = media vuelta.',
    moves: [
      { m: 'R L U D F B', d: 'Derecha, Izquierda, Arriba (Up), Abajo (Down), Frente, Atrás (Back).' },
      { m: "R'", d: 'R al revés (antihorario).' },
      { m: 'R2', d: 'Media vuelta (180°). El sentido no importa.' },
      { m: 'r  ·  Rw', d: 'Dos capas: la cara R y la capa del medio juntas.' },
      { m: 'M E S', d: 'Capas medias: M sigue a L, E sigue a D, S sigue a F.' },
      { m: 'x y z', d: 'Giras todo el cubo: x como R, y como U, z como F.' },
    ],
  },
  big: {
    sim: 'nxn', size: 6, grid: ['R', 'Rw', '3Rw', '2R', '3R', "2R'", 'U', 'Uw', '3Uw', '2U', 'F', "F'"], demo: "R 2R 3R 3Rw' U 3Uw",
    intro: 'En cubos grandes (4x4 a 7x7) necesitas decir cuántas capas giran. Notación oficial WCA:',
    moves: [
      { m: 'R', d: 'Solo la capa exterior.' },
      { m: 'Rw  ·  2Rw', d: 'Las 2 capas exteriores.' },
      { m: '3Rw', d: 'Las 3 capas exteriores (en el 6x6 es medio cubo).' },
      { m: '2R', d: 'Solo la 2ª capa (slice interna). Se usa en algoritmos de paridad.' },
      { m: '3R', d: 'Solo la 3ª capa.' },
      { m: '3Rw2 R2', d: 'Combinado: equivale a girar 180° solo las capas 2 y 3.' },
    ],
  },
  pyraminx: {
    sim: 'pyraminx', demo: "U R L' B u r'",
    intro: 'Cada giro es de 120° alrededor de un vértice, en sentido horario mirando ese vértice.',
    moves: [
      { m: 'U L R B', d: 'Capas grandes: vértice superior, izquierdo, derecho y trasero.' },
      { m: 'u l r b', d: 'Solo la punta (no afecta nada más).' },
      { m: "R'", d: 'Antihorario.' },
    ],
  },
  skewb: {
    sim: 'skewb', demo: "R U L B R' U'",
    intro: 'Notación WCA de esquinas fijas: cada giro es de 120° y mueve medio puzzle.',
    moves: [
      { m: 'R', d: 'Esquina abajo-derecha-atrás.' },
      { m: 'U', d: 'Esquina arriba-izquierda-atrás.' },
      { m: 'L', d: 'Esquina abajo-izquierda-frente.' },
      { m: 'B', d: 'Esquina abajo-izquierda-atrás.' },
    ],
  },
  megaminx: {
    sim: 'megaminx', demo: "R++ D-- U R U'",
    intro: 'Notación Pochmann de las mezclas WCA más giros de cara para algoritmos.',
    moves: [
      { m: 'R++  R--', d: 'Todo el puzzle menos la cara izquierda gira 2/5 (144°) horario / antihorario.' },
      { m: 'D++  D--', d: 'Todo menos la cara de arriba gira 2/5.' },
      { m: "U  U'", d: 'La cara de arriba 1/5 (72°).' },
      { m: 'U2', d: 'En megaminx, 2/5 de vuelta.' },
    ],
  },
  other: {
    intro: 'Square-1 y Clock usan notaciones propias.',
    moves: [
      { m: '(3,0) /', d: 'Square-1: gira arriba 3×30° y abajo 0, luego "/" gira la mitad derecha 180°.' },
      { m: '(-1,2)', d: 'Números negativos = antihorario.' },
      { m: 'UR3+', d: 'Clock: pin UR arriba, gira la rueda 3 horas horario.' },
      { m: 'ALL2-', d: 'Clock: todos los pines arriba, 2 horas antihorario.' },
      { m: 'y2', d: 'Clock: voltea el reloj.' },
      { m: "U F BR'", d: 'FTO: cada letra es una cara del octaedro (U, F, R, L, B, D, BR, BL), 120°.' },
    ],
  },
}

export function Notation({ focus }: { focus?: string }) {
  const init: Sec = focus === 'pyraminx' ? 'pyraminx' : focus === 'skewb' ? 'skewb' : focus === 'megaminx' ? 'megaminx' : focus && ['sq1', 'clock', 'fto'].includes(focus) ? 'other' : 'nxn'
  const [sec, setSec] = useState<Sec>(init)
  const [pick, setPick] = useState<string | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const d = DEMOS[sec]
  const change = (s: Sec) => { setSec(s); setPick(null) }
  return (
    <div className="pb-tabbar">
      <Header title="Notación" />
      <div className="px-5">
        <h1 className="font-display text-[30px] font-semibold tracking-tight">Notación</h1>
        <p className="mt-1 text-[14.5px] text-fog-400">El idioma de los algoritmos. Mira cada movimiento animado.</p>
        <div className="scroll-x -mx-5 mt-4 flex gap-2 px-5">
          <Segmented id="notation" value={sec} onChange={change} options={[{ value: 'nxn', label: '3x3' }, { value: 'big', label: 'NxN' }, { value: 'pyraminx', label: 'Pyra' }, { value: 'skewb', label: 'Skewb' }, { value: 'megaminx', label: 'Minx' }, { value: 'other', label: 'Otros' }]} />
        </div>
        <motion.div key={sec} variants={stagger.container} initial="hidden" animate="show">
          <motion.p variants={stagger.item} className="mt-4 text-[15px] leading-relaxed text-fog-200">{d.intro}</motion.p>
          {d.sim && d.demo && (
            <motion.div variants={stagger.item} ref={box} className="card-hi mt-4 scroll-mt-20 px-2 pb-3 pt-2">
              <AlgPlayer key={sec + (pick ?? '')} sim={d.sim} size={d.size} alg={{ name: 'demo', moves: pick ?? d.demo, setup: '' }} autoplay={!!pick} />
            </motion.div>
          )}
          {d.grid && (
            <motion.div variants={stagger.item} className="mt-5">
              <div className="flex items-baseline justify-between">
                <h2 className="text-[13px] font-semibold uppercase tracking-wide text-fog-400">Toca un movimiento</h2>
                {pick && <button onClick={() => setPick(null)} className="text-[13px] font-semibold text-volt">Ver demo completa</button>}
              </div>
              <div className="mt-3 grid grid-cols-4 gap-2.5">
                {d.grid.map((m) => (
                  <Tap key={m} onClick={() => { setPick(m); box.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border py-2.5 transition-colors ${pick === m ? 'border-volt bg-volt-900' : 'border-line/[0.07] bg-ink-900 shadow-card'}`}>
                    <MoveIcon tok={m} size={44} />
                    <span className="alg-font text-[14px] font-bold text-fog-50">{m}</span>
                  </Tap>
                ))}
              </div>
            </motion.div>
          )}
          <motion.div variants={stagger.item} className="card mt-4 divide-y divide-line/[0.06]">
            {d.moves.map((x) => (
              <div key={x.m} className="flex items-start gap-4 px-4 py-3.5">
                <span className="alg-font min-w-[92px] text-[15px] font-bold text-volt">{x.m}</span>
                <span className="text-[14px] leading-snug text-fog-200">{x.d}</span>
              </div>
            ))}
          </motion.div>
        </motion.div>
      </div>
    </div>
  )
}
