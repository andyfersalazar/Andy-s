import type { Step, Alg } from './types'
import type { MaskRule } from '../lib/snapshot'

/*
 * Detailed beginner guides. Every demo either uses the default setup (the inverse of its moves,
 * so it always ends solved) or an explicit setup that was checked with scripts/verify-guides.ts.
 * Colour words assume the standard scheme: white opposite yellow, green opposite blue, red opposite orange.
 * Held with yellow on top and green in front, orange is on the right and red on the left.
 */

const A = {
  sexy: "R U R' U'",
  edgeR: "U R U' R' U' F' U F",
  edgeL: "U' L' U L U F U' F'",
  ycross: "F R U R' U' F'",
  yedges: "R U R' U R U2 R' U",
  ycorners: "U R U' L' U R' U' L",
  twist: "R' D' R D",
}
const rep = (a: string, k: number) => Array(k).fill(a).join(' ')
const Z: Pick<Alg, 'prep'> = { prep: 'z2' }
const ALL_CEN: MaskRule = { t: 'c' }

const nm = (n: number) => (n === 3 ? 'cubo' : `${n}x${n}`)

/** The 7 beginner layer-by-layer steps, written for a 3x3 or for the "3x3 stage" of a big cube. */
export function lblSteps(n: number, pre: string): Step[] {
  const big = n > 3
  const even = n % 2 === 0
  const edgeWord = big ? 'arista (el grupo de alas que ya emparejaste)' : 'arista'
  const centerWord = big ? 'centro (el bloque de color)' : 'centro'
  const bigNote = big ? [`En tu ${nm(n)} todo funciona exactamente igual que en un 3x3: cada bloque de centro cuenta como un solo centro y cada grupo de alas emparejadas cuenta como una sola arista. Gira SOLO las capas exteriores (R, U, F…), nunca las internas.`] : []

  const cross: Step = {
    id: `${pre}-cross`,
    title: 'Cruz blanca',
    summary: 'Primero una "margarita" alrededor del amarillo y luego la bajas para formar la cruz blanca.',
    goal: 'Una cruz blanca en la cara de abajo, y cada arista de la cruz con su otro color alineado con el centro de su lado.',
    goalView: { mask: [{ col: 'w', t: 'e' }, ALL_CEN] },
    body: [
      ...bigNote,
      `Una ${edgeWord} tiene 2 colores. Necesitas las 4 que tienen blanco: blanco-verde, blanco-rojo, blanco-azul y blanco-naranja. Las esquinas (3 colores) no importan todavía.`,
      `Usaremos el método de la margarita porque no exige pensar en dos cosas a la vez: primero juntas las 4 aristas blancas arriba, y después las bajas una por una a su sitio.`,
    ],
    hold: [`Pon el ${centerWord} AMARILLO arriba durante todo este paso. La cara que mira hacia ti es "el frente".`, 'Sostén el cubo con las dos manos, pulgares al frente, sin taparte la cara de arriba.'],
    parts: [
      {
        title: 'Encuentra una arista blanca',
        text: ['Recorre el cubo con la mirada y localiza una arista con blanco. Puede estar en la capa de abajo, en la del medio o en la de arriba (si ya está arriba con el blanco mirando hacia arriba, ¡ese pétalo ya está hecho!).'],
      },
      {
        title: 'Caso fácil: está abajo con el blanco mirando al suelo',
        do: [
          'Gira la cara de arriba (U) hasta que encima de esa arista haya un hueco: un lugar junto al centro amarillo SIN pétalo blanco.',
          'Gira 180° la cara donde está la arista (por ejemplo F2 si está abajo al frente). Sube y queda como pétalo, con el blanco mirando arriba.',
        ],
        see: 'Un pétalo blanco nuevo pegado al centro amarillo.',
        demo: { name: 'Pétalo desde abajo', moves: 'F2', setup: '', ...Z, mask: [{ col: 'w', t: 'e' }, ALL_CEN], note: 'La arista blanco-verde está abajo con el blanco hacia el suelo. Una media vuelta del frente la sube.' },
      },
      {
        title: 'Caso medio: está en la capa del medio',
        do: [
          'Fíjate en qué cara está el blanco. Vas a girar la OTRA cara de esa arista, la que no tiene blanco.',
          'Antes, gira U para que el hueco de arriba quede justo encima de esa cara (para no expulsar un pétalo que ya tenías).',
          'Gira esa cara un cuarto de vuelta en el sentido que suba la arista. El blanco quedará mirando arriba.',
        ],
        warn: 'Si al subir la arista el blanco queda mirando de lado, giraste la cara equivocada: deshaz el giro y gira la otra.',
        demo: { name: 'Pétalo desde el medio', moves: 'R', setup: 'R', ...Z, mask: [{ col: 'w', t: 'e' }, ALL_CEN], note: 'El blanco mira al frente, así que se gira la cara derecha (la que no tiene blanco) para subirla.' },
      },
      {
        title: 'Caso difícil: está arriba pero con el blanco mirando de lado',
        do: [
          'Gira la cara donde está (por ejemplo F) un cuarto de vuelta: la arista baja a la capa del medio.',
          'Ahora es el caso medio: gira U para dejar libre el hueco y sube la arista con la cara de al lado.',
        ],
        demo: { name: 'Voltear un pétalo', moves: 'F R', setup: "R F'", ...Z, mask: [{ col: 'w', t: 'e' }, ALL_CEN] },
      },
      {
        title: 'Termina la margarita',
        text: ['Repite hasta tener las 4 aristas blancas alrededor del centro amarillo, todas con el blanco hacia arriba. Parece una flor amarilla con 4 pétalos blancos.'],
        see: 'Centro amarillo con 4 pétalos blancos. Las esquinas pueden estar de cualquier forma.',
      },
      {
        title: 'Baja cada pétalo a su sitio',
        do: [
          'Mira el OTRO color de un pétalo (el que mira de lado, por ejemplo verde).',
          'Gira U hasta que ese color quede justo encima del centro del mismo color (verde sobre verde). Verás una línea vertical de dos colores iguales.',
          'Gira esa cara 180° (F2, R2…). El pétalo baja a la cara de abajo con el blanco tocando el suelo.',
          'Repite con los otros 3 pétalos.',
        ],
        see: 'Al voltear el cubo, una cruz blanca abajo, y cada arista alineada con su centro lateral.',
        demo: { name: 'De margarita a cruz', moves: "L2 U' B2 U' R2 U' F2", ...Z, mask: [{ col: 'w', t: 'e' }, ALL_CEN], note: 'Cada pétalo se alinea con su centro girando U y luego baja con una media vuelta.' },
      },
    ],
    mistakes: [
      'Bajar un pétalo sin alinearlo antes con su centro: la cruz queda blanca pero torcida y tendrás que rehacerla.',
      'Expulsar un pétalo que ya tenías al subir otro: gira siempre U para que el hueco quede encima antes de subir.',
      big ? `Usar capas internas: en el ${nm(n)} a partir de aquí solo se giran las caras exteriores.` : 'Confundir una esquina (3 colores) con una arista (2 colores).',
    ],
    check: ['La cara de abajo tiene una cruz blanca.', 'Cada arista de la cruz coincide con el centro de su lado (verde con verde, rojo con rojo…).'],
    tips: ['Cuando te salga fácil, intenta hacer la cruz directamente abajo sin margarita: es el primer paso del método rápido CFOP.'],
  }

  const corners: Step = {
    id: `${pre}-corners`,
    title: 'Esquinas blancas',
    summary: 'Completa la primera capa con un movimiento de 4 giros que se repite.',
    goal: 'Toda la cara blanca completa y, en los lados, una franja de cada color alineada con su centro.',
    goalView: { mask: [{ col: 'w' }, ALL_CEN] },
    body: [
      'Ahora colocas las 4 esquinas que tienen blanco. Cada una tiene 3 colores, por ejemplo blanco-verde-naranja, y su sitio es la esquina donde se juntan el centro blanco, el verde y el naranja.',
      `La herramienta es el "sexy move": R U R' U'. Son 4 giros: derecha arriba, arriba a la izquierda, derecha abajo, arriba a la derecha. Si lo repites, la esquina va "probando" orientaciones hasta quedar bien, y lo que ya armaste vuelve a su sitio.`,
    ],
    hold: ['Cruz blanca ABAJO, amarillo arriba. Durante todo el paso trabajas con la esquina de adelante-derecha.'],
    parts: [
      {
        title: 'Elige una esquina blanca de la capa de arriba',
        text: ['Busca en la capa de arriba una esquina con blanco y lee sus otros 2 colores. Ejemplo: blanco, verde y naranja.'],
      },
      {
        title: 'Llévala encima de su sitio',
        do: [
          'Gira SOLO la cara de arriba (U) hasta que la esquina quede justo encima del lugar donde se juntan sus dos colores laterales (entre el centro verde y el naranja).',
          'Gira TODO el cubo en tu mano (sin desarmar nada) hasta que esa esquina te quede arriba, adelante y a la derecha. Su sitio está justo debajo.',
        ],
      },
      {
        title: 'Repite R U R\' U\' hasta que entre',
        do: [
          'Si el blanco mira a la derecha: 1 vez.',
          'Si el blanco mira hacia arriba: 3 veces.',
          'Si el blanco mira hacia ti (al frente): 5 veces.',
        ],
        text: ['No hace falta memorizar los números: simplemente repite hasta que la esquina quede abajo con el blanco en el suelo y sus colores laterales alineados.'],
        see: 'La esquina abajo-adelante-derecha correcta, y la cruz blanca intacta.',
        demo: { name: 'Blanco mirando a la derecha (1 vez)', moves: A.sexy, ...Z, mask: [{ col: 'w' }, ALL_CEN] },
      },
      {
        title: 'Ejemplo: blanco mirando arriba',
        text: ['Es el caso más largo de entender: el R U R\' U\' parece que no hace nada útil las dos primeras veces. Confía: a la tercera entra.'],
        demo: { name: 'Blanco arriba (3 veces)', moves: rep(A.sexy, 3), ...Z, mask: [{ col: 'w' }, ALL_CEN] },
      },
      {
        title: 'Si una esquina blanca está abajo pero mal',
        do: [
          'Gira el cubo para que esa esquina quede abajo-adelante-derecha.',
          'Haz R U R\' U\' una vez: la esquina sube a la capa de arriba.',
          'Ahora es un caso normal: vuelve a la parte 2.',
        ],
        demo: { name: 'Esquina girada en su sitio', moves: rep(A.sexy, 2), ...Z, mask: [{ col: 'w' }, ALL_CEN], note: 'La esquina está en su sitio pero girada. Repetir el movimiento la saca y la vuelve a meter bien.' },
      },
    ],
    mistakes: [
      'Girar el cubo completo a mitad de un R U R\' U\': termina siempre las repeticiones con la misma esquina adelante-derecha.',
      'Hacer R U R\' U\' con la esquina en otra posición (por ejemplo adelante-izquierda): debe estar SIEMPRE arriba-adelante-derecha.',
      'Olvidar alinear la esquina con sus dos centros antes de empezar.',
    ],
    check: ['La cara de abajo es toda blanca.', 'En cada lado, la fila de abajo (3 piezas) es del mismo color que el centro.'],
    algs: [{ name: 'R U R\' U\' (repetir)', moves: rep(A.sexy, 3), ...Z, note: 'El sexy move repetido. Lo usarás en muchos otros puzzles.' }],
  }

  const second: Step = {
    id: `${pre}-second`,
    title: 'Segunda capa',
    summary: 'Coloca las 4 aristas de la capa del medio con dos algoritmos espejo.',
    goal: 'Las dos primeras capas completas: solo queda desordenada la capa de arriba (la amarilla).',
    goalView: { alg: 'z2', mask: [{ not: 'y' }, ALL_CEN] },
    body: [
      'Las aristas que faltan son las que NO tienen amarillo: verde-naranja, naranja-azul, azul-rojo y rojo-verde. Todas están ahora en la capa de arriba o atascadas en la del medio.',
      'Hay dos algoritmos, uno para mandar la arista a la derecha y otro para la izquierda. Son espejos: si entiendes uno, entiendes el otro.',
    ],
    hold: ['Blanco abajo, amarillo arriba. Cuando elijas una arista, gira todo el cubo para que esa arista quede al frente.'],
    parts: [
      {
        title: 'Busca una arista sin amarillo en la capa de arriba',
        text: ['Mira las aristas de la capa de arriba (las piezas de 2 colores). Ignora cualquiera que tenga amarillo: esas son de la última capa.'],
      },
      {
        title: 'Forma una "T" invertida',
        do: [
          'Mira el color de la arista que da hacia ti (la cara lateral, no la de arriba).',
          'Gira U hasta que ese color quede justo encima de su centro del mismo color. Junto con la franja de abajo, se ve una T invertida.',
          'Gira el cubo para que esa T te quede de frente.',
        ],
      },
      {
        title: '¿A la derecha o a la izquierda?',
        do: [
          'Mira el color de ARRIBA de esa arista.',
          'Si coincide con el centro de la DERECHA, usa: U R U\' R\' U\' F\' U F.',
          'Si coincide con el centro de la IZQUIERDA, usa: U\' L\' U L U F U\' F\'.',
        ],
        text: ['Truco para recordarlo: primero alejas la arista del lado al que va (U o U\'), y luego "abres" y "cierras" el hueco en dos tiempos.'],
        demo: { name: 'Arista a la derecha', moves: A.edgeR, ...Z, mask: [{ not: 'y' }, ALL_CEN] },
      },
      {
        title: 'El espejo, hacia la izquierda',
        demo: { name: 'Arista a la izquierda', moves: A.edgeL, ...Z, mask: [{ not: 'y' }, ALL_CEN] },
      },
      {
        title: 'Si una arista está atascada en la capa del medio',
        text: ['A veces una arista está en la capa del medio pero en el sitio equivocado o volteada, y en la capa de arriba solo quedan aristas con amarillo.'],
        do: [
          'Gira el cubo para que la arista atascada quede adelante-derecha.',
          'Haz el algoritmo de la derecha con cualquier arista de arriba: la atascada sube.',
          'Ahora trátala como un caso normal (parte 2).',
        ],
        demo: { name: 'Sacar una arista atascada', moves: A.edgeR, setup: '', ...Z, mask: [{ not: 'y' }, ALL_CEN], note: 'Aquí la arista de adelante-derecha sale hacia la capa de arriba. Fíjate cómo el resto de la primera capa vuelve a su sitio.' },
      },
    ],
    mistakes: [
      'Hacer el algoritmo sin la T formada: la arista entra en el sitio equivocado.',
      'Elegir el lado mirando el color frontal en vez del color de arriba.',
      'Mover una arista con amarillo: esas se quedan arriba para los siguientes pasos.',
    ],
    check: ['Las dos capas de abajo están completas en las 4 caras.', 'Arriba solo quedan piezas con amarillo.'],
    algs: [{ name: 'Arista a la derecha', moves: A.edgeR, ...Z }, { name: 'Arista a la izquierda', moves: A.edgeL, ...Z }],
  }

  const ycross: Step = {
    id: `${pre}-ycross`,
    title: 'Cruz amarilla',
    summary: 'Pon amarillo arriba en las 4 aristas con F R U R\' U\' F\'.',
    goal: 'Una cruz amarilla en la cara de arriba. Las esquinas amarillas todavía no importan.',
    goalView: { alg: 'z2', mask: [{ not: 'y' }, { col: 'y', t: 'ce' }] },
    body: [
      'Mira SOLO las 4 aristas de la cara de arriba y el centro (ignora las esquinas). Verás uno de 4 dibujos: un punto (solo el centro amarillo), una "L" (centro + 2 aristas que forman un ángulo), una línea (centro + 2 aristas opuestas) o la cruz ya hecha.',
      even ? `En tu ${nm(n)} puede salir un dibujo imposible en un 3x3: 1 o 3 aristas amarillas. Eso es la "paridad OLL": sáltate este paso, haz el siguiente y vuelve.` : '',
    ].filter(Boolean),
    hold: ['Amarillo arriba (blanco abajo). La posición del dibujo sí importa: a veces tendrás que girar U antes del algoritmo.'],
    parts: [
      {
        title: 'Línea: ponla horizontal',
        do: ['Gira U para que la línea vaya de izquierda a derecha (no de adelante hacia atrás).', 'Haz F R U R\' U\' F\' una vez.'],
        see: 'La cruz amarilla completa.',
        demo: { name: 'Caso línea', moves: A.ycross, ...Z, mask: 'oll' },
      },
      {
        title: 'L: ponla atrás a la izquierda',
        do: ['Gira U para que las dos aristas amarillas de la L queden atrás y a la izquierda (como la manecilla a las 9 y a las 12 de un reloj).', 'Haz el algoritmo: aparece una línea horizontal.', 'Hazlo otra vez: cruz.'],
        demo: { name: 'Caso L', moves: `${A.ycross} ${A.ycross}`, ...Z, mask: 'oll' },
      },
      {
        title: 'Punto: hazlo y vuelve a mirar',
        do: ['Haz el algoritmo una vez desde cualquier lado: aparece una L.', 'Colócala atrás-izquierda con U y continúa como en la parte 2.'],
        demo: { name: 'Caso punto', moves: `${A.ycross} U2 ${A.ycross} ${A.ycross}`, ...Z, mask: 'oll' },
      },
    ],
    mistakes: ['Hacer el algoritmo con la L en otra posición: solo funciona atrás-izquierda.', 'Fijarse en las esquinas amarillas: en este paso no cuentan.', 'Confundir F (girar el frente) con R.'],
    check: ['Hay una cruz amarilla arriba.', 'Las dos primeras capas siguen completas.'],
    algs: [{ name: 'Cruz amarilla', moves: A.ycross, ...Z, mask: 'oll' }],
  }

  const ollParity: Step | null = even ? {
    id: `${pre}-poll`,
    title: 'Paridad OLL',
    summary: 'Si en la cruz amarilla ves 1 o 3 aristas, voltea la arista que falta.',
    goal: 'Volver a tener un número par de aristas amarillas arriba (0, 2 o 4) para poder seguir con la cruz.',
    body: [
      `En un 3x3 es imposible tener solo 1 o 3 aristas amarillas arriba. En el ${nm(n)} sí puede pasar porque, al emparejar las aristas, una quedó "volteada" de una forma que el 3x3 no permite. No es un error tuyo: pasa en la mitad de las resoluciones.`,
    ],
    hold: ['Amarillo arriba. La arista que NO tiene amarillo arriba debe quedar adelante (UF). Si hay 3 aristas sin amarillo, cualquiera de ellas sirve.'],
    parts: [
      {
        title: 'Coloca la arista mala adelante',
        do: ['Gira U hasta que una arista con el amarillo mirando al frente (no arriba) quede adelante.', 'No gires el cubo completo durante el algoritmo.'],
      },
      {
        title: 'Haz el algoritmo de paridad',
        text: [n === 4
          ? 'Es largo (15 giros) pero repetitivo: casi todo es la capa interna derecha (2R) y medias vueltas de arriba. Sigue la demostración despacio.'
          : `Es largo pero repetitivo: casi todo es "3Rw" (las 3 capas derechas, medio cubo) y medias vueltas de arriba.`],
        demo: n === 4
          ? { name: 'Paridad OLL', moves: "2R2 B2 U2 2L U2 2R' U2 2R U2 F2 2R F2 2L' B2 2R2", ...Z, mask: 'oll' }
          : { name: 'Paridad OLL', moves: "3Rw U2 x 3Rw U2 3Rw U2 3Rw' U2 3Lw U2 3Rw' U2 3Rw U2 3Rw' U2 3Rw'", ...Z, mask: 'oll' },
        see: 'La arista de adelante cambia de orientación. Puede que el resto de la cara amarilla se desordene un poco: no importa.',
      },
      { title: 'Vuelve a la cruz amarilla', text: ['Ahora tendrás 0, 2 o 4 aristas amarillas. Vuelve al paso anterior y termina la cruz normalmente.'] },
    ],
    mistakes: ['Hacer la paridad cuando tienes 2 aristas (L o línea): eso es un caso normal.', n === 4 ? 'Confundir 2R (solo la capa interna) con Rw (dos capas).' : 'Confundir 3Rw (3 capas juntas) con 3R (solo la 3.ª capa).', 'Olvidar la "x" del algoritmo: es girar todo el cubo hacia arriba, como R.'],
    check: ['Arriba hay 0, 2 o 4 aristas amarillas.', 'Las dos primeras capas siguen bien.'],
    algs: n === 4
      ? [{ name: 'Paridad OLL (pura)', moves: "2R2 B2 U2 2L U2 2R' U2 2R U2 F2 2R F2 2L' B2 2R2", ...Z, mask: 'oll' }, { name: 'Paridad OLL (clásica)', moves: "Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'", ...Z, mask: 'oll' }]
      : [{ name: 'Paridad OLL', moves: "3Rw U2 x 3Rw U2 3Rw U2 3Rw' U2 3Lw U2 3Rw' U2 3Rw U2 3Rw' U2 3Rw'", ...Z, mask: 'oll' }],
  } : null

  const yedges: Step = {
    id: `${pre}-yedges`,
    title: 'Aristas amarillas en su sitio',
    summary: 'Alinea cada arista de la cruz con su centro lateral.',
    goal: 'La cruz amarilla, y además cada arista con su color lateral igual al centro de ese lado.',
    goalView: { alg: 'z2', mask: [{ not: 'y' }, { col: 'y', t: 'ce' }] },
    body: ['La cruz amarilla ya está, pero sus colores laterales no coinciden con los centros. El algoritmo R U R\' U R U2 R\' U intercambia aristas de la última capa sin romper nada de lo anterior.'],
    hold: ['Amarillo arriba. Todo el paso se hace mirando la fila de arriba de cada cara lateral.'],
    parts: [
      {
        title: 'Cuenta cuántas coinciden',
        do: ['Gira U poco a poco (un cuarto cada vez) y en cada posición cuenta cuántas aristas tienen su color lateral igual al centro de abajo.', 'Quédate en la posición donde coincidan más. Siempre habrá al menos 2.'],
      },
      {
        title: 'Si coinciden 4',
        text: ['Paso terminado.'],
      },
      {
        title: 'Si coinciden 2 que están juntas (en ángulo)',
        do: ['Gira el cubo completo para que esas dos queden ATRÁS y a la DERECHA.', 'Haz R U R\' U R U2 R\' U una vez.'],
        demo: { name: '2 juntas: atrás y derecha', moves: A.yedges, ...Z },
      },
      {
        title: 'Si coinciden 2 opuestas (adelante y atrás, o izquierda y derecha)',
        do: ['Haz el algoritmo una vez desde cualquier lado.', 'Vuelve a la parte 1: ahora tendrás dos juntas.'],
      },
    ],
    mistakes: ['Contar las esquinas: solo cuentan las aristas (la pieza del medio de cada fila superior).', 'Poner las dos aristas correctas adelante e izquierda: tienen que ir atrás y a la derecha.'],
    check: ['Las 4 aristas de arriba coinciden con su centro lateral.', 'La cruz amarilla sigue completa.'],
    algs: [{ name: 'Ordenar aristas', moves: A.yedges, ...Z }],
  }

  const ycorners: Step = {
    id: `${pre}-ycorners`,
    title: 'Esquinas amarillas a su sitio',
    summary: 'Lleva cada esquina a su lugar, aunque todavía esté girada.',
    goal: 'Cada esquina de arriba en su sitio correcto (entre sus 3 centros), aunque el amarillo no mire hacia arriba.',
    body: [
      'Una esquina está "en su sitio" si sus 3 colores son los mismos que los 3 centros que la rodean, aunque esté girada. Ejemplo: la esquina amarillo-verde-naranja está en su sitio si está entre el centro amarillo, el verde y el naranja, sin importar hacia dónde mire cada color.',
      even ? `En tu ${nm(n)}, si nunca logras que encaje exactamente una esquina (te quedan 2 bien y 2 cambiadas entre sí), es la paridad PLL: está en el paso siguiente.` : '',
    ].filter(Boolean),
    hold: ['Amarillo arriba. La esquina que ya está bien debe quedar arriba-adelante-derecha.'],
    parts: [
      {
        title: 'Busca una esquina en su sitio',
        do: ['Revisa las 4 esquinas de arriba, una por una, comparando sus 3 colores con los 3 centros de alrededor.'],
      },
      {
        title: 'Si hay una: ponla adelante-derecha',
        do: ['Gira el cubo completo (no la capa U) para que esa esquina quede arriba-adelante-derecha.', 'Haz U R U\' L\' U R\' U\' L.', 'Revisa: si las otras 3 aún no encajan, hazlo una vez más.'],
        see: 'Las 4 esquinas en su sitio (algunas pueden seguir giradas).',
        demo: { name: 'Ciclo de 3 esquinas', moves: A.ycorners, ...Z },
      },
      {
        title: 'Si no hay ninguna',
        do: ['Haz el algoritmo una vez desde cualquier lado.', 'Ahora sí habrá una en su sitio: vuelve a la parte 2.'],
      },
    ],
    mistakes: ['Girar la capa U para buscar la esquina: perderías la alineación de las aristas del paso anterior. Gira el cubo completo.', 'Exigir que el amarillo mire arriba: eso es el siguiente paso.'],
    check: ['Las 4 esquinas de arriba están entre sus 3 centros correctos.'],
    algs: [{ name: 'Ciclo de esquinas', moves: A.ycorners, ...Z }],
  }

  const pllParity: Step | null = even ? {
    id: `${pre}-ppll`,
    title: 'Paridad PLL',
    summary: 'Si 2 esquinas parecen estar intercambiadas, cambia dos aristas y repite.',
    goal: 'Dejar el cubo en un estado que un 3x3 normal sí podría tener, para terminar con los pasos de siempre.',
    body: [
      `Síntoma: en el paso de esquinas amarillas te quedan 2 esquinas bien y otras 2 que necesitan intercambiarse entre ellas (o ninguna encaja nunca, por más que repitas el algoritmo). En un 3x3 eso es imposible. En el ${nm(n)} ocurre por cómo se emparejaron las aristas.`,
      'La solución es un algoritmo que intercambia dos aristas de arriba (la de adelante y la de atrás). Después vuelves al paso de aristas amarillas y todo encaja.',
    ],
    hold: ['Amarillo arriba. Cualquier orientación: el algoritmo intercambia la arista de adelante con la de atrás.'],
    parts: [
      {
        title: 'Haz el algoritmo de paridad',
        text: [n === 4
          ? 'Uw2 = las 2 capas de arriba media vuelta. Rw2 = las 2 capas derechas media vuelta. 2R2 = solo la capa interna derecha.'
          : '3Uw2 = las 3 capas de arriba media vuelta. 3Rw2 = las 3 capas derechas media vuelta. "3Rw2 R2" juntos = solo las capas internas 2 y 3.'],
        demo: n === 4
          ? { name: 'Paridad PLL', moves: "Uw2 Rw2 U2 2R2 U2 Rw2 Uw2", ...Z }
          : { name: 'Paridad PLL', moves: "3Uw2 3Rw2 U2 3Rw2 R2 U2 3Rw2 3Uw2", ...Z },
        see: 'Las aristas de adelante y atrás de la capa amarilla intercambiadas. Todo lo demás igual.',
      },
      {
        title: 'Vuelve dos pasos atrás',
        do: ['Repite el paso "Aristas amarillas en su sitio".', 'Repite "Esquinas amarillas a su sitio": esta vez sí encajarán.'],
      },
    ],
    mistakes: ['Hacerlo cuando sí hay una esquina en su sitio: en ese caso solo repite el ciclo de esquinas.', 'Girar las capas internas un cuarto de vuelta en lugar de media vuelta.'],
    check: ['Después de repetir los dos pasos, las 4 esquinas están en su sitio.'],
    algs: [n === 4 ? { name: 'Paridad PLL', moves: "Uw2 Rw2 U2 2R2 U2 Rw2 Uw2", ...Z } : { name: 'Paridad PLL', moves: "3Uw2 3Rw2 U2 3Rw2 R2 U2 3Rw2 3Uw2", ...Z }],
  } : null

  const orient: Step = {
    id: `${pre}-orient`,
    title: 'Girar las esquinas amarillas',
    summary: 'El último paso: R\' D\' R D de dos en dos hasta que todo quede amarillo arriba.',
    goal: `¡El ${nm(n)} resuelto!`,
    goalView: { alg: 'z2' },
    body: [
      'Las esquinas ya están en su sitio; solo falta girarlas para que el amarillo mire arriba. Para eso vas a "desarmar" temporalmente la parte de abajo. Da miedo, pero es normal: cuando termines la última esquina, todo vuelve a su sitio solo.',
    ],
    hold: ['Amarillo ARRIBA y NO vuelvas a girar el cubo completo hasta terminar. Lo único que cambia es la capa de arriba (U).'],
    parts: [
      {
        title: 'Coloca una esquina mal girada adelante-derecha',
        do: ['Gira el cubo completo una sola vez al principio para que una esquina con el amarillo de lado quede arriba-adelante-derecha.', 'A partir de aquí, el cubo no se rota más.'],
      },
      {
        title: 'Repite R\' D\' R D hasta que el amarillo mire arriba',
        do: ['Haz R\' D\' R D dos veces y mira la esquina.', 'Si el amarillo aún no está arriba, hazlo dos veces más (en total 2 o 4 veces).'],
        warn: 'Las capas de abajo se van a ver desordenadas. No intentes arreglarlas: es parte del truco.',
        demo: { name: 'Girar una esquina', moves: rep(A.twist, 2), ...Z },
      },
      {
        title: 'Siguiente esquina: gira SOLO U',
        do: ['Gira únicamente la capa de arriba (U o U\') para traer otra esquina mal girada a la posición adelante-derecha.', 'Repite R\' D\' R D hasta que esa también tenga el amarillo arriba.', 'Sigue hasta que todas estén bien.'],
        demo: { name: 'Dos esquinas seguidas', moves: `${rep(A.twist, 2)} U ${rep(A.twist, 4)} U'`, ...Z, note: 'Fíjate en que, al terminar la segunda esquina, la parte de abajo se arregla sola.' },
      },
      {
        title: 'Último giro de U',
        text: ['Cuando todas tengan el amarillo arriba, gira U hasta que la capa de arriba se alinee con el resto. ¡Listo!'],
      },
    ],
    mistakes: ['Rotar el cubo completo entre esquinas: es el error número uno y lo desarma de verdad.', 'Parar a la mitad de un par R\' D\' R D: siempre de dos en dos.', 'Asustarse al ver la capa de abajo desordenada y deshacer los giros.'],
    check: ['Todas las caras son de un solo color.'],
    algs: [{ name: 'R\' D\' R D (×2)', moves: rep(A.twist, 2), ...Z }],
  }

  return [cross, corners, second, ycross, ...(ollParity ? [ollParity] : []), yedges, ycorners, ...(pllParity ? [pllParity] : []), orient]
}

