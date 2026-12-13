import type { PuzzleInfo, Step, Method } from './types'
import { OLL_222, PBL_222, LBL_222, P444, P555, P666, P777 } from './algsOther'
import { OLL_2LOOK_CORNERS, PLL_2LOOK, BEGINNER_ALGS as B } from './algs3'

// ---------------------------------------------------------------- 2x2
export const P222: PuzzleInfo = {
  id: '222',
  name: 'Cubo 2x2',
  short: '2x2',
  family: 'wca',
  sim: { kind: 'nxn', size: 2 },
  tint: '#FFD60A',
  icon: 'cube',
  size: 2,
  pieces: '8 esquinas (sin centros)',
  states: '3,67 millones',
  events: [{ name: '2x2 rapidez', format: 'Ao5' }],
  difficulty: 1,
  blurb: 'Solo esquinas. Ideal para empezar y para resolver en 1–2 segundos.',
  about: [
    'Como el 3x3 pero sin aristas ni centros: tú eliges qué color va en cada cara según las esquinas.',
    'El número de Dios es 11 (o 14 contando cuartos de vuelta). En competencia las mezclas se generan de estado aleatorio.',
  ],
  facts: [
    { label: 'Número de Dios', value: '11' },
    { label: 'Formato WCA', value: 'Media de 5' },
    { label: 'Métodos top', value: 'CLL · EG' },
    { label: 'Movimientos ideales', value: '~10' },
  ],
  methods: [
    {
      id: 'lbl2', name: 'Capa por capa', level: 1, tagline: 'Primera capa + 2 algoritmos.', algs: '2–3', typical: '20 – 60 s',
      description: 'Resuelve una cara con sus esquinas correctas, oriéntala abajo, orienta la capa de arriba con Sune y permuta con la T-perm.',
      pros: ['Lo aprendes en una tarde', 'Reutiliza algoritmos del 3x3'], cons: ['Muchos movimientos'],
      steps: [
        { id: 'l2-face', title: 'Primera capa', summary: 'Una cara blanca con las 4 esquinas bien colocadas.', body: ['Igual que las esquinas blancas del 3x3: sostén la esquina arriba de su lugar y repite R U R\' U\'.', 'Revisa que los colores laterales de cada esquina coincidan entre sí.'], algs: [LBL_222[0]] },
        { id: 'l2-oll', title: 'Orientar arriba', summary: 'Amarillo arriba con Sune.', body: ['Repite Sune desde la posición correcta: si hay una esquina amarilla arriba, ponla al frente-izquierda.'], algs: [LBL_222[1]] },
        { id: 'l2-pll', title: 'Permutar', summary: 'Faros a la izquierda + T-perm.', body: ['Busca dos esquinas iguales en una cara ("faros"), ponlas a la izquierda y haz T-perm. Si no hay faros, hazla una vez y vuelve a buscar.'], algs: [LBL_222[2]] },
      ],
    },
    {
      id: 'ortega', name: 'Ortega', aka: 'Varasano', level: 2, tagline: 'Cara → OLL → PBL. El método estándar intermedio.', algs: '12', typical: '4 – 8 s',
      description: 'Haces una cara (sin importar los colores laterales), orientas la cara opuesta y luego permutas ambas capas a la vez (PBL).',
      pros: ['Solo 12 algoritmos', 'Muy pocos movimientos'], cons: ['Reconocer PBL requiere práctica'],
      steps: [
        { id: 'or-face', title: 'Cara', summary: 'Una cara de un color, en 4–5 movimientos.', body: ['No importa que los costados no coincidan. Planéala en la inspección.'] },
        { id: 'or-oll', title: 'OLL', summary: 'Orienta la cara opuesta (7 casos).', body: ['Los mismos casos que la OLL de esquinas del 3x3.'], algs: OLL_222 },
        { id: 'or-pbl', title: 'PBL', summary: 'Permuta las dos capas a la vez (5 casos + AUF).', body: ['Identifica faros (adyacente) o ninguna (diagonal) en cada capa.'], algs: PBL_222 },
      ],
    },
    {
      id: 'cll', name: 'CLL / EG', level: 4, tagline: 'Primera capa completa y luego todo en un algoritmo.', algs: 'CLL 42 · EG 126', typical: '1.5 – 3 s',
      description: 'CLL resuelve la última capa en un paso cuando la primera capa está completa. EG generaliza: resuelve todo desde una cara aunque la primera capa no esté permutada (EG-1, EG-2). Es lo que usan los campeones.',
      pros: ['Resoluciones de ~10 movimientos', 'Predicción en la inspección'], cons: ['126+ algoritmos'],
      steps: [
        { id: 'cll-1', title: 'CLL', summary: '42 casos: orienta y permuta a la vez.', body: ['Agrupados por el caso de OLL (Sune, Antisune, Pi, H, U, T, L) y el patrón de los costados.'] },
        { id: 'eg-1', title: 'EG-1 y EG-2', summary: 'Cuando la primera capa tiene un intercambio adyacente o diagonal.', body: ['Combina con la predicción de la cara en 15 s de inspección.'] },
      ],
    },
  ],
  goals: [
    { id: 'first', title: 'Resolverlo por primera vez', kind: 'first', level: 1, format: 'Bo1', methodId: 'lbl2', learn: ['l2-face', 'l2-oll', 'l2-pll'], focus: ['Primera capa intuitiva', '2 algoritmos'], summary: 'Tres pasos, dos algoritmos.' },
    { id: 'sub10', title: 'Sub-10', kind: 'time', level: 2, target: 10, format: 'Ao5', methodId: 'ortega', learn: ['or-face', 'or-oll', 'or-pbl'], focus: ['Cara en inspección', 'OLL completa (7)'], summary: 'Ortega completo te pone sub-10 rápido.' },
    { id: 'sub5', title: 'Sub-5', kind: 'time', level: 3, target: 5, format: 'Ao5', methodId: 'ortega', learn: ['or-pbl'], focus: ['Ver la PBL durante la OLL', 'Cara en ≤5 movimientos'], summary: 'Fluidez y reconocimiento de PBL.' },
    { id: 'sub3', title: 'Sub-3', kind: 'time', level: 5, target: 3, format: 'Ao5', methodId: 'cll', learn: ['cll-1', 'eg-1'], focus: ['CLL completo', 'EG-1', 'Inspección: planear toda la cara + reconocer el caso'], summary: 'Territorio de campeonato.' },
  ],
}

