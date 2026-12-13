import type { Step, Alg } from './types'
import type { MaskRule } from '../lib/snapshot'

const Z: Pick<Alg, 'prep'> = { prep: 'z2' }
const rep = (a: string, k: number) => Array(k).fill(a).join(' ')
const W: MaskRule = { col: 'w' }

// ---------------------------------------------------------------- 2x2 (beginner)
const SUNE = "R U R' U R U2 R'"
const TPERM = "R U R' U' R' F R2 U' R' U' R U R' F'"

export const STEPS_222: Step[] = [
  {
    id: 'l2-face',
    title: 'Primera capa (blanca)',
    summary: 'Las 4 esquinas blancas abajo, con los costados coincidiendo.',
    goal: 'La cara blanca completa y, en cada lado, las dos piezas de abajo del mismo color.',
    goalView: { mask: W },
    body: [
      'El 2x2 solo tiene esquinas (piezas de 3 colores). No hay centros que te digan qué color va en cada cara: eso lo decide la primera esquina que coloques.',
      'Esquema estándar: blanco opuesto a amarillo, verde opuesto a azul, rojo opuesto a naranja.',
    ],
    hold: ['Blanco ABAJO. Trabajas siempre con la esquina de arriba-adelante-derecha.'],
    parts: [
      {
        title: 'Coloca la primera esquina (tu referencia)',
        do: ['Toma cualquier esquina con blanco y ponla abajo con el blanco tocando el suelo (si hace falta, usa el paso 3 para bajarla).', 'Gira el cubo para que quede abajo-adelante-IZQUIERDA. Sus dos colores laterales definen la cara del frente y la de la izquierda.'],
      },
      {
        title: 'Decide dónde va cada esquina blanca',
        text: ['Cada nueva esquina debe compartir un color lateral con su vecina. Ejemplo: si tu referencia es blanco-verde-rojo (verde al frente, rojo a la izquierda), la esquina de abajo-adelante-derecha debe ser blanco-verde-naranja (comparte el verde).'],
      },
      {
        title: 'Ponla encima de su sitio y repite R U R\' U\'',
        do: ['Gira U hasta que la esquina quede justo encima de su lugar, y gira el cubo para que esté arriba-adelante-derecha.', 'Repite R U R\' U\' hasta que baje bien: 1 vez si el blanco mira a la derecha, 3 si mira arriba, 5 si mira al frente.'],
        demo: { name: 'Insertar una esquina', moves: "R U R' U'", ...Z, mask: W },
      },
      {
        title: 'Si una esquina blanca está abajo en el sitio equivocado',
        do: ['Ponla abajo-adelante-derecha y haz R U R\' U\' una vez: sube. Luego vuelve a la parte 3.'],
        demo: { name: 'Blanco arriba (3 veces)', moves: rep("R U R' U'", 3), ...Z, mask: W },
      },
    ],
    mistakes: ['Hacer una cara blanca con los costados desordenados: la cara debe estar blanca Y con cada lado del mismo color abajo.', 'Rotar el cubo a mitad de las repeticiones.'],
    check: ['Cara de abajo toda blanca.', 'En cada lado, las dos piezas de abajo son del mismo color.'],
  },
  {
    id: 'l2-oll',
    title: 'Amarillo arriba (Sune)',
    summary: 'Repite un solo algoritmo, colocando bien el cubo antes de cada vez.',
    goal: 'La cara de arriba completamente amarilla (los costados todavía no importan).',
    goalView: { alg: 'z2', mask: [{ col: 'y' }, W] },
    body: ['Pon el amarillo arriba. Cuenta cuántas esquinas tienen el amarillo mirando HACIA ARRIBA (0, 1 o 2). Según el número, colocas el cubo de una forma y haces Sune: R U R\' U R U2 R\'. Repite hasta que todo sea amarillo (como mucho 3 veces).'],
    hold: ['Blanco abajo, amarillo arriba. Antes de cada Sune gira la capa de arriba (U) para colocar la esquina clave adelante-IZQUIERDA.'],
    parts: [
      {
        title: '1 esquina con amarillo arriba',
        do: ['Gira U para que esa esquina quede adelante-izquierda.', 'Haz Sune.'],
        demo: { name: 'Una esquina amarilla', moves: SUNE, ...Z, mask: 'oll' },
      },
      {
        title: 'Ninguna con amarillo arriba',
        do: ['Gira U hasta que la esquina de adelante-izquierda tenga el amarillo mirando a la IZQUIERDA.', 'Haz Sune y vuelve a contar.'],
      },
      {
        title: '2 esquinas con amarillo arriba',
        do: ['Gira U hasta que la esquina de adelante-izquierda tenga el amarillo mirando al FRENTE (hacia ti).', 'Haz Sune y vuelve a contar.'],
      },
    ],
    mistakes: ['Hacer Sune sin colocar antes la esquina adelante-izquierda.', 'Confundir "amarillo mirando al frente" con "amarillo mirando a la izquierda" en la esquina de adelante-izquierda.'],
    check: ['La cara de arriba es toda amarilla.', 'La primera capa (blanca) sigue completa.'],
    algs: [{ name: 'Sune', moves: SUNE, ...Z, mask: 'oll' }],
  },
  {
    id: 'l2-pll',
    title: 'Ordenar las esquinas de arriba',
    summary: 'Busca los "faros", ponlos a la IZQUIERDA y haz el T-perm.',
    goal: '¡El 2x2 resuelto!',
    goalView: { alg: 'z2' },
    body: ['Unos "faros" son dos esquinas de arriba que, en una misma cara lateral, tienen el mismo color. Indican que esas dos ya están bien entre sí.'],
    hold: ['Amarillo arriba. Los faros deben quedar en la cara de la IZQUIERDA.'],
    parts: [
      {
        title: 'Busca faros',
        do: ['Mira la fila de arriba de las 4 caras laterales. Si en alguna los dos colores son iguales, son faros.', 'Si las 4 caras tienen faros, salta a la parte 4.'],
      },
      {
        title: 'Faros a la izquierda + T-perm',
        do: ['Gira U para que los faros queden en la cara IZQUIERDA.', `Haz ${TPERM}.`],
        demo: { name: 'T-perm', moves: TPERM, ...Z },
      },
      {
        title: 'Sin faros',
        do: ['Haz el T-perm una vez desde cualquier lado: aparecerán faros.', 'Vuelve a la parte 2.'],
      },
      {
        title: 'Alinea la capa de arriba',
        text: ['Gira U hasta que la capa de arriba coincida con la de abajo. ¡Resuelto!'],
      },
    ],
    mistakes: ['Poner los faros atrás o a la derecha: con este algoritmo van a la izquierda.', 'Comparar con la capa de abajo antes de tener las 4 caras con faros.'],
    check: ['Las 6 caras son de un solo color.'],
    algs: [{ name: 'T-perm', moves: TPERM, ...Z }],
  },
]

