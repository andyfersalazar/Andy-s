import type { PuzzleInfo } from './types'
import { PYRA, SKEWB, MINX } from './algsOther'

export const PYRAMINX: PuzzleInfo = {
  id: 'pyram', name: 'Pyraminx', short: 'Pyra', family: 'wca', sim: { kind: 'pyraminx' }, tint: '#22B35E', icon: 'pyraminx',
  pieces: '4 puntas, 4 centros, 6 aristas', states: '933 120 sin puntas · 75,6 millones con puntas',
  events: [{ name: 'Pyraminx', format: 'Ao5' }],
  difficulty: 1,
  blurb: 'La pirámide. Fácil de aprender y muy rápida.',
  about: ['Tetraedro inventado por Uwe Mèffert (1970s). Las 4 puntas giran solas y son triviales: resuélvelas primero o al final.', 'Notación: U, L, R, B giran una capa (vértice + centros); u, l, r, b solo la punta. Cada giro es de 120°.'],
  facts: [{ label: 'Formato WCA', value: 'Media de 5' }, { label: 'Movimientos óptimos', value: '≤ 11' }, { label: 'Métodos top', value: 'Top-first · L4E' }, { label: 'Tiempo top', value: '~2 s' }],
  methods: [
    {
      id: 'lbl-p', name: 'Capa por capa', level: 1, tagline: 'Puntas → centros → capa inferior → 3 aristas.', algs: '2', typical: '15 – 40 s',
      description: 'Resuelve las puntas, alinea los centros de una cara, completa la primera capa (la base con sus 3 aristas) y termina la capa superior con 1 o 2 algoritmos.',
      pros: ['Se aprende en 20 minutos'], cons: ['Más movimientos que L4E'],
      steps: [
        { id: 'p-tips', title: 'Puntas y centros', summary: 'Gira cada punta hacia su centro.', body: ['Cada punta tiene 3 colores; gírala (u, l, r, b) hasta que coincida con los centros de su vértice.', 'Luego alinea los 3 centros de la base para que el color de abajo sea el mismo.'] },
        { id: 'p-v', title: 'Primera capa', summary: 'Coloca las 3 aristas de la base.', body: ['Intuitivo: trae cada arista de la base arriba y bájala con R U R\' o L\' U\' L.'] },
        { id: 'p-l3e', title: 'Últimas 3 aristas', summary: 'Ciclar o voltear.', body: ['Si las aristas giran en círculo, usa el ciclo izquierdo o derecho. Si dos están volteadas, usa el volteo.'], algs: PYRA },
      ],
    },
    {
      id: 'l4e', name: 'L4E', level: 2, tagline: 'V de 2 aristas + últimas 4 aristas.', algs: '~21', typical: '4 – 8 s',
      description: 'Haz los 3 centros y 2 aristas de una cara (una "V") y termina las 4 aristas restantes con un algoritmo.',
      pros: ['Estándar intermedio'], cons: ['21 casos'],
      steps: [{ id: 'p-l4e', title: 'V + L4E', summary: 'Planifica la V en la inspección.', body: ['Practica ver la V en 3–4 movimientos y aprende los casos de L4E en grupos.'], algs: PYRA }],
    },
    {
      id: 'top', name: 'Top-first (1-flip, Keyhole, Oka)', level: 4, tagline: 'Resuelve un vértice completo primero.', algs: '~40', typical: '2 – 4 s',
      description: 'Los métodos top-first construyen el vértice superior (3 centros + 3 aristas) y luego resuelven la base con algoritmos cortos. Combinados con la inspección dan resoluciones de 8–10 movimientos.',
      pros: ['Pocos movimientos'], cons: ['Mucho reconocimiento'],
      steps: [{ id: 'p-top', title: 'Top-first', summary: 'Vértice superior en la inspección.', body: ['Aprende 1-flip y Keyhole como trucos y pasa a métodos completos cuando bajes de 5 s.'] }],
    },
  ],
  goals: [
    { id: 'first', title: 'Resolverlo por primera vez', kind: 'first', level: 1, format: 'Bo1', methodId: 'lbl-p', learn: ['p-tips', 'p-v', 'p-l3e'], focus: ['Las puntas primero'], summary: 'El puzzle WCA más fácil.' },
    { id: 'sub10', title: 'Sub-10', kind: 'time', level: 2, target: 10, format: 'Ao5', methodId: 'l4e', learn: ['p-l4e'], focus: ['V en inspección'], summary: 'L4E te lleva rápido aquí.' },
    { id: 'sub4', title: 'Sub-4', kind: 'time', level: 4, target: 4, format: 'Ao5', methodId: 'top', learn: ['p-top'], focus: ['Top-first', 'Inspección completa'], summary: 'Nivel competitivo.' },
  ],
}

