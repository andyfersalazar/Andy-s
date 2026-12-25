# Tempo

Aplicación web en español, pensada para el móvil, para jugar y aprender ajedrez: diez rivales que se equivocan como personas (y uno que se adapta), un entrenador que explica el porqué, revisión de partidas, más de 7.000 ejercicios verificados, lecciones, aperturas, finales, partidas maestras y un editor de posiciones. Sin cuentas, publicidad ni rastreo.

## Ejecutar, probar y desplegar

Requiere Node 22.18 o posterior.

```sh
npm install
npm run dev        # desarrollo, en http://localhost:5173
npm run check      # tipos
npm test           # pruebas unitarias
npm run build      # genera dist/
npm run e2e        # recorridos en Chromium sobre dist/ (necesita Playwright)
npm run measure    # carga, fotogramas y consejo sobre dist/ → docs/mediciones.json
node tools/serve.ts 4173   # sirve dist/ en local, con gzip
```

**Desplegar:** `dist/` son archivos estáticos con rutas relativas. Vale cualquier alojamiento con HTTPS (GitHub Pages, Netlify, Cloudflare Pages…), también en una subcarpeta. HTTPS es necesario para instalarla y usarla sin conexión. No hay servidor ni variables de entorno.

## Arquitectura, en pocas líneas

- **Archivos estáticos** (Vite + TypeScript + Preact) y un *service worker* propio. Sin servidor, porque no hay nada que guardar fuera del teléfono.
- **El tablero no usa framework:** mueve las piezas con `transform` y Web Animations. Ninguna animación espera a que se pinte la interfaz y todas se pueden interrumpir.
- **Tres motores, en Web Workers:** uno propio y ligero que responde al instante; las redes **Maia** (entrenadas con partidas humanas), ejecutadas en JavaScript, para los rivales; y **Stockfish 19 lite** (1,8 MB), que se carga después y analiza.
- **Datos:** `localStorage` al momento; espejo, partidas y siete copias diarias en IndexedDB; copia en archivo o texto.

| Carpeta | Qué hay |
|---|---|
| `src/core` | Reglas, notación y partida |
| `src/engine` | Motor ligero, Maia, modelo humano, rivales y workers |
| `src/coach` | Explicaciones, consejo en vivo y revisión |
| `src/content` | Rivales, lecciones, aperturas, finales, partidas maestras, camino, buscador |
| `src/state` | Estado, copias, progreso y partida por mensaje |
| `src/board`, `src/ui` | Tablero, piezas, sonido y pantallas |
| `tools` | Generación de datos, verificación, torneos, mediciones y capturas |

**Preparada para crecer.** Una partida es solo una lista de jugadas (`Match` + `Game`) y el rival, una función que devuelve la siguiente. Para jugar en línea basta con sustituir `botMove` por otro transporte; `src/state/friend.ts` ya codifica partidas enteras en texto. Las cuentas podrían sincronizar el mismo objeto que hoy exporta `src/state/backup.ts`.

## Cómo juegan los rivales

Hasta 1850, cada jugada sale de una mezcla ajustada con partidas reales de Lichess: lo que una persona ve a simple vista (26 rasgos: capturas, piezas atacadas, recapturas, desarrollo, enroque…), la probabilidad que da Maia y una comprobación corta del motor. Los fallos son humanos: no ver un alfil lejano, olvidar una amenaza, no esperar un salto de caballo. Desde 2150, Stockfish propone y la red elige entre las jugadas casi iguales. No hay jugadas al azar.

Coincidencia con la jugada que hizo la persona en partidas que no se usaron para ajustar (`docs/humano-vs-maia.json`):

| Nivel | Solo rasgos y motor | Solo Maia | Mezcla (la que se usa) |
|---|---|---|---|
| 600 | 33,7 % | 42,9 % | 43,1 % |
| 900 | 35,5 % | 46,9 % | 47,7 % |
| 1100 | 37,2 % | 50,9 % | 49,8 % |
| 1300 | 36,4 % | 53,2 % | 53,4 % |
| 1500 | 39,1 % | 52,8 % | 53,2 % |
| 1700 | 38,2 % | 55,5 % | 55,2 % |

Maia aporta casi todo el parecido humano; los rasgos sirven para dar a cada rival su carácter y su punto débil.

## Resultados de las mediciones

<!-- RESULTADOS -->

## Limitaciones conocidas

<!-- LIMITES -->

## Regenerar datos

- Ejercicios: `tools/select-puzzles.py` elige de la base de Lichess, `tools/verify-puzzles.ts` los comprueba con Stockfish y `tools/build-puzzles.ts` escribe `public/data/`.
- Contenido: `node tools/verify-content.ts` comprueba lecciones, finales, aperturas y partidas maestras.
- Rivales: `tools/fit-human.ts` ajusta los pesos, `tools/tournament.sh carpeta` enfrenta a los vecinos.
- Iconos y tipografía: `npm run build` los genera; `node tools/build-icons.ts` rehace el icono de la app.
- Capturas: `node tools/shots.ts carpeta "hoy,jugar" "360x640,390x844,1280x800" "claro,oscuro"`.

## Licencia

GPL-3.0-or-later, porque incluye Stockfish y Maia. Detalle de cada componente en [`licenses/LEEME.md`](licenses/LEEME.md) y en la app, en Ajustes → Licencias.
