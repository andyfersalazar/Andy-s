/* Contenido del juego: rivales, curso, logros, misiones, cosméticos. */
const DATA = {
  bots: [
    { id: 'pipo', name: 'Pipo', title: 'Peón curioso', elo: 400, glyph: 'p', c1: '#5ee7a0', c2: '#1c9c6b', depth: 1, noise: 260, time: 300,
      hi: '¡Hola! Acabo de aprender cómo se mueve el caballo… creo.', win: '¡Bien jugado! Me comiste todo 😅', lose: '¡Gané! ¿De verdad? ¡Mamá, mira!', cap: ['¡Ay, mi pieza!', 'Eso no lo vi venir…'], chk: ['¿Jaque? ¿Eso es malo?'] },
    { id: 'lola', name: 'Lola', title: 'Torre traviesa', elo: 650, glyph: 'r', c1: '#ffd36e', c2: '#f08a24', depth: 1, noise: 130, time: 300,
      hi: 'Me encantan las columnas abiertas. ¿Y a ti?', win: 'Vale, vale, esta vez ganas tú.', lose: '¡Torre arriba! Otra vez será.', cap: ['¡Toma ya!', 'Hmm, me la debía.'], chk: ['¡Uy, mi rey!'] },
    { id: 'tito', name: 'Tito', title: 'Alfil diagonal', elo: 900, glyph: 'b', c1: '#7cc8ff', c2: '#2f6fe0', depth: 2, noise: 90, time: 400,
      hi: 'Todo en la vida es cuestión de ángulos.', win: 'Tus diagonales eran mejores que las mías.', lose: 'La geometría nunca falla.', cap: ['Diagonal certera.', 'Lo tenía calculado… casi.'], chk: ['Interesante ángulo.'] },
    { id: 'kai', name: 'Kai', title: 'Caballero saltarín', elo: 1150, glyph: 'n', c1: '#ff9ad5', c2: '#c03b8c', depth: 2, noise: 45, time: 500,
      hi: 'En L, siempre en L. Prepárate para las horquillas.', win: 'Saltaste más alto que yo. Respeto.', lose: '¡Horquilla! Siempre caen.', cap: ['¡Salto y captura!', 'Esa dolió.'], chk: ['¡No me acorrales!'] },
    { id: 'rita', name: 'Rita', title: 'Reina estratega', elo: 1400, glyph: 'q', c1: '#c3a6ff', c2: '#6b4bd8', depth: 3, noise: 22, time: 700,
      hi: 'Juego posicional. Paciencia y estructura.', win: 'Partida de manual. Te has ganado mi respeto.', lose: 'La paciencia siempre gana.', cap: ['Material es material.', 'Esa no la había previsto.'], chk: ['Buen intento.'] },
    { id: 'rocco', name: 'Rocco', title: 'Rey de los finales', elo: 1700, glyph: 'k', c1: '#ffb199', c2: '#e0413a', depth: 4, noise: 10, time: 900,
      hi: 'Las partidas se ganan en el final. Ya lo verás.', win: 'Increíble. Pocos me ganan un final.', lose: 'Te lo dije: el final es mío.', cap: ['Simplifiquemos.', 'Hmm. Inesperado.'], chk: ['No me asustas.'] },
    { id: 'gala', name: 'Gala', title: 'Gran maestra', elo: 2000, glyph: 'q', c1: '#9ff3ff', c2: '#0f8fb3', depth: 5, noise: 3, time: 1400, boss: true,
      hi: 'He visto mil partidas como esta. Sorpréndeme.', win: 'Brillante. De verdad, brillante.', lose: 'Volverás más fuerte. Todos vuelven.', cap: ['Previsible.', '¿Un sacrificio? Veamos.'], chk: ['Calculado.'] },
    { id: 'oraculo', name: 'Oráculo', title: 'Jefe final', elo: 2300, glyph: 'k', c1: '#fff1a8', c2: '#b8860b', depth: 8, noise: 0, time: 2400, boss: true,
      hi: 'Veo todas tus jugadas antes de que las pienses.', win: '…No lo había visto. Imposible.', lose: 'Todo estaba escrito.', cap: ['Inevitable.', 'Una anomalía.'], chk: ['Ruido.'] }
  ],

  leagues: [
    { id: 'madera', name: 'Madera', min: 0, c1: '#d9a46b', c2: '#7a4a22', g: 'p' },
    { id: 'bronce', name: 'Bronce', min: 800, c1: '#f0b27a', c2: '#a0522d', g: 'n' },
    { id: 'plata', name: 'Plata', min: 1000, c1: '#f2f4f8', c2: '#8d99ae', g: 'b' },
    { id: 'oro', name: 'Oro', min: 1200, c1: '#ffe27a', c2: '#d4a017', g: 'r' },
    { id: 'platino', name: 'Platino', min: 1400, c1: '#b8fff1', c2: '#2bb5a0', g: 'r' },
    { id: 'diamante', name: 'Diamante', min: 1600, c1: '#b9d7ff', c2: '#3a6ff7', g: 'q' },
    { id: 'maestro', name: 'Maestro', min: 1900, c1: '#e9c2ff', c2: '#8a2be2', g: 'q' },
    { id: 'gm', name: 'Gran Maestro', min: 2200, c1: '#ffd1d1', c2: '#e0115f', g: 'k' }
  ],

  titles: [[1, 'Novato'], [5, 'Aprendiz'], [10, 'Táctico'], [15, 'Estratega'], [20, 'Experto'], [30, 'Maestro'], [40, 'Leyenda']],

  themes: [
    { id: 'clasico', name: 'Clásico', l: '#ecd9b9', d: '#b58863', lvl: 1 },
    { id: 'oceano', name: 'Océano', l: '#dce9f5', d: '#5d8fc2', lvl: 3, cost: 150 },
    { id: 'esmeralda', name: 'Esmeralda', l: '#eeeed2', d: '#769656', lvl: 6, cost: 200 },
    { id: 'marmol', name: 'Mármol', l: '#f3f1ee', d: '#9a9a9f', lvl: 10, cost: 300 },
    { id: 'coral', name: 'Coral', l: '#ffe6dc', d: '#e2775b', lvl: 14, cost: 350 },
    { id: 'neon', name: 'Neón', l: '#2a2f45', d: '#151827', lvl: 18, cost: 450, neon: true },
    { id: 'cristal', name: 'Cristal', l: 'rgba(255,255,255,.55)', d: 'rgba(255,255,255,.16)', lvl: 22, cost: 600, glass: true },
    { id: 'oro', name: 'Oro real', l: '#fff3c4', d: '#c9a227', lvl: 30, cost: 900 }
  ],

  quests: [
    { id: 'win1', txt: 'Gana 1 partida', goal: 1, ev: 'win', xp: 40, gems: 15 },
    { id: 'play3', txt: 'Juega 3 partidas', goal: 3, ev: 'game', xp: 40, gems: 15 },
    { id: 'puz5', txt: 'Resuelve 5 problemas', goal: 5, ev: 'puzzle', xp: 35, gems: 10 },
    { id: 'pstreak3', txt: 'Resuelve 3 problemas seguidos', goal: 3, ev: 'pstreak', xp: 45, gems: 15 },
    { id: 'lesson1', txt: 'Completa 1 lección', goal: 1, ev: 'lesson', xp: 30, gems: 10 },
    { id: 'lesson3s', txt: 'Consigue 3 estrellas en una lección', goal: 1, ev: 'lesson3', xp: 40, gems: 15 },
    { id: 'check5', txt: 'Da 5 jaques en partidas', goal: 5, ev: 'check', xp: 30, gems: 10 },
    { id: 'capt10', txt: 'Captura 10 piezas', goal: 10, ev: 'capture', xp: 30, gems: 10 },
    { id: 'castle', txt: 'Enroca en una partida', goal: 1, ev: 'castle', xp: 25, gems: 10 },
    { id: 'acc75', txt: 'Juega con 75% de precisión', goal: 1, ev: 'acc75', xp: 50, gems: 20 },
    { id: 'rush8', txt: 'Haz 8 puntos en Contrarreloj', goal: 8, ev: 'rush', xp: 50, gems: 20, max: true }
  ],

  achievements: [
    { id: 'first_game', name: 'Primer movimiento', d: 'Juega tu primera partida', tier: 0, g: 'p' },
    { id: 'first_win', name: 'Primera sangre', d: 'Gana tu primera partida', tier: 0, g: 'n' },
    { id: 'wins10', name: 'Veterano', d: 'Gana 10 partidas', tier: 1, g: 'r' },
    { id: 'wins50', name: 'Conquistador', d: 'Gana 50 partidas', tier: 2, g: 'q' },
    { id: 'giant', name: 'Matagigantes', d: 'Vence a un rival con 200+ de ELO más que tú', tier: 2, g: 'k' },
    { id: 'all_bots', name: 'Domador de bots', d: 'Vence a todos los rivales', tier: 3, g: 'k' },
    { id: 'oracle', name: 'Más allá del Oráculo', d: 'Vence al jefe final', tier: 3, g: 'k' },
    { id: 'flawless', name: 'Partida impecable', d: 'Gana con 90% de precisión o más', tier: 2, g: 'b' },
    { id: 'quick', name: 'Relámpago', d: 'Gana en menos de 25 jugadas', tier: 1, g: 'n' },
    { id: 'promote', name: 'Coronación', d: 'Corona un peón en una partida', tier: 0, g: 'q' },
    { id: 'enpassant', name: 'Al paso', d: 'Captura al paso en una partida', tier: 1, g: 'p', secret: true },
    { id: 'smother', name: 'La coz', d: 'Da mate con un caballo', tier: 2, g: 'n', secret: true },
    { id: 'pawnmate', name: 'Humillación', d: 'Da mate con un peón', tier: 3, g: 'p', secret: true },
    { id: 'draw', name: 'Diplomático', d: 'Consigue unas tablas', tier: 0, g: 'b' },
    { id: 'wstreak3', name: 'En racha', d: 'Gana 3 partidas seguidas', tier: 1, g: 'r' },
    { id: 'wstreak5', name: 'Imparable', d: 'Gana 5 partidas seguidas', tier: 2, g: 'q' },
    { id: 'streak3', name: 'Constancia', d: 'Racha de 3 días', tier: 0, g: 'p' },
    { id: 'streak7', name: 'Semana perfecta', d: 'Racha de 7 días', tier: 1, g: 'r' },
    { id: 'streak30', name: 'Disciplina de hierro', d: 'Racha de 30 días', tier: 3, g: 'k' },
    { id: 'puz10', name: 'Resolutor', d: 'Resuelve 10 problemas', tier: 0, g: 'b' },
    { id: 'puz50', name: 'Cazador de mates', d: 'Resuelve 50 problemas', tier: 1, g: 'q' },
    { id: 'puz200', name: 'Mente táctica', d: 'Resuelve 200 problemas', tier: 3, g: 'k' },
    { id: 'rush10', name: 'Contrarreloj', d: 'Haz 10 puntos en Contrarreloj', tier: 1, g: 'n' },
    { id: 'rush20', name: 'Velocista', d: 'Haz 20 puntos en Contrarreloj', tier: 3, g: 'q' },
    { id: 'unit1', name: 'Conoces las piezas', d: 'Completa la primera unidad', tier: 0, g: 'p' },
    { id: 'course', name: 'Graduado', d: 'Completa todo el curso', tier: 2, g: 'k' },
    { id: 'stars', name: 'Perfeccionista', d: 'Tres estrellas en todas las lecciones', tier: 3, g: 'q' },
    { id: 'lvl5', name: 'Subiendo', d: 'Alcanza el nivel 5', tier: 0, g: 'p' },
    { id: 'lvl10', name: 'Doble dígito', d: 'Alcanza el nivel 10', tier: 1, g: 'r' },
    { id: 'lvl25', name: 'Élite', d: 'Alcanza el nivel 25', tier: 3, g: 'k' },
    { id: 'elo1000', name: 'Plata pura', d: 'Llega a 1000 de ELO', tier: 1, g: 'b' },
    { id: 'elo1400', name: 'Platino', d: 'Llega a 1400 de ELO', tier: 2, g: 'r' },
    { id: 'elo1900', name: 'Maestría', d: 'Llega a 1900 de ELO', tier: 3, g: 'q' }
  ],

  units: [
    {
      id: 'u1', name: 'Las piezas', sub: 'Cómo se mueve cada una', c1: '#5ac8fa', c2: '#0a84ff',
      lessons: [
        { id: 'l_torre', name: 'La torre', g: 'r', steps: [
          { t: 'info', h: 'La torre', text: 'La torre se mueve en línea recta: arriba, abajo, izquierda o derecha, tantas casillas como quiera. No puede saltar piezas.', fen: '8/8/8/8/3R4/8/8/8 w - - 0 1', hl: ['d1','d2','d3','d5','d6','d7','d8','a4','b4','c4','e4','f4','g4','h4'] },
          { t: 'stars', text: 'Recoge las tres estrellas con la torre.', fen: '8/8/8/8/8/8/8/R7 w - - 0 1', stars: ['a5', 'e5', 'e8'], par: 3 },
          { t: 'stars', text: 'Esquiva los obstáculos: no se puede saltar.', fen: '8/8/3P4/8/8/1P6/8/R7 w - - 0 1', stars: ['a6', 'c6', 'c2', 'h2'], par: 4 }
        ] },
        { id: 'l_alfil', name: 'El alfil', g: 'b', steps: [
          { t: 'info', h: 'El alfil', text: 'El alfil se mueve en diagonal, tantas casillas como quiera. Cada alfil vive siempre en casillas del mismo color.', fen: '8/8/8/8/3B4/8/8/8 w - - 0 1', hl: ['a1','b2','c3','e5','f6','g7','h8','a7','b6','c5','e3','f2','g1'] },
          { t: 'stars', text: 'Recoge las estrellas con el alfil.', fen: '8/8/8/8/8/8/8/2B5 w - - 0 1', stars: ['e3', 'g5', 'd8'], par: 3 },
          { t: 'quiz', q: 'Un alfil que empieza en una casilla clara…', o: ['Puede llegar a cualquier casilla', 'Solo pisará casillas claras', 'Cambia de color en cada jugada'], a: 1, ex: 'Al moverse en diagonal, el alfil nunca cambia de color de casilla.' }
        ] },
        { id: 'l_dama', name: 'La dama', g: 'q', steps: [
          { t: 'info', h: 'La dama', text: 'La dama es la pieza más poderosa: combina la torre y el alfil. Se mueve en línea recta o en diagonal, tantas casillas como quiera.', fen: '8/8/8/8/3Q4/8/8/8 w - - 0 1', hl: ['d1','d2','d3','d5','d6','d7','d8','a4','b4','c4','e4','f4','g4','h4','a1','b2','c3','e5','f6','g7','h8','a7','b6','c5','e3','f2','g1'] },
          { t: 'stars', text: 'Recoge las estrellas con la dama.', fen: '8/8/8/8/8/8/8/3Q4 w - - 0 1', stars: ['d5', 'h5', 'e8'], par: 3 },
          { t: 'stars', text: 'Ahora en menos jugadas. Piensa en diagonales.', fen: '8/8/8/8/8/8/8/Q7 w - - 0 1', stars: ['g7', 'g2', 'b7', 'b2'], par: 4 }
        ] },
        { id: 'l_rey', name: 'El rey', g: 'k', steps: [
          { t: 'info', h: 'El rey', text: 'El rey es la pieza más importante, pero también lenta: se mueve una sola casilla en cualquier dirección. Si lo atrapan, pierdes la partida.', fen: '8/8/8/8/3K4/8/8/8 w - - 0 1', hl: ['c3','d3','e3','c4','e4','c5','d5','e5'] },
          { t: 'stars', text: 'Lleva al rey a recoger las estrellas.', fen: '8/8/8/8/8/8/8/4K3 w - - 0 1', stars: ['d2', 'c3', 'd4', 'e4'], par: 4 }
        ] },
        { id: 'l_caballo', name: 'El caballo', g: 'n', steps: [
          { t: 'info', h: 'El caballo', text: 'El caballo salta en forma de L: dos casillas en una dirección y una en perpendicular. Es la única pieza que puede saltar por encima de otras.', fen: '8/8/8/8/3N4/8/8/8 w - - 0 1', hl: ['c2','e2','b3','f3','b5','f5','c6','e6'] },
          { t: 'stars', text: 'Salta hasta las estrellas.', fen: '8/8/8/8/8/8/8/1N6 w - - 0 1', stars: ['c3', 'e4', 'f6'], par: 3 },
          { t: 'stars', text: 'El caballo salta por encima de todo.', fen: '8/8/8/8/8/PPP5/PNP5/PPP5 w - - 0 1', stars: ['d3', 'e5', 'g4'], par: 3 }
        ] },
        { id: 'l_peon', name: 'El peón', g: 'p', steps: [
          { t: 'info', h: 'El peón', text: 'El peón avanza una casilla hacia delante (dos en su primera jugada) y captura en diagonal. Nunca retrocede.', fen: '8/8/8/8/8/3p1p2/4P3/8 w - - 0 1', hl: ['e3','e4','d3','f3'] },
          { t: 'stars', text: 'Avanza y captura para recoger las estrellas.', fen: '8/8/8/3p4/8/8/4P3/8 w - - 0 1', stars: ['e4', 'd5'], par: 2 },
          { t: 'stars', text: 'Abre camino capturando.', fen: '8/8/8/8/3p4/2p5/1P6/8 w - - 0 1', stars: ['c3', 'd4', 'd5'], par: 3 }
        ] }
      ]
    },
    {
      id: 'u2', name: 'Reglas especiales', sub: 'Enroque, coronación y al paso', c1: '#ffd60a', c2: '#ff9f0a',
      lessons: [
        { id: 'l_enroque', name: 'El enroque', g: 'k', steps: [
          { t: 'info', h: 'El enroque', text: 'Es la única jugada en la que mueves dos piezas: el rey avanza dos casillas hacia una torre y la torre salta a su lado. Protege al rey y activa la torre.', fen: 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', hl: ['g1','c1'] },
          { t: 'move', text: 'Enroca corto: mueve el rey dos casillas hacia la torre de h1.', fen: 'r3k2r/pppq1ppp/2np1n2/2b1p1B1/2B1P1b1/2NP1N2/PPPQ1PPP/R3K2R w KQkq - 0 1', ok: ['e1g1'] },
          { t: 'move', text: 'Ahora enroca largo, hacia la torre de a1.', fen: 'r3k2r/pppq1ppp/2np1n2/2b1p1B1/2B1P1b1/2NP1N2/PPPQ1PPP/R3K2R w KQkq - 0 1', ok: ['e1c1'] },
          { t: 'quiz', q: '¿Cuándo NO puedes enrocar?', o: ['Si el rey está en jaque', 'Si ya moviste un peón', 'Si es la primera jugada'], a: 0, ex: 'No se puede enrocar en jaque, a través de una casilla atacada, ni si el rey o esa torre ya se movieron.' }
        ] },
        { id: 'l_corona', name: 'Coronación', g: 'q', steps: [
          { t: 'info', h: 'Coronar un peón', text: 'Cuando un peón llega a la última fila se transforma en la pieza que elijas: dama, torre, alfil o caballo. Casi siempre, dama.', fen: '8/4P3/8/8/8/8/8/8 w - - 0 1', hl: ['e8'] },
          { t: 'move', text: 'Corona el peón.', fen: '8/4P3/8/8/k7/8/8/K7 w - - 0 1', ok: ['e7e8q', 'e7e8r', 'e7e8b', 'e7e8n'] },
          { t: 'mate', n: 1, text: 'Corona dando jaque mate.', fen: 'k7/2P5/1K6/8/8/8/8/8 w - - 0 1' }
        ] },
        { id: 'l_paso', name: 'Captura al paso', g: 'p', steps: [
          { t: 'info', h: 'Al paso', text: 'Si un peón rival avanza dos casillas y queda justo al lado de tu peón, puedes capturarlo como si hubiera avanzado solo una. Solo en la jugada inmediata.', fen: '8/8/8/3pP3/8/8/8/8 w - d6 0 1', hl: ['d6', 'd5'] },
          { t: 'move', text: 'El peón negro acaba de avanzar a d5. Captúralo al paso.', fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', ok: ['e5d6'] }
        ] },
        { id: 'l_tablas', name: 'Las tablas', g: 'b', steps: [
          { t: 'info', h: 'Tablas', text: 'Una partida termina en empate (tablas) por ahogado, por triple repetición, por la regla de las 50 jugadas o por material insuficiente para dar mate.', fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', hl: ['h8'] },
          { t: 'quiz', q: 'Le toca a las negras en el diagrama anterior: el rey no está en jaque pero no tiene jugadas legales. ¿Qué es?', o: ['Jaque mate', 'Ahogado (tablas)', 'Pierden turno'], a: 1, ex: 'Sin jugadas legales y sin estar en jaque es ahogado: la partida termina en tablas.' },
          { t: 'quiz', q: '¿Cuál de estos finales es tablas por material insuficiente?', o: ['Rey y torre contra rey', 'Rey y alfil contra rey', 'Rey y dama contra rey'], a: 1, ex: 'Con un solo alfil (o un solo caballo) es imposible forzar el mate.' }
        ] }
      ]
    },
    {
      id: 'u3', name: 'Jaque y mate', sub: 'Atacar al rey y ganar', c1: '#ff6482', c2: '#ff2d55',
      lessons: [
        { id: 'l_jaque', name: 'Dar jaque', g: 'r', steps: [
          { t: 'info', h: 'Jaque', text: 'Das jaque cuando atacas al rey rival. Tu oponente está obligado a resolverlo en su siguiente jugada.', fen: '4k3/8/8/8/8/8/8/4R1K1 w - - 0 1', hl: ['e8'] },
          { t: 'check', text: 'Da jaque con la torre.', fen: '4k3/8/8/8/8/8/8/R5K1 w - - 0 1' },
          { t: 'check', text: 'Da jaque con el caballo.', fen: '4k3/8/8/8/4N3/8/8/6K1 w - - 0 1' }
        ] },
        { id: 'l_defensa', name: 'Salir del jaque', g: 'k', steps: [
          { t: 'quiz', q: '¿De qué tres formas se puede responder a un jaque?', o: ['Mover el rey, bloquear o capturar la pieza atacante', 'Enrocar, mover un peón o rendirse', 'Solo moviendo el rey'], a: 0, ex: 'Apártate, interpón una pieza o captura al atacante.' },
          { t: 'move', text: 'Tu rey está en jaque. Captura a la dama atacante.', fen: '4k3/8/8/8/8/8/4q3/3QK3 w - - 0 1', ok: ['d1e2', 'e1e2'] },
          { t: 'move', text: 'Bloquea el jaque interponiendo una pieza.', fen: '4r1k1/8/8/8/8/8/3B1PPP/6K1 w - - 0 1', ok: ['d2e1'] }
        ] },
        { id: 'l_mate1', name: 'Mate en 1', g: 'q', steps: [
          { t: 'info', h: 'Jaque mate', text: 'Es jaque mate cuando el rey está en jaque y no hay ninguna forma de salvarlo. Es el objetivo del ajedrez.', fen: '6Rk/6pp/8/8/8/8/8/6K1 b - - 0 1', hl: ['g8', 'h8'] },
          { t: 'mate', n: 1, text: 'Da mate en 1: el pasillo.', fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1' },
          { t: 'mate', n: 1, text: 'Da mate en 1 con la dama.', fen: '7k/8/6K1/8/8/8/8/Q7 w - - 0 1' },
          { t: 'mate', n: 1, text: 'Da mate en 1.', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 4 4' }
        ] },
        { id: 'l_mate2', name: 'Mate en 2', g: 'r', steps: [
          { t: 'info', h: 'Pensar dos jugadas', text: 'A veces el mate necesita una preparación: una jugada que obliga al rival, y después el golpe final. Busca jaques, capturas y amenazas.', fen: '6k1/5ppp/8/8/8/8/5PPP/1R1R2K1 w - - 0 1', hl: ['b8', 'd8'] },
          { t: 'mate', n: 2, text: 'Mate en 2 con las dos torres.', fen: 'r5k1/5ppp/8/8/8/1R6/5PPP/1R4K1 w - - 0 1' },
          { t: 'mate', n: 2, text: 'Mate en 2: la escalera.', fen: '7k/8/8/8/8/8/8/R5RK w - - 0 1' }
        ] }
      ]
    },
    {
      id: 'u4', name: 'Tácticas', sub: 'Horquillas, clavadas y más', c1: '#64d2ff', c2: '#30b0c7',
      lessons: [
        { id: 'l_horquilla', name: 'La horquilla', g: 'n', steps: [
          { t: 'info', h: 'Horquilla', text: 'Una horquilla es un ataque doble: una pieza ataca dos piezas rivales a la vez. El rival solo puede salvar una. El caballo es el rey de las horquillas.', fen: 'r3k3/2N5/8/8/8/8/8/4K3 b - - 0 1', hl: ['c7', 'a8', 'e8'] },
          { t: 'line', text: 'Haz una horquilla al rey y la torre, y gana material.', fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', line: ['d5c7', 'e8e7', 'c7a8'] },
          { t: 'line', text: 'La dama también hace horquillas. Gana la torre.', fen: 'r5k1/6pp/8/8/8/8/5PPP/3Q2K1 w - - 0 1', line: ['d1d5', 'g8h8', 'd5a8'] }
        ] },
        { id: 'l_clavada', name: 'La clavada', g: 'b', steps: [
          { t: 'info', h: 'Clavada', text: 'Clavas una pieza cuando no puede moverse sin dejar expuesta otra más valiosa detrás. Si lo que hay detrás es el rey, ¡ni siquiera es legal moverla!', fen: '4k3/3p4/2n5/1B6/8/8/8/4K3 w - - 0 1', hl: ['b5', 'c6', 'e8'] },
          { t: 'move', text: 'Clava el caballo de c6 contra el rey.', fen: '4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', ok: ['f1b5'] },
          { t: 'line', text: 'Clava la dama contra el rey y gánala.', fen: '3qk3/8/8/8/8/8/8/R3K3 w - - 0 1', line: ['a1d1', 'e8e7', 'd1d8'] }
        ] },
        { id: 'l_ensartada', name: 'La ensartada', g: 'b', steps: [
          { t: 'info', h: 'Ensartada', text: 'Es una clavada al revés: atacas una pieza valiosa que, al apartarse, deja expuesta otra detrás.', fen: '8/1q6/8/8/4k3/8/6B1/K7 b - - 0 1', hl: ['g2', 'e4', 'b7'] },
          { t: 'line', text: 'Da jaque al rey en diagonal y gana la dama.', fen: '8/1q6/8/8/4k3/7B/8/K7 w - - 0 1', line: ['h3g2', 'e4e3', 'g2b7'] }
        ] },
        { id: 'l_descubierto', name: 'Ataque a la descubierta', g: 'r', steps: [
          { t: 'info', h: 'Descubierta', text: 'Al mover una pieza destapas el ataque de otra que estaba detrás. Si la pieza que mueves también ataca, son dos amenazas a la vez.', fen: '4k3/8/8/8/8/8/4N3/4R1K1 w - - 0 1', hl: ['e1', 'e8'] },
          { t: 'line', text: 'Mueve el caballo descubriendo jaque y a la vez ataca la dama.', fen: '4k3/8/8/1q6/8/8/4N3/4R1K1 w - - 0 1', line: ['e2c3', 'e8d7', 'c3b5'] }
        ] }
      ]
    },
    {
      id: 'u5', name: 'Mates clásicos', sub: 'Patrones que todo jugador conoce', c1: '#bf5af2', c2: '#5e5ce6',
      lessons: [
        { id: 'l_pastor', name: 'Mate del pastor', g: 'q', steps: [
          { t: 'info', h: 'El mate del pastor', text: 'Es la trampa más famosa para principiantes: la dama y el alfil atacan el punto débil f7. Apréndelo para que nunca te lo hagan.', fen: 'r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4', hl: ['f7', 'c4'] },
          { t: 'line', text: 'Juega el mate del pastor con blancas.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', line: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7'] },
          { t: 'quiz', q: '¿Cuál es la mejor defensa contra Dh5 en esa trampa?', o: ['Cf6, atacando la dama', 'g6 o De7, protegiendo f7', 'Mover el rey'], a: 1, ex: 'Defiende f7 primero (g6 o De7). Cf6 parece natural, ¡pero permite el mate!' }
        ] },
        { id: 'l_pasillo', name: 'Mate del pasillo', g: 'r', steps: [
          { t: 'info', h: 'Mate del pasillo', text: 'Un rey encerrado tras sus propios peones es vulnerable a una torre o dama en la última fila.', fen: '3R2k1/5ppp/8/8/8/8/8/6K1 b - - 0 1', hl: ['d8', 'g8'] },
          { t: 'mate', n: 1, text: 'Mate del pasillo.', fen: '1k6/ppp5/8/8/8/8/8/4R1K1 w - - 0 1' },
          { t: 'mate', n: 2, text: 'Elimina al defensor y da mate.', fen: '1r4k1/5ppp/8/8/8/8/4RPPP/4R1K1 w - - 0 1' }
        ] },
        { id: 'l_coz', name: 'Mate de la coz', g: 'n', steps: [
          { t: 'info', h: 'La coz', text: 'El rey está tan rodeado de sus propias piezas que un solo caballo le da mate. Es uno de los mates más bellos.', fen: '6rk/5Npp/8/8/8/8/8/6K1 b - - 0 1', hl: ['f7', 'h8'] },
          { t: 'mate', n: 1, text: 'Da el mate de la coz.', fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1' },
          { t: 'mate', n: 2, text: 'El sacrificio de Philidor: mate en 2.', fen: '5r1k/6pp/7N/8/2Q5/8/6PP/6K1 w - - 0 1' }
        ] },
        { id: 'l_kq', name: 'Rey y dama', g: 'q', steps: [
          { t: 'info', h: 'Rey y dama contra rey', text: 'Empuja al rey rival al borde con tu dama, sin ahogarlo, y acerca tu rey para dar el mate final. Usa la pista si te atascas.', fen: '8/8/8/3k4/8/8/8/3QK3 w - - 0 1', hl: ['d1', 'd5'] },
          { t: 'win', text: 'Da jaque mate en menos de 20 jugadas.', fen: '8/8/8/3k4/8/8/8/3QK3 w - - 0 1', max: 20 }
        ] }
      ]
    },
    {
      id: 'u6', name: 'Estrategia', sub: 'Aperturas y buenos hábitos', c1: '#30d158', c2: '#00a86b',
      lessons: [
        { id: 'l_valor', name: 'Valor de las piezas', g: 'p', steps: [
          { t: 'info', h: 'Cuánto vale cada pieza', text: 'Peón 1, caballo 3, alfil 3, torre 5, dama 9. El rey no tiene precio. Úsalo para decidir si un cambio te conviene.', fen: '8/8/8/8/8/8/8/QRBNP3 w - - 0 1', hl: [] },
          { t: 'quiz', q: '¿Qué cambio te conviene más?', o: ['Tu torre por su alfil', 'Tu alfil por su torre', 'Tu dama por su torre'], a: 1, ex: 'Entregar 3 puntos por 5 es ganar "la calidad".' },
          { t: 'move', text: 'Captura la pieza más valiosa que puedas.', fen: '4k3/8/2r1q3/3P4/5n2/8/8/4KB2 w - - 0 1', ok: ['d5e6'] }
        ] },
        { id: 'l_apertura', name: 'Principios de apertura', g: 'n', steps: [
          { t: 'info', h: 'Tres reglas de oro', text: 'Controla el centro con peones, desarrolla caballos y alfiles pronto, y enroca para poner a salvo al rey. No muevas la dama demasiado pronto.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', hl: ['d4', 'e4', 'd5', 'e5'] },
          { t: 'move', text: 'Juega una buena primera jugada central.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', ok: ['e2e4', 'd2d4', 'c2c4', 'g1f3'] },
          { t: 'move', text: 'Desarrolla una pieza menor hacia el centro.', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', ok: ['g1f3', 'b1c3', 'f1c4', 'f1b5'] },
          { t: 'quiz', q: '¿Qué conviene hacer en las primeras jugadas?', o: ['Sacar la dama a atacar', 'Mover el mismo caballo varias veces', 'Desarrollar piezas y enrocar'], a: 2, ex: 'Cada jugada de apertura debe sacar una pieza nueva o mejorar el centro.' }
        ] },
        { id: 'l_rp', name: 'Rey y peón', g: 'p', steps: [
          { t: 'info', h: 'La regla del cuadrado', text: 'Traza un cuadrado desde el peón hasta la casilla de coronación. Si el rey rival puede entrar en él, alcanza al peón. Si no, el peón corona.', fen: '8/8/8/8/P7/8/5k2/8 w - - 0 1', hl: ['a4', 'a8', 'd8', 'd4'] },
          { t: 'quiz', q: 'Blancas mueven. ¿Alcanza el rey negro de f2 al peón de a4?', o: ['Sí, lo alcanza', 'No, el peón corona'], a: 1, ex: 'El cuadrado va de a4 a d8. Tras a5 el rey necesita estar en ese cuadrado y no llega a tiempo.' },
          { t: 'win', text: 'Corona el peón y da mate. ¡Usa tu rey!', fen: '8/8/8/4k3/8/4K3/4P3/8 w - - 0 1', max: 40 }
        ] }
      ]
    }
  ]
};
if (typeof module !== 'undefined') module.exports = DATA;