export const SKEWB_INFO: PuzzleInfo = {
  id: 'skewb', name: 'Skewb', short: 'Skewb', family: 'wca', sim: { kind: 'skewb' }, tint: '#FF8BC2', icon: 'skewb',
  pieces: '8 esquinas + 6 centros', states: '3 149 280',
  events: [{ name: 'Skewb', format: 'Ao5' }],
  difficulty: 2,
  blurb: 'Un cubo que gira por las esquinas. Oficial desde 2014.',
  about: ['Cada giro mueve medio puzzle alrededor de una esquina (120°). Es "deep-cut": cada movimiento afecta 4 esquinas y 3 centros.', 'Notación WCA: R = esquina abajo-derecha-atrás, U = arriba-izquierda-atrás, L = abajo-izquierda-frente, B = abajo-izquierda-atrás.'],
  facts: [{ label: 'Formato WCA', value: 'Media de 5' }, { label: 'Número de Dios', value: '11' }, { label: 'Métodos', value: 'Sarah · NS' }, { label: 'Oficial desde', value: '2014' }],
  methods: [
    {
      id: 'sarah-b', name: 'Principiante (Sarah)', level: 1, tagline: 'Primera capa arriba → esquinas abajo → centros.', algs: '4', typical: '15 – 40 s',
      description: 'Con la notación WCA conviene dejar la capa resuelta ARRIBA y trabajar abajo con R, L y B. Resuelves la primera capa, luego las esquinas de abajo con el sledge, y al final los centros.',
      pros: ['Solo 4 algoritmos verificados'], cons: ['Pasos repetitivos'],
      steps: [
        { id: 's-l1', title: 'Primera capa', summary: 'Un centro + sus 4 esquinas (déjala arriba).', body: ['Resuelve el centro blanco y sus 4 esquinas de forma intuitiva, comprobando que los colores laterales coincidan entre esquinas.'] },
        { id: 's-corners', title: 'Esquinas de abajo', summary: 'Repite el sledge hasta orientarlas.', body: ['Con la capa resuelta arriba, aplica el sledge (o su espejo) observando cómo se mueven las esquinas inferiores. Repite desde el ángulo adecuado.'], algs: SKEWB.slice(0, 2) },
        { id: 's-centers', title: 'Centros', summary: 'Ciclos de 3 o intercambio doble.', body: ['Estos algoritmos no tocan ninguna esquina: solo los centros.'], algs: SKEWB.slice(2) },
      ],
    },
    {
      id: 'sarah-a', name: 'Sarah intermedio / avanzado', level: 3, tagline: 'Primera capa + L2L en un algoritmo.', algs: '~134', typical: '3 – 6 s',
      description: 'Tras la primera capa resuelves todo con un algoritmo (L2L). La versión avanzada parte de una capa "casi resuelta".',
      pros: ['Resoluciones de 8–12 movimientos'], cons: ['Muchos casos'],
      steps: [{ id: 's-l2l', title: 'L2L', summary: 'Última capa + centros en un paso.', body: ['Aprende primero los casos "Pure" (esquinas resueltas) y "Peanut".'] }],
    },
  ],
  goals: [
    { id: 'first', title: 'Resolverlo por primera vez', kind: 'first', level: 1, format: 'Bo1', methodId: 'sarah-b', learn: ['s-l1', 's-corners', 's-centers'], focus: ['Primera capa intuitiva'], summary: 'Diviértete con los giros por esquinas.' },
    { id: 'sub10', title: 'Sub-10', kind: 'time', level: 2, target: 10, format: 'Ao5', methodId: 'sarah-b', learn: ['s-corners', 's-centers'], focus: ['Sledge rápido'], summary: 'Fluidez.' },
    { id: 'sub5', title: 'Sub-5', kind: 'time', level: 4, target: 5, format: 'Ao5', methodId: 'sarah-a', learn: ['s-l2l'], focus: ['Sarah intermedio'], summary: 'Competitivo.' },
  ],
}

