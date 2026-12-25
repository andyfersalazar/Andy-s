/**
 * Lecciones interactivas. Cada jugada aceptada se comprueba con el motor en
 * scripts/verify-content.ts.
 *  i: explicación · m: jugar · s: recoger estrellas con una pieza · q: pregunta
 */
export type LessonStep =
  | { t: 'i'; fen: string; text: string; ar?: string; mk?: string }
  | { t: 'm'; fen: string; text: string; ok: string; yes: string; no: string; ar?: string; mk?: string; reply?: string; soft?: boolean }
  | { t: 's'; fen: string; text: string; stars: string; max: number }
  | { t: 'q'; fen: string; text: string; opts: string[]; a: number; yes: string; no: string; ar?: string; mk?: string };
export interface Lesson { id: string; title: string; idea: string; tags: string; steps: LessonStep[] }

export const LESSONS: Lesson[] = [
  {
    id: 'peon', title: 'El peón', idea: 'Avanza recto, captura en diagonal y puede convertirse en dama.', tags: 'reglas mover piezas principiante',
    steps: [
      { t: 'm', fen: '8/8/8/8/8/8/4P3/8 w - - 0 1', text: 'El peón avanza recto. En su primera jugada puede dar dos pasos: llévalo a e4.', ok: 'e2e4', yes: 'Eso es. A partir de ahora avanzará de una en una.', no: 'Puede dar un paso o dos. Esta vez da los dos, hasta e4.', mk: 'e4' },
      { t: 'q', fen: '8/8/8/4p3/4P3/8/8/8 w - - 0 1', text: '¿Puede avanzar el peón blanco?', opts: ['Sí, una casilla', 'No, está bloqueado'], a: 1, yes: 'Bien. El peón no captura de frente ni salta.', no: 'Mira la casilla de delante: está ocupada.' },
      { t: 'm', fen: '8/8/8/3p1p2/4P3/8/8/8 w - - 0 1', text: 'Para capturar va en diagonal, un solo paso. Toma uno de los dos peones.', ok: 'e4d5 e4f5', yes: 'Capturado. La pieza tomada sale del tablero.', no: 'Avanzar también vale, pero ahora toca capturar en diagonal.', soft: true },
      { t: 'm', fen: '8/4P3/8/8/8/8/8/8 w - - 0 1', text: 'Si llega al otro lado se convierte en otra pieza. Corona una dama.', ok: 'e7e8q', yes: 'Ese pequeño peón ahora es la pieza más fuerte.', no: 'Elige la dama: es la que más puede.' },
    ],
  },
  {
    id: 'torre', title: 'La torre', idea: 'Se mueve en línea recta, todo lo lejos que quiera.', tags: 'reglas mover piezas',
    steps: [
      { t: 'i', fen: '8/8/8/3R4/8/8/8/8 w - - 0 1', text: 'La torre recorre filas y columnas enteras, pero no salta sobre otras piezas.', ar: 'd5d8 d5d1 d5a5 d5h5' },
      { t: 's', fen: '8/8/8/8/8/8/8/R7 w - - 0 1', text: 'Recoge las estrellas en tres jugadas.', stars: 'a6 g6 g2', max: 3 },
      { t: 'm', fen: '8/8/8/8/1p3R1n/8/8/8 w - - 0 1', text: 'Captura la pieza más valiosa.', ok: 'f4h4', yes: 'Muy bien: un caballo vale más que un peón.', no: 'Alcanzas dos piezas. ¿Cuál vale más?' },
    ],
  },
  {
    id: 'alfil', title: 'El alfil', idea: 'Vive en las diagonales y nunca cambia de color.', tags: 'reglas mover piezas',
    steps: [
      { t: 'i', fen: '8/8/8/8/3B4/8/8/8 w - - 0 1', text: 'El alfil se mueve en diagonal. Si empieza en una casilla oscura, siempre irá por las oscuras.', ar: 'd4g7 d4a7 d4g1 d4a1' },
      { t: 's', fen: '8/8/8/8/8/8/8/2B5 w - - 0 1', text: 'Recoge las estrellas en tres jugadas.', stars: 'g5 e7 b4', max: 3 },
      { t: 'q', fen: '8/8/4p3/8/8/8/1B6/8 w - - 0 1', text: '¿Podrá este alfil capturar alguna vez el peón de e6?', opts: ['Sí, en dos jugadas', 'No, está en el otro color'], a: 1, yes: 'Eso es. Por eso conviene conservar los dos alfiles.', no: 'Fíjate en el color de las casillas: b2 es oscura y e6 es clara.', mk: 'e6' },
    ],
  },
  {
    id: 'dama', title: 'La dama y el rey', idea: 'La dama lo hace casi todo. El rey, paso a paso.', tags: 'reglas mover piezas reina',
    steps: [
      { t: 'i', fen: '8/8/8/8/3Q4/8/8/8 w - - 0 1', text: 'La dama une a la torre y al alfil: recta o diagonal, tan lejos como quiera.', ar: 'd4d8 d4h8 d4h4 d4g1 d4d1 d4a1 d4a4 d4a7' },
      { t: 's', fen: '8/8/8/8/8/8/8/3Q4 w - - 0 1', text: 'Recoge las estrellas en tres jugadas.', stars: 'd7 a4 e8', max: 3 },
      { t: 's', fen: '8/8/8/8/3K4/8/8/8 w - - 0 1', text: 'El rey da un solo paso, en cualquier dirección. Recoge las estrellas.', stars: 'e5 f6 f7', max: 3 },
      { t: 'q', fen: '8/8/8/3K4/8/4r3/8/8 w - - 0 1', text: '¿Puede el rey ir a e4?', opts: ['Sí, está libre', 'No, la torre lo captura'], a: 1, yes: 'Bien visto. El rey nunca puede entrar en una casilla atacada.', no: 'La torre controla toda la columna e.', mk: 'e4' },
    ],
  },
  {
    id: 'caballo', title: 'El caballo', idea: 'Salta en forma de L y es la única pieza que pasa por encima.', tags: 'reglas mover piezas salto',
    steps: [
      { t: 'i', fen: '8/8/8/8/3N4/8/8/8 w - - 0 1', text: 'Dos casillas en línea recta y una a un lado: una L. Siempre cambia de color al saltar.', mk: 'e6 f5 f3 e2 c2 b3 b5 c6' },
      { t: 's', fen: '8/8/8/8/8/8/8/6N1 w - - 0 1', text: 'Recoge las estrellas en tres saltos.', stars: 'f3 e5 g6', max: 3 },
      { t: 'm', fen: '8/8/8/2ppp3/2pNp3/2ppp3/8/8 w - - 0 1', text: 'Aunque esté rodeado, el caballo salta. Sácalo de aquí.', ok: 'd4e6 d4f5 d4f3 d4e2 d4c2 d4b3 d4b5 d4c6', yes: 'Ninguna otra pieza podría hacerlo.', no: 'Recuerda la L.' },
    ],
  },
  {
    id: 'jaque', title: 'Jaque y jaque mate', idea: 'El objetivo: atacar al rey sin que pueda escapar.', tags: 'reglas mate ahogado',
    steps: [
      { t: 'm', fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', text: 'Atacar al rey es dar jaque. Dale jaque con la torre.', ok: 'a1a8', yes: 'Jaque: el rey está obligado a reaccionar.', no: 'Busca la fila del rey, la octava.', soft: true },
      { t: 'm', fen: '4k3/8/8/8/4r3/3P4/5PPP/3QK3 w - - 0 1', text: 'Ahora te dan jaque a ti. Puedes mover el rey, tapar o capturar la pieza. ¿Qué es mejor aquí?', ok: 'd3e4', yes: 'Capturar la pieza que da jaque suele ser lo mejor, si se puede.', no: 'Sales del jaque, pero hay algo mejor: esa torre se puede tomar.', soft: true },
      { t: 'm', fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', text: 'Jaque mate: el rey está atacado y no tiene salida. Encuéntralo.', ok: 'a1a8', yes: '¡Mate! Sus propios peones le cierran el paso.', no: 'Lleva la torre a la fila del rey.' },
      { t: 'q', fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', text: 'Juegan negras. El rey no está en jaque, pero no puede moverse. ¿Qué ocurre?', opts: ['Ganan las blancas', 'Tablas por ahogado'], a: 1, yes: 'Correcto. Cuidado con esto cuando vayas ganando.', no: 'Sin jaque no hay mate. Es ahogado: tablas.' },
    ],
  },
  {
    id: 'especiales', title: 'Enroque, coronación y al paso', idea: 'Tres reglas especiales que se usan siempre.', tags: 'reglas enroque al paso coronar',
    steps: [
      { t: 'm', fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 1 5', text: 'El enroque protege al rey y saca la torre en una sola jugada. Mueve el rey dos casillas, hacia g1.', ok: 'e1g1', yes: 'Rey a salvo y torre en juego.', no: 'Mueve el rey de e1 a g1.', soft: true },
      { t: 'q', fen: 'r3k2r/pppq1ppp/2n5/2b5/8/2N5/PPP2PPP/R3K2R w KQkq - 0 1', text: '¿Pueden enrocar en corto las blancas? El alfil de c5 mira a g1 y f2.', opts: ['Sí', 'No, el rey acabaría en jaque'], a: 0, yes: 'Sí: el peón de f2 tapa al alfil y g1 está a salvo.', no: 'Sigue la diagonal: el peón de f2 la corta antes de g1.', ar: 'c5f2:amenaza' },
      { t: 'm', fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2', text: 'El peón negro acaba de avanzar dos casillas y ha quedado a tu lado. Puedes tomarlo al paso, como si solo hubiera avanzado una.', ok: 'e5d6', yes: 'Al paso. Solo se puede hacer justo en ese momento.', no: 'Captura en diagonal, a d6.', soft: true },
    ],
  },
  {
    id: 'valor', title: 'Cuánto vale cada pieza', idea: 'Peón 1, caballo y alfil 3, torre 5, dama 9.', tags: 'material puntos cambios',
    steps: [
      { t: 'i', fen: '8/8/8/8/PNBRQ3/8/8/8 w - - 0 1', text: 'Peón, 1. Caballo y alfil, 3. Torre, 5. Dama, 9. El rey no tiene precio.' },
      { t: 'm', fen: '4k3/8/3q1n2/8/4N3/8/8/4K3 w - - 0 1', text: 'Tu caballo puede capturar dos piezas. Elige bien.', ok: 'e4d6', yes: 'La dama vale tres caballos.', no: 'Compara los puntos: 9 contra 3.' },
      { t: 'q', fen: '4k3/8/8/8/8/8/8/4K3 w - - 0 1', text: '¿Qué cambio te conviene?', opts: ['Mi torre por su caballo', 'Mi alfil por su torre'], a: 1, yes: 'Entregas 3 y ganas 5.', no: 'Entregarías 5 para ganar 3.' },
      { t: 'm', fen: '6k1/5prp/8/8/8/8/1B3PPP/6K1 w - - 0 1', text: 'Tu alfil puede tomar la torre, aunque el rey lo recapture. ¿Merece la pena? Juega lo que creas.', ok: 'b2g7', yes: 'Sí: entregas 3 y ganas 5.', no: 'Haz la cuenta: tu alfil vale 3 y esa torre, 5.' },
    ],
  },
  {
    id: 'defender', title: 'Atacar y defender', idea: 'Antes de mover, pregúntate qué quiere tomar tu rival.', tags: 'amenaza proteger',
    steps: [
      { t: 'i', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', text: 'Tu caballo ataca el peón de e5 y el caballo negro lo defiende. Una pieza defendida es más difícil de ganar.', ar: 'f3e5 c6e5:amenaza' },
      { t: 'm', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2', text: 'Juegas con negras. Atacan tu peón de e5. Defiéndelo desarrollando una pieza.', ok: 'b8c6', yes: 'Defiendes y desarrollas a la vez.', no: 'Busca una pieza que salga de su casilla y mire a e5.', mk: 'e5', soft: true },
      { t: 'm', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', text: 'Ahora atacas tú. El peón de f7 solo lo defiende el rey, y dos piezas tuyas apuntan a él. Aprovéchalo.', ok: 'h5f7', yes: '¡Mate! Contar atacantes y defensores decide partidas.', no: 'Mira la casilla f7: dama y alfil la atacan.', ar: 'h5f7 c4f7' },
      { t: 'q', fen: '4k3/pp6/8/8/3p4/2N5/PP3PPP/4K3 w - - 0 1', text: 'Un peón ataca tu caballo, que ya está defendido. ¿Basta con eso?', opts: ['Sí, está defendido', 'No, hay que moverlo'], a: 1, yes: 'Eso es: perderías 3 puntos y solo recuperarías 1.', no: 'Haz la cuenta: él entrega un peón y tú, un caballo.', ar: 'd4c3:amenaza' },
    ],
  },
  {
    id: 'cambios', title: 'Contar los cambios', idea: 'Cuenta atacantes y defensores antes de capturar.', tags: 'material intercambio contar',
    steps: [
      { t: 'i', fen: '3r2k1/3r1ppp/8/3p4/8/8/3R1PPP/3R2K1 w - - 0 1', text: 'Dos torres atacan d5 y dos torres lo defienden. Si tomas, al final pierdes: hace falta un atacante más que defensores.', ar: 'd2d5 d7d5:amenaza' },
      { t: 'q', fen: '3r2k1/5ppp/8/3p4/8/2N5/3R1PPP/3R2K1 w - - 0 1', text: 'Tres piezas tuyas atacan d5 y una torre lo defiende. ¿Puedes ganar el peón?', opts: ['Sí', 'No'], a: 0, yes: 'Sí: tres atacantes contra un defensor.', no: 'Cuenta otra vez: caballo y dos torres contra una torre.' },
      { t: 'm', fen: '3r2k1/5ppp/8/3p4/8/2N5/3R1PPP/3R2K1 w - - 0 1', text: 'Gánalo. Empieza por la pieza que menos vale.', ok: 'c3d5', yes: 'Primero la pieza menor: así, si hay cambios, arriesgas menos.', no: 'Mejor empieza con el caballo: vale menos que la torre.', soft: true },
    ],
  },
  {
    id: 'apertura', title: 'Empezar bien la partida', idea: 'Centro, piezas fuera y rey a salvo.', tags: 'principios desarrollo centro enroque',
    steps: [
      { t: 'm', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', text: 'Primero, el centro. Avanza un peón central dos casillas.', ok: 'e2e4 d2d4', yes: 'Controlas el centro y abres paso a tus piezas.', no: 'Los peones centrales son los de d y e.', mk: 'd4 e4', soft: true },
      { t: 'm', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', text: 'Segundo, los caballos. Saca uno que además ataque algo.', ok: 'g1f3', yes: 'Desarrollas y atacas el peón de e5.', no: 'El caballo de g1 puede ir a f3.', soft: true },
      { t: 'm', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', text: 'Tercero, un alfil activo.', ok: 'f1c4 f1b5', yes: 'El alfil sale con idea y ya casi puedes enrocar.', no: 'Mueve el alfil de f1 a c4 o b5.', soft: true },
      { t: 'm', fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', text: 'Y cuarto, el rey a salvo.', ok: 'e1g1', yes: 'Centro, piezas y enroque. Con esto ya empiezas mejor que muchos.', no: 'Enroca: rey de e1 a g1.', soft: true },
    ],
  },
  {
    id: 'pasillo', title: 'El mate del pasillo', idea: 'Un rey encerrado por sus propios peones.', tags: 'mate ultima fila',
    steps: [
      { t: 'i', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', text: 'El rey negro no tiene ventana: sus peones le cierran el paso. Un jaque en la octava fila es mate.', mk: 'f7 g7 h7', ar: 'd1d8' },
      { t: 'm', fen: '2r3k1/5ppp/8/8/8/8/2R2PPP/2R3K1 w - - 0 1', text: 'La torre negra defiende la fila. ¿Puedes romper la defensa?', ok: 'c2c8', yes: 'Cambias y la otra torre remata.', no: 'Tienes dos torres en la columna c y él solo una.', reply: '' },
      { t: 'm', fen: 'r5k1/5ppp/8/8/8/8/3r1PPP/R5K1 b - - 0 1', text: 'Con negras: aprovecha la fila débil.', ok: 'a8a1', yes: 'La primera fila estaba sin defensa suficiente.', no: 'Puedes capturar en la primera fila con jaque.' },
      { t: 'm', fen: '6k1/5ppp/8/8/1r6/8/5PPP/3R2K1 b - - 0 1', text: 'Juegas con negras y te amenazan mate en d8. Abre una ventana para tu rey.', ok: 'h7h6 h7h5 g7g6 g7g5 b4b8 g8f8 f7f6 f7f5', yes: 'Amenaza resuelta. Una ventana a tiempo evita muchos disgustos.', no: 'Mueve un peón delante del rey o vigila la octava fila.' },
    ],
  },
  {
    id: 'pastor', title: 'Frenar el mate del pastor', idea: 'Dama y alfil contra f7: fácil de parar si lo ves.', tags: 'mate f7 defensa principiante',
    steps: [
      { t: 'i', fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', text: 'La dama y el alfil apuntan a f7. Si no haces nada, la próxima es mate.', ar: 'h5f7:amenaza c4f7:amenaza' },
      { t: 'm', fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', text: 'Echa a la dama con un peón.', ok: 'g7g6', yes: 'La dama tiene que irse y tú ganas tiempo.', no: 'Hay otras defensas, pero g6 ataca a la dama y protege f7.', soft: true },
      { t: 'm', fen: 'r1bqkbnr/pppp1p1p/2n3p1/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR b KQkq - 1 4', text: 'Vuelve a amenazar f7. Defiende desarrollando una pieza.', ok: 'g8f6 d8f6', yes: 'El caballo tapa la columna. Su ataque ya terminó.', no: 'Pon algo entre la dama y f7. El caballo es lo más natural.', soft: true },
    ],
  },
  {
    id: 'horquilla', title: 'La horquilla', idea: 'Una pieza ataca a dos y solo se salva una.', tags: 'tactica doble caballo',
    steps: [
      { t: 'i', fen: 'r3k3/2N5/8/8/8/8/8/4K3 b q - 0 1', text: 'El caballo da jaque y ataca la torre a la vez. El rey se aparta y la torre cae.', ar: 'c7e8 c7a8' },
      { t: 'm', fen: 'r3k2r/ppp2ppp/8/3N4/8/8/PPP2PPP/R3K2R w KQkq - 0 1', text: 'Encuentra el salto que ataca al rey y a una torre.', ok: 'd5c7', yes: 'Horquilla: jaque y torre.', no: 'Busca una casilla que mire a e8 y a a8.', soft: true },
      { t: 'm', fen: '6k1/5pp1/7p/2r1n3/8/7P/3P1PP1/R5K1 w - - 0 1', text: 'Los peones también hacen horquillas. Encuéntrala.', ok: 'd2d4', yes: 'El peón ataca torre y caballo. No pueden salvarse los dos.', no: 'Mira las dos piezas negras: están en la misma fila.' },
      { t: 'm', fen: '6k1/8/8/8/8/2r3b1/8/4Q1K1 w - - 0 1', text: 'Tu dama está atacada, pero ella también ataca dos piezas. ¿Cuál puedes tomar sin perderla?', ok: 'e1c3', yes: 'La torre no tenía defensa. El alfil, sí.', no: 'Comprueba qué pieza está defendida antes de tomar.' },
    ],
  },
  {
    id: 'clavada', title: 'La clavada', idea: 'Una pieza que no puede moverse porque detrás hay algo más valioso.', tags: 'tactica alfil torre',
    steps: [
      { t: 'i', fen: '4k3/8/2n5/1B6/8/8/8/4K3 b - - 0 1', text: 'El caballo está clavado: si se mueve, el rey queda en jaque. No puede hacer nada.', ar: 'b5e8' },
      { t: 'm', fen: '4k3/pp3ppp/8/4q3/8/8/PP3PPP/R2R2K1 w - - 0 1', text: 'La dama está delante de su rey. Clávala.', ok: 'd1e1', yes: 'No puede escapar de la columna: cae la dama.', no: 'Pon la torre en la misma columna que el rey y la dama.' },
      { t: 'm', fen: 'r2qk2r/ppp2ppp/2np1n2/4p1B1/2B1P1b1/2NP1N2/PPP2PPP/R2QK2R w KQkq - 0 7', text: 'El caballo de f6 está clavado. Ataca la pieza clavada con otra pieza.', ok: 'c3d5', yes: 'Atacar lo que no puede moverse es la forma de aprovechar una clavada.', no: 'Lleva un caballo a la casilla que ataca f6.', soft: true },
    ],
  },
  {
    id: 'descubierta', title: 'Ataque a la descubierta', idea: 'Una pieza se aparta y otra, detrás, ataca.', tags: 'tactica doble',
    steps: [
      { t: 'i', fen: '4k3/8/8/8/4N3/8/8/4R1K1 w - - 0 1', text: 'Si el caballo se mueve, la torre da jaque. El caballo puede ir donde quiera: tiene una jugada gratis.', ar: 'e1e8' },
      { t: 'm', fen: '4k3/1q6/8/8/4N3/8/8/4R1K1 w - - 0 1', text: 'Aprovecha la jugada gratis para ganar la dama.', ok: 'e4d6', yes: 'Jaque doble: caballo y torre a la vez. El rey debe moverse y la dama cae.', no: 'Busca una casilla que ataque la dama y también dé jaque: así ella no podrá taparlo.' },
      { t: 'm', fen: '3q2k1/5ppp/8/8/8/3B4/5PPP/3R2K1 w - - 0 1', text: 'Tu torre mira a la dama a través del alfil. Aparta el alfil de forma que el rival no tenga tiempo de salvarla.', ok: 'd3h7', yes: 'El jaque obliga al rey a responder y la dama se pierde.', no: 'Si solo apartas el alfil, la dama toma tu torre. Busca un jaque.' },
    ],
  },
  {
    id: 'oposicion', title: 'La oposición', idea: 'Reyes frente a frente: quien no tiene que mover, manda.', tags: 'final peones rey',
    steps: [
      { t: 'i', fen: '4k3/8/4K3/4P3/8/8/8/8 b - - 0 1', text: 'Los reyes están frente a frente y mueven negras: tienen que ceder el paso. Eso es tener la oposición.', mk: 'd7 f7' },
      { t: 'm', fen: '8/8/4k3/8/3K4/4P3/8/8 w - - 0 1', text: 'Gana la oposición: ponte frente al rey negro con una casilla en medio.', ok: 'd4e4', yes: 'Ahora mueve él y tendrá que apartarse.', no: 'Tu rey debe quedar en la misma columna que el suyo.' },
      { t: 'm', fen: '3k4/8/3K4/3P4/8/8/8/8 b - - 0 1', text: 'Defiendes con negras. Un consejo: si dudas, vuelve recto. ¿Dónde aguantas más?', ok: 'd8c8 d8e8', yes: 'No había defensa perfecta: con el rey blanco en sexta, el peón corona. Por eso importa llegar antes.', no: 'Solo tienes dos casillas.' },
      { t: 'm', fen: '8/8/3k4/8/3K4/8/3P4/8 w - - 0 1', text: 'Los reyes están enfrentados y te toca mover. Usa una jugada de espera para que se aparte él.', ok: 'd2d3', yes: 'Por eso el rey va por delante del peón: guardas jugadas de espera.', no: 'Si mueves el rey pierdes la oposición. ¿Qué más puedes mover?', soft: true },
    ],
  },
  {
    id: 'cuadrado', title: 'La regla del cuadrado', idea: 'Saber de un vistazo si el rey alcanza al peón.', tags: 'final peon pasado',
    steps: [
      { t: 'i', fen: '8/8/8/P3k3/8/8/8/6K1 w - - 0 1', text: 'Dibuja un cuadrado desde el peón hasta la octava fila. Si el rey entra en él, llega a tiempo.', mk: 'a5 a8 d8 d5' },
      { t: 'q', fen: '8/8/8/P3k3/8/8/8/6K1 w - - 0 1', text: 'Juegan blancas y avanzan el peón. ¿Llega el rey negro?', opts: ['Sí, por poco', 'No, corona'], a: 1, yes: 'El rey está fuera del cuadrado: el peón corona.', no: 'Tras a6 el cuadrado se encoge y el rey sigue fuera.' },
      { t: 'm', fen: '8/8/8/P3k3/8/8/8/6K1 w - - 0 1', text: 'Entonces, ¿qué juegas?', ok: 'a5a6', yes: 'Sin mirar atrás: nadie lo alcanza.', no: 'Cada tiempo cuenta. Avanza el peón.' },
      { t: 'm', fen: '8/8/8/8/P4k2/8/8/6K1 b - - 0 1', text: 'Ahora defiendes tú, con negras. Entra en el cuadrado.', ok: 'f4e5 f4e4', yes: 'El rey se acerca y se mete en el cuadrado a tiempo.', no: 'Acércate hacia el peón: el cuadrado va de a4 a e8.', mk: 'a4 a8 e8 e4' },
    ],
  },
  {
    id: 'columnas', title: 'Columnas abiertas', idea: 'Las torres quieren calles sin peones.', tags: 'estrategia torre plan',
    steps: [
      { t: 'i', fen: 'r4rk1/pp3ppp/2p5/8/8/2P5/PP3PPP/R4RK1 w - - 0 1', text: 'Las columnas d y e no tienen peones: son columnas abiertas. Quien llegue primero las domina.', mk: 'd1 d2 d3 d4 d5 d6 d7 d8 e1 e2 e3 e4 e5 e6 e7 e8' },
      { t: 'm', fen: 'r4rk1/pp3ppp/2p5/8/8/2P5/PP3PPP/R4RK1 w - - 0 1', text: 'Ocupa una columna abierta con una torre.', ok: 'f1e1 f1d1 a1d1 a1e1', yes: 'Desde ahí la torre puede entrar en el campo rival.', no: 'Lleva una torre a la columna d o e.', soft: true },
      { t: 'm', fen: 'r5k1/pp3ppp/2p5/8/8/2P5/PP3PPP/3R2K1 w - - 0 1', text: 'La séptima fila es el mejor destino: ataca los peones desde atrás. Entra.', ok: 'd1d7', yes: 'Una torre en séptima vale mucho más que en casa.', no: 'Baja hasta donde están sus peones.', soft: true },
    ],
  },
  {
    id: 'puesto', title: 'Un puesto para el caballo', idea: 'Una casilla avanzada donde ningún peón lo echa.', tags: 'estrategia casilla fuerte plan',
    steps: [
      { t: 'i', fen: 'r2q1rk1/pp3pp1/2p2n1p/4p3/2P1P3/2N5/PP3PPP/R2Q1RK1 w - - 0 1', text: 'Un puesto es una casilla que tus peones defienden y que los peones rivales ya no pueden atacar.', mk: 'd5' },
      { t: 'q', fen: 'r2q1rk1/pp3pp1/3p3p/4p3/2P1P3/2N5/PP3PPP/R2Q1RK1 w - - 0 1', text: '¿Cuál es el mejor puesto para el caballo blanco?', opts: ['b5', 'd5', 'e2'], a: 1, yes: 'Ningún peón negro puede echarlo de d5.', no: 'Busca una casilla central, defendida y sin peones que la ataquen.' },
      { t: 'm', fen: 'r2q1rk1/pp3pp1/3p3p/4p3/2P1P3/2N5/PP3PPP/R2Q1RK1 w - - 0 1', text: 'Instálalo.', ok: 'c3d5', yes: 'Desde d5 domina todo el tablero.', no: 'Salta a d5.', soft: true },
    ],
  },
  {
    id: 'debiles', title: 'Peones débiles', idea: 'Un peón que ningún otro peón puede defender es un objetivo.', tags: 'estrategia aislado doblado plan',
    steps: [
      { t: 'i', fen: '3r2k1/pp3ppp/4p3/8/3P4/8/PP3PPP/3R2K1 w - - 0 1', text: 'El peón de d4 está aislado: no tiene compañeros a los lados. Solo las piezas pueden defenderlo.', mk: 'd4' },
      { t: 'q', fen: '3r2k1/pp3ppp/4p3/8/3P4/8/PP3PPP/3R2K1 b - - 0 1', text: 'Con negras, ¿cuál es el plan natural?', opts: ['Atacar d4 con más piezas', 'Avanzar los peones de banda'], a: 0, yes: 'Primero se frena, después se ataca y al final se gana.', no: 'El objetivo está en el centro: el peón que no tiene ayuda.' },
      { t: 'm', fen: '3r2k1/pp3ppp/2n1p3/8/3P4/6N1/PP3PPP/3R2K1 b - - 0 1', text: 'Caballo y torre lo atacan, y solo una torre lo defiende. Gánalo.', ok: 'd8d4 c6d4', yes: 'Un peón aislado, atacado dos veces y defendido una: cae.', no: 'Cuenta atacantes y defensores de d4.' },
    ],
  },
  {
    id: 'candidatas', title: 'Pensar jugadas candidatas', idea: 'Elige dos o tres opciones antes de calcular.', tags: 'calculo metodo avanzado',
    steps: [
      { t: 'i', fen: 'r1b2rk1/ppq2ppp/2p5/4n3/8/2N5/PPP1QPPP/R4RK1 w - - 0 1', text: 'Primero mira jaques, capturas y amenazas. Anota dos o tres candidatas y solo entonces calcula cada una hasta el final.' },
      { t: 'm', fen: '6k1/pp3ppp/8/8/3q4/8/PP3PPP/3QR1K1 w - - 0 1', text: 'Candidatas: tomar la dama o dar jaque en e8. ¿Cuál es mejor?', ok: 'e1e8', yes: '¡Mate! La captura era buena, pero había algo mejor.', no: 'Ganas mucho, sí. Pero antes de capturar mira siempre los jaques.' },
      { t: 'm', fen: '3r2k1/5ppp/8/q7/8/8/4QPPP/3RR1K1 w - - 0 1', text: 'Otra vez: jaques primero, aunque parezcan imposibles. ¿Funciona alguno?', ok: 'e2e8 d1d8', yes: 'La torre negra tiene que tomar y el rey se queda sin defensa en la octava fila.', no: 'Mira la octava fila: ¿cuántas piezas la defienden de verdad?' },
    ],
  },
];
export const lessonById = (id: string): Lesson | undefined => LESSONS.find(l => l.id === id);
