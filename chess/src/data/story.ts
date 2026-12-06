import type { Chapter } from './types'

const IMMORTAL = '1.e4 e5 2.f4 exf4 3.Bc4 Qh4+ 4.Kf1 b5 5.Bxb5 Nf6 6.Nf3 Qh6 7.d3 Nh5 8.Nh4 Qg5 9.Nf5 c6 10.g4 Nf6 11.Rg1 cxb5 12.h4 Qg6 13.h5 Qg5 14.Qf3 Ng8 15.Bxf4 Qf6 16.Nc3 Bc5 17.Nd5 Qxb2 18.Bd6 Bxg1 19.e5 Qxa1+ 20.Ke2 Na6 21.Nxg7+ Kd8 22.Qf6+ Nxf6 23.Be7#'
const OPERA = '1.e4 e5 2.Nf3 d6 3.d4 Bg4 4.dxe5 Bxf3 5.Qxf3 dxe5 6.Bc4 Nf6 7.Qb3 Qe7 8.Nc3 c6 9.Bg5 b5 10.Nxb5 cxb5 11.Bxb5+ Nbd7 12.O-O-O Rd8 13.Rxd7 Rxd7 14.Rd1 Qe6 15.Bxd7+ Nxd7 16.Qb8+ Nxb8 17.Rd8#'
const LEGALL = '1.e4 e5 2.Nf3 d6 3.Bc4 Bg4 4.Nc3 g6 5.Nxe5 Bxd1 6.Bxf7+ Ke7 7.Nd5#'
const CENTURY = '1.Nf3 Nf6 2.c4 g6 3.Nc3 Bg7 4.d4 O-O 5.Bf4 d5 6.Qb3 dxc4 7.Qxc4 c6 8.e4 Nbd7 9.Rd1 Nb6 10.Qc5 Bg4 11.Bg5 Na4 12.Qa3 Nxc3 13.bxc3 Nxe4 14.Bxe7 Qb6 15.Bc4 Nxc3 16.Bc5 Rfe8+ 17.Kf1 Be6 18.Bxb6 Bxc4+ 19.Kg1 Ne2+ 20.Kf1 Nxd4+ 21.Kg1 Ne2+ 22.Kf1 Nc3+ 23.Kg1 axb6'
const DEEPBLUE = '1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nd7 5.Ng5 Ngf6 6.Bd3 e6 7.N1f3 h6 8.Nxe6 Qe7 9.O-O fxe6 10.Bg6+ Kd8 11.Bf4'