export const MEGAMINX: PuzzleInfo = {
  id: 'minx', name: 'Megaminx', short: 'Minx', family: 'wca', sim: { kind: 'megaminx' }, tint: '#8E44D6', icon: 'megaminx',
  pieces: '12 centros, 30 aristas, 20 esquinas', states: '1,01 × 10⁶⁸',
  events: [{ name: 'Megaminx', format: 'Ao5' }],
  difficulty: 3,
  blurb: 'Dodecaedro de 12 caras. Un 3x3 con 5 lados por capa.',
  about: ['Cada cara es un pentágono y gira 72°. En la mezcla WCA (Pochmann) se usan R++, D++ (2/5 de vuelta de todo el puzzle salvo una capa) y U.', 'Si sabes 3x3, el Megaminx es intuitivo hasta la última capa.'],
  facts: [{ label: 'Formato WCA', value: 'Media de 5' }, { label: 'Caras', value: '12' }, { label: 'Método', value: 'Tipo CFOP' }, { label: 'Última capa', value: '2-look / 4-look' }],
  methods: [
    {
      id: 'minx-b', name: 'Por capas (tipo CFOP)', level: 1, tagline: 'Estrella → caras → F2L → última capa.', algs: '~7', typical: '3:00 – 6:00',
      description: 'Haz una estrella blanca, completa la primera cara con esquinas, resuelve las caras de alrededor (S2L) y termina como un 3x3: orientar aristas, esquinas, permutar.',
      pros: ['Todo intuitivo salvo la última capa'], cons: ['Largo: ~200 movimientos'],
      steps: [
        { id: 'm-star', title: 'Estrella y primera cara', summary: '5 aristas blancas + 5 esquinas.', body: ['Igual que la cruz y esquinas del 3x3 pero con 5.'] },
        { id: 'm-f2l', title: 'Segundas capas (S2L)', summary: 'Cara por cara alrededor del blanco.', body: ['Inserta aristas y pares como en el F2L. Avanza en espiral hacia la cara gris.'] },
        { id: 'm-ll', title: 'Última capa', summary: 'Orientar aristas → esquinas → permutar.', body: ['Orienta aristas (estrella), luego esquinas con Sune o R\' DR\' R DR, y permuta con el ciclo de 3 esquinas y la T-perm.'], algs: MINX },
      ],
    },
    {
      id: 'minx-a', name: 'Balint / Westlund', level: 3, tagline: 'Bloques y última capa en 2 pasos.', algs: '~200', typical: '40 s – 1:20',
      description: 'Los competidores construyen bloques en lugar de caras, minimizan rotaciones y usan OLL/PLL de 2 pasos (o completos) adaptados a 5 lados.',
      pros: ['Mucho más eficiente'], cons: ['Más algoritmos'],
      steps: [{ id: 'm-adv', title: 'Bloques eficientes', summary: 'Construye en paralelo y evita rotar.', body: ['Combina pares del S2L y usa 2-look OLL/PLL de megaminx.'] }],
    },
  ],
  goals: [
    { id: 'first', title: 'Resolverlo por primera vez', kind: 'first', level: 1, format: 'Bo1', methodId: 'minx-b', learn: ['m-star', 'm-f2l', 'm-ll'], focus: ['Si sabes 3x3, ya sabes casi todo'], summary: 'Paciencia y orden.' },
    { id: 'sub3', title: 'Sub-3:00', kind: 'time', level: 2, target: 180, format: 'Ao5', methodId: 'minx-b', learn: ['m-f2l', 'm-ll'], focus: ['S2L fluido'], summary: 'Fluidez.' },
    { id: 'sub1', title: 'Sub-1:00', kind: 'time', level: 4, target: 60, format: 'Ao5', methodId: 'minx-a', learn: ['m-adv'], focus: ['Bloques', 'Última capa en 2 pasos'], summary: 'Competitivo.' },
  ],
}

