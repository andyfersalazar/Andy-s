import type { PuzzleInfo } from './types'

type ModSpec = {
  id: string
  name: string
  icon: PuzzleInfo['icon']
  tint: string
  base: string
  blurb: string
  about: string[]
  steps: { title: string; body: string }[]
  difficulty: 1 | 2 | 3 | 4 | 5
  shape?: boolean
}

function mod(m: ModSpec): PuzzleInfo {
  return {
    id: m.id,
    name: m.name,
    short: m.name,
    family: m.shape ? 'mod' : 'other',
    tint: m.tint,
    icon: m.icon,
    pieces: `Basado en: ${m.base}`,
    states: m.shape ? 'Igual que su cubo base' : '—',
    events: [{ name: 'No oficial (diversión)', format: '—' }],
    difficulty: m.difficulty,
    blurb: m.blurb,
    about: m.about,
    facts: [
      { label: 'Tipo', value: m.shape ? 'Shape mod' : 'Otro mecanismo' },
      { label: 'Base', value: m.base },
      { label: 'WCA', value: 'No oficial' },
      { label: 'Dificultad', value: '★'.repeat(m.difficulty) },
    ],
    methods: [
      {
        id: `${m.id}-m`,
        name: m.shape ? `Como ${m.base}, con ajustes` : 'Método por pasos',
        level: 1,
        tagline: m.shape ? 'Usa tu método de siempre y estos trucos.' : 'Guía resumida paso a paso.',
        algs: m.shape ? 'Los de tu método base' : 'Pocos',
        typical: '—',
        description: m.about[0],
        pros: ['Divertido y muy visual'],
        cons: m.shape ? ['Reconocer piezas sin colores cuesta al inicio'] : ['Pocos recursos en español'],
        steps: m.steps.map((s, i) => ({ id: `${m.id}-${i}`, title: s.title, summary: s.body.split('. ')[0] + '.', body: [s.body] })),
      },
    ],
    goals: [
      {
        id: 'first',
        title: 'Resolverlo por primera vez',
        kind: 'first',
        level: 1,
        format: 'Bo1',
        methodId: `${m.id}-m`,
        learn: m.steps.map((_, i) => `${m.id}-${i}`),
        focus: m.shape ? [`Saber resolver ${m.base}`] : ['Paciencia y curiosidad'],
        summary: m.blurb,
      },
    ],
    related: m.shape ? (m.base.includes('2x2') ? '222' : '333') : undefined,
  }
}

