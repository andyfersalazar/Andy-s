# Gambito — ajedrez para móvil

App web *mobile-first* para jugar y aprender ajedrez. 100 % en el navegador: motor propio, sin servidor, sin cuentas.

```bash
cd chess
npm install
npm run dev            # desarrollo
npm test               # verifica motor (perft) y TODO el contenido de puzzles
npm run build          # dist/ (sitio estático, rutas relativas)
npm run build:single   # dist-single/index.html (un solo archivo autocontenido)
```

## Qué incluye

| Sección | Detalle |
|---|---|
| **Inicio** | Continuar aventura, reto del día, misiones diarias con recompensa, racha semanal, ELO con gráfica |
| **Retos** | Mapa serpenteante de 5 regiones (29 nodos con jefes): minijuegos de estrellas, mates en 1–3, tácticas, finales contra el motor y partidas de maestros |
| **Jugar** | Escalera de ELO con 12 bots con personalidad (250 → 2600), tiers, marcador «Tú», relojes 3+2 / 10 min, partida local a 2 jugadores |
| **Historia** | «La Crónica de las 64 Casillas»: 11 capítulos ilustrados (India s. VI → hoy), reliquias coleccionables, interludio del trigo de Sissa, réplicas de la Inmortal, la Ópera, Fischer 1956, Deep Blue 1997 |
| **Perfil** | Nivel/XP, estadísticas, 17 logros, reliquias, temas de tablero, ajustes de sonido/vibración/coordenadas/barra de evaluación |

## Arquitectura

```
src/
  engine/   motor 0x88 (alfa-beta, TT Zobrist, null-move, LMR, quiescencia, evaluación afilada)
            + Web Worker inline y cliente con promesas. Niveles "humanos" por ruido gaussiano y errores.
  board/    tablero táctil (tocar o arrastrar), ids estables de piezas → animación de deslizamiento,
            partículas de captura, flechas, selector de promoción; set de piezas SVG original
  data/     retos, capítulos de historia y bots (contenido declarativo por objetivos)
  lib/      reglas del minijuego de estrellas + BFS (récord y pistas), sonido WebAudio procedural, helpers
  state/    perfil persistente (localStorage): ELO Elo-K, XP/niveles, gemas, racha, misiones, logros
  screens/  Inicio, Mapa de retos, Escalera, Historia, Perfil, Partida, Ejecutor de retos, Onboarding
  ui/       kit de componentes (botones con física, hojas deslizables, confeti, contadores), escenas SVG
```

- **Contenido verificado**: `npm test` comprueba con el motor que cada mate es exactamente mate en N, que cada táctica es la mejor jugada y alcanza la ganancia, que los finales coronan, que los minijuegos tienen solución (BFS) y que todas las partidas históricas (PGN) son legales.
- **Retos por objetivo**, no por secuencia fija: en mates se acepta cualquier jugada que mantenga el mate forzado; el rival defiende con el motor.
- Sin assets externos salvo fuentes de Google (con *fallback* del sistema). Respeta `prefers-reduced-motion`.
