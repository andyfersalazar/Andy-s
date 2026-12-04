// Academy curriculum. Each lesson is a list of steps:
//  read  – explanation (optionally with an annotated real board)
//  tap   – tap the right cell(s) on the board
//  digit – choose the right digit
//  quiz  – multiple choice
//  practice – optional real game of the variant
// `ex` creates a fresh example (mined from real puzzles); later steps reuse it.

import { cellName } from '../core/techniques.js';

const C = (i) => `<b class="cn">${cellName(9, i)}</b>`;
const D = (d) => `<b class="dg">${d}</b>`;
const list = (a) => a.map(D).join(' ');
const uniq = (a) => [...new Set(a)];
const tintU = (ex, tone = 'focus') => ({ cells: ex.unitCells, tone });

export const COURSES = [
  // ====================================================================
  {
    id: 'basics', name: 'Fundamentos', icon: 'classic', color: '#5b8cff', group: 'clasico',
    desc: 'Reglas, escaneo y las dos técnicas con las que se resuelve el 80 % de cualquier sudoku.',
    lessons: [
      {
        id: 'b1', title: 'Las reglas y el tablero', min: 4,
        steps: [
          { t: 'read', ex: 'anatomy', title: 'Qué es un sudoku', text: `Un sudoku es una cuadrícula de <b>9×9 casillas</b>. Algunas ya traen un número: son las <b>pistas</b> (en blanco). Tu trabajo es rellenar el resto con dígitos del ${D(1)} al ${D(9)}.<br><br>Solo hay <b>una regla</b>: ningún dígito puede repetirse en la misma <b>fila</b>, <b>columna</b> o <b>caja</b>. Un buen sudoku tiene <b>una única solución</b> y se resuelve <b>solo con lógica</b>: nunca hace falta adivinar.` },
          { t: 'read', title: 'Las filas', anno: () => ({ tints: [{ cells: [9, 10, 11, 12, 13, 14, 15, 16, 17], tone: 'focus' }] }), text: `Una <b>fila</b> es una línea horizontal de 9 casillas. Hay 9 filas, numeradas de arriba abajo: F1 … F9.<br><br>La fila resaltada es la <b>F2</b>. Cuando esté completa contendrá los dígitos del 1 al 9 <b>exactamente una vez</b> cada uno.` },
          { t: 'read', title: 'Las columnas', anno: () => ({ tints: [{ cells: [4, 13, 22, 31, 40, 49, 58, 67, 76], tone: 'focus' }] }), text: `Una <b>columna</b> es una línea vertical de 9 casillas, numeradas de izquierda a derecha: C1 … C9. Esta es la <b>C5</b>.<br><br>Para nombrar una casilla usamos su fila y su columna: la casilla central es ${C(40)}.` },
          { t: 'read', title: 'Las cajas', anno: () => ({ tints: [{ cells: [30, 31, 32, 39, 40, 41, 48, 49, 50], tone: 'focus' }, { cells: [0, 1, 2, 9, 10, 11, 18, 19, 20], tone: 'info' }] }), text: `Las líneas gruesas dividen el tablero en <b>9 cajas</b> de 3×3, numeradas como se lee un libro: la caja 1 arriba a la izquierda y la caja 9 abajo a la derecha. Aquí ves la <b>caja 1</b> y la <b>caja 5</b>.<br><br>Cada casilla pertenece a la vez a <b>una fila, una columna y una caja</b>. Por eso cada número que colocas tiene efecto en esos tres grupos.` },
          { t: 'quiz', title: 'Comprueba', q: 'En una caja ya resuelta, ¿cuántas veces aparece el 7?', options: ['Exactamente una', 'Tres veces', 'Depende del sudoku', 'Ninguna'], answer: 0, explain: 'Cada fila, columna y caja contiene cada dígito del 1 al 9 exactamente una vez. Esa simetría es la base de todas las técnicas.' },
          { t: 'tap', title: 'Encuentra la caja', ex: 'anatomy', any: true, prompt: 'Toca cualquier casilla de la <b>caja 5</b> (la central).', answer: () => [30, 31, 32, 39, 40, 41, 48, 49, 50], ok: () => '¡Correcto! La caja 5 ocupa las filas 4-6 y las columnas 4-6.' },
          { t: 'quiz', title: 'Una idea clave', q: 'Si la casilla F3C3 contiene un 4, ¿dónde más está prohibido el 4?', options: ['En toda la fila 3, la columna 3 y la caja 1', 'Solo en la fila 3', 'En todo el tablero', 'En las casillas vecinas'], answer: 0, explain: 'Un número "ve" a todas las casillas de su fila, su columna y su caja. A esas casillas las llamamos sus <b>vecinas</b> (en inglés, <i>peers</i>): cada casilla tiene 20.' },
        ],
      },
      {
        id: 'b2', title: 'Escaneo: único lugar en una caja', min: 6,
        steps: [
          { t: 'read', ex: 'hsBox', title: 'La técnica más rápida', anno: (ex) => ({ tints: [tintU(ex)] }), text: (ex) => `Los expertos empiezan siempre <b>escaneando</b>: eligen un dígito y una caja y se preguntan <i>"¿dónde puede ir aquí?"</i>.<br><br>Mira la caja resaltada (${ex.unitLabel}). Todavía no tiene el ${D(ex.d)}. ¿En cuál de sus casillas vacías puede ir?` },
          { t: 'read', title: 'Lanza los rayos', anno: (ex) => ({ tints: [tintU(ex)], beams: ex.beams }), text: (ex) => `Cada ${D(ex.d)} que ya está en el tablero <b>bloquea</b> su fila y su columna (líneas de colores). Fíjate en los ${D(ex.d)} que tocan la caja: ${ex.src.map(C).join(', ')}.<br><br>Sus "rayos" atraviesan la caja y tachan casillas. Las casillas que ya tienen número tampoco sirven.` },
          { t: 'read', title: 'Solo queda un sitio', anno: (ex) => ({ tints: [tintU(ex)], beams: ex.beams, rings: [{ cells: [ex.cell], tone: 'good' }], labels: [{ cell: ex.cell, text: ex.d, tone: 'good' }] }), text: (ex) => `Después de los rayos queda <b>una sola casilla</b> libre: ${C(ex.cell)}. El ${D(ex.d)} tiene que ir ahí, porque la caja necesita un ${D(ex.d)} y no hay otro hueco.<br><br>Esta técnica se llama <b>único lugar</b> (en inglés, <i>hidden single</i>). Fíjate en que no hacen falta notas: solo tus ojos.` },
          { t: 'tap', ex: 'hsBox', title: 'Tu turno', anno: (ex) => ({ tints: [tintU(ex)] }), hint: (ex) => ({ tints: [tintU(ex)], beams: ex.beams }), prompt: (ex) => `¿Dónde va el ${D(ex.d)} en ${ex.unitLabel}? Toca la casilla.`, answer: (ex) => [ex.cell], ok: (ex) => `¡Exacto! Los ${D(ex.d)} de ${ex.src.map(C).join(', ')} bloquean todas las demás casillas de la caja.` },
          { t: 'tap', ex: 'hsBox', title: 'Otra más', anno: (ex) => ({ tints: [tintU(ex)] }), hint: (ex) => ({ tints: [tintU(ex)], beams: ex.beams }), prompt: (ex) => `Encuentra el sitio del ${D(ex.d)} en ${ex.unitLabel}.`, answer: (ex) => [ex.cell], ok: () => 'Perfecto. Con práctica lo verás sin trazar los rayos.' },
          { t: 'read', title: 'Cómo escanear como un experto', text: `<ol><li><b>Recorre los dígitos en orden</b>: primero todos los 1, luego todos los 2… Así no se te escapa nada.</li><li>Empieza por el <b>dígito que más veces aparece</b>: tiene más rayos y crea más únicos lugares.</li><li>Mira primero las <b>cajas casi llenas</b>.</li><li>Cada vez que colocas un número, <b>vuelve a escanear ese dígito</b>: suele desbloquear otra caja en cadena.</li></ol>En la app, mantén pulsado un número del teclado para <b>fijarlo</b>: así se resaltan todos sus apariciones y rellenas varias casillas seguidas.` },
        ],
      },
      {
        id: 'b3', title: 'Único lugar en filas y columnas', min: 5,
        steps: [
          { t: 'read', ex: 'hsLine', title: 'La misma idea, en línea', anno: (ex) => ({ tints: [tintU(ex)], beams: ex.beams }), text: (ex) => `El único lugar no solo funciona en cajas. Aquí, ${ex.unitLabel} necesita un ${D(ex.d)}.<br><br>Los ${D(ex.d)} de ${ex.src.map(C).join(', ')} bloquean sus columnas, filas o cajas. Fíjate en que un ${D(ex.d)} también bloquea las casillas de <b>su caja</b>, aunque no esté alineado.` },
          { t: 'read', title: 'El resultado', anno: (ex) => ({ tints: [tintU(ex)], beams: ex.beams, rings: [{ cells: [ex.cell], tone: 'good' }], labels: [{ cell: ex.cell, text: ex.d, tone: 'good' }] }), text: (ex) => `Solo queda ${C(ex.cell)}. En las líneas el escaneo es algo más difícil de ver porque hay 9 casillas en fila, así que <b>cuenta los huecos</b>: si una fila tiene 2 o 3 casillas libres, comprueba qué dígitos faltan y dónde puede ir cada uno.` },
          { t: 'tap', ex: 'hsLine', title: 'Tu turno', anno: (ex) => ({ tints: [tintU(ex)] }), hint: (ex) => ({ tints: [tintU(ex)], beams: ex.beams }), prompt: (ex) => `¿Dónde va el ${D(ex.d)} en ${ex.unitLabel}?`, answer: (ex) => [ex.cell], ok: (ex) => `¡Bien! El resto de casillas de ${ex.unitLabel} están bloqueadas para el ${D(ex.d)}.` },
          { t: 'tap', ex: 'hsLine', title: 'Una más', anno: (ex) => ({ tints: [tintU(ex)] }), hint: (ex) => ({ tints: [tintU(ex)], beams: ex.beams }), prompt: (ex) => `Encuentra el ${D(ex.d)} de ${ex.unitLabel}.`, answer: (ex) => [ex.cell], ok: () => 'Excelente. Ya dominas el único lugar en los tres tipos de grupo.' },
        ],
      },
      {
        id: 'b4', title: 'Única candidata', min: 5,
        steps: [
          { t: 'read', ex: 'nakedSingle', title: 'Cambia el punto de vista', anno: (ex) => ({ tints: [{ cells: ex.rowCells, tone: 'info' }, { cells: ex.colCells, tone: 'info' }, { cells: ex.boxCells, tone: 'info' }], rings: [{ cells: [ex.cell], tone: 'focus' }] }), text: (ex) => `El escaneo mira <b>un dígito</b> y busca casillas. La <b>única candidata</b> (en inglés, <i>naked single</i>) hace lo contrario: mira <b>una casilla</b> y pregunta qué dígitos le caben.<br><br>Fíjate en ${C(ex.cell)}: reúne todo lo que "ve" en su fila, su columna y su caja.` },
          { t: 'read', title: 'Haz la cuenta', anno: (ex) => ({ tints: [{ cells: ex.rowCells, tone: 'info' }, { cells: ex.colCells, tone: 'info' }, { cells: ex.boxCells, tone: 'info' }], rings: [{ cells: [ex.cell], tone: 'good' }], labels: [{ cell: ex.cell, text: ex.d, tone: 'good' }] }), text: (ex) => `En la fila ve ${list(ex.seen.fila)}.<br>En la columna ve ${list(ex.seen.columna)}.<br>En la caja ve ${list(ex.seen.caja)}.<br><br>Juntos son ${list(uniq([...ex.seen.fila, ...ex.seen.columna, ...ex.seen.caja]).sort())}: ocho dígitos distintos. El único que falta es el ${D(ex.d)}, así que va en ${C(ex.cell)}.<br><br>Ningún grupo por separado bastaba: había que <b>combinar los tres</b>.` },
          { t: 'digit', ex: 'nakedSingle', title: 'Tu turno', anno: (ex) => ({ rings: [{ cells: [ex.cell], tone: 'focus' }] }), hint: (ex) => ({ tints: [{ cells: ex.rowCells, tone: 'info' }, { cells: ex.colCells, tone: 'info' }, { cells: ex.boxCells, tone: 'info' }], rings: [{ cells: [ex.cell], tone: 'focus' }] }), prompt: (ex) => `¿Qué número va en ${C(ex.cell)}?`, answer: (ex) => ex.d, ok: (ex) => `¡Sí! ${C(ex.cell)} ve todos los dígitos menos el ${D(ex.d)}.` },
          { t: 'digit', ex: 'nakedSingle', title: 'Otra', anno: (ex) => ({ rings: [{ cells: [ex.cell], tone: 'focus' }] }), hint: (ex) => ({ tints: [{ cells: ex.rowCells, tone: 'info' }, { cells: ex.colCells, tone: 'info' }, { cells: ex.boxCells, tone: 'info' }], rings: [{ cells: [ex.cell], tone: 'focus' }] }), prompt: (ex) => `¿Qué dígito es el único posible en ${C(ex.cell)}?`, answer: (ex) => ex.d, ok: () => 'Muy bien. Busca estas casillas en zonas con muchos números alrededor.' },
          { t: 'quiz', title: 'Diferencia clave', q: '¿En qué se diferencian el único lugar y la única candidata?', options: ['El único lugar fija un dígito y busca casillas; la única candidata fija una casilla y busca dígitos', 'Son la misma técnica con otro nombre', 'La única candidata solo funciona en cajas', 'El único lugar necesita notas'], answer: 0, explain: 'Son dos caras de la misma regla. Alternarlas es la forma más rápida de avanzar en los sudokus fáciles y medios.' },
        ],
      },
      {
        id: 'b5', title: 'Las notas (candidatos)', min: 5,
        steps: [
          { t: 'read', ex: 'notesBoard', title: 'Cuando la vista no basta', text: `En los sudokus medios y difíciles llega un momento en que ya no hay únicos lugares evidentes. Entonces se anotan los <b>candidatos</b>: los números pequeños que <i>todavía</i> pueden ir en cada casilla.<br><br>Así se ve un tablero con todas las notas puestas. Cada casilla vacía muestra sus posibilidades.` },
          { t: 'read', title: 'Casillas bivalor', anno: (ex) => ({ rings: [{ cells: [ex.cell], tone: 'focus' }] }), text: (ex) => `${C(ex.cell)} solo tiene dos candidatos: es una casilla <b>bivalor</b>. Son oro puro, porque casi todas las técnicas avanzadas parten de ellas.<br><br><b>Regla de oro</b>: cuando colocas un número, <b>borra esa nota</b> de todas sus vecinas. La app lo hace por ti (Perfil › Ajustes › Limpiar notas).` },
          { t: 'read', title: 'Cómo tomar notas en la app', text: `<ul><li>Pulsa <b>Notas</b> (lápiz) y toca números: se anotan en pequeño en lugar de colocarse.</li><li><b>Auto</b> (varita) rellena todos los candidatos básicos de golpe. Es lo que hacen los profesionales para no perder tiempo, pero <b>aprende primero a hacerlo a mano</b>: es como entrenas la vista.</li><li>Al seleccionar un número, sus notas se iluminan en todo el tablero.</li></ul>` },
          { t: 'quiz', title: 'Estrategia', q: '¿Cuándo conviene rellenar todas las notas?', options: ['Cuando el escaneo ya no da más números', 'Siempre, antes de colocar ninguno', 'Nunca, las notas son trampa', 'Solo en sudokus 4×4'], answer: 0, explain: 'Los buenos jugadores escanean primero, porque es más rápido, y solo anotan cuando se atascan. Las notas sobre un tablero casi vacío son ruido.' },
          { t: 'practice', title: 'Práctica real', variant: 'classic', size: 9, difficulty: 0, text: 'Pon en práctica el escaneo y la única candidata en un sudoku fácil completo. Usa las pistas: la app te explica qué técnica aplica.' },
        ],
      },
    ],
  },
  // ====================================================================
  {
    id: 'inter', name: 'Técnicas intermedias', icon: 'classic', color: '#22c3a6', group: 'clasico',
    desc: 'Subconjuntos e intersecciones: las técnicas que separan un sudoku medio de uno difícil.',
    lessons: [
      {
        id: 'i1', title: 'Par desnudo', min: 6,
        steps: [
          { t: 'read', ex: 'nakedPair', title: 'Dos casillas, dos números', anno: (ex) => ({ tints: [tintU(ex)], marks: ex.cells.flatMap((c) => ex.digits.map((d) => ({ cell: c, d }))) }), text: (ex) => `Mira ${ex.unitLabel}. Las casillas ${ex.cells.map(C).join(' y ')} tienen exactamente los mismos dos candidatos: ${list(ex.digits)}.<br><br>Todavía no sabemos cuál es cuál, pero sí sabemos algo seguro: <b>entre las dos se quedan con el ${D(ex.digits[0])} y el ${D(ex.digits[1])}</b>.` },
          { t: 'read', title: 'La consecuencia', anno: (ex) => ({ tints: [tintU(ex)], rings: [{ cells: ex.cells, tone: 'good' }], marks: ex.cells.flatMap((c) => ex.digits.map((d) => ({ cell: c, d }))), strikes: ex.elims }), text: (ex) => `Si el ${D(ex.digits[0])} y el ${D(ex.digits[1])} ya están "reservados" por esas dos casillas, <b>ninguna otra casilla de ${ex.unitLabel} puede tenerlos</b>. Por eso tachamos esos candidatos en el resto del grupo (marcas rojas).<br><br>Esto es un <b>par desnudo</b> (<i>naked pair</i>). No coloca un número directamente, pero <b>elimina candidatos</b>, y eso suele dejar al descubierto una única candidata.` },
          { t: 'tap', ex: 'nakedPair', multi: true, title: 'Encuentra el par', anno: (ex) => ({ tints: [tintU(ex)] }), hint: (ex) => ({ tints: [tintU(ex)], marks: ex.cells.flatMap((c) => ex.digits.map((d) => ({ cell: c, d }))) }), prompt: (ex) => `En ${ex.unitLabel} hay un par desnudo. Toca sus <b>dos casillas</b> y pulsa Comprobar.`, answer: (ex) => ex.cells, ok: (ex) => `¡Bien visto! ${ex.cells.map(C).join(' y ')} comparten ${list(ex.digits)} y nada más.` },
          { t: 'tap', multi: true, title: 'Ahora elimina', anno: (ex) => ({ tints: [tintU(ex)], rings: [{ cells: ex.cells, tone: 'good' }] }), hint: (ex) => ({ tints: [tintU(ex)], rings: [{ cells: ex.cells, tone: 'good' }], marks: ex.elims.map((e) => ({ cell: e.cell, d: e.d, tone: 'bad' })) }), prompt: (ex) => `Toca las casillas de ${ex.unitLabel} que <b>pierden</b> el ${list(ex.digits)} gracias al par.`, answer: (ex) => uniq(ex.elims.map((e) => e.cell)), ok: () => '¡Correcto! Esas casillas ya no pueden tener los números del par.', after: (ex) => ({ tints: [tintU(ex)], rings: [{ cells: ex.cells, tone: 'good' }], strikes: ex.elims }) },
          { t: 'read', title: 'Errores comunes', text: `<ul><li>Las dos casillas deben estar en el <b>mismo grupo</b> (fila, columna o caja). Si coinciden en dos grupos a la vez, por ejemplo fila y caja, eliminas en <b>ambos</b>.</li><li>Deben tener <b>exactamente</b> esos dos candidatos. {1,5} y {1,5,7} no forman un par desnudo.</li><li>La misma lógica escala: 3 casillas con 3 candidatos en total forman un <b>trío</b>, y 4 con 4, un <b>cuarteto</b>.</li></ul>` },
        ],
      },
      {
        id: 'i2', title: 'Trío desnudo', min: 6,
        steps: [
          { t: 'read', ex: 'nakedTriple', title: 'Tres casillas, tres números', anno: (ex) => ({ tints: [tintU(ex)], rings: [{ cells: ex.cells, tone: 'good' }] }), text: (ex) => `En ${ex.unitLabel}, las casillas ${ex.cells.map(C).join(', ')} solo contienen candidatos de este conjunto: ${list(ex.digits)}.<br><br>Ojo: <b>no hace falta que cada casilla tenga los tres</b>. Basta con que entre las tres no aparezca ningún otro número. Por ejemplo, {1,2}, {2,3} y {1,3} forman un trío válido.` },
          { t: 'read', title: 'Por qué funciona', anno: (ex) => ({ tints: [tintU(ex)], rings: [{ cells: ex.cells, tone: 'good' }], strikes: ex.elims }), text: (ex) => `Tres casillas que solo pueden tomar tres valores tienen que quedarse con <b>los tres</b> (cada una tiene uno distinto). Por tanto, ${list(ex.digits)} desaparecen del resto de ${ex.unitLabel}.` },
          { t: 'tap', ex: 'nakedTriple', multi: true, title: 'Encuentra el trío', anno: (ex) => ({ tints: [tintU(ex)] }), hint: (ex) => ({ tints: [tintU(ex)], rings: [{ cells: ex.cells.slice(0, 1), tone: 'good' }] }), prompt: (ex) => `Hay un trío desnudo en ${ex.unitLabel}. Toca sus <b>tres casillas</b>.`, answer: (ex) => ex.cells, ok: (ex) => `¡Eso es! Entre las tres solo aparecen ${list(ex.digits)}.`, after: (ex) => ({ tints: [tintU(ex)], rings: [{ cells: ex.cells, tone: 'good' }], strikes: ex.elims }) },
          { t: 'quiz', title: 'Comprueba', q: '¿Forman un trío desnudo tres casillas con candidatos {4,7}, {4,9} y {7,9}?', options: ['Sí: entre las tres solo aparecen 4, 7 y 9', 'No: cada casilla debe tener los tres', 'No: un trío necesita casillas bivalor iguales', 'Solo si están en la misma caja'], answer: 0, explain: 'Es el caso más difícil de ver, porque ninguna casilla muestra el trío completo. Aun así funciona: dos de ellas no pueden coincidir y las tres juntas agotan el 4, el 7 y el 9.' },
        ],
      },
      {
        id: 'i3', title: 'Par oculto', min: 6,
        steps: [
          { t: 'read', ex: 'hiddenPair', title: 'El par escondido', anno: (ex) => ({ tints: [tintU(ex)], marks: ex.cells.flatMap((c) => ex.digits.map((d) => ({ cell: c, d }))) }), text: (ex) => `Ahora damos la vuelta a la idea. En ${ex.unitLabel}, el ${D(ex.digits[0])} y el ${D(ex.digits[1])} solo pueden ir en dos casillas: ${ex.cells.map(C).join(' y ')}.<br><br>Esas dos casillas tienen más candidatos que "esconden" el par; por eso se llama <b>oculto</b>.` },
          { t: 'read', title: 'Limpia las casillas', anno: (ex) => ({ tints: [tintU(ex)], rings: [{ cells: ex.cells, tone: 'good' }], marks: ex.cells.flatMap((c) => ex.digits.map((d) => ({ cell: c, d }))), strikes: ex.elims }), text: (ex) => `Si el ${D(ex.digits[0])} y el ${D(ex.digits[1])} necesitan esas dos casillas, ellas no pueden contener <b>ningún otro número</b>. Tachamos sus demás candidatos, y el par oculto se convierte en un par desnudo visible.` },
          { t: 'tap', ex: 'hiddenPair', multi: true, title: 'Encuéntralo', anno: (ex) => ({ tints: [tintU(ex)] }), hint: (ex) => ({ tints: [tintU(ex)], marks: ex.cells.flatMap((c) => ex.digits.map((d) => ({ cell: c, d }))) }), prompt: (ex) => `En ${ex.unitLabel}, el ${D(ex.digits[0])} y el ${D(ex.digits[1])} forman un par oculto. Toca sus <b>dos casillas</b>.`, answer: (ex) => ex.cells, ok: (ex) => `¡Correcto! Pista para encontrarlos: cuenta en cuántas casillas aparece cada candidato. Si dos dígitos aparecen solo en las mismas dos casillas, ahí tienes el par.`, after: (ex) => ({ tints: [tintU(ex)], rings: [{ cells: ex.cells, tone: 'good' }], strikes: ex.elims }) },
        ],
      },
      {
        id: 'i4', title: 'Intersección: apuntadoras', min: 6,
        steps: [
          { t: 'read', ex: 'pointing', title: 'Cuando la caja señala una línea', anno: (ex) => ({ tints: [tintU(ex)], marks: ex.cells.map((c) => ({ cell: c, d: ex.d })) }), text: (ex) => `En ${ex.unitLabel}, el ${D(ex.d)} solo puede ir en ${ex.cells.map(C).join(', ')}. Todas esas casillas están <b>en la misma línea</b>.<br><br>No sabemos en cuál irá, pero el ${D(ex.d)} de esta caja <b>estará seguro en esa línea</b>.` },
          { t: 'read', title: 'Elimina fuera de la caja', anno: (ex) => ({ tints: [tintU(ex), { cells: ex.elims.map((e) => e.cell), tone: 'bad' }], marks: ex.cells.map((c) => ({ cell: c, d: ex.d })), strikes: ex.elims }), text: (ex) => `Como esa línea ya tendrá su ${D(ex.d)} dentro de la caja, <b>el resto de la línea no puede tener ${D(ex.d)}</b>. Tachamos ese candidato en ${uniq(ex.elims.map((e) => e.cell)).map(C).join(', ')}.<br><br>Se llaman <b>candidatas apuntadoras</b> (<i>pointing pairs/triples</i>): la caja "apunta" con el dedo a la línea.` },
          { t: 'tap', ex: 'pointing', multi: true, title: 'Tu turno', anno: (ex) => ({ tints: [tintU(ex)] }), hint: (ex) => ({ tints: [tintU(ex)], marks: ex.cells.map((c) => ({ cell: c, d: ex.d })) }), prompt: (ex) => `En ${ex.unitLabel}, el ${D(ex.d)} está confinado en una línea. Toca las casillas <b>fuera de la caja</b> que pierden el ${D(ex.d)}.`, answer: (ex) => uniq(ex.elims.map((e) => e.cell)), ok: () => '¡Perfecto! Esta técnica aparece en casi todos los sudokus difíciles.', after: (ex) => ({ tints: [tintU(ex)], marks: ex.cells.map((c) => ({ cell: c, d: ex.d })), strikes: ex.elims }) },
        ],
      },
      {
        id: 'i5', title: 'Intersección: caja-línea', min: 5,
        steps: [
          { t: 'read', ex: 'claiming', title: 'La línea reclama la caja', anno: (ex) => ({ tints: [tintU(ex)], marks: ex.cells.map((c) => ({ cell: c, d: ex.d })) }), text: (ex) => `Es la técnica inversa. En ${ex.unitLabel}, todos los candidatos ${D(ex.d)} caen <b>dentro de una sola caja</b>.<br><br>La línea necesita su ${D(ex.d)}, y tiene que ponerlo en esa caja.` },
          { t: 'read', title: 'La consecuencia', anno: (ex) => ({ tints: [tintU(ex), { cells: ex.elims.map((e) => e.cell), tone: 'bad' }], marks: ex.cells.map((c) => ({ cell: c, d: ex.d })), strikes: ex.elims }), text: (ex) => `Entonces el ${D(ex.d)} de esa caja ya está "reservado" por la línea, así que <b>las demás casillas de la caja</b> no pueden tenerlo: ${uniq(ex.elims.map((e) => e.cell)).map(C).join(', ')}.<br><br>Nombre técnico: <b>reducción caja-línea</b> (<i>box/line reduction</i> o <i>claiming</i>).` },
          { t: 'tap', ex: 'claiming', multi: true, title: 'Tu turno', anno: (ex) => ({ tints: [tintU(ex)] }), hint: (ex) => ({ tints: [tintU(ex)], marks: ex.cells.map((c) => ({ cell: c, d: ex.d })) }), prompt: (ex) => `En ${ex.unitLabel}, el ${D(ex.d)} solo cabe dentro de una caja. Toca las casillas <b>de esa caja</b> que pierden el ${D(ex.d)}.`, answer: (ex) => uniq(ex.elims.map((e) => e.cell)), ok: () => '¡Muy bien! Ya conoces las dos intersecciones.', after: (ex) => ({ tints: [tintU(ex)], marks: ex.cells.map((c) => ({ cell: c, d: ex.d })), strikes: ex.elims }) },
          { t: 'practice', title: 'Práctica real', variant: 'classic', size: 9, difficulty: 2, text: 'Un sudoku difícil donde necesitarás notas, pares e intersecciones.' },
        ],
      },
    ],
  },
  // ====================================================================
  {
    id: 'adv', name: 'Técnicas avanzadas', icon: 'classic', color: '#a77bff', group: 'clasico',
    desc: 'Patrones entre varias líneas y cadenas de razonamiento: X-Wing, XY-Wing y el método completo.',
    lessons: [
      {
        id: 'a1', title: 'X-Wing', min: 8,
        steps: [
          { t: 'read', ex: 'xWing', title: 'Un rectángulo perfecto', anno: (ex) => ({ tints: [{ cells: ex.lines.flatMap((k) => unitCellsOf(ex, k)), tone: 'info' }], marks: ex.cells.map((c) => ({ cell: c, d: ex.d })), rings: [{ cells: ex.cells, tone: 'good' }] }), text: (ex) => `Fíjate solo en el ${D(ex.d)}. En dos ${ex.base === 'fila' ? 'filas' : 'columnas'} distintas, el ${D(ex.d)} tiene <b>exactamente dos sitios posibles</b>, y esos sitios están alineados: forman las cuatro esquinas de un rectángulo (${ex.cells.map(C).join(', ')}).` },
          { t: 'read', title: 'Dos escenarios', anno: (ex) => ({ marks: ex.cells.map((c) => ({ cell: c, d: ex.d })), rings: [{ cells: ex.cells, tone: 'good' }], links: [{ a: ex.cells[0], b: ex.cells[3] }, { a: ex.cells[1], b: ex.cells[2] }] }), text: (ex) => `Solo hay dos maneras de colocar los ${D(ex.d)} en esas ${ex.base === 'fila' ? 'filas' : 'columnas'}: en una diagonal del rectángulo o en la otra (líneas).<br><br>En <b>los dos escenarios</b>, cada una de las dos ${ex.base === 'fila' ? 'columnas' : 'filas'} del rectángulo recibe un ${D(ex.d)}.` },
          { t: 'read', title: 'La eliminación', anno: (ex) => ({ tints: [{ cells: ex.covers.flatMap((k) => unitCellsOf(ex, k)), tone: 'info' }], marks: ex.cells.map((c) => ({ cell: c, d: ex.d })), rings: [{ cells: ex.cells, tone: 'good' }], strikes: ex.elims }), text: (ex) => `Como esas ${ex.base === 'fila' ? 'columnas' : 'filas'} ya tienen su ${D(ex.d)} asegurado en las esquinas, <b>el resto de esas ${ex.base === 'fila' ? 'columnas' : 'filas'} no puede tener ${D(ex.d)}</b>. Tachamos los ${D(ex.d)} marcados.<br><br>Es el <b>X-Wing</b>. Su hermano mayor con 3 líneas se llama <b>Swordfish</b>.` },
          { t: 'tap', ex: 'xWing', multi: true, title: 'Encuentra el X-Wing', anno: (ex) => ({ tints: [{ cells: ex.lines.flatMap((k) => unitCellsOf(ex, k)), tone: 'info' }] }), hint: (ex) => ({ tints: [{ cells: ex.lines.flatMap((k) => unitCellsOf(ex, k)), tone: 'info' }], marks: ex.cells.map((c) => ({ cell: c, d: ex.d })) }), prompt: (ex) => `Hay un X-Wing del ${D(ex.d)} en las ${ex.base === 'fila' ? 'filas' : 'columnas'} resaltadas. Toca sus <b>4 esquinas</b>.`, answer: (ex) => ex.cells, ok: () => '¡Rectángulo encontrado!' },
          { t: 'tap', multi: true, title: 'Ahora elimina', anno: (ex) => ({ marks: ex.cells.map((c) => ({ cell: c, d: ex.d })), rings: [{ cells: ex.cells, tone: 'good' }] }), hint: (ex) => ({ tints: [{ cells: ex.covers.flatMap((k) => unitCellsOf(ex, k)), tone: 'info' }], rings: [{ cells: ex.cells, tone: 'good' }] }), prompt: (ex) => `Toca las casillas que pierden el ${D(ex.d)} por el X-Wing.`, answer: (ex) => uniq(ex.elims.map((e) => e.cell)), ok: () => '¡Excelente! Busca X-Wings cuando un dígito tenga pocos candidatos en varias líneas.', after: (ex) => ({ marks: ex.cells.map((c) => ({ cell: c, d: ex.d })), rings: [{ cells: ex.cells, tone: 'good' }], strikes: ex.elims }) },
        ],
      },
      {
        id: 'a2', title: 'XY-Wing', min: 8,
        steps: [
          { t: 'read', ex: 'xyWing', title: 'Una cadena de tres casillas', anno: (ex) => ({ rings: [{ cells: [ex.pivot], tone: 'focus' }, { cells: ex.wings, tone: 'good' }], links: ex.wings.map((w) => ({ a: ex.pivot, b: w })) }), text: (ex) => `Tres casillas bivalor forman una "Y":<br>• El <b>pivote</b> ${C(ex.pivot)} tiene ${list([ex.ab[0], ex.ab[1]])}.<br>• Un ala ${C(ex.wings[0])} tiene ${list([ex.ab[0], ex.d])}.<br>• La otra ala ${C(ex.wings[1])} tiene ${list([ex.ab[1], ex.d])}.<br><br>El pivote "ve" a las dos alas (comparte grupo con ellas).` },
          { t: 'read', title: 'Razona los dos casos', anno: (ex) => ({ rings: [{ cells: [ex.pivot], tone: 'focus' }, { cells: ex.wings, tone: 'good' }], links: ex.wings.map((w) => ({ a: ex.pivot, b: w })), marks: ex.wings.map((w) => ({ cell: w, d: ex.d })) }), text: (ex) => `• Si el pivote es ${D(ex.ab[0])}, el ala ${C(ex.wings[0])} no puede ser ${D(ex.ab[0])}, así que es ${D(ex.d)}.<br>• Si el pivote es ${D(ex.ab[1])}, el ala ${C(ex.wings[1])} es ${D(ex.d)}.<br><br>El pivote solo puede ser una de las dos cosas, así que <b>al menos una de las alas será ${D(ex.d)}</b>. Seguro.` },
          { t: 'read', title: 'La eliminación', anno: (ex) => ({ rings: [{ cells: [ex.pivot], tone: 'focus' }, { cells: ex.wings, tone: 'good' }], links: ex.wings.map((w) => ({ a: ex.pivot, b: w })), tints: [{ cells: uniq(ex.elims.map((e) => e.cell)), tone: 'bad' }], strikes: ex.elims }), text: (ex) => `Cualquier casilla que vea a <b>las dos alas</b> a la vez no puede ser ${D(ex.d)}: una de ellas lo será seguro y lo bloqueará. Tachamos el ${D(ex.d)} en ${uniq(ex.elims.map((e) => e.cell)).map(C).join(', ')}.<br><br>Así funciona el <b>XY-Wing</b>, la puerta de entrada a las cadenas lógicas.` },
          { t: 'tap', ex: 'xyWing', multi: true, title: 'Tu turno', anno: (ex) => ({ rings: [{ cells: [ex.pivot], tone: 'focus' }, { cells: ex.wings, tone: 'good' }], links: ex.wings.map((w) => ({ a: ex.pivot, b: w })) }), hint: (ex) => ({ rings: [{ cells: [ex.pivot], tone: 'focus' }, { cells: ex.wings, tone: 'good' }], marks: ex.wings.map((w) => ({ cell: w, d: ex.d })) }), prompt: (ex) => `Este es un XY-Wing con pivote ${C(ex.pivot)}. Toca las casillas que pierden el ${D(ex.d)}.`, answer: (ex) => uniq(ex.elims.map((e) => e.cell)), ok: () => '¡Impresionante! Has encadenado razonamientos como un experto.', after: (ex) => ({ rings: [{ cells: [ex.pivot], tone: 'focus' }, { cells: ex.wings, tone: 'good' }], strikes: ex.elims }) },
        ],
      },
      {
        id: 'a3', title: 'El método del experto', min: 5,
        steps: [
          { t: 'read', title: 'El orden importa', text: `Un experto no busca técnicas al azar. Sigue una <b>escalera</b> y vuelve al primer peldaño cada vez que avanza:<ol><li><b>Escaneo</b> (único lugar), dígito por dígito.</li><li><b>Única candidata</b> en zonas densas.</li><li>Rellenar <b>notas</b>.</li><li><b>Intersecciones</b> (apuntadoras y caja-línea).</li><li><b>Pares y tríos</b>, desnudos y ocultos.</li><li><b>X-Wing</b>, <b>XY-Wing</b> y Swordfish.</li></ol>Después de cada eliminación vuelve al paso 1: lo simple casi siempre se desbloquea.` },
          { t: 'read', title: 'Nunca adivines', text: `Probar un número "a ver si sale" es la forma más lenta de resolver, y si te equivocas el error se propaga sin que lo notes.<br><br>Todos los puzzles de Sudoku Odisea tienen <b>solución única</b>. Los Fáciles y Medios se resuelven solo con escaneo y candidatas; los Difíciles y Expertos necesitan las técnicas de esta academia.` },
          { t: 'quiz', title: 'Examen final', q: 'Acabas de eliminar candidatos con un X-Wing. ¿Qué haces ahora?', options: ['Vuelvo a buscar únicas candidatas y únicos lugares', 'Busco otro X-Wing', 'Pruebo un número al azar', 'Borro todas las notas'], answer: 0, explain: 'Cada eliminación puede crear una única candidata. Volver a lo simple es la regla de oro.' },
          { t: 'practice', title: 'Desafío experto', variant: 'classic', size: 9, difficulty: 3, text: 'Un sudoku Experto. Aquí se demuestra todo lo aprendido.' },
        ],
      },
    ],
  },
  // ============================== VARIANTS =============================
  variantCourse('diagonal', 'Diagonal X', 'Las dos diagonales también son grupos.', [
    {
      id: 'v-diag', title: 'Diagonal X', min: 5, steps: [
        { t: 'read', ex: ['variantBoard', 'diagonal'], title: 'Dos grupos más', anno: (ex) => ({ tints: [{ cells: diag(ex.spec.n, 0), tone: 'focus' }, { cells: diag(ex.spec.n, 1), tone: 'info' }] }), text: `Todo funciona como en el sudoku clásico, más una regla: las <b>dos diagonales principales</b> tampoco pueden repetir dígitos. El tablero tiene así <b>29 grupos</b> en lugar de 27.<br><br>Las casillas de las diagonales tienen más vecinas (hasta 26), así que <b>se resuelven antes</b>: son tus mejores puntos de partida.` },
        { t: 'read', title: 'El cruce central', anno: () => ({ tints: [{ cells: [30, 32, 40, 48, 50], tone: 'good' }, { cells: [31, 39, 41, 49], tone: 'info' }] }), text: `La caja central contiene <b>5 casillas diagonales</b> (incluida la central ${C(40)}, que está en ambas diagonales). Si colocas allí un número, afecta a dos diagonales, a una fila, a una columna y a la caja. Es la casilla más "poderosa" del tablero.` },
        { t: 'tap', ex: 'diagHS', title: 'Escanea la diagonal', anno: (ex) => ({ tints: [tintU(ex)] }), hint: (ex) => ({ tints: [tintU(ex)], beams: ex.src.map((s) => ({ from: s, kind: 'cross' })) }), prompt: (ex) => `Gracias a ${ex.unitLabel}, el ${D(ex.d)} solo tiene un sitio en ella. ¿Cuál?`, answer: (ex) => [ex.cell], ok: (ex) => `¡Bien! Este ${D(ex.d)} solo se descubre usando la regla de la diagonal: con las reglas clásicas aún no se veía.` },
        { t: 'practice', title: 'Práctica', variant: 'diagonal', size: 6, difficulty: 0, text: 'Un Diagonal X pequeño para afianzar.' },
      ],
    },
  ]),
  variantCourse('hyper', 'Hyper', 'Cuatro ventanas extra y cinco ventanas fantasma.', [
    {
      id: 'v-hyper', title: 'Hyper (Windoku)', min: 6, steps: [
        { t: 'read', ex: ['variantBoard', 'hyper'], title: 'Las ventanas', text: `Además de las reglas clásicas, las <b>4 ventanas sombreadas</b> de 3×3 también deben contener del 1 al 9. Cada ventana se solapa con 4 cajas, así que dos restricciones actúan a la vez sobre esas casillas.` },
        { t: 'read', title: 'Las ventanas fantasma', anno: () => ({ tints: [{ cells: [1, 2, 3, 37, 38, 39, 73, 74, 75], tone: 'good' }] }), text: `El secreto de los expertos: hay <b>5 ventanas ocultas</b> que también contienen del 1 al 9 sin que nadie lo diga.<br><br>Por ejemplo, las filas 1, 5 y 9 cruzadas con las columnas 2, 3 y 4 (resaltadas). ¿Por qué? Las columnas 2-4 contienen cada dígito 3 veces. Las ventanas (filas 2-4 y 6-8) ya usan dos de esas tres apariciones, así que la tercera tiene que caer en las filas 1, 5 y 9.` },
        { t: 'tap', ex: 'hyperHS', title: 'Usa la ventana', anno: (ex) => ({ tints: [tintU(ex)] }), hint: (ex) => ({ tints: [tintU(ex)], beams: ex.src.map((s) => ({ from: s, kind: 'cross' })) }), prompt: (ex) => `En ${ex.unitLabel} el ${D(ex.d)} tiene un único sitio. Tócalo.`, answer: (ex) => [ex.cell], ok: () => '¡Correcto! La ventana actúa exactamente igual que una caja.' },
        { t: 'practice', title: 'Práctica', variant: 'hyper', size: 9, difficulty: 0, text: 'Un Hyper fácil.' },
      ],
    },
  ]),
  variantCourse('evenodd', 'Par-Impar', 'Restringe los candidatos por paridad.', [
    {
      id: 'v-eo', title: 'Par-Impar', min: 5, steps: [
        { t: 'read', ex: ['variantBoard', 'evenodd'], title: 'Gris = par', text: `Las casillas con <b>cuadro gris</b> solo admiten dígitos <b>pares</b> (${list([2, 4, 6, 8])}). Las demás solo admiten <b>impares</b> (${list([1, 3, 5, 7, 9])}).<br><br>Así, una casilla nunca tiene más de 5 candidatos desde el principio.` },
        { t: 'read', title: 'Cuenta las sombras', text: `En un 9×9 cada fila, columna y caja tiene exactamente <b>4 casillas grises</b> y <b>5 blancas</b>. Úsalo así:<ul><li>Si en una fila ya están el 2, el 4 y el 6, la única gris libre es el ${D(8)}.</li><li>Un par desnudo de impares en las blancas de una caja reduce mucho el resto.</li></ul>Escanea <b>por color</b>: primero los pares en las grises, luego los impares en las blancas.` },
        { t: 'digit', ex: 'parityNS', title: 'Tu turno', anno: (ex) => ({ rings: [{ cells: [ex.cell], tone: 'focus' }] }), prompt: (ex) => `¿Qué número va en ${C(ex.cell)}?`, answer: (ex) => ex.d, ok: (ex) => `¡Exacto! Sin la regla de paridad aquí cabrían ${list(ex.without)}, pero la casilla es ${ex.d % 2 ? 'impar' : 'par'}: solo queda el ${D(ex.d)}.` },
        { t: 'practice', title: 'Práctica', variant: 'evenodd', size: 6, difficulty: 0, text: 'Un Par-Impar 6×6.' },
      ],
    },
  ]),
  variantCourse('jigsaw', 'Irregular', 'Regiones con formas libres y la regla de los sobrantes.', [
    {
      id: 'v-jig1', title: 'Regiones irregulares', min: 5, steps: [
        { t: 'read', ex: ['variantBoard', 'jigsaw'], title: 'Formas libres', text: `Las cajas de 3×3 se sustituyen por <b>9 regiones de formas irregulares</b> (cada una con un color y bordes gruesos). Cada región debe contener del 1 al 9.<br><br>Las regiones alargadas cruzan muchas filas y columnas, lo que crea <b>únicos lugares sorprendentes</b>.` },
        { t: 'tap', ex: 'jigsawHS', title: 'Escanea la región', anno: (ex) => ({ tints: [tintU(ex, 'good')] }), hint: (ex) => ({ tints: [tintU(ex, 'good')], beams: ex.src.map((s) => ({ from: s, kind: 'cross' })) }), prompt: (ex) => `En ${ex.unitLabel} (resaltada) el ${D(ex.d)} solo cabe en un sitio. ¿Dónde?`, answer: (ex) => [ex.cell], ok: () => '¡Bien! El escaneo funciona igual que en una caja, pero hay que seguir la forma de la región.' },
      ],
    },
    {
      id: 'v-jig2', title: 'La regla de los sobrantes', min: 6, steps: [
        { t: 'read', ex: ['variantBoard', 'jigsaw'], title: 'Contar conjuntos', text: `Esta es la técnica estrella del sudoku irregular (en inglés, <i>Law of Leftovers</i>).<br><br>Toma las <b>filas 1 a 3</b>: entre las tres contienen cada dígito 3 veces (27 casillas). Las regiones que caben enteras dentro de esas filas también contienen cada dígito una vez por región.` },
        { t: 'read', title: 'Lo que sobra entra', text: `Si dentro de las filas 1-3 caben enteras dos regiones, quedan 9 casillas de esas filas que pertenecen a otras regiones (las que <b>sobresalen hacia dentro</b>). Al mismo tiempo, esas otras regiones tienen 9 casillas <b>fuera</b> de las filas 1-3.<br><br>Conclusión: <b>las casillas que entran y las que salen contienen exactamente los mismos dígitos</b>. Si una de las que salen es un 7, alguna de las que entran también lo es.` },
        { t: 'quiz', title: 'Comprueba', q: 'Las casillas que "salen" de un conjunto de filas contienen {2, 5, 8}. ¿Qué contienen las que "entran"?', options: ['Exactamente {2, 5, 8}', 'Los dígitos que faltan: {1, 3, 4, 6, 7, 9}', 'Cualquier combinación', 'Solo números pares'], answer: 0, explain: 'Ambos grupos completan el mismo conjunto de dígitos repetidos: lo que sale es lo mismo que entra. Busca regiones que crucen pocas filas para aplicarlo.' },
        { t: 'practice', title: 'Práctica', variant: 'jigsaw', size: 6, difficulty: 0, text: 'Un Irregular 6×6.' },
      ],
    },
  ]),
  variantCourse('consecutive', 'Consecutivo', 'Barras entre vecinos y el poder de la regla negativa.', [
    {
      id: 'v-cons', title: 'Consecutivo', min: 6, steps: [
        { t: 'read', ex: ['variantBoard', 'consecutive'], title: 'Barras blancas', text: `Una <b>barra blanca</b> entre dos casillas indica que sus dígitos son <b>consecutivos</b>: se diferencian en 1 (4-5, 8-9…). <br><br>Lo más importante es la <b>regla negativa</b>: si <b>no hay barra</b>, los dígitos <b>no</b> son consecutivos. Esa información está en todo el tablero.` },
        { t: 'quiz', ex: 'consecQ', title: 'Barra conocida', anno: (ex) => ({ rings: [{ cells: [ex.other], tone: 'focus' }, { cells: [ex.known], tone: 'good' }] }), q: (ex) => `La casilla marcada en verde es un ${ex.d} y tiene una barra con la casilla amarilla. ¿Qué puede ir en la amarilla?`, explain: (ex) => `Consecutivo de ${ex.d} solo puede ser ${ex.set.join(' o ')}.` },
        { t: 'read', title: 'Estrategia', text: `<ul><li>Un ${D(1)} o un ${D(9)} con barra tiene una única pareja posible: el ${D(2)} o el ${D(8)}.</li><li>Una casilla <b>sin ninguna barra</b> alrededor rechaza los consecutivos de todas sus vecinas: un ${D(5)} así prohíbe el 4 y el 6 en hasta 4 casillas.</li><li>Las cadenas de barras forman escaleras: tres casillas en línea con dos barras suelen ser algo como 3-4-5 o 5-4-3.</li></ul>` },
        { t: 'practice', title: 'Práctica', variant: 'consecutive', size: 6, difficulty: 0, text: 'Un Consecutivo 6×6.' },
      ],
    },
  ]),
  variantCourse('greater', 'Mayor-Menor', 'Cadenas de desigualdades dentro de las cajas.', [
    {
      id: 'v-gt', title: 'Mayor-Menor', min: 6, steps: [
        { t: 'read', ex: ['variantBoard', 'greater'], title: 'Los símbolos', text: `Entre cada par de casillas vecinas <b>dentro de una caja</b> hay un símbolo &lt; o &gt;. La <b>punta</b> señala siempre al dígito <b>menor</b>.<br><br>Suele haber muy pocas pistas (incluso ninguna): todo sale de las comparaciones.` },
        { t: 'read', title: 'Mínimos y máximos', text: `<ul><li>Una casilla donde <b>todas</b> las puntas la señalan es menor que todas sus vecinas en la caja: suele ser el ${D(1)} o un dígito bajo.</li><li>Si una casilla es mayor que otras 3 encadenadas, como mínimo vale 4.</li><li>Encadena: si A &lt; B &lt; C &lt; D, entonces A vale como mucho 6 y D como mínimo 4.</li></ul>` },
        { t: 'quiz', ex: 'greaterQ', title: 'Calcula la cadena', anno: (ex) => ({ rings: [{ cells: ex.chain, tone: 'info' }, { cells: [ex.chain[0]], tone: 'focus' }], links: ex.chain.slice(1).map((c, k) => ({ a: ex.chain[k], b: c })) }), q: (ex) => `Las ${ex.L} casillas enlazadas forman una cadena creciente (cada una menor que la siguiente). ¿Cuál es el valor <b>máximo</b> posible de la primera (marcada)?`, explain: (ex) => `Detrás de ella hay ${ex.L - 1} casillas mayores, todas distintas (están en la misma caja). En el mejor caso ocupan del ${10 - (ex.L - 1)} al 9, así que la primera vale como mucho ${ex.max}.` },
        { t: 'practice', title: 'Práctica', variant: 'greater', size: 6, difficulty: 0, text: 'Un Mayor-Menor 6×6.' },
      ],
    },
  ]),
  variantCourse('antiking', 'Anti-Rey', 'Las casillas que se tocan no repiten.', [
    {
      id: 'v-king', title: 'Anti-Rey', min: 5, steps: [
        { t: 'read', ex: ['variantBoard', 'antiking'], title: 'El movimiento del rey', anno: () => ({ rings: [{ cells: [40], tone: 'focus' }], tints: [{ cells: [30, 32, 48, 50], tone: 'bad' }] }), text: `Dos casillas que se tocan, <b>incluso en diagonal</b>, no pueden tener el mismo dígito. Las vecinas ortogonales ya estaban prohibidas por fila y columna, así que lo nuevo son las <b>4 diagonales</b> (en rojo).<br><br>Como esas 4 casillas casi siempre están en la misma caja, el efecto real aparece en los <b>bordes entre cajas</b>.` },
        { t: 'digit', ex: 'kingNS', title: 'Usa al rey', anno: (ex) => ({ rings: [{ cells: [ex.cell], tone: 'focus' }] }), hint: (ex) => ({ rings: [{ cells: [ex.cell], tone: 'focus' }, { cells: ex.attackers, tone: 'bad' }] }), prompt: (ex) => `¿Qué número va en ${C(ex.cell)}?`, answer: (ex) => ex.d, ok: (ex) => `¡Bien! Sin la regla del rey cabrían ${list(ex.without)}. Las casillas que la tocan en diagonal (${ex.attackers.map(C).join(', ')}) eliminan el resto.` },
        { t: 'practice', title: 'Práctica', variant: 'antiking', size: 6, difficulty: 0, text: 'Un Anti-Rey 6×6.' },
      ],
    },
  ]),
  variantCourse('antiknight', 'Anti-Caballo', 'El salto en L no repite.', [
    {
      id: 'v-knight', title: 'Anti-Caballo', min: 5, steps: [
        { t: 'read', ex: ['variantBoard', 'antiknight'], title: 'El salto del caballo', anno: () => ({ rings: [{ cells: [40], tone: 'focus' }], tints: [{ cells: [21, 23, 29, 33, 47, 51, 57, 59], tone: 'bad' }] }), text: `Dos casillas separadas por un salto de caballo de ajedrez (2 en una dirección y 1 en la otra) no pueden tener el mismo dígito. Una casilla central tiene <b>8 saltos</b> (en rojo), casi todos en <b>otras cajas</b>: es una restricción muy potente.<br><br>Durante el juego, al seleccionar una casilla verás puntos en sus saltos.` },
        { t: 'read', title: 'Patrones', text: `<ul><li>Un dígito colocado elimina hasta 8 casillas extra: <b>escanea con rayos y saltos</b>.</li><li>En una caja, dos casillas en esquinas opuestas de un rectángulo 2×3 se "atacan": úsalo para separar candidatos.</li><li>El anti-caballo rompe los patrones repetitivos, así que las cajas vecinas quedan muy acopladas.</li></ul>` },
        { t: 'digit', ex: 'knightNS', title: 'Usa al caballo', anno: (ex) => ({ rings: [{ cells: [ex.cell], tone: 'focus' }] }), hint: (ex) => ({ rings: [{ cells: [ex.cell], tone: 'focus' }, { cells: ex.attackers, tone: 'bad' }] }), prompt: (ex) => `¿Qué número va en ${C(ex.cell)}?`, answer: (ex) => ex.d, ok: (ex) => `¡Exacto! Los saltos desde ${ex.attackers.map(C).join(', ')} eliminan lo que las reglas clásicas no podían.` },
        { t: 'practice', title: 'Práctica', variant: 'antiknight', size: 6, difficulty: 0, text: 'Un Anti-Caballo 6×6.' },
      ],
    },
  ]),
  variantCourse('killer', 'Killer', 'Combinaciones, la regla del 45 y estrategia de jaulas.', [
    {
      id: 'v-k1', title: 'Jaulas y combinaciones', min: 7, steps: [
        { t: 'read', ex: ['variantBoard', 'killer'], title: 'Las jaulas', text: `Cada <b>jaula</b> punteada tiene una suma en su esquina: los dígitos de dentro deben sumar ese número y <b>no pueden repetirse</b> dentro de la jaula.<br><br>Muchas veces no hay ninguna pista: todo se deduce de las sumas.` },
        { t: 'read', title: 'Combinaciones únicas', text: `Algunas sumas solo admiten una combinación. Apréndete estas de memoria:<div class="combo-table"><div><b>2 casillas</b><span>3 = 1+2</span><span>4 = 1+3</span><span>16 = 7+9</span><span>17 = 8+9</span></div><div><b>3 casillas</b><span>6 = 1+2+3</span><span>7 = 1+2+4</span><span>23 = 6+8+9</span><span>24 = 7+8+9</span></div><div><b>4 casillas</b><span>10 = 1+2+3+4</span><span>11 = 1+2+3+5</span><span>29 = 5+7+8+9</span><span>30 = 6+7+8+9</span></div></div>Truco: las sumas <b>extremas</b> (muy bajas o muy altas) son las más restringidas.` },
        { t: 'quiz', ex: 'killerCage', title: 'Encuentra la combinación', anno: (ex) => ({ tints: [{ cells: ex.cage.cells, tone: 'focus' }] }), q: (ex) => `La jaula resaltada tiene ${ex.cage.cells.length} casillas y suma ${ex.cage.sum}. ¿Qué dígitos contiene?`, explain: (ex) => `${ex.correct.join(' + ')} = ${ex.cage.sum} es la única combinación de ${ex.cage.cells.length} dígitos distintos que da esa suma.` },
        { t: 'quiz', ex: 'killerCage', title: 'Otra jaula', anno: (ex) => ({ tints: [{ cells: ex.cage.cells, tone: 'focus' }] }), q: (ex) => `Jaula de ${ex.cage.cells.length} casillas con suma ${ex.cage.sum}. ¿Cuál es su combinación?`, explain: (ex) => `Solo ${ex.correct.join(' + ')} suma ${ex.cage.sum} sin repetir dígitos.` },
      ],
    },
    {
      id: 'v-k2', title: 'La regla del 45', min: 7, steps: [
        { t: 'read', title: 'El número mágico', text: `Del 1 al 9 suman <b>45</b>. Por tanto, cualquier fila, columna o caja suma 45.<br><br>Si las jaulas que caben enteras en una caja suman, por ejemplo, 38, y solo queda <b>una casilla</b> de la caja fuera de ellas, esa casilla vale <b>45 − 38 = 7</b>. Esto se llama una casilla <b>interior</b> (<i>innie</i>). Si la casilla sobra hacia fuera, es una <b>exterior</b> (<i>outie</i>).` },
        { t: 'digit', ex: 'killerInnie', title: 'Calcula la casilla', anno: (ex) => ({ tints: [{ cells: ex.unitCells, tone: 'info' }, { cells: ex.inside.flatMap((c) => c.cells), tone: 'good' }], rings: [{ cells: [ex.cell], tone: 'focus' }] }), prompt: (ex) => `En ${ex.unitLabel}, las jaulas en verde caben enteras y suman ${ex.insideSum}. ¿Cuánto vale ${C(ex.cell)}?`, answer: (ex) => ex.d, ok: (ex) => `45 − ${ex.insideSum} = ${ex.d}. ¡Sin adivinar nada!` },
        { t: 'digit', ex: 'killerInnie', title: 'Otra vez', anno: (ex) => ({ tints: [{ cells: ex.unitCells, tone: 'info' }, { cells: ex.inside.flatMap((c) => c.cells), tone: 'good' }], rings: [{ cells: [ex.cell], tone: 'focus' }] }), prompt: (ex) => `Las jaulas verdes de ${ex.unitLabel} suman ${ex.insideSum}. ¿Qué dígito va en ${C(ex.cell)}?`, answer: (ex) => ex.d, ok: (ex) => `Correcto: 45 − ${ex.insideSum} = ${ex.d}.` },
        { t: 'read', title: 'Estrategia de Killer', text: `<ol><li>Marca las jaulas con <b>combinación única</b>.</li><li>Aplica la <b>regla del 45</b> a cada fila, columna y caja, y también a <b>grupos de varias</b> (dos filas suman 90).</li><li>Una jaula de 2 casillas dentro de una caja funciona como un <b>par</b>: si suma 3, el 1 y el 2 desaparecen del resto de la caja.</li><li>Después, aplica todas las técnicas clásicas.</li></ol>` },
        { t: 'practice', title: 'Práctica', variant: 'killer', size: 6, difficulty: 0, text: 'Un Killer 6×6 (allí cada grupo suma 21).' },
      ],
    },
  ]),
  variantCourse('thermo', 'Termo', 'Termómetros que crecen desde el bulbo.', [
    {
      id: 'v-thermo', title: 'Termómetros', min: 6, steps: [
        { t: 'read', ex: ['variantBoard', 'thermo'], title: 'Siempre hacia arriba', text: `Cada termómetro tiene un <b>bulbo</b> (el círculo) y un tubo. Los dígitos <b>aumentan estrictamente</b> desde el bulbo hasta la punta. Los dígitos no tienen por qué ser consecutivos: 2-5-6-9 es válido.` },
        { t: 'read', title: 'Calcula los rangos', text: `En un termómetro de <b>L casillas</b>, la casilla en la posición <b>k</b> (empezando en 1 en el bulbo) cumple:<ul><li>como <b>mínimo</b> vale <b>k</b> (necesita k−1 números menores detrás),</li><li>como <b>máximo</b> vale <b>9 − (L − k)</b> (necesita L−k números mayores delante).</li></ul>En un termómetro de 9 casillas no hay libertad: es 1-2-3-…-9.` },
        { t: 'quiz', ex: 'thermoQ', title: 'Tu turno', anno: (ex) => ({ rings: [{ cells: [ex.cell], tone: 'focus' }], tints: [{ cells: ex.thermo, tone: 'info' }] }), q: (ex) => `El termómetro resaltado tiene ${ex.thermo.length} casillas. La marcada es la ${ex.k + 1}.ª desde el bulbo. ¿Qué rango de valores puede tomar?`, explain: (ex) => `Tiene ${ex.k} casilla(s) menores detrás (mínimo ${ex.lo}) y ${ex.thermo.length - 1 - ex.k} mayores delante (máximo ${ex.hi}).` },
        { t: 'practice', title: 'Práctica', variant: 'thermo', size: 6, difficulty: 0, text: 'Un Termo 6×6.' },
      ],
    },
  ]),
  variantCourse('arrow', 'Flecha', 'Círculos que suman su camino.', [
    {
      id: 'v-arrow', title: 'Flechas', min: 6, steps: [
        { t: 'read', ex: ['variantBoard', 'arrow'], title: 'Círculo = suma', text: `El dígito del <b>círculo</b> es igual a la <b>suma</b> de los dígitos que recorre su flecha.<br><br>Los dígitos de la flecha <b>pueden repetirse</b>, salvo que compartan fila, columna o caja.` },
        { t: 'read', title: 'Acota el círculo', text: `<ul><li>Una flecha de 2 casillas suma al menos 1+2 = 3 si las dos se ven, o 1+1 = 2 si no se ven.</li><li>Una flecha de 3 casillas en línea suma al menos 1+2+3 = <b>6</b>.</li><li>El círculo no puede pasar de 9, así que las flechas largas fuerzan dígitos pequeños en su camino.</li><li>Un círculo con ${D(9)} y flecha de 2 tiene pocas parejas: 1+8, 2+7, 3+6, 4+5.</li></ul>` },
        { t: 'quiz', ex: 'arrowQ', title: 'Valor mínimo', anno: (ex) => ({ rings: [{ cells: [ex.cell], tone: 'focus' }], tints: [{ cells: ex.arrow.path, tone: 'info' }] }), q: (ex) => `La flecha resaltada tiene ${ex.arrow.path.length} casillas. ¿Cuál es el valor <b>mínimo</b> posible de su círculo?`, explain: (ex) => (ex.repeat ? `Algunas casillas de la flecha no se ven entre sí y pueden repetir el 1, así que la suma mínima es ${ex.min}.` : `Las casillas de la flecha se ven entre sí, así que deben ser distintas: la suma mínima es ${ex.min}.`) },
        { t: 'practice', title: 'Práctica', variant: 'arrow', size: 6, difficulty: 0, text: 'Un Flecha 6×6.' },
      ],
    },
  ]),
  variantCourse('kropki', 'Kropki', 'Puntos blancos, negros y la regla negativa.', [
    {
      id: 'v-kropki', title: 'Puntos Kropki', min: 7, steps: [
        { t: 'read', ex: ['variantBoard', 'kropki'], title: 'Dos tipos de punto', text: `• <b>Punto blanco</b>: los dígitos son <b>consecutivos</b> (3-4, 7-8…).<br>• <b>Punto negro</b>: uno es <b>el doble</b> del otro (1-2, 2-4, 3-6, 4-8).<br>• <b>Sin punto</b>: no se cumple <b>ninguna</b> de las dos.<br><br>El par 1-2 cumple ambas, así que puede llevar cualquiera de los dos puntos.` },
        { t: 'read', title: 'Datos para memorizar', text: `<ul><li>Solo <b>1, 2, 3, 4, 6 y 8</b> pueden estar en un punto negro. El 5, el 7 y el 9 <b>nunca</b>.</li><li>Una casilla con <b>dos puntos negros</b> suele ser el 2 o el 4 (cadenas 1-2-4 o 2-4-8).</li><li>Un ${D(1)} o un ${D(9)} con punto blanco solo tiene un compañero posible.</li><li>La regla negativa es tan útil como los puntos: un 4 sin puntos no puede tener al lado ni 2, 3, 5 ni 8.</li></ul>` },
        { t: 'quiz', ex: 'kropkiQ', title: 'Tu turno', anno: (ex) => ({ rings: [{ cells: [ex.other], tone: 'focus' }, { cells: [ex.known], tone: 'good' }] }), q: (ex) => `La casilla verde es un ${ex.d} y la une a la amarilla un punto <b>${ex.pair.t === 'w' ? 'blanco' : 'negro'}</b>. ¿Qué puede ir en la amarilla?`, explain: (ex) => (ex.pair.t === 'w' ? `Punto blanco: consecutivos de ${ex.d}.` : `Punto negro: el doble o la mitad de ${ex.d}.`) + ` Solo cabe ${ex.set.join(' o ')}.` },
        { t: 'quiz', ex: 'kropkiQ', title: 'Otra', anno: (ex) => ({ rings: [{ cells: [ex.other], tone: 'focus' }, { cells: [ex.known], tone: 'good' }] }), q: (ex) => `Verde = ${ex.d}, punto ${ex.pair.t === 'w' ? 'blanco' : 'negro'}. ¿Valores de la amarilla?`, explain: (ex) => `Respuesta: ${ex.set.join(' o ')}.` },
        { t: 'practice', title: 'Práctica', variant: 'kropki', size: 6, difficulty: 0, text: 'Un Kropki 6×6.' },
      ],
    },
  ]),
  variantCourse('sandwich', 'Sándwich', 'El relleno entre el 1 y el 9.', [
    {
      id: 'v-sand', title: 'Sándwich', min: 7, steps: [
        { t: 'read', ex: ['variantBoard', 'sandwich'], title: 'El pan y el relleno', text: `En cada fila y columna, el ${D(1)} y el ${D(9)} son el <b>pan</b>. El número de fuera indica la <b>suma del relleno</b>: los dígitos situados <b>entre</b> el 1 y el 9.<br><br>En 6×6 el pan es el 1 y el 6.` },
        { t: 'read', title: 'Pistas clave', text: `<ul><li><b>0</b>: el 1 y el 9 están <b>pegados</b>.</li><li><b>35</b> (2+3+…+8): el relleno es todo lo demás, así que el 1 y el 9 están en los <b>extremos</b>.</li><li>Sumas pequeñas (2, 3, 4, 5) obligan a un relleno de <b>una sola casilla</b> o muy pocas.</li><li>Relaciona la pista con la <b>distancia</b> entre el 1 y el 9: con 1 casilla en medio, la suma va de 2 a 8; con 2, de 5 a 15; con 3, de 9 a 21.</li></ul>` },
        { t: 'quiz', ex: 'sandwichQ', title: 'Rellena el sándwich', anno: (ex) => ({ tints: [{ cells: ex.line, tone: 'info' }, { cells: ex.between, tone: 'good' }], rings: [{ cells: ex.ends, tone: 'focus' }] }), q: (ex) => `En la ${ex.isRow ? 'fila' : 'columna'} ${ex.idx + 1}, la pista es ${ex.sum} y entre el 1 y el 9 hay ${ex.m} casillas. ¿Qué dígitos forman el relleno?`, explain: (ex) => `Con ${ex.m} dígitos distintos entre 2 y 8, la única forma de sumar ${ex.sum} es ${ex.options[ex.answerIdx]}.` },
        { t: 'practice', title: 'Práctica', variant: 'sandwich', size: 6, difficulty: 0, text: 'Un Sándwich 6×6.' },
      ],
    },
  ]),
  {
    id: 'fusion', name: 'Fusiones y Caos', icon: 'chaos', color: '#ff3df2', group: 'variantes', variant: 'chaos',
    desc: 'Cómo leer y atacar un puzzle que combina varias reglas.',
    lessons: [
      {
        id: 'v-fusion', title: 'Combinar reglas', min: 5, steps: [
          { t: 'read', ex: ['variantBoard', 'killerx'], title: 'Una lectura en capas', text: `Las fusiones (Killer X, Kropki Irregular, Termo-Flecha) y el modo Caos suman reglas. El método:<ol><li><b>Identifica</b> cada tipo de pista (los iconos de la cabecera te dicen cuáles hay).</li><li>Empieza por la regla <b>más restrictiva</b>: jaulas con combinación única, termómetros largos, sumas de sándwich extremas.</li><li>Aplica las reglas <b>estructurales</b> (diagonales, regiones, ajedrez) como en un clásico.</li><li>Cruza ambos mundos: una jaula sobre una diagonal tiene menos combinaciones.</li></ol>` },
          { t: 'quiz', title: 'Comprueba', q: 'En un Killer X, una jaula de 2 casillas que suma 17 está sobre la diagonal ↘. ¿Qué sabes?', options: ['Contiene el 8 y el 9, así que ninguna otra casilla de la diagonal ↘ puede ser 8 ni 9', 'Nada, la diagonal no influye', 'Que es un 17 repetido', 'Que la diagonal suma 17'], answer: 0, explain: 'La jaula actúa como un par desnudo {8,9} dentro de la diagonal. Así se combinan las reglas.' },
          { t: 'practice', title: 'El reto final', variant: 'chaos', size: 9, difficulty: 1, text: 'Un puzzle Caos. Lee la cabecera para ver qué reglas te tocan.' },
        ],
      },
    ],
  },
];