export const SQ1: PuzzleInfo = {
  id: 'sq1', name: 'Square-1', short: 'Sq-1', family: 'wca', tint: '#5BC8F5', icon: 'sq1',
  pieces: '8 esquinas, 8 aristas, 2 mitades centrales', states: 'Más de 10¹¹ estados',
  events: [{ name: 'Square-1', format: 'Ao5' }],
  difficulty: 3,
  blurb: 'Cambia de forma. Primero lo devuelves a cubo, luego lo resuelves.',
  about: ['Las capas superior e inferior giran en pasos de 30°; el corte "/" gira media vuelta el lado derecho. Por eso pierde su forma de cubo.', 'Notación: (a, b) gira arriba a×30° y abajo b×30°, y "/" es el giro de la mitad derecha.'],
  facts: [{ label: 'Formato WCA', value: 'Media de 5' }, { label: 'Formas posibles', value: '90' }, { label: 'Métodos', value: 'Vandenbergh · CSP' }, { label: 'Paridad', value: 'Sí' }],
  methods: [
    {
      id: 'vdb', name: 'Vandenbergh (principiante)', level: 1, tagline: 'Forma → orientar → permutar → paridad.', algs: '~8', typical: '40 s – 2:00',
      description: 'Devuelve el puzzle a forma de cubo, separa colores de arriba/abajo (orientación), permuta esquinas y aristas, y corrige la paridad si hace falta.',
      pros: ['Lógico por pasos'], cons: ['La paridad es un algoritmo largo'],
      steps: [
        { id: 'q-shape', title: 'Forma de cubo', summary: 'Junta las esquinas y vuelve al cuadrado.', body: ['Truco: lleva todas las esquinas a una capa ("estrella" de 6 esquinas) y después divide. Hay 5–6 formas de referencia que aprender.'] },
        { id: 'q-orient', title: 'Orientación', summary: 'Colores de arriba arriba, de abajo abajo.', body: ['Primero esquinas, luego aristas. Se hace con secuencias cortas tipo "/ (3,0) / (-3,0) /" que intercambian piezas entre capas.'] },
        { id: 'q-perm', title: 'Permutación', summary: 'Esquinas y aristas a su sitio.', body: ['Como el PLL del 3x3: primero esquinas, luego aristas.'] },
        { id: 'q-par', title: 'Paridad', summary: 'Cuando dos piezas quedan cambiadas.', body: ['Si al final quedan exactamente dos aristas intercambiadas, aplica el algoritmo de paridad y repite la permutación.'] },
      ],
    },
    { id: 'csp', name: 'CSP / Lin', level: 4, tagline: 'Forma + paridad en la inspección; Lin = bloques tipo Roux.', algs: '~100', typical: '7 – 15 s', description: 'CSP decide la paridad durante la forma de cubo. Lin resuelve primero bloques de una capa como en Roux.', pros: ['Evita la paridad al final'], cons: ['Muchos casos'], steps: [{ id: 'q-csp', title: 'CSP', summary: 'Resolver la paridad en la forma.', body: ['Aprende las 90 formas con sus dos versiones de paridad.'] }] },
  ],
  goals: [
    { id: 'first', title: 'Resolverlo por primera vez', kind: 'first', level: 1, format: 'Bo1', methodId: 'vdb', learn: ['q-shape', 'q-orient', 'q-perm', 'q-par'], focus: ['Notación (a,b) /', 'Forma de cubo'], summary: 'Paso a paso con Vandenbergh.' },
    { id: 'sub30', title: 'Sub-30', kind: 'time', level: 3, target: 30, format: 'Ao5', methodId: 'vdb', learn: ['q-orient', 'q-perm'], focus: ['Forma en inspección'], summary: 'Fluidez.' },
    { id: 'sub12', title: 'Sub-12', kind: 'time', level: 4, target: 12, format: 'Ao5', methodId: 'csp', learn: ['q-csp'], focus: ['CSP'], summary: 'Competitivo.' },
  ],
}

