// Rivales, aperturas, finales y partidas históricas
const B = (id, name, elo, pc, c, d, style, open, say, blind, flaw) => ({ id, name, elo, pc, c, d, style, open, blind, flaw, say: Object.fromEntries(['hi', 'cap', 'err', 'chk', 'win', 'lose'].map((k, i) => [k, say[i]])) })
// style: gusto al elegir jugada (rival.js) · open: aperturas que juega · say: saludo, captura, tu error, jaque, gana, pierde · blind y flaw: lo que más se le escapa
export const BOTS = [
  B('nilo', 'Nilo', 350, 'P', '#f2b84b', 'Acaba de aprender y le fascina el caballo.', 'caballos', ['italiana'], ['¡Hola! ¿Esta era la que salta?', '¡Me comí algo!', '¿Eso era gratis?', '¡Jaque! Creo.', '¿Gané? ¡Gané!', 'Uy. ¿Otra?'], 'b', 'No ve venir a los alfiles.'),
  B('abril', 'Abril', 600, 'P', '#f08a6c', 'Da jaque siempre que puede, le convenga o no.', 'jaques', ['italiana', 'escocesa'], ['Aviso: me gustan los jaques.', 'Gracias por eso.', 'Oh, qué despiste.', '¡Jaque!', 'Tantos jaques, alguno era mate.', 'Se me acabaron los jaques.'], 'lejos', 'Olvida las piezas que atacan de lejos.'),
  B('bruno', 'Bruno', 850, 'N', '#5fb3a1', 'Cambia piezas a la mínima. Llega pronto al final.', 'cambios', ['italiana', 'escandinava'], ['Vamos a simplificar.', 'Cambio hecho.', 'Eso me lo llevo.', 'Jaque.', 'Los cambios me favorecían.', 'Cambié una de más.'], 'n', 'Se le escapan los saltos de caballo.'),
  B('carla', 'Carla', 1100, 'N', '#6c8ff0', 'Desarrolla todo y enroca antes de pelear.', 'desarrollo', ['italiana', 'espanola', 'caro', 'eslava'], ['Primero, todas las piezas fuera.', 'Con calma.', 'Esperaba ese descuido.', 'Jaque, y con desarrollo.', 'La paciencia funciona.', 'Buena partida. Tomaré nota.'], 'r', 'Descuida las columnas abiertas.'),
  B('dario', 'Darío', 1350, 'B', '#b07be0', 'Atacante de café. Va directo a tu rey.', 'ataque', ['escocesa', 'siciliana', 'india'], ['Tu rey y yo tenemos que hablar.', '¡Abriendo líneas!', 'Por ahí entro yo.', '¡Corre!', 'No hay defensa contra eso.', 'Quemé las naves. Valió la pena.'], 'rey', 'Ataca tanto que se olvida de su propio rey.'),
  B('elena', 'Elena', 1600, 'B', '#e06a8f', 'Muralla. Cierra la posición y espera.', 'solido', ['londres', 'caro', 'eslava'], ['Tómate tu tiempo.', 'Era necesario.', 'Ahí está la grieta.', 'Jaque.', 'Se ganó sola, poco a poco.', 'Encontraste la puerta. Bien.'], 'n', 'Los caballos bien plantados la incomodan.'),
  B('fausto', 'Fausto', 1850, 'R', '#3f8f6b', 'Clásico de club: centro, columnas y torres.', 'posicional', ['gambito', 'espanola', 'francesa', 'eslava'], ['Un placer. Relojes en marcha.', 'Correcto.', 'Eso en el club se paga.', 'Jaque.', 'Técnica, nada más.', 'Merecido. Le invito a otra.'], 'lejos', 'A veces pierde de vista una pieza lejana.'),
  B('greta', 'Greta', 2100, 'R', '#3c6fae', 'Candidata a maestra. Convierte cualquier ataque.', 'ataque', ['espanola', 'gambito', 'siciliana', 'india'], ['Veamos qué has preparado.', 'Calculado.', 'Gracias. Lo necesitaba.', 'Jaque.', 'Cayó en la jugada correcta.', 'Eso no lo vi. Enhorabuena.'], 'n', 'Muy pocos: algún salto de caballo inesperado.'),
  B('hugo', 'Hugo', 2450, 'Q', '#7a4b8f', 'Maestro internacional. Aprieta sin prisa.', 'posicional', ['inglesa', 'gambito', 'espanola', 'siciliana', 'eslava'], ['Empecemos.', 'Sí.', 'Suficiente ventaja.', 'Jaque.', 'Buena resistencia.', 'Impresionante. De verdad.']),
  B('tempo', 'Tempo', 3000, 'K', '#23272f', 'Stockfish 18 sin freno. Nadie le gana.', null, ['espanola', 'gambito', 'siciliana', 'eslava'], ['…', '…', 'Anotado.', 'Jaque.', 'Era inevitable.', 'Imposible. Revisa el reloj.']),
]
// El camino: cada etapa mezcla lecciones, práctica y un rival final
export const STAGES = [
  ['piezas', [], 'nilo'], ['reglas', [], 'abril'], ['mates', [['fin', 'dama'], ['fin', 'torre']], 'bruno'], ['tactica', [['prac', 'horquilla'], ['prac', 'mate2']], 'carla'], ['apertura', [['op', 'italiana'], ['op', 'caro']], 'dario'],
  ['estrategia', [['op', 'londres'], ['mas', 'opera']], 'elena'], ['finales', [['fin', 'peon'], ['fin', 'lucena'], ['fin', 'philidor']], 'fausto'], ['maestro', [['mas', 'siglo'], ['prac', 'sacrificio'], ['fin', 'dp']], 'greta'], ['cima', [['mas', 'kasparov'], ['op', 'siciliana'], ['fin', 'calidad']], 'hugo'], ['cumbre', [['fin', 'alfiles'], ['mas', 'inmortal']], 'tempo'],
]
export const TIMES = [['0', 'Sin reloj'], ['180+2', '3 + 2'], ['300+0', '5 min'], ['600+0', '10 min'], ['900+10', '15 + 10']]