export const MODS: PuzzleInfo[] = [
  mod({
    id: 'mirror', name: 'Mirror Cube', icon: 'mirror', tint: '#C9CED8', base: '3x3', shape: true, difficulty: 2,
    blurb: 'Un 3x3 de un solo color con piezas de tamaños distintos: se resuelve por forma.',
    about: ['Cada capa tiene un grosor distinto, así que al mezclarlo se deforma. Lo resuelves por la forma de las piezas, no por colores.', 'Es exactamente un 3x3: los mismos algoritmos funcionan.'],
    steps: [
      { title: 'Identifica centros', body: 'Los centros tienen alturas distintas: memoriza cuál es "arriba". El centro más fino suele usarse como blanco.' },
      { title: 'Cruz y primera capa', body: 'Las piezas correctas quedan al ras de los centros. Toca las superficies para comprobar.' },
      { title: 'Última capa', body: 'Cuidado: la OLL se reconoce porque las piezas sobresalen o se hunden. La PLL por los escalones laterales.' },
    ],
  }),
  mod({
    id: 'axis', name: 'Axis Cube', icon: 'axis', tint: '#F4A259', base: '3x3', shape: true, difficulty: 3,
    blurb: 'Cortes en diagonal: se convierte en formas imposibles.',
    about: ['Mecanismo de 3x3 con los cortes girados. Los centros pueden quedar rotados (orientación de centros importa).', 'Los algoritmos son los del 3x3, pero puede aparecer un centro girado 90°/180° que el 3x3 normal no muestra.'],
    steps: [
      { title: 'Recupera la forma', body: 'Empieza por los centros: identifica su orientación. Luego arma esquinas y aristas como 3x3.' },
      { title: 'Centros girados', body: 'Si al final un centro está rotado, necesitas un algoritmo de orientación de centros: son los mismos del "supercube" o cubo con imagen.' },
    ],
  }),
  mod({
    id: 'ghost', name: 'Ghost Cube', icon: 'ghost', tint: '#9AA3B5', base: '3x3', shape: true, difficulty: 5,
    blurb: 'El shape mod más temido: centros orientables y piezas parecidas.',
    about: ['Mecanismo 3x3 con cortes inclinados en los tres ejes. Las piezas cambian de forma y las aristas no se distinguen fácilmente.', 'Se resuelve como 3x3 pero primero hay que "arreglar" las orientaciones de las aristas.'],
    steps: [
      { title: 'Centros y primera capa', body: 'Empieza por la cara que tiene un centro rectangular definido. Arma una "cruz" de forma, no de color.' },
      { title: 'Últimas capas', body: 'Usa algoritmos 3x3, comprobando cada pieza por su forma. Espera paridades de orientación de centros.' },
    ],
  }),
  mod({
    id: 'windmill', name: 'Windmill Cube', icon: 'windmill', tint: '#6EC1E4', base: '3x3', shape: true, difficulty: 3,
    blurb: 'Un 3x3 con dos ejes inclinados: parece un molino.',
    about: ['Los centros de dos ejes pueden quedar girados. Por lo demás, es un 3x3.'],
    steps: [
      { title: 'Primera capa', body: 'Elige como "arriba" la cara cuyo centro no cambia de orientación.' },
      { title: 'Resto como 3x3', body: 'Los centros laterales pueden quedar a 180°: corrígelos con un algoritmo de centros de supercube.' },
    ],
  }),
  mod({
    id: 'fisher', name: 'Fisher Cube', icon: 'fisher', tint: '#7BD389', base: '3x3', shape: true, difficulty: 2,
    blurb: 'Un 3x3 girado 45° en un eje.',
    about: ['Inventado por Tony Fisher. Las piezas parecen esquinas y aristas mezcladas, pero mecánicamente es un 3x3.'],
    steps: [
      { title: 'Ubica el eje especial', body: 'Arriba y abajo se comportan como un 3x3 normal; los laterales están girados 45°.' },
      { title: 'Resuélvelo como 3x3', body: 'Los centros laterales pueden quedar girados 90°: corrígelos con un algoritmo de centros de supercube.' },
    ],
  }),
  mod({
    id: 'morphix', name: 'Mastermorphix', icon: 'morphix', tint: '#F25F5C', base: '3x3', shape: true, difficulty: 3,
    blurb: 'Un tetraedro que por dentro es un 3x3.',
    about: ['Pyramorphix grande: 4 colores, centros orientables. Algoritmos de 3x3 con orientación de centros.'],
    steps: [
      { title: 'Recupera la forma', body: 'Los centros tienen forma: lo primero es que todos encajen en la pirámide.' },
      { title: 'Colores', body: 'Con la forma, resuelve colores como un 3x3, cuidando la orientación de los centros.' },
    ],
  }),
  mod({
    id: 'gear', name: 'Gear Cube', icon: 'gear', tint: '#E0A458', base: 'engranajes', difficulty: 2,
    blurb: 'Engranajes: cada giro mueve también las capas medias.',
    about: ['Solo admite giros de 180° para volver a la forma. Las aristas son engranajes que giran al doble de velocidad.'],
    steps: [
      { title: 'Esquinas', body: 'Resuélvelas con giros dobles (R2 U2…).' },
      { title: 'Aristas y engranajes', body: 'Ajusta la rotación de los engranajes con giros de 180° repetidos; aprende el ciclo de 3 aristas con R2 U2 R2 U2.' },
    ],
  }),
  mod({
    id: 'ivy', name: 'Ivy Cube', icon: 'ivy', tint: '#7BD389', base: 'giro por esquinas', difficulty: 1,
    blurb: 'Tres esquinas y seis centros con forma de hoja.',
    about: ['El puzzle de esquinas más sencillo: perfecto para niños y para entender el Skewb.'],
    steps: [
      { title: 'Esquinas', body: 'Elige una esquina como referencia y orienta las otras 3.' },
      { title: 'Centros (hojas)', body: 'Cicla las hojas con giros de esquina R U R\' U\'.' },
    ],
  }),
  mod({
    id: 'dino', name: 'Dino Cube', icon: 'dino', tint: '#F4D35E', base: 'giro por esquinas', difficulty: 2,
    blurb: 'Solo aristas: 12 piezas que giran por las esquinas.',
    about: ['Gira alrededor de las 8 esquinas, pero solo hay aristas. Existe en 4 y 6 colores.'],
    steps: [
      { title: 'Primera cara', body: 'Junta 4 aristas de un color (intuitivo).' },
      { title: 'Capa media y última', body: 'Usa conmutadores de 4 movimientos (R L R\' L\') para ciclar aristas.' },
    ],
  }),
  mod({
    id: 'redi', name: 'Redi Cube', icon: 'dino', tint: '#EE6352', base: 'giro por esquinas', difficulty: 2,
    blurb: 'Un Dino con esquinas fijas. Muy amigable.',
    about: ['Como el Dino Cube pero con esquinas que solo se orientan. Se resuelve capa a capa.'],
    steps: [
      { title: 'Primera capa', body: 'Esquinas y aristas de una cara.' },
      { title: 'Resto', body: 'Inserta aristas con "sledges" de esquina y orienta esquinas al final.' },
    ],
  }),
  mod({
    id: 'kilominx', name: 'Kilominx', icon: 'kilominx', tint: '#8E44D6', base: 'Megaminx sin aristas', difficulty: 2,
    blurb: 'El "2x2" del Megaminx: 20 esquinas.',
    about: ['Dodecaedro solo de esquinas. Se resuelve como Megaminx sin aristas.'],
    steps: [
      { title: 'Cara blanca', body: 'Cinco esquinas alrededor del primer color.' },
      { title: 'Capas', body: 'Inserta esquinas con R U R\' en espiral.' },
      { title: 'Última cara', body: 'Sune para orientar y el ciclo de 3 esquinas para permutar.' },
    ],
  }),
  mod({
    id: 'domino', name: '3x3x2 Domino', icon: 'cuboid', tint: '#5BC8F5', base: 'cuboide', difficulty: 2,
    blurb: 'Un 3x3 aplastado: solo giros de 180° en los costados.',
    about: ['Arriba y abajo giran 90°, los lados solo 180°.'],
    steps: [
      { title: 'Primera capa', body: 'Arma la cara blanca con R2, F2 y U.' },
      { title: 'Segunda capa', body: 'Permuta con algoritmos de giros dobles como R2 U R2 U\' R2.' },
    ],
  }),
  mod({
    id: 'floppy', name: 'Floppy Cube (3x3x1)', icon: 'cuboid', tint: '#C9CED8', base: 'cuboide', difficulty: 1,
    blurb: 'Una sola capa. Perfecto para aprender conmutadores.',
    about: ['Solo giros de 180° en 4 lados. Se resuelve en segundos.'],
    steps: [
      { title: 'Esquinas', body: 'Coloca las 4 esquinas con R2 y L2.' },
      { title: 'Aristas', body: 'Orienta con R2 F2 R2 F2.' },
    ],
  }),
]