// ---------------------------------------------------------------- shared big-cube building blocks
const NOTE_COLORS = 'Recuerda el esquema: blanco opuesto a amarillo, verde opuesto a azul, rojo opuesto a naranja. Con blanco arriba y verde al frente, el rojo va a la derecha.'

const finish3x3: (n: number) => Step = (n) => ({
  id: `r${n}-333`,
  title: 'Resolver como 3x3',
  summary: 'Con centros y aristas listos, es un 3x3 gigante.',
  body: [
    'Gira solo las capas exteriores (R, U, F…) y usa exactamente el método que ya sabes para el 3x3.',
    n % 2 === 0
      ? 'Al ser par, pueden aparecer dos situaciones imposibles en un 3x3: una arista volteada sola (paridad OLL) o dos aristas intercambiadas (paridad PLL). Están en el siguiente paso.'
      : 'Al ser impar, aquí no hay paridades de OLL/PLL: si algo no cuadra, revisa el emparejado de aristas.',
  ],
  algs: [B.cross, ...OLL_2LOOK_CORNERS.slice(0, 2), ...PLL_2LOOK.slice(0, 2)],
})

// ---------------------------------------------------------------- 4x4
export const P444_INFO: PuzzleInfo = {
  id: '444',
  name: 'Cubo 4x4',
  short: '4x4',
  family: 'wca',
  sim: { kind: 'nxn', size: 4 },
  tint: '#2F6BFF',
  icon: 'cube',
  size: 4,
  pieces: '56 piezas · 24 alas, 24 centros, 8 esquinas',
  states: '7,4 × 10⁴⁵',
  events: [{ name: '4x4 rapidez', format: 'Ao5' }, { name: '4x4 a ciegas', format: 'Bo3' }],
  difficulty: 3,
  blurb: 'La "Revenge". Sin centros fijos y con paridades.',
  about: ['No tiene centro fijo: debes conocer el esquema de colores para armar los centros.', 'Al ser par, aparecen las paridades OLL y PLL que no existen en el 3x3.'],
  facts: [{ label: 'Método más usado', value: 'Yau' }, { label: 'Formato WCA', value: 'Media de 5' }, { label: 'Paridades', value: 'OLL y PLL' }, { label: 'Inspección', value: '15 s' }],
  methods: [
    {
      id: 'red4', name: 'Reducción', level: 1, tagline: 'Centros → aristas → 3x3 + paridades.', algs: '3 + 3x3', typical: '1:00 – 3:00',
      description: 'Conviertes el 4x4 en un 3x3: armas los 6 centros de 2x2, emparejas las aristas (dos alas iguales) y lo resuelves como 3x3 con los algoritmos de paridad.',
      pros: ['Lógico y fácil de entender', 'Reutiliza todo tu 3x3'], cons: ['Los dos últimos centros y aristas son lentos'],
      steps: [
        { id: 'r4-c', title: 'Centros', summary: 'Seis bloques 2x2: primero blanco y amarillo (opuestos).', body: [NOTE_COLORS, 'Haz barras de 1x2 y únelas. Para los 4 últimos, mantén blanco y amarillo arriba/abajo y usa giros de slice (Rw, Rw\') que se deshacen.'], diagram: { n: 4, cells: '....' + '.ww.' + '.ww.' + '....', caption: 'Centro 2x2 de una cara del 4x4' } },
        { id: 'r4-e', title: 'Emparejar aristas', summary: 'Une las 12 parejas de alas.', body: ['Coloca un ala a la izquierda (FL) y su gemela a la derecha (FR) a la misma altura. Gira Uw para unirlas, cambia el par con R U R\' F R\' F\' R y deshaz Uw\'.'], algs: [P444[3], P444[4]] },
        finish3x3(4),
        { id: 'r4-par', title: 'Paridades', summary: 'Arista volteada sola (OLL) o dos aristas cambiadas (PLL).', body: ['Paridad OLL: aparece al hacer la cruz/OLL; tendrás una arista volteada que el 3x3 no permite. Ponla en UF y aplica el algoritmo.', 'Paridad PLL: dos aristas intercambiadas (o dos pares de esquinas en diagonal raros). Ponlas en UF y UB.'], algs: [P444[0], P444[1], P444[2]] },
      ],
    },
    {
      id: 'yau4', name: 'Yau', level: 3, tagline: 'El método de los competidores: cruz temprana.', algs: '3 + 3x3', typical: '25 – 50 s',
      description: 'Creado por Robert Yau. Haces 2 centros opuestos, 3 aristas de la cruz, los últimos 4 centros, la última arista de la cruz y emparejas el resto con 3-2-3. Elimina rotaciones y la cruz ya está hecha al llegar al 3x3.',
      pros: ['Menos rotaciones', 'La cruz se arma durante la reducción'], cons: ['Más pasos que memorizar'],
      steps: [
        { id: 'y4-1', title: '2 centros opuestos', summary: 'Blanco y amarillo.', body: ['Igual que en reducción.'] },
        { id: 'y4-2', title: '3 aristas de la cruz', summary: 'Emparéjalas y colócalas abajo.', body: ['Empareja y coloca 3 aristas blancas con las caras libres.'] },
        { id: 'y4-3', title: 'Últimos 4 centros + 4ª arista', summary: 'Termina centros y la cruz.', body: ['Con la cruz casi completa en la cara de abajo.'] },
        { id: 'y4-4', title: 'Emparejado 3-2-3', summary: 'Aristas restantes sin rotaciones extra.', body: ['Técnica de alas: emparejas dos a la vez usando Uw/Dw.'] },
      ],
    },
  ],
  goals: [
    { id: 'first', title: 'Resolverlo por primera vez', kind: 'first', level: 1, format: 'Bo1', methodId: 'red4', learn: ['r4-c', 'r4-e', 'r4-333', 'r4-par'], focus: ['Esquema de colores', 'Algoritmos de paridad'], summary: 'Si sabes 3x3, solo te faltan centros, aristas y 2 paridades.' },
    { id: 'sub2', title: 'Sub-2:00', kind: 'time', level: 2, target: 120, format: 'Ao5', methodId: 'red4', learn: ['r4-c', 'r4-e', 'r4-par'], focus: ['Centros por barras', 'Emparejado sin pausas'], summary: 'Fluidez en la reducción.' },
    { id: 'sub1', title: 'Sub-1:00', kind: 'time', level: 3, target: 60, format: 'Ao5', methodId: 'yau4', learn: ['y4-1', 'y4-2', 'y4-3', 'y4-4'], focus: ['Yau', '3x3 sub-15', 'Paridad OLL pura y rápida'], summary: 'Yau te ahorra rotaciones y tiempo de cruz.' },
    { id: 'sub40', title: 'Sub-40', kind: 'time', level: 4, target: 40, format: 'Ao5', methodId: 'yau4', learn: ['y4-4'], focus: ['Look-ahead en centros', 'Emparejado 3-2-3 fluido'], summary: 'Nivel nacional.' },
  ],
}