// n: idea de cada jugada (índice de media jugada)
export const OPENINGS = [
  { id: 'italiana', name: 'Italiana', side: 'w', d: 'Natural y agresiva. La mejor para empezar.', m: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O', n: { 0: 'Centro y salida para dama y alfil.', 2: 'Desarrollas atacando e5.', 4: 'El alfil apunta a f7, el punto más débil.', 6: 'Preparas d4 y das una retirada al alfil.', 8: 'Refuerzas e4 antes de actuar en el centro.', 10: 'Rey a salvo. Sigue Te1, Cbd2 y Cf1-g3.' } },
  { id: 'espanola', name: 'Española', side: 'w', d: 'La reina de las aperturas abiertas.', m: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O', n: { 0: 'Lucha por el centro.', 2: 'Atacas e5.', 4: 'Presionas al defensor de e5.', 6: 'Mantienes la tensión sobre el caballo.', 8: 'Si Cxe4, recuperas con Te1 o d4.', 10: 'Defiendes e4 y amenazas Axc6.', 12: 'El alfil encuentra su gran diagonal.', 14: 'Preparas d4 y guardas el alfil en c2.' } },
  { id: 'escocesa', name: 'Escocesa', side: 'w', d: 'Abre el centro desde el principio.', m: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5', n: { 0: 'Centro.', 2: 'Atacas e5.', 4: 'Rompes el centro de inmediato.', 6: 'Caballo centralizado.', 8: 'Cambias para poder avanzar e5.', 10: 'Ganas espacio echando al caballo.', 12: 'Defiendes e5 y respondes a la clavada.' } },
  { id: 'londres', name: 'Londres', side: 'w', d: 'Un sistema fiable contra casi todo.', m: 'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6 Bg3 O-O Bd3', n: { 0: 'Centro de dama.', 2: 'El alfil sale antes de cerrar con e3.', 4: 'Estructura sólida.', 6: 'Controlas e5.', 8: 'La pirámide c3-d4-e3.', 10: 'Apoyas e4 y e5.', 12: 'Conservas el alfil; si toman, abres la columna h.', 14: 'Apuntas al enroque.' } },
  { id: 'gambito', name: 'Gambito de dama', side: 'w', d: 'Presión posicional clásica.', m: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6 cxd5 Nxd5', n: { 0: 'Centro.', 2: 'Atacas d5 desde el flanco. No es un gambito real: el peón se recupera.', 4: 'Aumentas la presión.', 6: 'Clavas al defensor de d5.', 8: 'Abres paso al otro alfil.', 10: 'Desarrollo tranquilo.', 12: 'Mantienes la clavada.', 14: 'Aclaras el centro en buen momento.' } },
  { id: 'inglesa', name: 'Inglesa', side: 'w', d: 'Flexible, controla d5 a distancia.', m: 'c4 e5 Nc3 Nf6 Nf3 Nc6 g3 d5 cxd5 Nxd5 Bg2 Nb6 O-O Be7', n: { 0: 'Una siciliana con un tiempo de más.', 2: 'Controlas d5 y e4.', 4: 'Atacas e5.', 6: 'El alfil irá a la gran diagonal.', 8: 'Abres la diagonal.', 10: 'El alfil presiona hasta b7.', 12: 'Rey seguro. Sigue d3 y a3-b4.' } },
  { id: 'siciliana', name: 'Siciliana Najdorf', side: 'b', d: 'La respuesta más combativa a e4.', m: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5 Nb3 Be7 O-O O-O', n: { 1: 'Luchas por d4 sin simetría.', 3: 'Controlas e5 y abres al alfil.', 5: 'Cambias peón de flanco por peón central.', 7: 'Atacas e4 y obligas a Cc3.', 9: 'La jugada Najdorf: evita Cb5 y prepara b5.', 11: 'Echas al caballo del centro.', 13: 'Desarrollo sobrio.', 15: 'Rey seguro. Busca b5 y la columna c.' } },
  { id: 'caro', name: 'Caro-Kann', side: 'b', d: 'Sólida y sin piezas encerradas.', m: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7', n: { 1: 'Preparas d5 con apoyo.', 3: 'Disputas el centro.', 5: 'Liberas la tensión.', 7: 'El alfil sale antes de jugar e6: esa es la gracia.', 9: 'Retirada natural.', 11: 'Evitas que h5 atrape el alfil.', 13: 'Impides Ce5 y preparas Cgf6.' } },
  { id: 'francesa', name: 'Francesa', side: 'b', d: 'Cadena de peones y contraataque.', m: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 c4', n: { 1: 'Preparas d5.', 3: 'Golpeas e4.', 5: 'Atacas la base de la cadena.', 7: 'Más presión sobre d4.', 9: 'La dama mira d4 y b2.', 11: 'Cierras el flanco y fijas la casilla b3.' } },
  { id: 'escandinava', name: 'Escandinava', side: 'b', d: 'Directa y con poca teoría.', m: 'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6 Bc4 Bf5', n: { 1: 'Desafías e4 en la primera jugada.', 3: 'Recuperas el peón.', 5: 'La dama se aparta sin estorbar.', 7: 'Desarrollo natural.', 9: 'Casilla de retirada para la dama.', 11: 'Alfil activo antes de e6.' } },
  { id: 'india', name: 'India de rey', side: 'b', d: 'Cedes el centro para atacarlo después.', m: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7', n: { 1: 'Impides e4 por ahora.', 3: 'El alfil irá a la gran diagonal.', 5: 'Mira al centro desde lejos.', 7: 'Frenas e5.', 9: 'Rey seguro antes de la batalla.', 11: 'Golpeas el centro.', 13: 'Provocas d5.', 15: 'El caballo va al flanco de rey: sigue Cd7 y f5.' } },
  { id: 'eslava', name: 'Eslava', side: 'b', d: 'Defiende d5 sin encerrar el alfil.', m: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4 O-O O-O', n: { 1: 'Ocupas el centro.', 3: 'Sostienes d5 con un peón.', 5: 'Desarrollo.', 7: 'Capturas en el momento justo y amenazas b5.', 9: 'El alfil sale: objetivo cumplido.', 11: 'Abres paso al otro alfil.', 13: 'Clavas y controlas e4.', 15: 'Posición sana y equilibrada.' } },
]
export const NAMES = `e4 e5 Nf3 Nc6 Bb5|Apertura española
e4 e5 Nf3 Nc6 Bb5 a6 Bxc6|Española, variante del cambio
e4 e5 Nf3 Nc6 Bb5 Nf6|Española, defensa berlinesa
e4 e5 Nf3 Nc6 Bc4|Apertura italiana
e4 e5 Nf3 Nc6 Bc4 Bc5 b4|Gambito Evans
e4 e5 Nf3 Nc6 Bc4 Nf6|Defensa de los dos caballos
e4 e5 Nf3 Nc6 d4|Apertura escocesa
e4 e5 Nf3 Nc6 Nc3 Nf6|Apertura de los cuatro caballos
e4 e5 Nf3 Nf6|Defensa Petrov
e4 e5 Nf3 d6|Defensa Philidor
e4 e5 Nf3|Apertura abierta
e4 e5 f4|Gambito de rey
e4 e5 Nc3|Apertura vienesa
e4 e5 Bc4|Apertura de alfil
e4 e5 d4|Apertura del centro
e4 e5 Qh5|Ataque del pastor
e4 c5|Defensa siciliana
e4 c5 Nc3|Siciliana cerrada
e4 c5 c3|Siciliana Alapin
e4 c5 d4 cxd4 c3|Gambito Morra
e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6|Siciliana Najdorf
e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6|Siciliana del dragón
e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5|Siciliana Svéshnikov
e4 c5 Nf3 e6|Siciliana, variante francesa
e4 e6|Defensa francesa
e4 e6 d4 d5 e5|Francesa, variante del avance
e4 e6 d4 d5 Nc3 Bb4|Francesa Winawer
e4 e6 d4 d5 Nd2|Francesa Tarrasch
e4 e6 d4 d5 exd5|Francesa, variante del cambio
e4 c6|Defensa Caro-Kann
e4 c6 d4 d5 e5|Caro-Kann, variante del avance
e4 c6 d4 d5 exd5|Caro-Kann, variante del cambio
e4 d5|Defensa escandinava
e4 d6|Defensa Pirc
e4 g6|Defensa moderna
e4 Nf6|Defensa Alekhine
e4 Nc6|Defensa Nimzowitsch
d4 d5|Apertura de peón de dama
d4 d5 c4|Gambito de dama
d4 d5 c4 dxc4|Gambito de dama aceptado
d4 d5 c4 e6|Gambito de dama rehusado
d4 d5 c4 c6|Defensa eslava
d4 d5 c4 c6 Nf3 Nf6 Nc3 e6|Defensa semieslava
d4 d5 c4 e5|Contragambito Albin
d4 d5 Bf4|Sistema Londres
d4 d5 Nf3 Nf6 Bf4|Sistema Londres
d4 Nf6 Bf4|Sistema Londres
d4 Nf6 Nf3 e6 Bf4|Sistema Londres
d4 Nf6 Bg5|Ataque Trompowsky
d4 Nf6|Defensa india
d4 Nf6 c4 g6|India de rey
d4 Nf6 c4 g6 Nc3 d5|Defensa Grünfeld
d4 Nf6 c4 e6 Nc3 Bb4|Defensa nimzoindia
d4 Nf6 c4 e6 Nf3 b6|India de dama
d4 Nf6 c4 e6 g3|Apertura catalana
d4 Nf6 c4 c5 d5|Defensa Benoni
d4 Nf6 c4 c5 d5 b5|Gambito Benko
d4 f5|Defensa holandesa
c4|Apertura inglesa
Nf3|Apertura Réti
f4|Apertura Bird
b3|Apertura Larsen
b4|Apertura polaca
g3|Apertura húngara`.split('\n').map(l => l.split('|')).sort((a, b) => b[0].length - a[0].length)
export const openingName = san => { const h = san.join(' ') + ' '; return NAMES.find(([m]) => h.startsWith(m + ' '))?.[1] || '' }

export const ENDGAMES = [
  ['dt', 'Dama contra torre', 'win', '8/8/8/3k4/3r4/8/8/3QK3 w - - 0 1', 'Separa la torre del rey con jaques.', 3], ['dama', 'Dama y rey', 'win', '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', 'Encierra al rey y acerca el tuyo.', 1], ['torre', 'Torre y rey', 'win', '8/8/8/4k3/8/8/8/4K2R w - - 0 1', 'Corta filas y busca la oposición.', 1], ['peon', 'Rey y peón', 'win', '4k3/8/4K3/8/4P3/8/8/8 w - - 0 1', 'El rey, siempre delante.', 1],
  ['lucena', 'Lucena', 'win', '3K4/3P2k1/8/8/8/8/2r5/5R2 w - - 0 1', 'Construye el puente.', 2], ['philidor', 'Philidor', 'draw', '4k3/R7/7r/3KP3/8/8/8/8 b - - 0 1', 'Sexta fila, y después por detrás.', 2], ['alfiles', 'Dos alfiles', 'win', '8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1', 'Juntos forman una barrera. Mate en la esquina.', 3], ['peones', 'Peón de más', 'win', '4k3/pp3ppp/8/8/8/8/PPP2PPP/4K3 w - - 0 1', 'Crea un pasado lejano.', 3], ['dp', 'Dama contra peón', 'win', '8/6Q1/8/8/4K3/8/1p6/1k6 w - - 0 1', 'Acércate cuando el rey tape su peón.', 2], ['calidad', 'Torre contra alfil', 'win', '4k3/5ppp/4b3/8/8/8/R4PPP/6K1 w - - 0 1', 'Activa rey y torre, sin prisa.', 3],
].map(([id, name, goal, fen, d, lv]) => ({ id, name, goal, fen, d, lv })).sort((a, b) => a.lv - b.lv)

export const MASTERS = [
  { id: 'opera', name: 'La partida de la Ópera', who: 'Morphy – Duque Karl y conde Isouard', y: 'París, 1858', side: 'w', from: 4, pgn: 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#' },
  { id: 'inmortal', name: 'La Inmortal', who: 'Anderssen – Kieseritzky', y: 'Londres, 1851', side: 'w', from: 20, pgn: 'e4 e5 f4 exf4 Bc4 Qh4+ Kf1 b5 Bxb5 Nf6 Nf3 Qh6 d3 Nh5 Nh4 Qg5 Nf5 c6 g4 Nf6 Rg1 cxb5 h4 Qg6 h5 Qg5 Qf3 Ng8 Bxf4 Qf6 Nc3 Bc5 Nd5 Qxb2 Bd6 Bxg1 e5 Qxa1+ Ke2 Na6 Nxg7+ Kd8 Qf6+ Nxf6 Be7#' },
  { id: 'siempreviva', name: 'La Siempreviva', who: 'Anderssen – Dufresne', y: 'Berlín, 1852', side: 'w', from: 20, pgn: 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O d3 Qb3 Qf6 e5 Qg6 Re1 Nge7 Ba3 b5 Qxb5 Rb8 Qa4 Bb6 Nbd2 Bb7 Ne4 Qf5 Bxd3 Qh5 Nf6+ gxf6 exf6 Rg8 Rad1 Qxf3 Rxe7+ Nxe7 Qxd7+ Kxd7 Bf5+ Ke8 Bd7+ Kf8 Bxe7#' },
  { id: 'siglo', name: 'La partida del siglo', who: 'D. Byrne – Fischer', y: 'Nueva York, 1956', side: 'b', from: 21, pgn: 'Nf3 Nf6 c4 g6 Nc3 Bg7 d4 O-O Bf4 d5 Qb3 dxc4 Qxc4 c6 e4 Nbd7 Rd1 Nb6 Qc5 Bg4 Bg5 Na4 Qa3 Nxc3 bxc3 Nxe4 Bxe7 Qb6 Bc4 Nxc3 Bc5 Rfe8+ Kf1 Be6 Bxb6 Bxc4+ Kg1 Ne2+ Kf1 Nxd4+ Kg1 Ne2+ Kf1 Nc3+ Kg1 axb6 Qb4 Ra4 Qxb6 Nxd1 h3 Rxa2 Kh2 Nxf2 Re1 Rxe1 Qd8+ Bf8 Nxe1 Bd5 Nf3 Ne4 Qb8 b5 h4 h5 Ne5 Kg7 Kg1 Bc5+ Kf1 Ng3+ Ke1 Bb4+ Kd1 Bb3+ Kc1 Ne2+ Kb1 Nc3+ Kc1 Rc2#' },
  { id: 'kasparov', name: 'La perla de Wijk aan Zee', who: 'Kasparov – Topálov', y: 'Wijk aan Zee, 1999', side: 'w', from: 40, pgn: 'e4 d6 d4 Nf6 Nc3 g6 Be3 Bg7 Qd2 c6 f3 b5 Nge2 Nbd7 Bh6 Bxh6 Qxh6 Bb7 a3 e5 O-O-O Qe7 Kb1 a6 Nc1 O-O-O Nb3 exd4 Rxd4 c5 Rd1 Nb6 g3 Kb8 Na5 Ba8 Bh3 d5 Qf4+ Ka7 Rhe1 d4 Nd5 Nbxd5 exd5 Qd6 Rxd4 cxd4 Re7+ Kb6 Qxd4+ Kxa5 b4+ Ka4 Qc3 Qxd5 Ra7 Bb7 Rxb7 Qc4 Qxf6 Kxa3 Qxa6+ Kxb4 c3+ Kxc3 Qa1+ Kd2 Qb2+ Kd1 Bf1 Rd2 Rd7 Rxd7 Bxc4 bxc4 Qxh8 Rd3 Qa8 c3 Qa4+ Ke1 f4 f5 Kc1 Rd2 Qa7' },
]