export const CHAPTERS: Chapter[] = [
  {
    id: 'h1', era: 'Capítulo I', year: 's. VI', place: 'India gupta', title: 'El tablero del rey', scene: 'india', interlude: 'grains',
    pages: [
      { heading: 'Un ejército en miniatura', text: 'En el norte de la India nace el chaturanga: «los cuatro miembros» del ejército. Infantería, caballería, elefantes y carros de guerra se enfrentan sobre un tablero de 64 casillas.' },
      { heading: 'La leyenda de Sissa', text: 'Cuenta la leyenda que el sabio Sissa presentó el juego a su rey. Encantado, el monarca le ofreció lo que quisiera. Sissa pidió trigo: un grano en la primera casilla, dos en la segunda, cuatro en la tercera… duplicando hasta la última.' },
      { heading: 'Una petición imposible', text: 'El rey se rió de una recompensa tan modesta. Sus matemáticos dejaron de reír al hacer la cuenta. Compruébalo tú mismo.' },
    ],
    relic: { name: 'Grano dorado', desc: '18 446 744 073 709 551 615 granos: más trigo del que la humanidad ha cosechado jamás.' },
    challenge: {
      id: 'h1c', title: 'La caballería', brief: 'Recoge el trigo con el caballo.',
      tip: 'El caballo del chaturanga ya saltaba en «L», igual que hoy. Es la pieza más antigua sin cambios.',
      goal: { type: 'stars', hero: { piece: 'N', sq: 'g1' }, stars: ['f3', 'e5', 'c6', 'b4', 'd3'] },
    },
  },
  {
    id: 'h2', era: 'Capítulo II', year: 's. VII', place: 'Persia sasánida', title: 'Shāh māt', scene: 'persia',
    pages: [
      { heading: 'El juego cruza las montañas', text: 'El chaturanga llega a Persia y se convierte en shatranj. Los persas añaden una costumbre: avisar al rival cuando su rey está atacado. «¡Shāh!», gritaban. De ahí viene nuestro «jaque».' },
      { heading: 'El rey está indefenso', text: 'Cuando el rey no tenía escapatoria, se decía «shāh māt»: el rey está desamparado, vencido. Siglos después lo seguimos diciendo: jaque mate.' },
    ],
    relic: { name: 'Sello del Shah', desc: 'De «shāh» vienen las palabras jaque, chess, échecs y scacchi.' },
    challenge: {
      id: 'h2c', title: 'Shāh māt', brief: 'Da jaque mate en una jugada.',
      tip: 'El rey negro está atrapado detrás de sus peones. Encuentra la columna abierta.',
      goal: { type: 'mate', fen: '7k/6pp/8/8/8/8/8/4R1K1 w - - 0 1', n: 1 },
    },
  },
  {
    id: 'h3', era: 'Capítulo III', year: '1283', place: 'Toledo, Castilla', title: 'El libro del rey sabio', scene: 'andalus',
    pages: [
      { heading: 'Ash-shiṭranj', text: 'Los árabes llevan el juego a la península ibérica. La palabra «ajedrez» viene del árabe ash-shiṭranj, y «alfil» de al-fil: el elefante.' },
      { heading: 'El Libro de los juegos', text: 'En 1283, Alfonso X el Sabio termina en Toledo su Libro de los juegos: ilustraciones a todo color y más de cien problemas de ajedrez. Es uno de los tesoros de la Biblioteca de El Escorial.' },
    ],
    relic: { name: 'Página iluminada', desc: 'Un folio del Libro de los juegos: cristianos, musulmanes y judíos jugando juntos.' },
    challenge: {
      id: 'h3c', title: 'Un problema del rey', brief: 'Mate en 1, al estilo árabe.',
      tip: 'Torre y caballo, la pareja favorita de los maestros árabes.',
      goal: { type: 'mate', fen: 'k7/p7/2N5/8/8/8/8/1R4K1 w - - 0 1', n: 1 },
    },
  },
  {
    id: 'h4', era: 'Capítulo IV', year: '1475', place: 'Valencia', title: 'La dama furiosa', scene: 'valencia',
    pages: [
      { heading: 'Un consejero lento', text: 'Durante siglos, la pieza junto al rey fue el alferza: un consejero que sólo avanzaba una casilla en diagonal. Las partidas podían durar días.' },
      { heading: 'Scachs d\'amor', text: 'En Valencia, hacia 1475, tres poetas escriben Scachs d\'amor: la primera partida conocida con la dama moderna. Ahora recorre el tablero entero. Lo llamaron «el ajedrez de la dama».' },
      { heading: 'Un juego nuevo', text: 'En 1497, Luis Ramírez de Lucena publica en Salamanca el libro de ajedrez impreso más antiguo que se conserva. El juego se vuelve rápido, agresivo y moderno.' },
    ],
    relic: { name: 'Verso de Scachs d\'amor', desc: 'Un poema cortés convertido en partida: Marte contra Venus sobre el tablero.' },
    challenge: {
      id: 'h4c', title: 'El nuevo poder', brief: 'Recoge las estrellas con la dama.',
      tip: 'Siente el poder que ganó la dama en 1475: ninguna pieza cubre tanto terreno.',
      goal: { type: 'stars', hero: { piece: 'Q', sq: 'd1' }, enemies: [{ piece: 'n', sq: 'e5' }, { piece: 'p', sq: 'b6' }], stars: ['h5', 'a8', 'g8', 'c2', 'f2'] },
    },
  },
  {
    id: 'h5', era: 'Capítulo V', year: '1750', place: 'Café de la Régence, París', title: 'El maestro del café', scene: 'paris',
    pages: [
      { heading: 'Humo, café y tableros', text: 'En el Café de la Régence se reúnen filósofos, nobles y jugadores. Diderot, Voltaire y, más tarde, un joven Napoleón pasaron por sus mesas.' },
      { heading: 'La trampa de Legall', text: 'El campeón del café es Kermeur de Legall. Su trampa más famosa: entregar la dama para dar mate con tres piezas menores. Juega como Legall y repite su golpe.' },
    ],
    relic: { name: 'Taza de la Régence', desc: 'El café fue la capital mundial del ajedrez durante casi dos siglos.' },
    challenge: {
      id: 'h5c', title: 'El mate de Legall', brief: 'Juega como Legall de Kermeur.',
      tip: 'Las negras acaban de clavar tu caballo… ¿y si no está clavado del todo?',
      goal: { type: 'replay', pgn: LEGALL, fromPly: 8, master: 'Legall' },
    },
  },
  {
    id: 'h6', era: 'Capítulo VI', year: '1749', place: 'Londres', title: 'El alma del ajedrez', scene: 'philidor',
    pages: [
      { heading: 'El alumno prodigio', text: 'François-André Danican Philidor, alumno de Legall, fue compositor de óperas y el mejor jugador de su siglo. Llegó a jugar varias partidas a la vez con los ojos vendados.' },
      { heading: '«Los peones son el alma»', text: 'En 1749 publica su Análisis del juego del ajedrez. Su gran idea: los peones no son carne de cañón; su estructura decide la partida.' },
    ],
    relic: { name: 'Partitura de Philidor', desc: 'Compositor y ajedrecista: dos genios en una misma persona.' },
    challenge: {
      id: 'h6c', title: 'El alma del juego', brief: 'Corona el peón ante una defensa perfecta.',
      tip: 'Tu rey delante del peón, en oposición frente al rey rival. Philidor estaría orgulloso.',
      goal: { type: 'promote', fen: '3k4/8/3K4/3P4/8/8/8/8 w - - 0 1' },
    },
  },
  {
    id: 'h7', era: 'Capítulo VII', year: '1851', place: 'Londres', title: 'La Inmortal', scene: 'london',
    pages: [
      { heading: 'El primer gran torneo', text: 'En 1851 Londres celebra la Gran Exposición y, con ella, el primer torneo internacional de ajedrez. Lo gana el alemán Adolf Anderssen.' },
      { heading: 'Sacrificarlo todo', text: 'En una partida amistosa contra Kieseritzky, Anderssen entrega un alfil, las dos torres y la dama… y da mate con sus tres piezas menores. La llamaron «la Inmortal».' },
    ],
    relic: { name: 'Torre sacrificada', desc: 'Anderssen dio mate con sólo tres piezas menores frente a un ejército casi completo.' },
    challenge: {
      id: 'h7c', title: 'La Inmortal', brief: 'Juega como Anderssen: entrégalo todo.',
      tip: 'El material no importa: importa el tiempo y la iniciativa. Mira las casillas cercanas al rey negro.',
      goal: { type: 'replay', pgn: IMMORTAL, fromPly: 32, master: 'Anderssen' },
    },
  },
  {
    id: 'h8', era: 'Capítulo VIII', year: '1858', place: 'Ópera de París', title: 'Una noche en la Ópera', scene: 'opera',
    pages: [
      { heading: 'El genio de Nueva Orleans', text: 'Paul Morphy cruza el Atlántico y derrota a todos los maestros de Europa. Tiene 21 años.' },
      { heading: 'Un palco muy concurrido', text: 'Durante una función en la Ópera, el duque de Brunswick y el conde Isouard le retan en su palco. Morphy, de espaldas al escenario, juega una miniatura perfecta.' },
    ],
    relic: { name: 'Entrada de la Ópera', desc: 'La partida de la Ópera sigue siendo la lección más bella sobre desarrollo y ataque.' },
    challenge: {
      id: 'h8c', title: 'La partida de la Ópera', brief: 'Juega como Morphy.',
      tip: 'Morphy ataca la pieza clavada en d7 una y otra vez. Al final, un mate en la última fila.',
      goal: { type: 'replay', pgn: OPERA, fromPly: 24, master: 'Morphy' },
    },
  },
  {
    id: 'h9', era: 'Capítulo IX', year: '1956', place: 'Nueva York', title: 'La partida del siglo', scene: 'newyork',
    pages: [
      { heading: 'Un niño de trece años', text: 'Bobby Fischer, con 13 años, juega con negras contra Donald Byrne, uno de los mejores de Estados Unidos.' },
      { heading: 'El molino', text: 'En la jugada 17, Fischer deja su dama en el aire. Lo que sigue es un «molino»: jaque tras jaque, sus piezas devoran el tablero. Dieciséis años después, en Reikiavik, será campeón del mundo.' },
    ],
    relic: { name: 'Reloj de Reikiavik', desc: '1972: Fischer contra Spassky, la partida más famosa de la Guerra Fría.' },
    challenge: {
      id: 'h9c', title: 'El molino de Fischer', brief: 'Juega con negras como Bobby Fischer.',
      tip: 'Deja la dama. Tu alfil y tu caballo darán jaques en cadena mientras el rey blanco baila.',
      goal: { type: 'replay', pgn: CENTURY, fromPly: 33, master: 'Fischer' },
    },
  },
  {
    id: 'h10', era: 'Capítulo X', year: '1997', place: 'Nueva York', title: 'La máquina', scene: 'deepblue',
    pages: [
      { heading: 'Kasparov contra Deep Blue', text: 'Garri Kaspárov, campeón del mundo, se enfrenta a Deep Blue, una supercomputadora de IBM capaz de evaluar 200 millones de posiciones por segundo.' },
      { heading: 'La sexta partida', text: 'En la partida decisiva, la máquina sacrifica un caballo en e6 y destroza al campeón en 19 jugadas. Por primera vez, un ordenador vence a un campeón del mundo en un match.' },
    ],
    relic: { name: 'Chip de Deep Blue', desc: '480 procesadores especializados en ajedrez trabajando a la vez.' },
    challenge: {
      id: 'h10c', title: 'Piensa como una máquina', brief: 'Juega como Deep Blue.',
      tip: 'Cálculo frío: sacrifica en e6, enroca, y no le des respiro al rey negro.',
      goal: { type: 'replay', pgn: DEEPBLUE, fromPly: 14, master: 'Deep Blue' },
    },
  },
  {
    id: 'h11', era: 'Capítulo XI', year: 'Hoy', place: 'Todo el mundo', title: 'Tu turno', scene: 'today',
    pages: [
      { heading: 'Millones de partidas', text: 'Hoy se juegan millones de partidas al día en teléfonos de todo el planeta. Los motores ya juegan mejor que cualquier humano… y nos ayudan a aprender.' },
      { heading: 'La crónica continúa', text: 'Has recorrido quince siglos de historia. El último capítulo lo escribes tú: vence al Cronista, guardián de esta historia.' },
    ],
    relic: { name: 'Pluma del Cronista', desc: 'Tu nombre queda escrito en la crónica de las 64 casillas.' },
    challenge: {
      id: 'h11c', title: 'El Cronista', brief: 'Vence al Cronista en una partida completa.',
      tip: 'Desarrolla tus piezas, enroca pronto y busca su punto débil. Todo lo que aprendiste, junto.',
      goal: { type: 'win', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', maxMoves: 200, bot: 'cronista' },
    },
  },
]