export const CLOCK: PuzzleInfo = {
  id: 'clock', name: 'Rubik\'s Clock', short: 'Clock', family: 'wca', badge: 'Sale de la WCA tras julio 2027', tint: '#EFD9A7', icon: 'clock',
  pieces: '18 relojes, 4 pines, 4 ruedas', states: '1,28 × 10¹⁵',
  events: [{ name: 'Clock', format: 'Ao5' }],
  difficulty: 2,
  blurb: 'Pon los 18 relojes a las 12. Pines y ruedas.',
  about: ['Tiene 9 relojes por cara. Los pines (arriba/abajo) deciden qué relojes se mueven juntos al girar una rueda.', 'Notación WCA: UR, DR, DL, UL, U, R, D, L, ALL con un número y + / −; "y2" voltea el reloj.', 'La WCA anunció en junio de 2026 que Clock deja de ser oficial tras el Mundial de julio de 2027 (lo sustituye FTO). Aún puedes competir en él hasta entonces.'],
  facts: [{ label: 'Formato WCA', value: 'Media de 5' }, { label: 'Último oficial', value: 'Julio 2027' }, { label: 'Método top', value: '7-simul' }, { label: 'Tiempo top', value: '~3 s' }],
  methods: [
    {
      id: 'clock-b', name: 'Principiante (cruz por cara)', level: 1, tagline: 'Resuelve una cara en cruces y luego la otra.', algs: 'Ninguno', typical: '30 s – 1:30',
      description: 'En la cara 1 alinea las aristas con el centro (cruz), luego las esquinas. Voltea y repite usando los pines para no tocar la cara terminada.',
      pros: ['Puramente lógico'], cons: ['Lento'],
      steps: [
        { id: 'c-cross', title: 'Cruz de la cara 1', summary: 'Aristas a la hora del centro.', body: ['Con todos los pines arriba mueves todo; empuja pines abajo para aislar relojes.'] },
        { id: 'c-corners', title: 'Esquinas de la cara 1', summary: 'Con un pin arriba cada vez.', body: ['Cada pin arriba aísla una esquina de la cara frontal.'] },
        { id: 'c-back', title: 'Cara 2', summary: 'Mismo proceso, sin romper la cara 1.', body: ['Las esquinas son compartidas: al terminar una cara, las esquinas de la otra ya están bien.'] },
      ],
    },
    { id: 'simul', name: '7-simul', level: 4, tagline: 'Siete pasos con giros simultáneos.', algs: 'Fórmulas', typical: '3 – 7 s', description: 'Calcula 7 ajustes mientras giras dos ruedas a la vez. Requiere cálculo mental rápido.', pros: ['El más rápido'], cons: ['Mucho cálculo'], steps: [{ id: 'c-7s', title: '7-simul', summary: 'Memoriza las 7 fórmulas.', body: ['Practica la inspección: calcular los primeros 2–3 pasos antes de empezar.'] }] },
  ],
  goals: [
    { id: 'first', title: 'Resolverlo por primera vez', kind: 'first', level: 1, format: 'Bo1', methodId: 'clock-b', learn: ['c-cross', 'c-corners', 'c-back'], focus: ['Entender los pines'], summary: 'No hay algoritmos que memorizar.' },
    { id: 'sub10', title: 'Sub-10', kind: 'time', level: 3, target: 10, format: 'Ao5', methodId: 'simul', learn: ['c-7s'], focus: ['7-simul'], summary: 'Competitivo (hasta 2027).' },
  ],
}