// ---------------------------------------------------------------- Pyraminx (beginner)
export const STEPS_PYRA: Step[] = [
  {
    id: 'p-tips',
    title: 'Puntas y centros',
    summary: 'Primero los centros de los vértices, luego las puntas.',
    goal: 'Cada vértice (centro + punta) con sus 3 colores alineados, y la cara de abajo con sus 3 centros del mismo color.',
    body: [
      'El Pyraminx tiene 4 puntas (las piecitas de los vértices, giran solas), 4 centros (justo debajo de cada punta, solo giran en su sitio) y 6 aristas (2 colores).',
      'Notación: U, L, R, B giran un vértice con DOS niveles (punta + centro). u, l, r, b (minúsculas) giran SOLO la punta.',
    ],
    hold: ['Una cara hacia abajo (por ejemplo la amarilla) y un vértice apuntando hacia arriba (U). L es el vértice de abajo a la izquierda, R abajo a la derecha y B el de atrás.'],
    parts: [
      {
        title: 'Elige el color de abajo',
        text: ['Mira los centros de los tres vértices de abajo (L, R y B). Elige un color que aparezca en los tres (por ejemplo amarillo).'],
      },
      {
        title: 'Alinea los centros con ese color abajo',
        do: ['Gira L (o L\') hasta que el centro de ese vértice muestre el amarillo hacia abajo.', 'Haz lo mismo con R y con B.'],
        see: 'En la cara de abajo, los tres centros son amarillos.',
      },
      {
        title: 'Alinea las puntas',
        do: ['Cada punta debe tener los mismos 3 colores que el centro que tiene debajo.', 'Gira cada punta con u, l, r o b hasta que coincida.'],
        demo: { name: 'Alinear puntas', moves: "u l' r b" },
      },
    ],
    mistakes: ['Hacer primero las puntas y luego mover los centros con minúsculas: siempre centros con mayúsculas y puntas con minúsculas.'],
    check: ['Los 4 vértices tienen punta y centro alineados.', 'La cara de abajo tiene sus 3 centros del mismo color.'],
  },
  {
    id: 'p-v',
    title: 'Aristas de la cara de abajo',
    summary: 'Coloca las 3 aristas de la base con R U R\' o L\' U\' L.',
    goal: 'La cara de abajo completa (un triángulo de un solo color) con sus costados alineados.',
    body: ['Las aristas que faltan en la cara de abajo tienen el color de abajo (por ejemplo amarillo) y otro color. Su sitio es entre los dos centros de esos colores.'],
    hold: ['Cara amarilla ABAJO, vértice U arriba. Trabajas con la arista de abajo que tienes al frente (entre los vértices L y R).'],
    parts: [
      {
        title: 'Encuentra una arista de abajo',
        do: ['Busca una arista con amarillo que no esté en su sitio (puede estar arriba o abajo mal colocada).', 'Gira el Pyraminx entero (manteniendo el amarillo abajo) para que su sitio sea la arista de abajo-delante.'],
      },
      {
        title: 'Súbela y bájala',
        do: ['Gira U para colocar la arista justo encima de su sitio, en el lado izquierdo o derecho.', 'Si está a la derecha: R U R\'. Si está a la izquierda: L\' U\' L.', 'Si entra con los colores al revés, vuelve a sacarla con el mismo algoritmo y prueba el del otro lado.'],
        demo: { name: 'Insertar por la derecha', moves: "R U R'" },
      },
      {
        title: 'El espejo, por la izquierda',
        demo: { name: 'Insertar por la izquierda', moves: "L' U' L" },
      },
      {
        title: 'Si la arista está abajo pero volteada',
        do: ['Sácala con R U R\' (queda arriba) y vuelve a insertarla con el lado correcto.'],
      },
    ],
    mistakes: ['Usar minúsculas: mueven solo las puntas.', 'Mover la cara de abajo cuando ya tiene aristas colocadas.'],
    check: ['La cara de abajo es de un solo color.', 'En cada lado, la franja de abajo coincide con su centro.'],
  },
  {
    id: 'p-l3e',
    title: 'Últimas 3 aristas',
    summary: 'Gira 3 aristas en círculo o voltea 2.',
    goal: '¡El Pyraminx resuelto!',
    body: ['Solo quedan las 3 aristas que suben hacia la punta de arriba. Pueden estar en uno de dos casos: o las tres están en el sitio equivocado (hay que rotarlas en círculo), o dos están en su sitio pero volteadas.'],
    hold: ['Cara resuelta abajo, vértice U arriba.'],
    parts: [
      {
        title: 'Caso ciclo: ninguna arista en su sitio',
        do: ['Haz R U R\' U R U R\'.', 'Si no se resolvió, hazlo una vez más: dos veces seguidas es el ciclo en el otro sentido.'],
        demo: { name: 'Ciclo de 3 aristas', moves: "R U R' U R U R'" },
      },
      {
        title: 'Caso volteo: dos aristas volteadas',
        do: ['Gira el Pyraminx entero (cara de abajo siempre abajo) para que la arista que SÍ está bien quede atrás, lejos de ti.', 'Haz R\' L R L\' U L\' U\' L.'],
        demo: { name: 'Voltear 2 aristas', moves: "R' L R L' U L' U' L" },
      },
    ],
    mistakes: ['Hacer el volteo con la arista buena al frente: debe estar atrás.'],
    check: ['Las 4 caras son de un solo color.'],
    algs: [{ name: 'Ciclo de 3 aristas', moves: "R U R' U R U R'" }, { name: 'Ciclo inverso', moves: "R' U' R U' R' U' R" }, { name: 'Voltear 2 aristas', moves: "R' L R L' U L' U' L" }],
  },
]