// ---------------------------------------------------------------- 5x5
export const P555_INFO: PuzzleInfo = {
  id: '555', name: 'Cubo 5x5', short: '5x5', family: 'wca', sim: { kind: 'nxn', size: 5 }, tint: '#EE3B3B', icon: 'cube', size: 5,
  pieces: '98 piezas · 54 centros móviles, 36 aristas',
  states: '2,8 × 10⁷⁴',
  events: [{ name: '5x5 rapidez', format: 'Ao5' }, { name: '5x5 a ciegas', format: 'Bo3' }],
  difficulty: 3,
  blurb: 'El "Professor". Centros fijos y sin paridad OLL/PLL.',
  about: ['Al ser impar tiene centros fijos que marcan el color de cada cara.', 'Las aristas son de 3 piezas (dos alas + "midge"). Solo puede aparecer paridad al emparejar las 2 últimas aristas.'],
  facts: [{ label: 'Formato WCA', value: 'Media de 5' }, { label: 'Centro', value: '3x3 por cara' }, { label: 'Paridad', value: 'Últimas 2 aristas' }, { label: 'Métodos', value: 'Reducción · Yau5' }],
  methods: [
    {
      id: 'red5', name: 'Reducción', level: 1, tagline: 'Centros 3x3 → aristas de 3 → 3x3.', algs: '2 + 3x3', typical: '2:00 – 5:00',
      description: 'Armas los 6 centros de 3x3 alrededor del centro fijo, juntas las 3 piezas de cada arista y lo resuelves como 3x3.',
      pros: ['Sin paridad de OLL/PLL', 'Centros fijos de guía'], cons: ['Muchas piezas que juntar'],
      steps: [
        { id: 'r5-c', title: 'Centros', summary: 'Barras de 1x3 alrededor del centro fijo.', body: ['Forma primero una "cruz" alrededor del centro fijo y luego las esquinas del centro, o arma barras de 1x3 y únelas.', NOTE_COLORS], diagram: { n: 5, cells: '.....' + '.www.' + '.www.' + '.www.' + '.....', caption: 'Centro 3x3 de una cara del 5x5' } },
        { id: 'r5-e', title: 'Aristas', summary: 'Une alas con su midge.', body: ['Igual que en 4x4: slice, volteo, deshaz. Primero 8 aristas libremente; las últimas 4 en grupo.'], algs: [P555[1], P555[2]] },
        { id: 'r5-l2e', title: 'Últimas 2 aristas', summary: 'Si las alas quedan cruzadas, paridad.', body: ['Si al final una arista tiene sus dos alas invertidas respecto al centro, ponla en UF y usa el algoritmo.'], algs: [P555[0]] },
        finish3x3(5),
      ],
    },
    {
      id: 'yau5', name: 'Yau5', level: 3, tagline: 'Yau adaptado al 5x5 con cruz temprana.', algs: '2 + 3x3', typical: '1:00 – 1:40',
      description: 'Igual que Yau en 4x4: dos centros opuestos, tres aristas de cruz, los demás centros, la última arista de cruz y el resto de aristas.',
      pros: ['Usado por la mayoría de competidores'], cons: ['Más difícil de aprender'],
      steps: [{ id: 'y5-1', title: 'Flujo Yau5', summary: 'Centros 1-2 → cruz parcial → centros → aristas.', body: ['Practica primero reducción y cambia a Yau5 cuando bajes de 2:30.'] }],
    },
  ],
  goals: [
    { id: 'first', title: 'Resolverlo por primera vez', kind: 'first', level: 1, format: 'Bo1', methodId: 'red5', learn: ['r5-c', 'r5-e', 'r5-l2e', 'r5-333'], focus: ['Centros por barras', 'Paridad de últimas aristas'], summary: 'Más piezas, pero el mismo concepto que el 4x4.' },
    { id: 'sub3', title: 'Sub-3:00', kind: 'time', level: 2, target: 180, format: 'Ao5', methodId: 'red5', learn: ['r5-c', 'r5-e'], focus: ['Centros sin buscar piezas'], summary: 'Fluidez en centros.' },
    { id: 'sub130', title: 'Sub-1:30', kind: 'time', level: 4, target: 90, format: 'Ao5', methodId: 'yau5', learn: ['y5-1'], focus: ['Yau5', 'Emparejado L2C / freeslice'], summary: 'Nivel competitivo nacional.' },
  ],
}

