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
| 1900 | 42,4 % | 55,7 % | 56,8 % |

Maia aporta casi todo el parecido humano; los rasgos sirven para dar a cada rival su carácter y su punto débil.

## Resultados de las mediciones

Datos completos en `docs/mediciones.json` y `docs/torneo.json`. Se repiten con `npm run measure` y `tools/tournament.sh`.

| Área | Límite | Resultado |
|---|---|---|
| Primera señal visual (procesador ×4 más lento, 1,6 Mb/s, 150 ms) | ≤ 0,5 s | 0,24 s |
| Inicio utilizable, mismas condiciones | ≤ 1,5 s | 1,15 s (peor de 5: 1,16 s) |
| Siguientes aperturas | ≤ 0,5 s | 0,24 s (peor de 9: 0,28 s) |
| Animaciones, procesador ×4 más lento | 60 fps, ningún fotograma > 34 ms | 60 fps al mover, capturar, arrastrar y abrir hojas; 59,5 al cambiar de pestaña. Peor fotograma: 33,3 ms |
| Consejo del entrenador (interfaz ×4 más lenta) | ≤ 1 s | 0,64 s (peor de 14: 0,66 s) |
| Nilo: piezas regaladas a la vista | < 1 % | 0,05 % de 1.894 jugadas (2,1 % contando ataques lejanos, su punto débil) |
| Orden de rivales | cada uno supera al anterior, ≥ 30 partidas | se cumple en las nueve parejas |
| Ejercicios | 100 % verificados | 7.852 de 7.852 |

| Pareja | Partidas | Gana – tablas – pierde | Puntos |
|---|---|---|---|
| Lola – Nilo | 32 | 22 – 7 – 3 | 80 % |
| Bruno – Lola | 32 | 29 – 1 – 2 | 92 % |
| Carmen – Bruno | 32 | 25 – 2 – 5 | 81 % |
| Mateo – Carmen | 40 | 31 – 2 – 7 | 80 % |
| Inés – Mateo | 40 | 34 – 4 – 2 | 90 % |
| Tomás – Inés | 32 | 25 – 4 – 3 | 84 % |
| Valeria – Tomás | 32 | 25 – 3 – 4 | 83 % |
| Akira – Valeria | 32 | 25 – 6 – 1 | 88 % |
| Vera – Akira | 32 | 27 – 5 – 0 | 92 % |

En el torneo Vera juega con 120.000 nodos por jugada como máximo; en la app, con hasta 350.000.

## Limitaciones conocidas

- **El Elo de los rivales es aproximado.** El orden está medido con partidas entre vecinos; la cifra es una estimación a partir de la banda de Lichess con la que se ajustó cada uno (y el Elo de Lichess suele ser más alto que el de la federación).
- **El sonido es una síntesis de madera**, no una grabación.
- **La carga se midió en un servidor local** con 1,6 Mb/s, 150 ms de ida y vuelta y procesador 4 veces más lento. No incluye el tiempo de resolver el nombre del dominio ni de abrir la conexión segura, que en un alojamiento real suma algo a la primera visita.
- **El consejo se midió con solo la interfaz ralentizada:** Chromium no frena los workers. En un móvil modesto el motor llega menos hondo en el mismo tiempo.
- **iPhone:** Safari no permite vibrar desde la web.
- **Por probar en un teléfono real:** sensación al arrastrar, volumen y timbre del sonido, vibración, calor y batería en partidas largas, instalación en iOS y Android, y lector de pantalla (TalkBack y VoiceOver).
- **Fuera de esta versión:** partidas en línea en tiempo real, cuentas y pagos.

## Regenerar datos

- Ejercicios: `tools/select-puzzles.py` elige de la base de Lichess, `tools/verify-puzzles.ts` los comprueba con Stockfish y `tools/build-puzzles.ts` escribe `public/data/`.
- Contenido: `node tools/verify-content.ts` comprueba lecciones, finales, aperturas y partidas maestras.
- Rivales: `tools/fit-human.ts` ajusta los pesos, `tools/tournament.sh carpeta` enfrenta a los vecinos y `node tools/combine.ts carpeta/*.log` resume el resultado.
- Iconos y tipografía: `npm run build` los genera; `node tools/build-icons.ts` rehace el icono de la app.
- Capturas: `node tools/shots.ts carpeta "hoy,jugar" "360x640,390x844,1280x800" "claro,oscuro"`.

## Licencia

GPL-3.0-or-later, porque incluye Stockfish y Maia. Detalle de cada componente en [`licenses/LEEME.md`](licenses/LEEME.md) y en la app, en Ajustes → Licencias.