export const FTO: PuzzleInfo = {
  id: 'fto', name: 'FTO', short: 'FTO', family: 'wca-next', badge: 'Oficial desde enero 2027', tint: '#FF8B1F', icon: 'fto',
  pieces: '6 esquinas, 12 aristas, 24 centros triangulares', states: '3,1 × 10²²',
  events: [{ name: 'FTO (Face Turning Octahedron)', format: 'Ao5 (a partir de 2027)' }],
  difficulty: 4,
  blurb: 'Octaedro de giro por caras. El primer evento nuevo de la WCA desde 2014.',
  about: ['El Face Turning Octahedron tiene 8 caras triangulares. La WCA anunció en junio de 2026 que será oficial a partir del 2 de enero de 2027.', 'Métodos: por capas para empezar; los competidores usan Bencisco (bloques + algoritmos de última capa).'],
  facts: [{ label: 'Caras', value: '8' }, { label: 'Oficial desde', value: '2 ene 2027' }, { label: 'Método top', value: 'Bencisco' }, { label: 'Notación', value: 'U F R L B D BR BL' }],
  methods: [
    {
      id: 'fto-b', name: 'Principiante por capas', level: 1, tagline: 'Una cara triangular → su capa → la mitad opuesta.', algs: '~6', typical: '2:00 – 5:00',
      description: 'Construye una cara con sus centros y esquinas, completa la primera mitad del octaedro y termina con algoritmos de conmutador para centros triangulares y aristas.',
      pros: ['Intuitivo al inicio'], cons: ['Centros triangulares confusos'],
      steps: [
        { id: 'f-face', title: 'Primera cara', summary: 'Triángulo de 9 stickers.', body: ['Junta centros y aristas de un color alrededor de una esquina.'] },
        { id: 'f-half', title: 'Mitad del octaedro', summary: 'Las 4 caras de arriba.', body: ['Trabaja como capas de un 3x3 inclinado.'] },
        { id: 'f-last', title: 'Mitad final', summary: 'Conmutadores para centros y aristas.', body: ['Usa conmutadores de 8 movimientos (A B A\' B\') para ciclar 3 piezas.'] },
      ],
    },
    { id: 'bencisco', name: 'Bencisco', level: 4, tagline: 'El método competitivo del FTO.', algs: '~150', typical: '20 – 40 s', description: 'Bloques de la mitad inferior + algoritmos de última capa triangular.', pros: ['Eficiente'], cons: ['Muchos algoritmos'], steps: [{ id: 'f-benc', title: 'Bencisco', summary: 'Bloques + L3T.', body: ['Ideal una vez domines el método por capas.'] }] },
  ],
  goals: [
    { id: 'first', title: 'Resolverlo por primera vez', kind: 'first', level: 1, format: 'Bo1', methodId: 'fto-b', learn: ['f-face', 'f-half', 'f-last'], focus: ['Conmutadores'], summary: 'Prepárate para el nuevo evento oficial.' },
    { id: 'sub60', title: 'Sub-1:00', kind: 'time', level: 4, target: 60, format: 'Ao5', methodId: 'bencisco', learn: ['f-benc'], focus: ['Bencisco'], summary: 'Listo para competir en 2027.' },
  ],
}