// ---------------------------------------------------------------- 6x6  (guía insignia)
const m6: Method = {
  id: 'red6', name: 'Reducción para 6x6', level: 1, tagline: 'La guía paso a paso para tu 6x6.', algs: '6 + 3x3', typical: '6:00 – 15:00',
  description: 'El 6x6 se arma igual que un 4x4 pero con más piezas: centros de 4x4, aristas de 4 alas y luego 3x3 con las mismas paridades del 4x4 (en versión de 3 capas).',
  pros: ['Solo 6 algoritmos nuevos', 'Cada paso es una idea que ya conoces'], cons: ['Paciencia: los centros son el 50% del tiempo'],
  steps: [
    {
      id: 'r6-know', title: 'Conoce tu 6x6', summary: 'Piezas, colores y notación de capas internas.',
      body: [
        'Tiene 8 esquinas, 48 alas (4 por arista, en dos órbitas: exteriores e interiores) y 96 piezas de centro (16 por cara, formando un 4x4). No hay centro fijo.',
        NOTE_COLORS,
        'Notación: R = solo la capa exterior. Rw o 2Rw = dos capas. 3Rw = tres capas (medio cubo). 2R = solo la segunda capa. 3R = solo la tercera capa.',
      ],
      tips: ['Lubricación y tensión moderadas hacen una gran diferencia en cubos grandes.', 'Usa el cronómetro en modo 6x6: el formato oficial es media de 3 (Mo3).'],
      diagram: { n: 6, cells: 'cbaabc' + 'bxooxb' + 'aoiioa' + 'aoiioa' + 'bxooxb' + 'cbaabc', caption: 'Los 6 tipos de pieza que verás en cada cara' },
    },
    {
      id: 'r6-c1', title: 'Centro 1 (blanco)', summary: 'Arma un bloque blanco de 4x4 con barras de 1x4.',
      body: [
        'Paso A: arma el 2x2 interior blanco juntando piezas de dos en dos.',
        'Paso B: arma barras de 1x4 en otras caras (une un par 1x2 con otro 1x2) e insértalas en la cara blanca con un giro de slice: sube la barra con 2R o 3R, gira la cara blanca U para no deshacer y regresa la slice.',
        'No importa qué caras desordenes: todavía no hay nada más resuelto.',
      ],
      tips: ['Piensa en "construir afuera, insertar adentro".', 'Las barras de 1x4 son la unidad de trabajo de todo el 6x6.'],
      diagram: { n: 6, cells: '......' + '.wwww.' + '.wwww.' + '.wwww.' + '.wwww.' + '......', caption: 'Meta: el centro blanco completo (4x4)' },
    },
    {
      id: 'r6-c2', title: 'Centro 2 (amarillo, opuesto)', summary: 'Mismo proceso en la cara opuesta, sin romper el blanco.',
      body: [
        'Pon el blanco ABAJO. Construye el amarillo ARRIBA.',
        'Regla de oro: si subes una slice para insertar (por ejemplo 3R), gira U y luego baja la misma slice (3R\'). Así la cara blanca regresa intacta.',
      ],
      diagram: { n: 6, cells: '......' + '.yyyy.' + '.yy...' + '.yy...' + '.yyyy.' + '......', caption: 'A medio camino: inserta barras de 1x4 completas' },
    },
    {
      id: 'r6-c3', title: 'Centros 3 y 4', summary: 'Dos centros adyacentes (por ejemplo rojo y verde).',
      body: [
        'Con blanco abajo y amarillo arriba, solo usa slices + giros de U, D, F, B que se deshagan. Los centros blanco y amarillo deben volver siempre a su sitio.',
        'Arma el tercer centro barra por barra; el cuarto (el adyacente correcto según el esquema) igual, dejando dos caras libres para trabajar.',
      ],
      tips: ['Comprueba el esquema: con blanco arriba y verde al frente, rojo va a la derecha. Con blanco abajo, verde al frente → rojo a la IZQUIERDA.'],
    },
    {
      id: 'r6-c5', title: 'Últimos 2 centros', summary: 'El paso más lento: intercambia barras entre dos caras.',
      body: [
        'Sostén las dos caras pendientes al frente (F) y arriba (U). Arma en U barras de 1x4 del color de F; ponlas paralelas a la slice que vas a mover.',
        'Inserción: slice abajo (por ejemplo 3R), gira F 180° (F2), slice arriba (3R\'). Eso cambia una barra de U por una de F sin romper nada más.',
        'Al final quedan piezas sueltas: usa conmutadores pequeños (slice – F – slice\' – F\') para moverlas una a una.',
      ],
    },
    {
      id: 'r6-e', title: 'Emparejar aristas', summary: 'Junta las 4 alas de cada arista (12 aristas).',
      body: [
        'Sostén los centros con blanco/amarillo arriba y abajo. Busca una arista con alas del mismo par de colores en la posición frontal-izquierda (FL) y otra parte en la frontal-derecha (FR).',
        'Alinea con giros de slice horizontales (2U, 3U, 2D, 3D) para que las alas iguales queden a la misma altura en FL. Luego saca la arista FR con el volteo R U R\' F R\' F\' R y deshaz las slices.',
        'Trabaja primero 8 aristas libremente; las últimas 4 se emparejan intercambiando con la de arriba.',
      ],
      tips: ['Empareja primero las alas interiores (las del centro) y luego las exteriores: menos confusión.', 'Este paso nunca rompe centros si deshaces cada slice.'],
      algs: [P666[4], P666[5]],
    },
    {
      id: 'r6-l2e', title: 'Últimas 2 aristas', summary: 'Si un par de alas queda volteado.',
      body: [
        'Puede ocurrir que en la última arista un par de alas (las exteriores o las interiores) quede invertido. Ponla en UF y usa la paridad de la órbita correspondiente.',
        'Exteriores (capa 2) → algoritmo con 2R. Interiores (capa 3) → algoritmo con 3R.',
      ],
      algs: [P666[1], P666[2]],
    },
    { ...finish3x3(6), id: 'r6-333' },
    {
      id: 'r6-par', title: 'Paridades OLL y PLL', summary: 'Las del 4x4, con tres capas.',
      body: [
        'Paridad OLL: una arista completa volteada en la última capa (cruz imposible). Ponla en UF y aplica la versión con 3Rw.',
        'Paridad PLL: dos aristas intercambiadas sin poder resolver con PLL normal. Ponlas en UF y UB.',
        'Si después de la paridad la última capa se ve distinta, simplemente sigue con OLL/PLL normal.',
      ],
      algs: [P666[0], P666[3]],
    },
  ],
}

