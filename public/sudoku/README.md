# Sudoku Odisea

Juego de sudoku para móvil con 18 variantes, un mapa de mundos con forma de sudoku, retos diarios, rachas, logros, economía y temas visuales. JavaScript puro (módulos ES), SVG y WebAudio. No usa dependencias ni necesita compilarse. Funciona sin conexión como PWA.

## Cómo jugar en local

```bash
python3 -m http.server 8000 --directory public
# abre http://localhost:8000/sudoku/  (añade ?unlock=1 para desbloquear todo)
```

Con `npm run build`, Vite copia `public/sudoku/` a `dist/sudoku/`. Así, el flujo actual de GitHub Pages lo publica en `/Andy-s/sudoku/`.

## Variantes

| Tablero I · Fundamentos | Tablero II · Maestría |
|---|---|
| Clásico (4×4 → 6×6 → 9×9) | Killer |
| Diagonal X | Termo |
| Hyper / Windoku | Flecha |
| Par-Impar | Kropki |
| Irregular (Jigsaw) | Sándwich |
| Consecutivo | Killer X (fusión) |
| Mayor-Menor | Kropki Irregular (fusión) |
| Anti-Rey | Termo-Flecha (fusión) |
| Anti-Caballo | Caos (combinaciones aleatorias) |

## Academia

Tiene 29 lecciones interactivas organizadas en 16 cursos: Fundamentos, Técnicas intermedias, Técnicas avanzadas, uno por cada variante y Fusiones y Caos. Cada ejercicio se extrae de un sudoku real que se genera en ese momento. `js/core/techniques.js` busca un caso verificado de la técnica, como un único lugar, un par desnudo, un X-Wing o un XY-Wing, y el tablero lo anota con rayos, aros, marcas y tachones. Gracias a eso, «Otro ejemplo» puede dar casos nuevos sin fin. Las lecciones combinan explicaciones con ejercicios de tocar casillas, elegir dígitos y responder preguntas, además de prácticas reales. Completarlas da cinturones (de blanco a negro), monedas, XP y logros.

## Arquitectura

```
js/core/      motor (independiente de la UI, se puede probar con Node)
  solver.js     propagación de restricciones con máscaras de bits y búsqueda MRV
  generator.js  solución → pistas de la variante → excavación con unicidad garantizada
  variants.js   catálogo: reglas, colores, iconos y flags de cada variante
  techniques.js técnicas humanas (singles, subconjuntos, intersecciones, X/XY-Wing)
  rng.js        PRNG con semilla (mulberry32): mismos niveles y el mismo reto diario en todos los dispositivos
js/academy/   currículo (lessons.js) y extractor de ejemplos reales (examples.js)
js/game/      progresión: niveles, desbloqueos, perfil persistente y logros
js/ui/        render SVG del tablero, partida, pantallas, audio procedural y efectos
```

- **Generación:** cada puzzle se genera en tiempo real a partir de una semilla, en unos 6 ms de media. Siempre tiene solución única. En Fácil y Medio, además, se puede resolver solo con lógica (singles), sin adivinar.
- **Diseño de niveles:** cada mundo es una caja de 3×3 con la curva *enseñar → practicar → giro → jefe*. Su dificultad por nivel es F, F, M, M, M, D, D, D y Experto (jefe ×1.5).
- **Estrellas:** completar el nivel, no cometer errores y terminar por debajo del tiempo objetivo.
- **Reto diario:** la variante rota cada día y la dificultad sube de lunes (Fácil) a domingo (Experto). Hay cofres al alcanzar rachas de 3, 7, 14 y 30 días.