// ---------------------------------------------------------------- Skewb (Sarah beginner)
export const STEPS_SKEWB: Step[] = [
  {
    id: 's-l1',
    title: 'Primera capa',
    summary: 'Un centro y sus 4 esquinas. Déjala ARRIBA.',
    goal: 'Una cara completa (centro + 4 esquinas) con los costados de las esquinas coincidiendo entre sí.',
    body: [
      'El Skewb tiene 6 centros (cuadrados) y 8 esquinas. Cada giro mueve MEDIO puzzle alrededor de una esquina, un tercio de vuelta.',
      'Notación WCA: R gira la mitad que contiene la esquina de abajo-derecha-atrás; U la de arriba-izquierda-atrás; L la de abajo-izquierda-frente; B la de abajo-izquierda-atrás.',
    ],
    hold: ['Mientras la construyes, pon la cara blanca ARRIBA y trabaja abajo.'],
    parts: [
      {
        title: 'Centro + primera esquina',
        text: ['Pon el centro blanco arriba. Busca una esquina con blanco y llévala junto al centro con giros que no muevan el centro (gira las mitades que no lo contienen).'],
      },
      {
        title: 'Las demás esquinas',
        do: ['Cada nueva esquina debe compartir colores laterales con las vecinas ya colocadas.', 'Llévala abajo de su sitio y súbela con un giro; si sale volteada, vuelve a bajarla y prueba girando la otra mitad.'],
      },
    ],
    mistakes: ['Que el blanco esté bien pero los costados de las esquinas no coincidan.'],
    check: ['Una cara completa.', 'Los costados de sus 4 esquinas forman "triángulos" del mismo color entre vecinas.'],
  },
  {
    id: 's-corners',
    title: 'Esquinas de abajo',
    summary: 'Con el mazo (4 giros) desde el lado adecuado; como máximo 3 veces.',
    goal: 'Las 4 esquinas de abajo correctas. Solo los centros pueden quedar mal.',
    body: [
      'El "mazo" (sledgehammer) es B R\' B\' R. Su espejo es B\' L B L\'. Ninguno de los dos toca la capa de arriba: solo cambian esquinas y centros de abajo.',
      'Comprobado en el simulador: desde cualquier posición, basta con 3 mazos o menos (eligiendo desde qué lado hacerlos) para dejar las 4 esquinas de abajo bien.',
    ],
    hold: ['La capa terminada ARRIBA durante todo el paso. Puedes girar todo el puzzle alrededor del eje vertical para cambiar de lado.'],
    parts: [
      {
        title: 'Prueba un mazo',
        do: ['Haz B R\' B\' R y observa las esquinas de abajo.', 'Si ahora hay más esquinas correctas que antes, sigue desde ahí.', 'Si quedó peor, deshazlo (R\' B R B\') y gira el puzzle un cuarto de vuelta antes de probar de nuevo.'],
        demo: { name: 'Mazo', moves: "B R' B' R" },
      },
      {
        title: 'Prueba el espejo',
        demo: { name: 'Mazo espejo', moves: "B' L B L'" },
      },
    ],
    mistakes: ['Dar la vuelta al Skewb: la capa terminada debe quedar siempre arriba.'],
    check: ['Las 8 esquinas en su sitio y bien giradas.'],
    algs: [{ name: 'Mazo', moves: "B R' B' R" }, { name: 'Mazo espejo', moves: "B' L B L'" }],
  },
  {
    id: 's-centers',
    title: 'Centros',
    summary: 'Ciclo de 3 centros o doble intercambio.',
    goal: '¡El Skewb resuelto!',
    body: ['Los dos algoritmos de este paso no mueven ninguna esquina: solo cambian centros de sitio.'],
    hold: ['Capa terminada arriba.'],
    parts: [
      {
        title: '3 centros mal',
        do: ['Haz R U R\' U\' L B R\' B\'.', 'Si los 3 centros aún no están bien, hazlo una vez más.'],
        demo: { name: 'Ciclo de 3 centros', moves: "R U R' U' L B R' B'" },
      },
      {
        title: '4 centros mal (dos parejas cambiadas)',
        do: ['Haz R U R U\' R\' L\' R\' L. Si quedan 3 mal, usa el ciclo.'],
        demo: { name: 'Doble intercambio', moves: "R U R U' R' L' R' L" },
      },
    ],
    check: ['Las 6 caras de un solo color.'],
    algs: [{ name: 'Ciclo de 3 centros', moves: "R U R' U' L B R' B'" }, { name: 'Doble intercambio', moves: "R U R U' R' L' R' L" }],
  },
]

