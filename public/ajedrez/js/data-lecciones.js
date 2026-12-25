// Curso. Tipos de paso: info · stars (recoge estrellas) · s (secuencia de jugadas) · do (cualquiera vale) · q (pregunta) · play (contra el motor) · theme (ejercicios reales)
const only = p => p + ' w - - 0 1'
export const UNITS = [
  { id: 'piezas', name: 'Las piezas', pc: 'N', d: 'Cómo se mueve y cuánto vale cada una', L: [
    { id: 'torre', name: 'La torre', steps: [
      { t: 'La torre avanza en línea recta: filas y columnas, tantas casillas como quiera. Recoge las estrellas.', fen: only('8/8/8/8/8/8/8/R7'), stars: ['a6', 'f6'] },
      { t: 'No puede saltar por encima de otras piezas. Rodea los peones.', fen: only('8/8/8/3P4/8/3R1P2/8/8'), stars: ['a3', 'a8', 'h8'] },
      { t: 'Captura ocupando la casilla del rival. Come el peón que está sin defensa.', fen: '4k3/8/3p4/2p5/8/8/7p/2R1K3 w - - 0 1', do: ['c1c5'], bad: 1, ok: 'Cuidado: ese peón lo defiende el de d6.' },
      { t: 'Ahora sí: ¿qué peón se come gratis?', fen: '4k3/8/3p4/2p5/7R/8/7p/4K3 w - - 0 1', do: ['h4h2'], ok: 'Bien. Antes de capturar, mira siempre quién defiende.' }] },
    { id: 'alfil', name: 'El alfil', steps: [
      { t: 'El alfil corre en diagonal y nunca cambia de color de casilla.', fen: only('8/8/8/8/8/8/8/2B5'), stars: ['g5', 'd8', 'a5'] },
      { t: 'Dos alfiles juntos cubren todo el tablero. Usa el que toque.', fen: only('8/8/8/8/8/8/8/2B2B2'), stars: ['b5', 'h6', 'e8'] },
      { t: 'Hay un caballo sin defensa en la diagonal. Cómetelo.', fen: '4k3/8/8/8/7n/8/8/2B1K1B1 w - - 0 1', fix: '4k3/8/7n/8/8/8/8/2B1K3 w - - 0 1', do: ['c1h6'], ok: 'El alfil golpea desde muy lejos.' }] },
    { id: 'dama', name: 'La dama', steps: [
      { t: 'La dama suma torre y alfil: es la pieza más poderosa. Recoge las estrellas.', fen: only('8/8/8/8/8/8/8/3Q4'), stars: ['d7', 'h3', 'c3'] },
      { t: 'Vale tanto que perderla suele costar la partida. ¿Qué captura es segura?', fen: '4k3/2p5/1p1p4/8/3Q3b/8/8/4K3 w - - 0 1', fix: '4k3/2p5/1p1p4/8/3Q3n/8/8/4K3 w - - 0 1', do: ['d4h4'], ok: 'Exacto: los peones de b6 y d6 estaban defendidos por c7.' }] },
    { id: 'caballo', name: 'El caballo', steps: [
      { t: 'El caballo salta en L: dos casillas en una dirección y una al lado. Siempre cae en el color contrario.', fen: only('8/8/8/8/8/8/8/1N6'), stars: ['c3', 'd5', 'f6'] },
      { t: 'Es la única pieza que salta sobre las demás.', fen: only('8/8/8/8/2PPP3/2PNP3/2PPP3/8'), stars: ['f4', 'g6'] },
      { t: 'En el centro controla ocho casillas; en la esquina, solo dos. ¿Dónde rinde más?', fen: only('8/8/8/3N4/8/8/8/N7'), hl: [['d5', 'good'], ['a1', 'bad']], q: ['En d5', 'En a1'], a: 0, ok: '«Caballo en el borde, dolor de cabeza».' }] },
    { id: 'peon', name: 'El peón', steps: [
      { t: 'El peón avanza una casilla, o dos si aún no se ha movido. Avanza dos.', fen: '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', free: 1, do: ['e2e4'], ok: 'Nunca retrocede: cada avance es definitivo.' },
      { t: 'Avanza de frente pero captura en diagonal.', fen: '4k3/8/8/3n4/4P3/8/8/4K3 w - - 0 1', do: ['e4d5'], ok: 'De frente no puede comer: si hay una pieza delante, queda bloqueado.' }] },
    { id: 'rey', name: 'El rey', steps: [
      { t: 'El rey da un paso en cualquier dirección. Si cae, se acaba la partida.', fen: only('8/8/8/8/8/8/8/4K3'), stars: ['e2', 'f3', 'g4'] },
      { t: 'Nunca puede entrar en una casilla atacada. Solo hay una captura legal: encuéntrala.', fen: '4k3/8/8/8/1b6/8/3p1p2/4K3 w - - 0 1', do: ['e1f2'], ok: 'El peón de d2 lo defendía el alfil.' }] },
    { id: 'valor', name: 'Cuánto valen', steps: [
      { t: 'Peón 1, caballo 3, alfil 3, torre 5, dama 9. Sirve para saber si un cambio te conviene.', fen: '3qk3/8/8/8/8/8/8/RNBQK3 w - - 0 1', q: ['Doy una torre por un alfil', 'Doy un alfil por una torre'], a: 1, ok: 'Ganas dos puntos. A eso se le llama «ganar la calidad».' },
      { t: 'Tu caballo puede tomar dos piezas. Elige la mejor.', fen: '4k3/8/2r3b1/4N3/8/8/8/4K3 w - - 0 1', do: ['e5c6'], ok: 'La torre vale más que el alfil.' }] }] },
  { id: 'reglas', name: 'Reglas clave', pc: 'K', d: 'Jaque, mate, enroque y jugadas especiales', L: [
    { id: 'jaque', name: 'Salir del jaque', steps: [
      { t: 'Tu rey está en jaque. Primera salida: capturar a quien ataca.', fen: '4k3/8/8/8/8/8/4r3/4K3 w - - 0 1', do: ['e1e2'], ok: 'La torre no tenía defensa.' },
      { t: 'Segunda salida: interponer una pieza.', fen: '6k1/8/8/8/8/8/3B2PP/r6K w - - 0 1', do: ['d2c1', 'd2e1'], ok: 'El alfil hace de escudo.' },
      { t: 'Tercera salida: mover el rey.', fen: '6k1/5ppp/8/8/8/8/5PP1/r5K1 w - - 0 1', do: ['g1h2'], ok: 'Si ninguna de las tres sirve, es jaque mate.' }] },
    { id: 'mate', name: 'Jaque mate', steps: [
      { t: 'El rey negro está encerrado por sus propios peones. Remata.', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', do: ['d1d8'], ok: 'Mate del pasillo: el más frecuente en partidas reales.' },
      { t: 'La dama, apoyada por su rey, da mate pegada al rival.', fen: '6k1/1Q6/5K2/8/8/8/8/8 w - - 0 1', do: ['b7g7'], ok: 'El «beso de la dama».' },
      { theme: 'mate1', n: 3, t: 'Ahora tú: mate en una.' }] },
    { id: 'ahogado', name: 'Ahogado y tablas', steps: [
      { t: 'Juegan negras. No están en jaque, pero no tienen ninguna jugada legal. ¿Qué pasa?', fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', q: ['Ganan blancas', 'Tablas por ahogado'], a: 1, ok: 'Con gran ventaja, deja siempre una casilla libre al rey rival… hasta el mate.' },
      { t: 'Da mate sin ahogar.', fen: '7k/8/6K1/8/8/8/8/5Q2 w - - 0 1', do: ['f1f8'], ok: '¡Bien! Df7 habría sido ahogado.' },
      { t: '¿Cuál de estos casos NO es tablas?', fen: '8/8/4k3/8/8/4K3/8/8 w - - 0 1', q: ['Triple repetición', 'Solo quedan los reyes', 'Perder la dama'], a: 2, ok: 'También hay tablas por 50 jugadas sin capturas ni avances de peón.' }] },
    { id: 'enroque', name: 'El enroque', steps: [
      { t: 'Mueve el rey dos casillas hacia la torre y esta salta al otro lado. Enroca corto.', fen: 'r3k2r/pppq1ppp/2npbn2/2b1p3/2B1P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 0 1', free: 1, do: ['e1g1'], ok: 'Rey a salvo y torre en juego en una sola jugada.' },
      { t: 'También puedes hacerlo hacia el otro lado: enroque largo.', fen: 'r3k2r/pppq1ppp/2npbn2/2b1p3/2B1P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 0 1', free: 1, do: ['e1c1'], ok: 'La torre queda ya en la columna d.' },
      { t: '¿Pueden enrocar las blancas?', fen: '4k3/8/8/8/8/5r2/8/4K2R w K - 0 1', ar: [['f3', 'f1', 'b']], q: ['Sí', 'No'], a: 1, ok: 'El rey no puede pasar por una casilla atacada, ni enrocar estando en jaque.' }] },
    { id: 'especial', name: 'Al paso y coronar', steps: [
      { t: 'El peón negro acaba de avanzar dos casillas y quedó junto al tuyo. Cómelo al paso, en diagonal.', fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2', do: ['e5d6'], ok: 'Solo se puede en la jugada inmediata.' },
      { t: 'Al llegar al final, el peón se convierte. Corona dama.', fen: '8/P6k/8/8/8/8/8/K7 w - - 0 1', do: ['a7a8q'], ok: 'Casi siempre dama… casi.' },
      { t: 'Aquí la dama no es lo mejor. ¿Qué pieza da jaque y ataca a la dama a la vez?', fen: '8/4k1P1/7q/8/8/8/P7/1K6 w - - 0 1', s: 'g7g8n e7f7 g8h6', ok: 'Coronar caballo con doble ataque. Precioso.' }] }] },
  { id: 'mates', name: 'Mates esenciales', pc: 'Q', d: 'Técnicas para rematar', L: [
    { id: 'escalera', name: 'La escalera', steps: [
      { t: 'Dos torres empujan al rey fila a fila. Una corta, la otra da jaque.', fen: '7k/R7/8/8/8/8/8/1R4K1 w - - 0 1', do: ['b1b8'], ok: 'Una controla la séptima; la otra, la octava.' },
      { t: 'Hazlo desde el principio contra el motor.', fen: '8/8/8/4k3/8/8/8/RR4K1 w - - 0 1', play: 'mate', max: 20 }] },
    { id: 'dyr', name: 'Dama y rey', steps: [
      { t: 'La dama encierra al rey a un salto de caballo de distancia, y tu rey se acerca. Dale mate.', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', play: 'mate', max: 25 }] },
    { id: 'tyr', name: 'Torre y rey', steps: [
      { t: 'Con los reyes enfrentados, la torre remata en el borde.', fen: '3k4/8/3K4/8/8/8/8/7R w - - 0 1', do: ['h1h8'], ok: 'Esta imagen es tu meta.' },
      { t: 'Corta con la torre, acerca el rey y repite hasta llegar a ella.', fen: '8/8/8/4k3/8/8/8/4K2R w - - 0 1', play: 'mate', max: 40 }] },
    { id: 'pasillo', name: 'El pasillo', steps: [
      { t: 'La última fila está débil. Combina para llegar.', fen: '3r2k1/5ppp/8/8/8/8/3R1PPP/3R2K1 w - - 0 1', s: 'd2d8', ok: 'Dos atacantes contra un defensor: nadie puede recapturar.' },
      { theme: 'pasillo', n: 3, t: 'Busca la última fila.' }] },
    { id: 'coz', name: 'Mate de la coz', steps: [
      { t: 'El rey, ahogado por sus propias piezas, muere ante un caballo.', fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', do: ['g5f7'], ok: 'Solo el caballo puede hacer esto.' },
      { t: 'Ahora fuérzalo: sacrifica la dama para que la torre encierre a su rey.', fen: 'r4r1k/6pp/7N/8/8/1Q6/8/6K1 w - - 0 1', s: 'b3g8 f8g8 h6f7', ok: 'El legado de Philidor, conocido desde hace siglos.' }] },
    { id: 'pastor', name: 'Mate del pastor', steps: [
      { t: 'Blancas amenazan Dxf7 mate. Defiéndete.', fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', do: ['g7g6', 'd8e7', 'd8f6'], ar: [['h5', 'f7', 'b'], ['c4', 'f7', 'b']], ok: 'g6 es la más útil: defiende y echa a la dama.' },
      { t: 'La dama vuelve a amenazar f7. Desarrolla con provecho.', fen: 'r1bqkbnr/pppp1p1p/2n3p1/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR b KQkq - 1 4', do: ['g8f6'], ok: 'Desarrollas, defiendes y pronto molestarás a la dama con Cd4.' }] }] },
  { id: 'tactica', name: 'Táctica', pc: 'B', d: 'Los golpes que deciden partidas', L: [
    { id: 'horquilla', name: 'Doble ataque', steps: [
      { t: 'Una pieza ataca a dos a la vez y el rival solo puede salvar una.', fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', s: 'd5c7 e8d7 c7a8', ok: 'Con jaque es todavía más fuerte.' },
      { t: 'Hasta un peón puede hacerlo.', fen: '4k3/pp6/8/2b1r3/8/2P5/3P1PPP/R5K1 w - - 0 1', do: ['d2d4'], ok: 'Alfil y torre atacados por un punto de material.' },
      { theme: 'horquilla', n: 3, t: 'Encuentra el doble ataque.' }] },
    { id: 'clavada', name: 'La clavada', steps: [
      { t: 'Una pieza clavada no puede moverse sin exponer a otra más valiosa. Clava la dama.', fen: '4k3/8/2q5/8/P7/8/5PP1/5BK1 w - - 0 1', do: ['f1b5'], ok: 'La dama no puede apartarse: detrás está el rey.' },
      { t: 'Lo mismo en una columna.', fen: '4k3/4q3/8/8/8/8/8/R4K2 w - - 0 1', do: ['a1e1'], ok: 'Tu rey defiende la torre, así que cambias torre por dama.' },
      { theme: 'clavada', n: 3, t: 'Busca piezas alineadas.' }] },
    { id: 'enfilada', name: 'La enfilada', steps: [
      { t: 'Clavada al revés: la pieza valiosa está delante y, al apartarse, cae la de atrás.', fen: '4q3/8/4k3/8/8/8/8/R5K1 w - - 0 1', s: 'a1e1 e6d6 e1e8', ok: 'Jaque, se aparta, y te llevas la dama.' },
      { theme: 'enfilada', n: 3, t: 'Alinea y golpea.' }] },
    { id: 'descubierta', name: 'Ataque a la descubierta', steps: [
      { t: 'Al apartar el caballo, la torre da jaque. Elige el salto que además gana la dama.', fen: '4k3/8/8/4N3/3q4/8/8/4R2K w - - 0 1', do: ['e5c6', 'e5f3'], ok: 'Dos amenazas en una jugada, y una es jaque.' },
      { t: 'Réti – Tartakower, 1910. Atrae al rey y remata con jaque doble.', fen: 'rnb1kb1r/pp3ppp/2p5/4q3/4n3/3Q4/PPPB1PPP/2KR1BNR w kq - 0 9', s: 'd3d8 e8d8 d2g5 d8c7 g5d8', ok: 'Contra el jaque doble solo se puede mover el rey.' },
      { theme: 'descubierta', n: 2, t: 'Abre la línea.' }] },
    { id: 'defensor', name: 'Eliminar al defensor', steps: [
      { t: 'El caballo de f6 es lo único que evita Dxh7 mate. Quítalo de en medio.', fen: 'r4rk1/ppp2ppp/5n2/6B1/8/3Q4/PPB2PPP/6K1 w - - 0 1', s: 'g5f6 g7f6 d3h7', ok: 'Pregúntate siempre: ¿qué pieza sostiene todo?' },
      { theme: 'sacrificio', n: 3, t: 'A veces cuesta material.' }] },
    { id: 'colgadas', name: 'Piezas sueltas', steps: [
      { t: 'La mayoría de partidas entre aficionados se deciden por piezas sin defensa. Entrena el ojo.', theme: 'colgada', n: 5 }] }] },
  { id: 'apertura', name: 'La apertura', pc: 'P', d: 'Principios que valen para todas', L: [
    { id: 'centro', name: 'Domina el centro', steps: [
      { t: 'Desde el centro las piezas llegan a todas partes. Ocúpalo con un peón.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', do: ['e2e4', 'd2d4'], hl: [['e4', 'good'], ['d4', 'good'], ['e5', 'good'], ['d5', 'good']], ok: 'Además abre paso a tus piezas.' },
      { t: 'El rival regaló el centro. Toma todo el espacio.', fen: 'rnbqkbnr/1ppppppp/p7/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', do: ['d2d4'], ok: 'Dos peones centrales juntos: el sueño de la apertura.' }] },
    { id: 'desarrollo', name: 'Desarrolla con tiempo', steps: [
      { t: 'Saca una pieza y ataca algo a la vez.', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', do: ['g1f3'], ok: 'Ataca e5 y prepara el enroque.' },
      { t: 'La dama negra salió demasiado pronto. Gana un tiempo.', fen: 'rnb1kbnr/ppp1pppp/8/3q4/8/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3', do: ['b1c3'], ok: 'Desarrollas y la dama tiene que volver a moverse.' },
      { t: '¿Qué conviene hacer antes?', fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', q: ['Mover otra vez el mismo caballo', 'Enrocar', 'Avanzar el peón de h'], a: 1, ok: 'Piezas fuera, rey seguro, torres conectadas. En ese orden.' }] },
    { id: 'castigo', name: 'Castiga los errores', steps: [
      { t: 'Mate de Légal: la clavada del alfil es falsa. Ignórala.', fen: 'rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5', s: 'f3e5 g4d1 c4f7 e8e7 c3d5', ok: 'Tres piezas menores contra un rey en el centro.' },
      { t: 'Las negras copiaron tu jugada en la Petrov. ¿Cómo aprovechas el caballo de e4?', fen: 'rnbqkb1r/pppp1ppp/8/4N3/4n3/8/PPPP1PPP/RNBQKB1R w KQkq - 0 4', do: ['d1e2'], ok: 'Si el caballo se va, Cc6 descubre jaque y gana la dama.' }] }] },
  { id: 'estrategia', name: 'Estrategia', pc: 'R', d: 'Qué hacer cuando no hay táctica', L: [
    { id: 'columnas', name: 'Columnas y séptima', steps: [
      { t: 'Las torres necesitan columnas abiertas, sin peones. Ocupa una.', fen: 'r4rk1/ppp2ppp/8/8/8/8/PPP2PPP/R4RK1 w - - 0 1', do: ['a1d1', 'f1d1', 'f1e1', 'a1e1'], ok: 'Quien domina la columna decide dónde se juega.' },
      { t: 'La entrada en séptima ataca peones y encierra al rey.', fen: '6k1/pp3pp1/7p/8/8/8/PP3PPP/3R2K1 w - - 0 1', do: ['d1d7'], ok: 'Una torre en séptima suele valer un peón.' }] },
    { id: 'puesto', name: 'Puestos avanzados', steps: [
      { t: 'Una casilla que ningún peón rival puede atacar es un hogar para tu caballo.', fen: 'r2q1rk1/pp3pbp/3p2p1/4p3/4P3/2N5/PPP2PPP/R2Q1RK1 w - - 0 1', do: ['c3d5'], ok: 'Desde d5 domina el tablero y nadie puede echarlo.' }] },
    { id: 'peones', name: 'Estructura de peones', steps: [
      { t: 'Un peón pasado no tiene peones rivales que lo frenen. ¿Cuál es?', fen: '6k1/pp3ppp/8/3P4/8/8/PP3PPP/6K1 w - - 0 1', q: ['El de a2', 'El de d5', 'El de g2'], a: 1, ok: 'Los pasados se empujan; los del rival se bloquean.' },
      { t: 'El peón negro de d5 está aislado: no hay peones que lo apoyen. Bloquéalo con una pieza.', fen: 'r2q1rk1/pp3ppp/2n2n2/3p4/8/2N1PN2/PP3PPP/R2Q1RK1 w - - 0 1', do: ['f3d4'], ok: 'El caballo es el mejor bloqueador: su fuerza no se reduce.' },
      { t: 'Ruptura clásica: tres contra tres. ¿Cómo creas un pasado?', fen: '7k/ppp5/8/PPP5/8/8/8/7K w - - 0 1', s: 'b5b6 a7b6 c5c6 b7c6 a5a6', ok: 'Entregas dos peones para que el tercero corone.' }] },
    { id: 'alfiles', name: 'Buen y mal alfil', steps: [
      { t: 'Los peones negros están en casillas claras. ¿Cómo es su alfil de casillas claras?', fen: '6k1/3b1p2/4p1p1/3pP1Pp/3P3P/3B1K2/8/8 w - - 0 1', q: ['Malo: sus peones lo tapan', 'Bueno: los defiende'], a: 0, ok: 'Coloca tus peones en el color contrario al de tu alfil.' },
      { t: 'Tienes ventaja de una pieza. ¿Qué te conviene?', fen: 'r2q1rk1/ppp2ppp/2n5/8/8/2N2N2/PPP2PPP/R2Q1RK1 w - - 0 1', q: ['Cambiar piezas', 'Cambiar peones'], a: 0, ok: 'Con menos piezas, la ventaja pesa más. Conserva peones para poder coronar.' }] }] },
  { id: 'finales', name: 'Finales', pc: 'K', d: 'Donde se ganan los puntos', L: [
    { id: 'oposicion', name: 'La oposición', steps: [
      { t: 'El rey va delante del peón. Gana terreno.', fen: '4k3/8/8/4K3/4P3/8/8/8 w - - 0 1', free: 1, do: ['e5e6', 'e5d6', 'e5f6'], ok: 'Rey en sexta delante de su peón: siempre gana.' },
      { t: 'Reyes enfrentados y le toca a él: tienes la oposición. Corona y da mate.', fen: '4k3/8/4K3/8/4P3/8/8/8 w - - 0 1', play: 'mate', max: 40 }] },
    { id: 'cuadrado', name: 'La regla del cuadrado', steps: [
      { t: 'Imagina un cuadrado desde el peón hasta la coronación. Si el rey no entra, no llega. Mueven blancas: ¿corona?', fen: '8/8/8/P6k/8/8/8/K7 w - - 0 1', hl: ['a5', 'b5', 'c5', 'd5', 'a6', 'd6', 'a7', 'd7', 'a8', 'b8', 'c8', 'd8'].map(s => [s, 'good']), q: ['Sí', 'No'], a: 0, ok: 'Sin contar jugadas, de un vistazo.' },
      { t: 'El estudio de Réti: el rey persigue dos metas a la vez y salva lo imposible. Empieza.', fen: '7K/8/k1P5/7p/8/8/8/8 w - - 0 1', do: ['h8g7'], ok: 'En diagonal se acerca a los dos peones. ¡Tablas!' }] },
    { id: 'lucena', name: 'El puente de Lucena', steps: [
      { t: 'Tu rey está delante del peón pero no puede salir por los jaques. Prepara el puente en la cuarta fila.', fen: '3K4/3P2k1/8/8/8/8/2r5/5R2 w - - 0 1', do: ['f1f4'], ok: 'La torre tapará el último jaque. Es el final más importante.' },
      { t: 'Termínalo contra el motor.', fen: '3K4/3P2k1/8/8/5R2/8/8/2r5 w - - 0 1', play: 'mate', max: 60 }] },
    { id: 'philidor', name: 'La defensa de Philidor', steps: [
      { t: 'Tu torre vigilaba la sexta fila. El peón ya avanzó: ahora baja a dar jaques por detrás.', fen: '4k3/R7/4P2r/3K4/8/8/8/8 b - - 0 1', do: ['h6h1', 'h6h2', 'h6h3'], ok: 'Su rey ya no tiene dónde esconderse. Tablas.' },
      { t: '¿Por qué funciona?', fen: '4k3/R7/3KP3/8/8/8/8/7r b - - 0 1', q: ['El peón ya no tapa los jaques', 'La torre blanca está mal'], a: 0, ok: 'Sexta fila primero, por detrás después.' }] }] },
  { id: 'maestro', name: 'Nivel maestro', pc: 'Q', d: 'Cálculo, ataque y método', L: [
    { id: 'calculo', name: 'Jugadas candidatas', steps: [
      { t: 'Antes de calcular, haz una lista corta. ¿En qué orden miras las jugadas?', fen: 'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 7', q: ['Jaques, capturas, amenazas', 'Las que más me gustan', 'Los movimientos de peón'], a: 0, ok: 'Lo forzado se calcula mejor porque hay menos respuestas.' },
      { theme: 'mate2', n: 3, t: 'Calcula hasta el final antes de tocar.' }, { theme: 'mate3', n: 2, t: 'Una jugada más lejos.' }] },
    { id: 'griego', name: 'El regalo griego', steps: [
      { t: 'Alfil en d3, caballo en f3, peón en e5 y rey enrocado sin el caballo de f6. Ya sabes qué hacer.', fen: 'rnbq1rk1/pppn1ppp/4p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 0 1', s: 'd3h7 g8h7 f3g5 h7g8 d1h5', ok: 'Documentado desde el siglo XVII y sigue ganando partidas.' }] },
    { id: 'opera', name: 'El remate de la Ópera', steps: [
      { t: 'Morphy, París, 1858. Entrega lo que haga falta para abrir la columna.', fen: '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16', s: 'b3b8 d7b8 d1d8', ok: 'Todas las piezas blancas participaron en el mate.' },
      { theme: 'sacrificio', n: 3, t: 'Ahora, tus propios sacrificios.' }] },
    { id: 'metodo', name: 'Pensar como un maestro', steps: [
      { t: 'El rival acaba de mover. ¿Primera pregunta?', fen: 'r2q1rk1/ppp1bppp/2np1n2/4p3/2B1P1b1/2NP1N2/PPP1QPPP/R1B2RK1 w - - 0 8', q: ['¿Cuál es mi plan?', '¿Qué amenaza?', '¿Cuánto tiempo me queda?'], a: 1, ok: 'La mitad de los errores graves vienen de no hacerse esta pregunta.' },
      { t: 'No ves táctica ni amenazas. ¿Qué haces?', fen: 'r2q1rk1/ppp1bppp/2np1n2/4p3/2B1P1b1/2NP1N2/PPP1QPPP/R1B2RK1 w - - 0 8', q: ['Mejorar mi peor pieza', 'Cambiar por cambiar', 'Atacar igualmente'], a: 0, ok: 'La torre de a1 y el alfil de c1 aún no juegan.' },
      { t: '¿Cómo se progresa más rápido?', fen: 'r2q1rk1/ppp1bppp/2np1n2/4p3/2B1P1b1/2NP1N2/PPP1QPPP/R1B2RK1 w - - 0 8', q: ['Memorizando aperturas', 'Jugando sin parar', 'Táctica diaria y revisar tus derrotas'], a: 2, ok: 'Juega, analiza y repite tus errores hasta que dejen de serlo. Esta app está hecha para eso.' }] }] },
]
for (const u of UNITS) for (const l of u.L) for (const s of l.steps) { if (s.fix) { s.fen = s.fix; delete s.fix } }
// «bad: 1» describe un paso-trampa que se sustituye por una pregunta
const trap = UNITS[0].L[0].steps[2]; Object.assign(trap, { t: '¿Es buena idea comer el peón de c5?', q: ['Sí', 'No'], a: 1 }); delete trap.do; delete trap.bad
export const LESSONS = UNITS.flatMap(u => u.L.map(l => Object.assign(l, { unit: u })))
