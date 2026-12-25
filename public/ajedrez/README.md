# Tempo

Aplicación web móvil para jugar y aprender ajedrez. JavaScript modular sin dependencias de compilación: se abre tal cual desde cualquier servidor estático.

| Archivo | Qué hace |
| --- | --- |
| `js/fx.js` | Resortes, trayectorias, partículas, sonido sintetizado y vibración. Un único bucle de animación que se detiene en reposo |
| `js/board.js` | Tablero: toque, arrastre con imán, teclado, premovimiento, coronación, marcas y flechas |
| `js/engine.js` | Stockfish en un Web Worker, cola de búsquedas y niveles de fuerza |
| `js/play.js`, `review.js`, `train.js`, `learn.js`, `home.js` | Pantallas |
| `js/data-*.js`, `data/` | Curso, aperturas, finales, partidas, ejercicios y piezas |
| `sw.js` | Uso sin conexión |

Herramientas en `tools/ajedrez`: `mina.mjs` genera ejercicios, `junta.mjs` los une, `verifica.mjs` comprueba todo el contenido con Stockfish, `torneo.mjs` compara a los rivales y `prueba.cjs` recorre la aplicación en un navegador.

Desarrollo: `python3 -m http.server -d public` y abrir `/ajedrez/`.

## Licencias

Stockfish 10 y parte de los juegos de piezas son GPL, así que el conjunto se distribuye bajo GPL-3.0 (`engine/COPYING.txt`). chess.js, BSD-2. Código fuente del motor: https://github.com/niklasf/stockfish.js

Piezas, tomadas de lichess.org: Clásica, Marfil y Coral, Colin M. L. Burnett (GPLv2+; las dos últimas recoloreadas) · Mérida y Nogal, Armando Hernández Marroquín (GPLv2+; Nogal recoloreada) · Moderna, Maxime Chupin (GPLv3+) · Torneo, Alexis Luengas (Apache 2.0) · Fantasía y Celta, Maurizio Monge (MIT) · Bolsillo, RhosGFX (CC0) · Papel, Nikolay Anzarov (CC BY 4.0).