// ---------------------------------------------------------------- Megaminx (beginner)
export const STEPS_MINX: Step[] = [
  {
    id: 'm-star',
    title: 'Estrella y primera cara',
    summary: '5 aristas blancas (estrella) y luego 5 esquinas.',
    goal: 'La cara blanca completa (un pentágono) con los costados alineados.',
    body: [
      'El Megaminx es un dodecaedro: 12 caras de 5 lados, cada una con su centro fijo. Todo funciona como en el 3x3, pero con 5 piezas por capa en lugar de 4.',
      'Truco del 3x3 que se mantiene: los centros no se mueven entre sí, así que siempre sabes qué color va en cada cara.',
    ],
    hold: ['Blanco arriba mientras haces la estrella; luego blanco ABAJO para las esquinas y todo lo demás.'],
    parts: [
      {
        title: 'La estrella blanca',
        do: ['Busca las 5 aristas con blanco.', 'Cada una va junto al centro blanco y con su otro color alineado con el centro lateral (igual que la cruz del 3x3).', 'Usa giros de una sola cara para subirlas sin romper las que ya colocaste.'],
      },
      {
        title: 'Las 5 esquinas blancas',
        do: ['Pon el blanco abajo. Gira la cara de arriba hasta que la esquina esté encima de su sitio (entre sus dos centros laterales).', 'Repite R U R\' U\' hasta que entre, igual que en el 3x3.'],
      },
    ],
    mistakes: ['Alinear la estrella con los centros equivocados: revisa cada arista contra su centro lateral.'],
    check: ['Cara blanca completa.', 'La franja de abajo de cada cara vecina coincide con su centro.'],
  },
  {
    id: 'm-f2l',
    title: 'Caras del medio (S2L)',
    summary: 'Pares esquina-arista y aristas, cara por cara.',
    goal: 'Todo resuelto menos la última cara (la de arriba).',
    body: [
      'Desde la cara blanca vas subiendo "anillos": primero las 5 aristas de la segunda capa, luego pares esquina+arista que completan cada cara lateral, y así hasta que solo queda la cara opuesta al blanco.',
      'Las técnicas son las de la segunda capa del 3x3 (U R U\' R\' U\' F\' U F y su espejo) y las del F2L.',
    ],
    hold: ['Blanco abajo. Gira el Megaminx para tener siempre al frente la cara que estás completando.'],
    parts: [
      { title: 'Aristas de la segunda capa', text: ['Igual que en el 3x3: forma la "T" invertida con el centro y usa el algoritmo de derecha o izquierda.'] },
      { title: 'Caras laterales', text: ['Cada cara lateral tiene 3 piezas por terminar: una esquina y dos aristas. Insértalas como pares, de una en una, sin romper lo de abajo.'] },
      { title: 'Avanza en espiral', text: ['Termina las caras de una en una alrededor del Megaminx. La cara opuesta al blanco (la de arriba) se deja para el final.'] },
    ],
    mistakes: ['Romper una cara terminada al insertar una pieza en la vecina: después de cada algoritmo, comprueba lo de abajo.'],
    check: ['Solo queda desordenada la cara de arriba.'],
  },
  {
    id: 'm-ll',
    title: 'Última cara',
    summary: 'Estrella → girar esquinas → permutar.',
    goal: '¡El Megaminx resuelto!',
    body: ['Igual que en el 3x3 principiante: primero orientas aristas, luego esquinas, y por último las pones en su sitio. En el Megaminx, U2 es dos quintos de vuelta (144°).'],
    hold: ['Última cara arriba.'],
    parts: [
      {
        title: 'Estrella de la última cara',
        do: ['Haz F R U R\' U\' F\' hasta que las 5 aristas tengan el color de arriba hacia arriba. Si ves una línea o una L, prueba desde distintos ángulos.'],
        demo: { name: 'Orientar aristas', moves: "F R U R' U' F'" },
      },
      {
        title: 'Girar esquinas',
        do: ['Con una esquina mal adelante-derecha, repite R\' DR\' R DR hasta que el color de arriba mire arriba.', 'Gira SOLO la cara de arriba para traer la siguiente. No gires el puzzle entero.'],
        demo: { name: 'Girar esquina', moves: "R' DR' R DR R' DR' R DR" },
      },
      {
        title: 'Ordenar esquinas y aristas',
        do: ['Ciclo de 3 esquinas: R U2\' L\' U2 R\' U2\' L U2.', 'T-perm para intercambiar 2 esquinas y 2 aristas.'],
        demo: { name: 'Ciclo de 3 esquinas', moves: "R U2' L' U2 R' U2' L U2" },
      },
    ],
    check: ['Las 12 caras de un solo color.'],
  },
]