export const P666_INFO: PuzzleInfo = {
  id: '666', name: 'Cubo 6x6', short: '6x6', family: 'wca', sim: { kind: 'nxn', size: 6 }, tint: '#FF8B1F', icon: 'cube', size: 6,
  pieces: '152 piezas · 96 centros, 48 alas, 8 esquinas',
  states: '1,57 × 10¹¹⁶',
  events: [{ name: '6x6 rapidez', format: 'Mo3' }],
  difficulty: 4,
  blurb: 'El "V-Cube 6". Reducción de 4x4 con piezas extra.',
  about: [
    'Popularizado por V-Cube (Panagiotis Verdes) en 2008. Es par, así que no tiene centros fijos y puede tener paridad OLL y PLL como el 4x4.',
    'Cada arista tiene 4 alas en dos órbitas independientes (exteriores e interiores): por eso existen paridades de "una sola órbita" al emparejar.',
    'En la WCA se compite a media de 3 (Mo3) con límite de tiempo por resolución.',
  ],
  facts: [{ label: 'Formato WCA', value: 'Media de 3' }, { label: 'Centro', value: '4x4 por cara' }, { label: 'Paridades', value: 'OLL · PLL · L2E' }, { label: 'Métodos', value: 'Reducción · Yau' }],
  methods: [
    m6,
    {
      id: 'yau6', name: 'Yau / Redux avanzado', level: 3, tagline: 'Cruz temprana y emparejado 3-2-3 por órbitas.', algs: '6 + 3x3', typical: '2:00 – 4:00',
      description: 'Igual que Yau en 4x4: 2 centros opuestos → 3 aristas de cruz → 4 centros → aristas con 3-2-3. Los competidores también arman las barras de 1x4 "en el aire" durante los primeros centros.',
      pros: ['Elimina rotaciones', 'Estándar en competencia'], cons: ['Requiere dominar la reducción primero'],
      steps: [
        { id: 'y6-1', title: 'Primeros 2 centros', summary: 'En menos de 1 min.', body: ['Construye barras 1x4 de forma oportunista y usa 3Rw para insertar dos barras a la vez.'] },
        { id: 'y6-2', title: 'Cruz parcial', summary: 'Tres aristas blancas emparejadas abajo.', body: ['Usa las caras libres; cuidado con no romper los centros.'] },
        { id: 'y6-3', title: 'Centros restantes y aristas', summary: 'Últimos 4 centros → 4ª arista → 3-2-3.', body: ['3-2-3: empareja las alas de dos aristas a la vez entre las posiciones FL y FR.'] },
      ],
    },
  ],
  goals: [
    { id: 'first', title: 'Resolverlo por primera vez', kind: 'first', level: 1, format: 'Bo1', methodId: 'red6', learn: ['r6-know', 'r6-c1', 'r6-c2', 'r6-c3', 'r6-c5', 'r6-e', 'r6-l2e', 'r6-333', 'r6-par'], focus: ['Necesitas saber 3x3', 'Paciencia en los centros', '6 algoritmos nuevos'], summary: 'La guía completa paso a paso. Tu primera resolución puede tomar 30–60 min: es normal.' },
    { id: 'sub15', title: 'Sub-15:00', kind: 'time', level: 2, target: 900, format: 'Mo3', methodId: 'red6', learn: ['r6-c1', 'r6-c5', 'r6-e'], focus: ['Barras de 1x4 sin pensar', 'Paridades de memoria'], summary: 'Fluidez en todo el proceso.' },
    { id: 'sub6', title: 'Sub-6:00', kind: 'time', level: 3, target: 360, format: 'Mo3', methodId: 'red6', learn: ['r6-e', 'r6-l2e'], focus: ['Últimos 2 centros eficientes', 'Emparejado por órbitas'], summary: 'Nivel sólido de aficionado.' },
    { id: 'sub3', title: 'Sub-3:00', kind: 'time', level: 4, target: 180, format: 'Mo3', methodId: 'yau6', learn: ['y6-1', 'y6-2', 'y6-3'], focus: ['Yau', '3x3 sub-15', 'TPS en slices'], summary: 'Nivel competitivo.' },
    { id: 'sub2', title: 'Sub-2:00', kind: 'time', level: 5, target: 120, format: 'Mo3', methodId: 'yau6', learn: ['y6-3'], focus: ['Look-ahead total', 'Cubo magnético de gama alta'], summary: 'Élite mundial.' },
  ],
}

