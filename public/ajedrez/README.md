# Tempo

Aplicación web móvil para jugar y aprender ajedrez. El código fuente está en `js/*.js`; la página carga `js/app.js`, que es ese código unido y comprimido. **Tras cambiar cualquier archivo**, ejecuta `node tools/ajedrez/empaqueta.mjs` (necesita `esbuild`): actualiza `app.js`, los retos diarios y la versión de la caché. Con `--check` solo comprueba.

| Archivo | Qué hace |
| --- | --- |
| `js/fx.js` | Resortes, trayectorias, partículas, sonido sintetizado y vibración. Un único bucle de animación que se detiene en reposo |
| `js/board.js` | Tablero: toque, arrastre con imán, teclado, premovimiento, coronación, marcas y flechas |
| `js/engine.js` | Stockfish 10 (rivales, arranque inmediato) y Stockfish 18 ligero (análisis), niveles de fuerza y estilos de juego |
| `js/ideas.js` | Explica jugadas con hechos comprobables y les asigna un tema |
| `js/coach.js` | Entrenador: ideas, amenazas, jugadas que evitar, preguntas, planes, voz y radiografía de la posición |
| `js/icons.js` | Iconos de Tabler Icons (MIT), generados con `tools/ajedrez/iconos.mjs` |
| `js/review.js` | Revisión: historia de la partida, momentos clave, causas de cada error y reintento en el tablero |
| `js/armar.js` | Editor de posiciones y resolución de ejercicios propios comprobados con el motor |
| `js/path.js` | Camino por etapas y plan del día según los fallos |
| `js/mail.js` | Partidas por mensaje: las jugadas viajan en el enlace, sin servidor |
| `js/scenes.js` | Celebraciones a pantalla completa |
| `js/madera.js` | Sonido de las piezas: golpe de madera por síntesis modal |
| `js/rival.js` | Cómo decide cada rival: lo que ve a simple vista, sus costumbres y lo que se le escapa. Se mide con `tools/ajedrez/naturalidad.mjs` y `torneo.mjs` |
| `js/play.js`, `review.js`, `train.js`, `learn.js`, `home.js`, `progreso.js` | Pantallas. Hoy (qué hago ahora), Jugar, Entrenar (camino y explorar) y Progreso (partidas, qué corregir, ajustes) |
| `js/data-*.js`, `data/` | Curso, aperturas, finales, partidas, ejercicios y piezas |
| `sw.js` | Uso sin conexión |

Herramientas en `tools/ajedrez`: `mina.mjs` genera ejercicios, `junta.mjs` los une, `verifica.mjs` comprueba todo el contenido con Stockfish, `prueba-coach.mjs` pasa el entrenador por posiciones al azar, `torneo.mjs` compara a los rivales y `prueba.cjs` recorre la aplicación en un navegador.

Desarrollo: `python3 -m http.server -d public` y abrir `/ajedrez/`.

## Licencias

Stockfish 10 y parte de los juegos de piezas son GPL, así que el conjunto se distribuye bajo GPL-3.0 (`engine/COPYING.txt`). chess.js, BSD-2. Código fuente de los motores: https://github.com/niklasf/stockfish.js (10) y https://github.com/nmrugg/stockfish.js (18)

Las piezas Tempo y Cobre son propias (`tools/ajedrez/piezas-tempo.mjs`). Las demás, tomadas de lichess.org: Clásica, Marfil y Coral, Colin M. L. Burnett (GPLv2+; las dos últimas recoloreadas) · Mérida y Nogal, Armando Hernández Marroquín (GPLv2+; Nogal recoloreada) · Moderna, Maxime Chupin (GPLv3+) · Torneo, Alexis Luengas (Apache 2.0) · Fantasía y Celta, Maurizio Monge (MIT) · Bolsillo, RhosGFX (CC0) · Papel, Nikolay Anzarov (CC BY 4.0).

Tipografía Onest (SIL Open Font License 1.1), © The Onest Project Authors, reducida a los caracteres del español.