// ---------------------------------------------------------------- Clock (verified in scripts/clock.ts: 2000/2000)
export const STEPS_CLOCK: Step[] = [
  {
    id: 'c-cross',
    title: 'Cruz de la primera cara',
    summary: 'Los 5 relojes del centro y los bordes a la misma hora.',
    goal: 'En la cara que miras, el reloj central y los 4 de los bordes (arriba, abajo, izquierda, derecha) marcan la misma hora.',
    body: [
      'El Clock tiene 9 relojes por cara, 4 ruedas (una en cada esquina) y 4 pines (botones) entre los relojes.',
      'La regla de oro: con un pin LEVANTADO (hacia ti), al girar una rueda se mueven los 4 relojes de alrededor de ese pin: la esquina, los dos bordes vecinos y el centro. Si levantas varios pines, se mueven todos sus grupos a la vez.',
      'Los relojes de las esquinas están unidos con los de la otra cara: por eso al terminar la primera cara, las esquinas de la segunda ya quedan bien.',
    ],
    hold: ['Sostén el Clock con una cara hacia ti. Gira cualquier rueda que esté junto a un pin levantado.'],
    parts: [
      {
        title: 'Centro = borde de arriba',
        do: ['Levanta los 2 pines de la fila inferior y deja bajados los 2 de la fila superior.', 'Gira una de las ruedas inferiores hasta que el reloj central marque la misma hora que el reloj del borde de arriba.'],
        see: 'Centro y borde superior con la misma hora.',
      },
      {
        title: 'Añade el borde izquierdo',
        do: ['Deja levantado SOLO el pin superior derecho (los otros 3, bajados).', 'Gira la rueda de arriba-derecha hasta que el borde superior (y el centro, que se mueve con él) marquen la hora del borde IZQUIERDO.'],
      },
      {
        title: 'Añade el borde derecho',
        do: ['Deja levantado SOLO el pin superior izquierdo.', 'Gira hasta que el grupo (arriba, izquierda y centro) marque la hora del borde DERECHO.'],
      },
      {
        title: 'Añade el borde de abajo',
        do: ['Levanta los 2 pines de la fila superior y baja los 2 inferiores.', 'Gira hasta que los 5 relojes de la cruz marquen la hora del borde de ABAJO.'],
        see: 'Una cruz de 5 relojes iguales.',
      },
    ],
    mistakes: ['Girar una rueda cuyo pin está bajado: entonces mueves la otra cara.', 'Olvidar la configuración de pines de cada paso.'],
    check: ['Centro y 4 bordes con la misma hora.'],
  },
  {
    id: 'c-corners',
    title: 'Esquinas de la primera cara',
    summary: 'Levanta 3 pines y ajusta la cruz a cada esquina.',
    goal: 'Los 9 relojes de esta cara en las 12.',
    body: ['Con 3 pines levantados y uno bajado, se mueve TODA la cara menos la esquina del pin bajado. Así igualas la cara a esa esquina sin perder lo anterior.'],
    hold: ['Misma cara hacia ti.'],
    parts: [
      {
        title: 'Una esquina cada vez',
        do: ['Baja el pin de una esquina (por ejemplo el superior izquierdo) y levanta los otros 3.', 'Gira una rueda de un pin levantado hasta que la cruz marque la misma hora que esa esquina.', 'Repite con las otras 3 esquinas.'],
        see: 'Los 9 relojes con la misma hora (no hace falta que sean las 12).',
      },
      {
        title: 'Todo a las 12',
        do: ['Levanta los 4 pines.', 'Gira cualquier rueda hasta que los 9 relojes marquen las 12.'],
      },
    ],
    check: ['Los 9 relojes de esta cara en las 12.'],
  },
  {
    id: 'c-back',
    title: 'Segunda cara',
    summary: 'Da la vuelta y repite exactamente lo mismo.',
    goal: '¡Los 18 relojes en las 12!',
    body: [
      'Da la vuelta al Clock como si pasaras la página de un libro. Lo que era izquierda ahora es derecha.',
      'Las 4 esquinas de esta cara ya marcan las 12: están unidas con las de la primera cara.',
      'Repite los pasos de cruz y de esquinas en esta cara. Los pines que levantas aquí están bajados en la otra cara, así que la primera cara no se toca (sus esquinas sí se mueven, pero volverán a las 12 al final).',
    ],
    hold: ['Segunda cara hacia ti.'],
    parts: [
      { title: 'Cruz', text: ['Igual que en el paso 1: los 2 pines inferiores, solo el superior derecho, solo el superior izquierdo y los 2 superiores.'] },
      { title: 'Esquinas', text: ['Igual que en el paso 2: 3 pines levantados por cada esquina y, al final, los 4 pines para llevar todo a las 12.'] },
    ],
    mistakes: ['Pensar que se rompió la primera cara al ver sus esquinas moverse: al terminar la segunda, vuelven a las 12.'],
    check: ['Las dos caras con los 9 relojes en las 12.'],
  },
]