function variantCourse(variant, name, desc, lessons) {
  const colors = { diagonal: '#ff6b9a', hyper: '#22c3a6', evenodd: '#ffb02e', jigsaw: '#a77bff', consecutive: '#3ad1ff', greater: '#ff7a45', antiking: '#e0c341', antiknight: '#8fd14f', killer: '#ff4d5e', thermo: '#ff8fb1', arrow: '#4fd1c5', kropki: '#c9d1e8', sandwich: '#f5a524' };
  return { id: variant, name, icon: variant, color: colors[variant], group: 'variantes', variant, desc, lessons };
}
function diag(n, which) { const out = []; for (let k = 0; k < n; k++) out.push(which ? k * n + (n - 1 - k) : k * n + k); return out; }
function unitCellsOf(ex, k) { return ex.st.units[k].cells; }

export const ALL_LESSONS = COURSES.flatMap((c) => c.lessons.map((l) => ({ ...l, course: c })));
export const lessonById = (id) => ALL_LESSONS.find((l) => l.id === id);
export const courseById = (id) => COURSES.find((c) => c.id === id);
export function courseForVariant(v) {
  if (v === 'classic') return 'basics';
  if (['killerx', 'kropkijig', 'thermoarrow', 'chaos'].includes(v)) return 'fusion';
  return COURSES.some((c) => c.id === v) ? v : 'basics';
}