// ---------------------------------------------------------------- big cubes: centres and edges

const WSLICE: Record<number, { rows: string; slices: string }> = {
  4: { rows: 'filas 2 y 3', slices: '2U\' (fila 2) y 2D (fila 3)' },
  5: { rows: 'filas 2 y 4 (la fila 3 es el centro de la arista, que no cambia)', slices: '2U\' (fila 2) y 2D (fila 4)' },
  6: { rows: 'filas 2, 3, 4 y 5', slices: '2U\' (fila 2), 3U\' (fila 3), 3D (fila 4) y 2D (fila 5)' },
  7: { rows: 'filas 2, 3, 5 y 6 (la 4 es el centro de la arista)', slices: '2U\' (fila 2), 3U\' (fila 3), 3D (fila 5) y 2D (fila 6)' },
}

/** Big-cube centres + edges, detailed. Returns the steps before the 3x3 stage. */
export function bigSteps(n: number, pre: string): Step[] {
  const odd = n % 2 === 1
  const c = n - 2 // centre width
  const nm2 = `${n}x${n}`
  const swaps = n === 4 ? "2R U2 2R'" : n === 5 ? "2R U2 2R'" : n === 6 ? "3R U2 3R' · 2R U2 2R'" : "3R U2 3R' · 2R U2 2R'"
  const swap = n === 4 || n === 5 ? "2R U2 2R'" : "3R U2 3R'"
  const fixed = odd ? 'Tu cubo tiene una pieza central fija en cada cara: ella te dice el color de esa cara. Nunca gires la capa del medio exacto (la que mueve esa pieza) durante los centros.' : 'Tu cubo NO tiene centro fijo: tú decides qué color va en cada cara, pero debes respetar el esquema: blanco opuesto a amarillo, verde opuesto a azul, rojo opuesto a naranja, y con blanco arriba y verde al frente, el rojo va a la derecha.'
  const bar = odd ? `1x${c}` : `1x${c}`

  const know: Step = {
    id: `${pre}-know`,
    title: `Conoce tu ${nm2}`,
    summary: 'Tipos de pieza, el plan general y la notación de capas.',
    goal: `Entender que el ${nm2} se resuelve convirtiéndolo en un 3x3 gigante.`,
    body: [
      `El método se llama "reducción": 1) armas los ${6} centros (cada uno es un bloque de ${c}x${c}), 2) juntas las piezas de cada arista para que queden como una sola, y 3) lo resuelves como un 3x3, girando solo las caras exteriores.`,
      fixed,
      `Piezas: 8 esquinas (3 colores, iguales que en el 3x3), ${12 * (n - 2)} piezas de arista llamadas "alas" (2 colores, ${n - 2} por arista${odd ? ', incluida la del medio' : ''}) y ${6 * c * c} piezas de centro (1 color).`,
    ],
    diagram: n === 6 ? { n: 6, cells: 'cbaabc' + 'bxooxb' + 'aoiioa' + 'aoiioa' + 'bxooxb' + 'cbaabc', caption: 'Los tipos de pieza que verás en cada cara' } : undefined,
    parts: [
      {
        title: 'Notación de capas internas',
        do: [
          'R = solo la cara derecha (la capa exterior).',
          `2R = SOLO la segunda capa contando desde la derecha.${n >= 6 ? ' 3R = SOLO la tercera.' : ''}`,
          `Rw = las 2 capas derechas juntas.${n >= 6 ? ' 3Rw = las 3 capas derechas juntas.' : ''}`,
          'Una comilla (\') = al revés. Un 2 = media vuelta.',
          'Lo mismo vale para L, U, D, F y B.',
        ],
        demo: { name: 'Capas internas', moves: n >= 6 ? "R R' 2R 2R' 3R 3R' 3Rw 3Rw'" : "R R' 2R 2R' Rw Rw'", setup: '', note: 'Observa qué capa se mueve en cada caso. Durante cualquier demostración, toca un movimiento para leer qué hace.' },
      },
      {
        title: 'El movimiento estrella de los centros',
        text: [`Casi todos los centros se arman con un solo truco: ${swap}. Sube una columna del frente a la cara de arriba, gira la cara de arriba media vuelta y baja la columna. Resultado: intercambias una columna del frente con la columna ESPEJO de arriba, y todo lo demás vuelve a su sitio.`],
        demo: { name: 'Intercambio de columnas', moves: swap, setup: '', mask: ALL_CEN },
        see: 'Solo cambian dos columnas: una del frente y una de arriba. Las otras 4 caras quedan intactas.',
      },
      {
        title: 'Elige tu orden de colores',
        text: ['Te recomendamos: blanco, amarillo (opuesto), y luego los 4 laterales. Ten a mano el esquema: con blanco arriba y verde al frente, rojo a la derecha, naranja a la izquierda y azul atrás.'],
      },
    ],
    tips: ['Un cubo bien lubricado y con tensión media hace los centros mucho más cómodos.', `En competencia, el ${nm2} se compite en ${n >= 6 ? 'media de 3 (Mo3)' : 'media de 5 (Ao5)'}.`],
  }

  const c1: Step = {
    id: `${pre}-c1`,
    title: 'Primer centro (blanco)',
    summary: `Arma un bloque blanco de ${c}x${c} en la cara de arriba.`,
    goal: `Toda la parte central de la cara de arriba blanca (${c}x${c}). Lo demás puede estar desordenado.`,
    goalView: { mask: { col: 'w', t: 'c' } },
    body: ['Es el centro más libre: como no hay nada armado todavía, puedes mover cualquier capa sin miedo. Aprovéchalo para practicar el movimiento de intercambio de columnas.'],
    hold: ['Cara de arriba = donde armas el blanco. Los demás lados son tu "almacén" de piezas.'],
    parts: [
      ...(odd ? [{ title: 'Empieza por el centro fijo', text: ['Pon arriba la cara cuyo centro fijo es blanco. Ese es tu punto de partida.'] }] : []),
      {
        title: 'Forma una barra en el frente',
        do: [
          `Busca piezas blancas en la cara del frente. Gira la cara del frente (F) para que una pieza blanca quede en la columna ${n === 4 || n === 5 ? 'derecha interna (la que mueve 2R)' : 'que mueve 3R (la tercera desde la derecha)'}.`,
          'Si en esa columna caben más piezas blancas, búscalas en otras caras y súbelas/bájalas con capas internas: en este centro todo está permitido.',
          `Lo ideal es una columna completa de ${c} piezas blancas (una barra de ${bar}), pero una barra parcial también sirve.`,
        ],
      },
      {
        title: 'Inserta la barra arriba',
        do: [
          `Gira U para que en la columna espejo de arriba (la ${n === 4 || n === 5 ? 'izquierda interna' : 'tercera desde la izquierda'}) haya pocas o ninguna pieza blanca.`,
          `Haz ${swap}. La barra blanca del frente cambia de lugar con esa columna de arriba.`,
        ],
        see: 'Una columna de arriba ahora es blanca.',
        demo: { name: 'Insertar barra blanca', moves: `U' ${swap}`, setup: `${invSwap(swap)} U`, mask: { col: 'w', t: 'c' }, note: 'Primero U\' alinea el hueco, luego se intercambian las columnas.' },
      },
      {
        title: 'Repite columna por columna',
        do: [
          `Las columnas de los bordes se llenan con ${n >= 6 ? "2R U2 2R' (la barra va en la columna derecha-exterior del centro del frente)" : 'el mismo movimiento después de girar U: una columna de arriba se convierte en otra al girar la cara'}.`,
          'Cada intercambio debe meter más blancas de las que saca.',
        ],
      },
    ],
    mistakes: ['Contar piezas del borde (aristas) como parte del centro: el centro es solo el bloque interior.', 'Olvidar girar U antes del intercambio y sacar una columna que ya estaba blanca.'],
    check: [`La cara de arriba tiene un bloque blanco completo de ${c}x${c}.`],
    tips: ['Piensa "armo afuera, inserto adentro": construye barras en el frente y luego intercámbialas.'],
  }

  const c2: Step = {
    id: `${pre}-c2`,
    title: 'Segundo centro (amarillo)',
    summary: 'El opuesto al blanco, sin romper el blanco.',
    goal: 'Centro blanco abajo y centro amarillo arriba, ambos completos.',
    goalView: { alg: 'x2', mask: { col: 'wy', t: 'c' } },
    body: [`Ahora el blanco ya está y hay que protegerlo. La buena noticia: ${swap} no lo rompe nunca, porque la columna que baja a la cara de abajo vuelve a subir.`],
    hold: ['Voltea el cubo: blanco ABAJO, y armas el amarillo ARRIBA.'],
    parts: [
      {
        title: 'Construye barras amarillas en el frente',
        do: ['Gira F para colocar piezas amarillas en la columna que vas a subir.', 'Puedes girar F, B, L, R y U libremente. NO gires la cara de abajo (D) ni dejes una capa interna a medio camino.'],
      },
      {
        title: 'Intercambia con la cara de arriba',
        do: [`Gira U para que la columna espejo de arriba sea la que menos amarillo tiene.`, `Haz ${swap}.`],
        demo: { name: 'Insertar sin romper el blanco', moves: `U ${swap}`, setup: `${invSwap(swap)} U'`, prep: 'x2', mask: { col: 'wy', t: 'c' } },
        see: 'Más amarillo arriba, y el blanco de abajo intacto.',
      },
    ],
    mistakes: ['Hacer solo "subir" (3R o 2R) y olvidarse de "bajar": el blanco se rompe.', 'Girar U un cuarto en vez de media vuelta entre subir y bajar: rompe una columna de arriba.'],
    check: ['Amarillo completo arriba.', 'Blanco completo abajo.'],
  }

  const c34: Step = {
    id: `${pre}-c3`,
    title: 'Centros 3 y 4',
    summary: 'Dos centros laterales vecinos, respetando el esquema de colores.',
    goal: 'Cuatro centros listos: blanco, amarillo y dos laterales vecinos (por ejemplo verde y naranja).',
    goalView: { alg: 'z', mask: { col: 'wyog', t: 'c' } },
    body: [
      odd ? 'El centro fijo de cada cara te dice qué color va ahí, así que no hay forma de equivocarse con el esquema.' : 'Aquí es donde más gente se equivoca: los centros laterales deben quedar en el orden correcto. Con blanco arriba y verde al frente, a la derecha va el ROJO. Con blanco abajo y verde al frente, a la derecha va el NARANJA.',
    ],
    hold: ['Gira el cubo para que el blanco y el amarillo queden a la IZQUIERDA y a la DERECHA. Así el intercambio de columnas solo toca las caras de arriba, frente, abajo y atrás.'],
    parts: [
      {
        title: 'Tercer centro arriba',
        do: ['Elige un color lateral (por ejemplo naranja) y ármalo en la cara de arriba con barras desde el frente, igual que antes.', `Usa ${swaps}: con blanco y amarillo a los lados, esos movimientos nunca los tocan.`],
        demo: { name: 'Tercer centro', moves: `U ${swap}`, setup: `${invSwap(swap)} U'`, prep: 'z', mask: { col: 'wyo', t: 'c' } },
      },
      {
        title: 'Cuarto centro',
        do: [
          'Gira el cubo hacia ti (como x\') para que el centro que acabas de terminar quede atrás. Ahora arriba está una cara nueva.',
          'Antes de armarla, comprueba qué color le toca según el esquema mirando el blanco y el centro que ya terminaste.',
          'Ármala igual: barras en el frente, intercambio con arriba. El centro de atrás no se rompe: la columna que pasa por atrás regresa.',
        ],
      },
    ],
    mistakes: ['Armar el cuarto centro con el color opuesto al tercero: deben ser vecinos (verde y naranja sí; verde y azul no).', 'Confundir el lado del rojo y el naranja. Comprueba con el esquema antes de empezar.'],
    check: ['Cuatro centros completos.', 'Los dos laterales que armaste son vecinos y están en el orden correcto.'],
  }

  const l2c: Step = {
    id: `${pre}-c5`,
    title: 'Últimos 2 centros',
    summary: 'Intercambia columnas entre la cara de arriba y la del frente hasta separar los dos colores.',
    goal: 'Los 6 centros completos.',
    goalView: { mask: ALL_CEN },
    body: [
      'Solo quedan dos caras con piezas mezcladas de dos colores. Es el paso más lento y el más intuitivo: no hay un algoritmo único, pero con el intercambio de columnas y un poco de planificación sale siempre.',
    ],
    hold: ['Las dos caras pendientes, ARRIBA y al FRENTE. Las otras cuatro, ya resueltas, quedan a los lados, abajo y atrás.'],
    parts: [
      {
        title: 'Decide qué color va arriba',
        text: ['Elige para la cara de arriba el color que ya tenga más piezas ahí. Tu meta: arriba todo de ese color, y en el frente todo del otro.'],
      },
      {
        title: 'Prepara una columna "buena" en el frente',
        do: [
          `Gira el frente (F, F' o F2) hasta que la columna que sube con ${swap.split(' ')[0]} tenga el máximo de piezas del color de arriba.`,
          'Gira la cara de arriba (U, U\' o U2) hasta que su columna espejo tenga el máximo de piezas del color del frente.',
        ],
      },
      {
        title: 'Intercambia',
        do: [`Haz ${swap}. Arriba ganas piezas de su color y el frente gana las suyas.`, 'Vuelve a la parte 2 y repite. Cada intercambio debería mejorar las dos caras.'],
        demo: { name: 'Intercambio entre las 2 últimas caras', moves: `F U2 ${swap}`, setup: `${invSwap(swap)} U2 F'`, mask: ALL_CEN },
      },
      ...(n >= 6 ? [{
        title: 'Usa también la columna exterior',
        text: [`Además de ${swap}, tienes 2R U2 2R' (columna exterior del centro). Y sus espejos: 3L' U2 3L y 2L' U2 2L, para cuando la columna buena está en el lado izquierdo del frente.`],
      }] : []),
      {
        title: 'Si al final quedan 1 o 2 piezas sueltas',
        text: ['Junta en una misma columna del frente las piezas sueltas del color de arriba y procura que en la columna espejo de arriba también estén las del frente en las mismas filas. A veces conviene "empeorar" un poco una cara para poder hacer un intercambio limpio después. Es normal que esta parte requiera paciencia.'],
      },
    ],
    mistakes: ['Usar un giro de capa interna y no deshacerlo: rompe los 4 centros que ya tenías.', 'Hacer intercambios que sacan tantas piezas buenas como las que meten.'],
    check: ['Los 6 centros completos.', 'El esquema de colores es correcto (opuestos: blanco-amarillo, verde-azul, rojo-naranja).'],
  }

  const ws = WSLICE[n]
  const pairAlg = n === 4 ? "2D R U R' F R' F' R 2D'" : n === 5 ? "2D R U R' F R' F' R 2D'" : n === 6 ? "3D R U R' F R' F' R 3D'" : "3D R U R' F R' F' R 3D'"
  const halfAlg = n === 4 ? "Dw R U R' F R' F' R Dw'" : n === 6 ? "3Dw R U R' F R' F' R 3Dw'" : null
  const edges: Step = {
    id: `${pre}-e`,
    title: 'Emparejar aristas',
    summary: `Junta las ${n - 2} piezas de cada arista para que queden como una sola.`,
    goal: 'Las 12 aristas completas: cada borde entre dos centros de un solo par de colores.',
    goalView: { mask: { t: 'ce' } },
    body: [
      `Cada arista del ${nm2} está formada por ${n - 2} piezas llamadas alas${odd ? ' más la pieza del medio (el "midge"), que define los colores de esa arista' : ''}. Ahora están revueltas: hay que juntar las de los mismos colores.`,
      'Un dato clave: un ala NO se puede voltear en su sitio. Su orientación depende de la altura a la que está. Por eso la técnica de abajo busca el ala en la "altura espejo".',
      `Numera las filas de arriba abajo, del 1 al ${n}. Las alas están en las ${ws.rows}. La fila espejo de la fila k es la ${n + 1} − k: la 2 con la ${n - 1}, la 3 con la ${n - 2}, etc.`,
    ],
    hold: ['Centros: cualquier orientación, pero no los romperás si deshaces cada capa interna que muevas.', 'Trabajas con dos aristas: la de adelante-izquierda (FL), la que vas a completar, y la de adelante-derecha (FR), de donde sacas las alas.'],
    parts: [
      {
        title: 'Elige la arista a completar y ponla en FL',
        do: [
          'Busca un ala, por ejemplo verde-rojo. Llévala a la posición adelante-izquierda (FL) con giros de las caras EXTERIORES (R, L, U, D, F, B): esos giros nunca rompen centros.',
          'Fíjate en el color que mira al frente (por ejemplo verde). Esa será la referencia.',
          `Ubica en qué fila de FL falta un ala verde-roja. Llamaremos k a esa fila.`,
        ],
      },
      {
        title: 'Lleva el ala que falta a FR, a la altura espejo',
        do: [
          'Busca otra ala verde-roja en el cubo y lleva su arista a adelante-derecha (FR) con giros exteriores (sin tocar FL).',
          `Debe quedar en la fila espejo, la ${n + 1} − k (ejemplo: si en FL falta la fila 2, en FR la necesitas en la fila ${n - 1}), y con el MISMO color al frente que en FL (verde).`,
          'Si quedó a la misma altura k (con el otro color al frente), haz R U R\' F R\' F\' R: voltea la arista de FR y el ala pasa a la altura espejo.',
        ],
        demo: { name: 'Voltear la arista de FR', moves: "R U R' F R' F' R", setup: '', mask: { t: 'ce' }, note: 'Fíjate en que la arista de adelante-derecha termina en el mismo sitio, pero volteada.' },
      },
      {
        title: 'Guarda, voltea y devuelve',
        do: [
          `Gira la capa de la fila k: ${ws.slices}. El ala de FL de esa fila se va a FR y lo que había en FR queda guardado atrás.`,
          'Haz R U R\' F R\' F\' R para voltear FR.',
          'Deshaz el giro de capa. El ala que querías entra en FL y lo guardado vuelve: los centros quedan intactos.',
        ],
        demo: { name: 'Emparejar un ala', moves: pairAlg, mask: { t: 'ce' }, note: 'FL tiene un ala equivocada en una fila; FR tiene la buena en la fila espejo.' },
        see: 'FL con un ala más del mismo color. Repite hasta completar la arista.',
      },
      ...(halfAlg ? [{
        title: 'Atajo: dos aristas a la vez',
        text: ['Si en FL y en FR las alas de arriba son de un par de colores y las de abajo de otro (con el mismo color al frente), puedes mover toda la mitad de abajo de una vez con la capa ancha. Así se completan las dos aristas a la vez.'],
        demo: { name: 'Dos aristas en un paso', moves: halfAlg, mask: { t: 'ce' } },
      }] : []),
      {
        title: 'Guarda la arista terminada',
        do: ['Cuando FL esté completa, sácala a la capa de arriba o de abajo con giros exteriores (por ejemplo L\' U L trae otra arista y sube la terminada).', 'Sigue con la siguiente. Las terminadas solo deben moverse con giros exteriores.'],
      },
    ],
    mistakes: ['Dejar una capa interna sin deshacer: rompe los centros.', 'Buscar el ala a la misma altura en lugar de la altura espejo.', 'Mover una arista ya terminada con una capa interna.'],
    check: ['Las 12 aristas tienen todas sus alas iguales.', 'Los 6 centros siguen completos.'],
    algs: [{ name: 'Voltear FR', moves: "R U R' F R' F' R", mask: { t: 'ce' } }, { name: 'Emparejar un ala', moves: pairAlg, mask: { t: 'ce' } }],
  }

  const outerPar = "2R2 B2 U2 2L U2 2R' U2 2R U2 F2 2R F2 2L' B2 2R2"
  const innerPar = "3R2 B2 U2 3L U2 3R' U2 3R U2 F2 3R F2 3L' B2 3R2"
  const l2e: Step | null = n >= 5 ? {
    id: `${pre}-l2e`,
    title: 'Últimas aristas y su paridad',
    summary: 'Cuando en la última arista dos alas quedan intercambiadas.',
    goal: 'Las 12 aristas emparejadas, también la última.',
    goalView: { mask: { t: 'ce' } },
    body: [
      'Las dos últimas aristas se emparejan con la misma técnica, intercambiando alas entre FL y FR. Pero a veces, al final, una arista queda con dos alas de la misma "órbita" cruzadas: todos los colores correctos, pero las alas de arriba y abajo al revés (no se pueden unir).',
      n === 5 ? 'En el 5x5 lo reconoces porque el centro de la arista está bien pero las dos alas tienen los colores invertidos respecto a él.' : `En el ${nm2} hay dos órbitas: las alas exteriores (filas 2 y ${n - 1}) y las interiores (filas 3 y ${n - 2}). Puede fallar cualquiera de las dos.`,
    ],
    hold: ['Pon la arista con alas cruzadas ADELANTE-ARRIBA (UF), con el resto del cubo como quieras: el algoritmo solo toca esa arista.'],
    parts: [
      {
        title: n === 5 ? 'Paridad del 5x5' : 'Alas exteriores cruzadas',
        text: ['Usa la capa 2 sola (2R, 2L).'],
        demo: { name: 'Paridad · alas exteriores', moves: outerPar, ...Z, mask: { t: 'ce' } },
        see: 'La arista de adelante-arriba queda completa.',
      },
      ...(n >= 6 ? [{
        title: 'Alas interiores cruzadas',
        text: ['El mismo algoritmo pero con la capa 3 sola (3R, 3L).'],
        demo: { name: 'Paridad · alas interiores', moves: innerPar, ...Z, mask: { t: 'ce' } },
      }] : []),
    ],
    mistakes: ['Confundir 2R (solo la capa interna) con Rw (dos capas).', 'Hacer el algoritmo con la arista en otra posición: debe estar en UF.'],
    check: ['Las 12 aristas completas.'],
    algs: n >= 6 ? [{ name: 'Paridad alas exteriores', moves: outerPar, ...Z }, { name: 'Paridad alas interiores', moves: innerPar, ...Z }] : [{ name: 'Paridad de últimas aristas', moves: outerPar, ...Z }],
  } : null

  return [know, c1, c2, c34, l2c, edges, ...(l2e ? [l2e] : [])]
}

