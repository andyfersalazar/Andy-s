// Partidas históricas. Las jugadas son de dominio público; los comentarios son propios.
export interface Master { id: string; title: string; who: string; year: number; side: 0 | 1; from: number; sub: string; moves: string; notes: Record<number, string> } // notes: índice de media jugada → comentario
export const MASTERS: Master[] = [
  { id: 'opera', title: 'La partida de la ópera', who: 'Morphy – Duque de Brunswick y conde Isouard', year: 1858, side: 0, from: 6, sub: 'Desarrollo contra codicia',
    moves: 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#',
    notes: { 12: 'Doble amenaza: f7 y b7.', 14: 'Morphy no toma el peón de b7: prefiere otra pieza en juego.', 18: 'Entrega el caballo porque las negras tienen al rey en el centro y piezas sin salir.', 22: 'Enroca y la torre cae sobre d7 en la misma jugada.', 24: 'Cada cambio elimina un defensor.', 30: 'Sacrificio de dama: obliga al caballo a dejar d8.', 32: 'Mate con torre y alfil. Las negras nunca movieron su alfil ni su torre de rey.' } },
  { id: 'reti', title: 'Miniatura de Réti', who: 'Réti – Tartakower', year: 1910, side: 0, from: 8, sub: 'Jaque doble en once jugadas',
    moves: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Qd3 e5 dxe5 Qa5+ Bd2 Qxe5 O-O-O Nxe4 Qd8+ Kxd8 Bg5+ Kc7 Bd8#',
    notes: { 14: 'Deja caer el caballo: la columna d ya es suya.', 16: 'La dama atrae al rey a la columna abierta.', 18: 'Jaque doble: alfil y torre. Solo puede mover el rey.', 20: 'Mate.' } },
  { id: 'inmortal', title: 'La Inmortal', who: 'Anderssen – Kieseritzky', year: 1851, side: 0, from: 20, sub: 'Sacrifica dos torres, un alfil y la dama',
    moves: 'e4 e5 f4 exf4 Bc4 Qh4+ Kf1 b5 Bxb5 Nf6 Nf3 Qh6 d3 Nh5 Nh4 Qg5 Nf5 c6 g4 Nf6 Rg1 cxb5 h4 Qg6 h5 Qg5 Qf3 Ng8 Bxf4 Qf6 Nc3 Bc5 Nd5 Qxb2 Bd6 Bxg1 e5 Qxa1+ Ke2 Na6 Nxg7+ Kd8 Qf6+ Nxf6 Be7#',
    notes: { 20: 'Anderssen deja el alfil: quiere encerrar la dama.', 28: 'La dama negra apenas tiene casillas.', 32: 'El caballo salta al centro con todo colgando.', 36: 'Corta la diagonal de la dama hacia g7.', 42: 'La dama también sobra.', 44: 'Mate con alfil y dos caballos.' } },
  { id: 'siempreviva', title: 'La Siempreviva', who: 'Anderssen – Dufresne', year: 1852, side: 0, from: 24, sub: 'Un final de cuento',
    moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O d3 Qb3 Qf6 e5 Qg6 Re1 Nge7 Ba3 b5 Qxb5 Rb8 Qa4 Bb6 Nbd2 Bb7 Ne4 Qf5 Bxd3 Qh5 Nf6+ gxf6 exf6 Rg8 Rad1 Qxf3 Rxe7+ Nxe7 Qxd7+ Kxd7 Bf5+ Ke8 Bd7+ Kf8 Bxe7#',
    notes: { 32: 'Abre la columna e contra el rey.', 36: 'Jugada tranquila: suma la última pieza al ataque.', 38: 'Empieza la combinación.', 40: 'Entrega la dama para sacar al rey.', 42: 'Jaque doble.', 46: 'Mate de alfil.' } },
  { id: 'siglo', title: 'La partida del siglo', who: 'D. Byrne – Fischer', year: 1956, side: 1, from: 21, sub: 'Fischer, con 13 años, entrega la dama',
    moves: 'Nf3 Nf6 c4 g6 Nc3 Bg7 d4 O-O Bf4 d5 Qb3 dxc4 Qxc4 c6 e4 Nbd7 Rd1 Nb6 Qc5 Bg4 Bg5 Na4 Qa3 Nxc3 bxc3 Nxe4 Bxe7 Qb6 Bc4 Nxc3 Bc5 Rfe8+ Kf1 Be6 Bxb6 Bxc4+ Kg1 Ne2+ Kf1 Nxd4+ Kg1 Ne2+ Kf1 Nc3+ Kg1 axb6 Qb4 Ra4 Qxb6 Nxd1 h3 Rxa2 Kh2 Nxf2 Re1 Rxe1 Qd8+ Bf8 Nxe1 Bd5 Nf3 Ne4 Qb8 b5 h4 h5 Ne5 Kg7 Kg1 Bc5+ Kf1 Ng3+ Ke1 Bb4+ Kd1 Bb3+ Kc1 Ne2+ Kb1 Nc3+ Kc1 Rc2#',
    notes: { 21: 'Caballo al borde, pero nadie puede tomarlo sin perder material.', 25: 'Elimina el centro blanco.', 33: 'La jugada famosa: deja la dama a cambio de un ataque imparable.', 37: 'Empieza el molino: jaque, captura, jaque.', 49: 'Recoge la torre: ya tiene material de sobra por la dama.', 81: 'Mate con torre, alfil y caballo.' } },
  { id: 'legal', title: 'El mate de Légal', who: 'Légal – Saint Brie', year: 1750, side: 0, from: 6, sub: 'La clavada que no era',
    moves: 'e4 e5 Bc4 d6 Nf3 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#',
    notes: { 8: 'Se mueve la pieza clavada: si toman la dama, hay mate.', 10: 'Jaque que obliga al rey.', 12: 'Mate con tres piezas menores.' } },
]
export const masterById = (id: string) => MASTERS.find(m => m.id === id)
