import type { Region } from './types'

/**
 * The challenge map. Every puzzle is verified by `npm test` (scripts/verify.ts):
 * mates are proven with the engine, star mini-games are solved by BFS,
 * tactic key moves must be the engine's best move by a clear margin.
 */
export const REGIONS: Region[] = [
  {
    id: 'jardin',
    name: 'Jardín de las Piezas',
    blurb: 'Aprende cómo se mueve cada pieza recogiendo estrellas.',
    hue: 145,
    scenery: 'garden',
    challenges: [
      {
        id: 'j1', title: 'Línea recta', brief: 'Recoge las 3 estrellas con la torre.',
        tip: 'La torre se mueve en línea recta, tantas casillas como quiera, en horizontal o vertical.',
        goal: { type: 'stars', hero: { piece: 'R', sq: 'a1' }, stars: ['a5', 'e5', 'e8'] },
      },
      {
        id: 'j2', title: 'Diagonales', brief: 'El alfil nunca cambia de color de casilla.',
        tip: 'El alfil viaja en diagonal. Un alfil de casillas oscuras jamás pisará una clara.',
        goal: { type: 'stars', hero: { piece: 'B', sq: 'c1' }, stars: ['e3', 'h6', 'f8', 'b6'] },
      },
      {
        id: 'j3', title: 'El salto', brief: 'El caballo salta en forma de «L».',
        tip: 'Dos casillas en una dirección y una hacia el lado. Es la única pieza que salta sobre otras.',
        goal: { type: 'stars', hero: { piece: 'N', sq: 'b1' }, stars: ['d2', 'f3', 'h4', 'g6'] },
      },
      {
        id: 'j4', title: 'La Dama', brief: 'Evita las casillas que atacan las piezas negras.',
        tip: 'La dama combina torre y alfil. Las casillas rojas están vigiladas: si caes ahí, te capturan.',
        goal: { type: 'stars', hero: { piece: 'Q', sq: 'd1' }, enemies: [{ piece: 'p', sq: 'c6' }, { piece: 'n', sq: 'f6' }], stars: ['a4', 'h4', 'e7', 'b8'] },
      },
      {
        id: 'j5', title: 'Paso a paso', brief: 'El rey avanza una casilla cada vez.',
        tip: 'El rey se mueve una casilla en cualquier dirección y nunca puede ponerse en peligro.',
        goal: { type: 'stars', hero: { piece: 'K', sq: 'e1' }, enemies: [{ piece: 'b', sq: 'b7' }], stars: ['e3', 'd4', 'f5'] },
      },
      {
        id: 'j6', title: 'Coronación', brief: 'Lleva el peón hasta la última fila.',
        tip: 'Desde su casilla inicial el peón puede avanzar dos casillas. Al llegar al final, ¡se convierte en dama!',
        goal: { type: 'stars', hero: { piece: 'P', sq: 'e2' }, stars: ['e4', 'e6', 'e8'] },
      },
      {
        id: 'j7', title: 'Salto mortal', brief: 'Recoge todo sin caer en casillas vigiladas.', boss: true,
        tip: 'Planifica la ruta: a veces el camino más corto pasa por donde menos lo esperas.',
        goal: { type: 'stars', hero: { piece: 'N', sq: 'b1' }, enemies: [{ piece: 'p', sq: 'c5' }, { piece: 'p', sq: 'f6' }, { piece: 'n', sq: 'g8' }], stars: ['c3', 'e4', 'h5', 'd7'] },
      },
    ],
  },
  {
    id: 'bosque',
    name: 'Bosque del Jaque',
    blurb: 'Patrones de mate en una jugada: la base de todo atacante.',
    hue: 168,
    scenery: 'forest',
    challenges: [
      {
        id: 'b1', title: 'El pasillo', brief: 'Mate en 1.',
        tip: 'Mate del pasillo: el rey está encerrado por sus propios peones en la última fila.',
        goal: { type: 'mate', fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', n: 1 },
      },
      {
        id: 'b2', title: 'El pastor', brief: 'Mate en 1.',
        tip: 'La casilla f7 sólo la defiende el rey. Dama y alfil apuntan juntos hacia ella.',
        goal: { type: 'mate', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', n: 1 },
      },
      {
        id: 'b3', title: 'Escalera', brief: 'Mate en 1.',
        tip: 'Dos torres se cubren entre sí: una corta la fila, la otra da el golpe.',
        goal: { type: 'mate', fen: 'k7/8/8/8/8/8/1R6/1R4K1 w - - 0 1', n: 1 },
      },
      {
        id: 'b4', title: 'Beso de la dama', brief: 'Mate en 1.',
        tip: 'Con el rey enemigo en la esquina, tu rey quita las casillas de escape.',
        goal: { type: 'mate', fen: 'k7/8/1K6/8/8/8/8/7Q w - - 0 1', n: 1 },
      },
      {
        id: 'b5', title: 'Mate ahogado', brief: 'Mate en 1.',
        tip: 'Cuando el rey está rodeado por sus propias piezas, un caballo basta.',
        goal: { type: 'mate', fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', n: 1 },
      },
      {
        id: 'b6', title: 'Mate árabe', brief: 'Mate en 1.',
        tip: 'Torre y caballo: una combinación que ya aparece en manuscritos del siglo IX.',
        goal: { type: 'mate', fen: '7k/7p/5N2/8/8/8/8/6RK w - - 0 1', n: 1 },
      },
      {
        id: 'b7', title: 'El loco', brief: 'Mate en 1.',
        tip: 'Las negras abrieron la diagonal de su rey. Castígalo.',
        goal: { type: 'mate', fen: 'rnbqkbnr/ppppp2p/5p2/6p1/4P3/2N5/PPPP1PPP/R1BQKBNR w KQkq - 0 3', n: 1 },
      },
      {
        id: 'b8', title: 'Rodillo de torres', brief: 'Mate en 2.', boss: true,
        tip: 'Primero corta la séptima fila; después, la octava.',
        goal: { type: 'mate', fen: '4k3/8/8/8/8/8/R7/1R4K1 w - - 0 1', n: 2 },
      },
    ],
  },
  {
    id: 'torres',
    name: 'Torres de la Táctica',
    blurb: 'Horquillas, ensartadas y descubiertas: gana material.',
    hue: 32,
    scenery: 'towers',
    challenges: [
      {
        id: 't1', title: 'Horquilla real', brief: 'Gana la torre.',
        tip: 'Un caballo que ataca a la vez al rey y a otra pieza es devastador.',
        goal: { type: 'tactic', fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', key: 'b5c7', gain: 5, n: 2 },
      },
      {
        id: 't2', title: 'Doble ataque', brief: 'Gana la torre.',
        tip: 'Busca un jaque que, además, ataque una pieza sin defensa.',
        goal: { type: 'tactic', fen: '4k3/8/8/8/8/8/1Q5K/5r2 w - - 0 1', key: 'b2b5|b2e2', gain: 5, n: 2 },
      },
      {
        id: 't3', title: 'Ensartada', brief: 'Gana la dama.',
        tip: 'Ataca al rey en línea: cuando se aparte, la pieza de detrás queda expuesta.',
        goal: { type: 'tactic', fen: '8/1q6/8/3k4/8/8/8/5BK1 w - - 0 1', key: 'f1g2', gain: 9, n: 2 },
      },
      {
        id: 't4', title: 'Descubierta', brief: 'Gana la dama.',
        tip: 'Mueve el caballo para destapar la torre… y que el caballo ataque algo valioso.',
        goal: { type: 'tactic', fen: '4k3/8/1q6/8/8/4N3/8/4R2K w - - 0 1', key: 'e3d5|e3c4', gain: 9, n: 2 },
      },
      {
        id: 't5', title: 'Coronar capturando', brief: 'Gana material decisivo.',
        tip: 'Un peón también corona capturando en diagonal.',
        goal: { type: 'tactic', fen: '3r3k/4P3/8/8/8/8/8/K7 w - - 0 1', key: 'e7d8', gain: 9, n: 1 },
      },
      {
        id: 't6', title: 'Sacrificio en la octava', brief: 'Mate en 2.', boss: true,
        tip: 'A veces la dama debe entregarse para que la torre entre por la puerta grande.',
        goal: { type: 'mate', fen: '5rk1/5ppp/5P2/8/1Q6/8/5PPP/2R3K1 w - - 0 1', n: 2 },
      },
    ],
  },
  {
    id: 'cumbres',
    name: 'Cumbres de los Finales',
    blurb: 'Pocas piezas, técnica pura. El motor defenderá a la perfección.',
    hue: 205,
    scenery: 'peaks',
    challenges: [
      {
        id: 'e1', title: 'La oposición', brief: 'Corona el peón.',
        tip: 'Rey delante del peón y en oposición: así se gana el final de rey y peón.',
        goal: { type: 'promote', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1' },
      },
      {
        id: 'e2', title: 'La regla del cuadrado', brief: 'Corona el peón.',
        tip: 'Si el rey rival no puede entrar en el «cuadrado» del peón, éste corona solo.',
        goal: { type: 'promote', fen: '8/8/8/8/8/8/k4P2/6K1 w - - 0 1' },
      },
      {
        id: 'e3', title: 'Dos torres', brief: 'Da mate en 12 jugadas o menos.',
        tip: 'Alterna las torres para empujar al rey fila por fila hasta el borde.',
        goal: { type: 'win', fen: '8/8/3k4/8/8/8/8/RR2K3 w - - 0 1', maxMoves: 12 },
      },
      {
        id: 'e4', title: 'Rey y Dama', brief: 'Da mate en 18 jugadas o menos.',
        tip: 'Encierra al rey con la dama a salto de caballo y acerca tu rey. ¡Cuidado con el ahogado!',
        goal: { type: 'win', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', maxMoves: 18 },
      },
      {
        id: 'e5', title: 'Rey y Torre', brief: 'Da mate en 30 jugadas o menos.', boss: true,
        tip: 'La torre corta, el rey empuja. Busca la oposición de reyes para dar el jaque.',
        goal: { type: 'win', fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1', maxMoves: 30 },
      },
    ],
  },
  {
    id: 'ciudadela',
    name: 'Ciudadela del Maestro',
    blurb: 'Combinaciones de partidas reales. Sólo para valientes.',
    hue: 352,
    scenery: 'citadel',
    challenges: [
      {
        id: 'c1', title: 'Réti, Viena 1910', brief: 'Mate en 3.',
        tip: 'Réti sacrificó la dama para abrir paso a un doble jaque. Fuerza cada respuesta.',
        goal: { type: 'mate', fen: 'rnb1kb1r/pp3ppp/2p5/4q3/4n3/3Q4/PPPB1PPP/2KR1BNR w kq - 0 9', n: 3 },
      },
      {
        id: 'c2', title: 'La Siempreviva', brief: 'Juega como Adolf Anderssen (Berlín, 1852).',
        tip: 'Anderssen entrega torre y dama para que sus alfiles cacen al rey. Busca jaques.',
        goal: {
          type: 'replay', master: 'Adolf Anderssen', fromPly: 38,
          pgn: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.b4 Bxb4 5.c3 Ba5 6.d4 exd4 7.O-O d3 8.Qb3 Qf6 9.e5 Qg6 10.Re1 Nge7 11.Ba3 b5 12.Qxb5 Rb8 13.Qa4 Bb6 14.Nbd2 Bb7 15.Ne4 Qf5 16.Bxd3 Qh5 17.Nf6+ gxf6 18.exf6 Rg8 19.Rad1 Qxf3 20.Rxe7+ Nxe7 21.Qxd7+ Kxd7 22.Bf5+ Ke8 23.Bd7+ Kf8 24.Bxe7#',
        },
      },
      {
        id: 'c3', title: 'Cacería del Rey', brief: 'Juega como Edward Lasker (Londres, 1912).', boss: true,
        tip: 'Un sacrificio de dama arrastra al rey negro desde h7 hasta g1. Cada jaque lo empuja un paso más.',
        goal: {
          type: 'replay', master: 'Edward Lasker', fromPly: 20,
          pgn: '1.d4 e6 2.Nf3 f5 3.Nc3 Nf6 4.Bg5 Be7 5.Bxf6 Bxf6 6.e4 fxe4 7.Nxe4 b6 8.Ne5 O-O 9.Bd3 Bb7 10.Qh5 Qe7 11.Qxh7+ Kxh7 12.Nxf6+ Kh6 13.Neg4+ Kg5 14.h4+ Kf4 15.g3+ Kf3 16.Be2+ Kg2 17.Rh2+ Kg1 18.Kd2#',
        },
      },
    ],
  },
]

export const ALL_CHALLENGES = REGIONS.flatMap(r => r.challenges)