function invSwap(s: string) {
  // "3R U2 3R'" -> "3R U2' 3R'"
  const [a, , c] = s.split(' ')
  return `${a} U2' ${c}`
}

/** The 3x3 stage of a big cube: intro + the 7 LBL steps (+ parity) */
export function bigFull(n: number, pre: string): Step[] {
  const intro: Step = {
    id: `${pre}-333`,
    title: 'Ahora, como un 3x3',
    summary: 'Los mismos 7 pasos del 3x3, girando solo las capas exteriores.',
    goal: 'Entender cómo se traduce todo al 3x3.',
    body: [
      `Desde aquí, tu ${n}x${n} es un 3x3 gigante: cada bloque de centro es "un centro" y cada arista emparejada es "una arista". Los siguientes pasos son exactamente los del método principiante del 3x3, con las demostraciones hechas en tu ${n}x${n}.`,
      n % 2 === 0 ? 'Como tu cubo es par, hay dos pasos extra (paridades) que solo aparecen a veces. Están intercalados justo donde los vas a necesitar.' : 'Como tu cubo es impar, no hay paridades en esta fase.',
    ],
    hold: ['Nunca gires una capa interna desde aquí: solo R, L, U, D, F y B.'],
    link: { id: '333', method: 'lbl', label: 'Ver la guía del 3x3 en un cubo 3x3' },
  }
  return [...bigSteps(n, pre), intro, ...lblSteps(n, pre)]
}