// ---------------------------------------------------------------- 7x7
export const P777_INFO: PuzzleInfo = {
  id: '777', name: 'Cubo 7x7', short: '7x7', family: 'wca', sim: { kind: 'nxn', size: 7 }, tint: '#8E44D6', icon: 'cube', size: 7,
  pieces: '218 piezas · 150 centros, 60 aristas',
  states: '1,95 × 10¹⁶⁰',
  events: [{ name: '7x7 rapidez', format: 'Mo3' }],
  difficulty: 5,
  blurb: 'El más grande de la WCA. Centros fijos, aristas de 5.',
  about: ['Impar: tiene centro fijo. Aristas de 5 piezas (2 órbitas de alas + midge).', 'Solo hay paridad al emparejar las últimas aristas, nunca en OLL/PLL.'],
  facts: [{ label: 'Formato WCA', value: 'Media de 3' }, { label: 'Centro', value: '5x5 por cara' }, { label: 'Paridad', value: 'Últimas aristas' }, { label: 'Método', value: 'Reducción' }],
  methods: [
    {
      id: 'red7', name: 'Reducción', level: 1, tagline: 'Centros 5x5 → aristas de 5 → 3x3.', algs: '3 + 3x3', typical: '8:00 – 20:00',
      description: 'Como el 5x5 pero con barras de 1x5. Las aristas se emparejan por órbitas.',
      pros: ['Sin paridades de 3x3'], cons: ['Muy largo: paciencia'],
      steps: [
        { id: 'r7-c', title: 'Centros', summary: 'Barras de 1x5 con el centro fijo como guía.', body: ['Primero la cruz de 5 alrededor del centro fijo, luego barras laterales. El centro fijo te dice el color de cada cara.'], diagram: { n: 7, cells: '.......' + '.wwwww.' + '.wwwww.' + '.wwwww.' + '.wwwww.' + '.wwwww.' + '.......', caption: 'Centro 5x5 del 7x7' } },
        { id: 'r7-e', title: 'Aristas', summary: 'Une alas exteriores e interiores con el midge.', body: ['Empareja primero el "tredge" interior (3 piezas centrales) y luego agrega las alas exteriores.'], algs: [P777[2]] },
        { id: 'r7-l2e', title: 'Paridad de últimas aristas', summary: 'Según la órbita invertida.', body: ['Usa la versión 2R (alas exteriores) o 3R (interiores).'], algs: [P777[0], P777[1]] },
        { ...finish3x3(7), id: 'r7-333' },
      ],
    },
  ],
  goals: [
    { id: 'first', title: 'Resolverlo por primera vez', kind: 'first', level: 1, format: 'Bo1', methodId: 'red7', learn: ['r7-c', 'r7-e', 'r7-l2e', 'r7-333'], focus: ['Saber 5x5 ayuda mucho'], summary: 'El maratón de los cubos WCA.' },
    { id: 'sub10', title: 'Sub-10:00', kind: 'time', level: 3, target: 600, format: 'Mo3', methodId: 'red7', learn: ['r7-c', 'r7-e'], focus: ['Centros eficientes'], summary: 'Fluidez sostenida.' },
    { id: 'sub4', title: 'Sub-4:00', kind: 'time', level: 5, target: 240, format: 'Mo3', methodId: 'red7', learn: ['r7-e', 'r7-l2e'], focus: ['Look-ahead en centros', 'TPS en slices'], summary: 'Élite.' },
  ],
}