// ---------------------------------------------------------------- Square-1 (descriptive)
export const STEPS_SQ1: Step[] = [
  {
    id: 'q-shape',
    title: 'Volver a la forma de cubo',
    summary: 'Primero junta las esquinas, después recupera el cuadrado.',
    goal: 'Las dos capas cuadradas otra vez (aunque los colores estén mezclados).',
    body: [
      'El Square-1 tiene piezas de dos tamaños: esquinas (en forma de cometa, ocupan 60°) y aristas (triángulos, ocupan 30°). La capa del medio tiene dos mitades.',
      'Notación: (a,b) = gira la capa de arriba a doceavos de vuelta y la de abajo b doceavos. "/" = gira la mitad derecha 180°.',
      'Esta app aún no tiene simulador 3D del Square-1, así que este paso se describe con palabras.',
    ],
    hold: ['La ranura del medio vertical, con la línea de corte de las dos capas alineada con la de la capa del medio antes de cada "/".'],
    parts: [
      { title: 'Junta las esquinas en una capa', text: ['Usa "/" y giros de capa para ir pasando esquinas de abajo hacia arriba hasta tener 6 esquinas juntas en una capa ("estrella") y todas las aristas en la otra.'] },
      { title: 'Divide', text: ['Desde la estrella, repartes las esquinas: 3 a cada capa en dos grupos. Hay pocas formas intermedias y siempre se vuelve al cuadrado con 2 o 3 "/".'] },
    ],
    check: ['Arriba y abajo son cuadrados.'],
  },
  ...['q-orient', 'q-perm', 'q-par'].map((id) => ({ id, title: id === 'q-orient' ? 'Orientación' : id === 'q-perm' ? 'Permutación' : 'Paridad', summary: id === 'q-orient' ? 'Colores de arriba arriba, de abajo abajo.' : id === 'q-perm' ? 'Esquinas y aristas a su sitio.' : 'Cuando dos piezas quedan cambiadas.', body: [id === 'q-orient' ? 'Primero las esquinas y luego las aristas: con secuencias cortas que intercambian piezas entre capas sin perder la forma de cubo.' : id === 'q-perm' ? 'Como el PLL del 3x3: primero esquinas, luego aristas.' : 'Si al final quedan exactamente dos piezas intercambiadas, hace falta el algoritmo de paridad y repetir la permutación.', 'Para este puzzle recomendamos seguir la tabla de algoritmos oficial del método Vandenbergh mientras incorporamos el simulador.'] } as Step)),
]
