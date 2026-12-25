# Tempo

Aplicación web para jugar y aprender ajedrez desde el móvil, en español. Funciona sin conexión, sin cuentas y sin servidor: todo se guarda en el dispositivo.

## Ejecutar, probar y desplegar

Hace falta Node 20.19 o posterior.

```bash
cd tempo
npm install
npm run dev            # desarrollo en http://localhost:5173
npm run build          # comprueba tipos y deja la aplicación en dist/
npm run preview        # sirve dist/ en http://localhost:4173

npm test               # reglas, entrenador, progreso y contenido
npm run test:e2e       # recorridos completos en Chromium (requiere npm run build)
npm run medir          # criterios de rendimiento → resultados/mediciones.json
npm run capturas       # láminas en claro y oscuro → resultados/capturas/
npm run ejercicios:verificar   # comprueba con Stockfish el 100 % de los ejercicios
npm run ejercicios:importar -- lichess_db_puzzle.csv   # rehace el banco desde la base abierta de Lichess
npm run torneo         # torneo entre rivales → resultados/torneo.json
```

Las pruebas en navegador usan Playwright. Si no lo tienes instalado: `npm i -D playwright && npx playwright install chromium`.

**Desplegar.** `dist/` son archivos estáticos con rutas relativas: sirven en cualquier alojamiento con HTTPS y en cualquier subcarpeta. Para GitHub Pages está `.github/workflows/tempo.yml`, que publica solo en `/tempo/` y no toca el resto del sitio. Se lanza a mano desde *Actions → Publicar Tempo* (el archivo debe estar en la rama principal del repositorio) o al subir cambios a `main`.

## Arquitectura

- **Sin servidor.** Preact y señales, compilado con Vite. El CSS va dentro del HTML y cada pantalla se carga cuando hace falta: así la primera pantalla cabe en pocos kilobytes.
- **Dos motores en Web Workers.** Uno propio y ligero (`src/engine/`) responde al instante y da los consejos; Stockfish 19 (1,8 MB) se descarga después, en segundo plano, y se usa para revisar partidas, los finales y los rivales fuertes.
- **Datos en el dispositivo.** Ajustes y progreso en `localStorage`; partidas y una copia automática por día en IndexedDB. Se puede exportar y recuperar.
- **Sin conexión.** `scripts/build-sw.mjs` genera el service worker con la lista exacta de archivos. Una versión nueva espera y avisa: nunca recarga en mitad de una partida.

| Carpeta | Contenido |
|---|---|
| `src/core` | Reglas, notación y posición |
| `src/engine` | Motor ligero, trabajador y conexión con Stockfish |
| `src/rivals` | Rivales y su forma de decidir |
| `src/coach` | Amenazas, motivos tácticos y explicaciones |
| `src/game` | Partida, revisión y partida por mensaje |
| `src/train` | Ejercicios, plan diario, camino y buscador |
| `src/data` | Lecciones, aperturas, finales, partidas maestras y ejercicios |
| `src/store` | Progreso, copias y fechas |
| `src/ui`, `src/screens` | Tablero, piezas, sonido y pantallas |
| `scripts` | Generación de contenido, torneos y mediciones |

### Cómo juegan los rivales

Ninguno juega al azar. Cada decisión combina tres cosas:

1. **Lo que ve una persona de ese nivel:** capturas, piezas atacadas, recapturas, desarrollo, enroque, cercanía al rey. El peso de cada rasgo se ajustó con las predicciones de [Maia 3](https://github.com/CSSLab/maia-chess), un modelo entrenado con partidas humanas.
2. **Lo que calcula:** poca profundidad en los principiantes; Stockfish con presupuesto limitado en los avanzados.
3. **Lo que no ve:** líneas largas, respuestas silenciosas y su propio punto débil. Ese «punto ciego» es fijo durante toda la decisión, como en una persona, y no un sorteo por jugada.

Se comparó con usar Maia directamente. Maia imita mejor a una persona media de cada nivel, pero el modelo más pequeño ocupa 22 MB (más su intérprete), y no permite dar a cada rival un carácter y un punto débil que se puedan aprovechar. Por eso sirve para ajustar a los rivales y no se incluye en la aplicación.

Los guiones de ese ajuste están en `scripts/research/` y necesitan dos paquetes que no se instalan por defecto: `npm i --no-save maia3-js onnxruntime-node`.

### De dónde salen los ejercicios

De la [base abierta de Lichess](https://database.lichess.org/#puzzles) (CC0): posiciones de partidas reales con la dificultad medida por quienes las han resuelto. `scripts/import-lichess.ts` se queda con las mejor valoradas (90 % o más de aprobación y al menos 800 intentos), reparte por nivel y tema y descarta las que Stockfish no confirma con margen.

### Preparado para después

- **Partidas en línea:** `Session` (`src/game/session.ts`) no sabe de dónde viene la jugada del rival; una partida remota sería otro modo que llama a `apply`. La partida por mensaje ya usa un formato compacto con suma de comprobación.
- **Cuentas:** todo el progreso es un único objeto con versión (`src/store/state.ts`) que se exporta entero; sincronizarlo es enviar ese objeto.
- **Pagos:** el catálogo (`src/train/catalog.ts`) es el único punto por el que pasa el contenido.

<!-- resultados -->
## Resultados medidos

Medido el 25/12/2026 en Chromium de escritorio imitando un móvil: 360×640, procesador 4 veces más lento, 1,6 Mb/s y 150 ms de latencia. No sustituye a probarlo en un teléfono real. Se da siempre el peor de cinco intentos. Con el método más duro de Lighthouse, que encarece cada petición, la primera visita da 0,70 s y 1,55 s.

| Criterio | Límite | Resultado | |
|---|---|---|---|
| Primera señal visual | ≤ 0,5 s | 0,28 s desde que responde la red; 0,57 s si se suma abrir la conexión, solo en la primera visita | **en parte** |
| Inicio utilizable | ≤ 1,5 s | 0,83 s; 1,13 s sumando abrir la conexión | cumple |
| Siguientes aperturas | ≤ 0,5 s | 0,22 s (peor 0,25 s) | cumple |
| Animaciones, procesador 4× más lento | 60 fps, ninguno > 34 ms | 59,9 fps, el peor 33,3 ms | cumple |
| Consejo del entrenador | ≤ 1 s | 0,42 s (peor 0,69 s) en 40 consejos, con el navegador entero limitado al 25 % de un núcleo | cumple |
| Rival más débil: piezas regaladas a la vista | < 1 % | 0,22 % (6 de 2744 jugadas) | cumple |
| Orden de rivales | cada uno supera al anterior en ≥ 30 partidas | 9 de 9, con 36 o más partidas; el más justo, Inés a Bruno: 61,1 % | cumple |
| Ejercicios verificados | 100 % | 3352 de 3352 | cumple |

**Puntos débiles.** Con una amenaza de su tipo ya sobre el tablero, qué porcentaje de las veces no la para cada rival, y cuántas serían sin ese punto débil: Nico (ataques desde lejos), 38 % frente a 25 %; Tomás (saltos de caballo), 23 % frente a 3 %; Lucía (jaques), 23 % frente a 5 %. Son 150 posiciones por rival. Los demás puntos débiles son de estilo (no enrocarse, cambiar piezas, flojear en finales) y no se han medido.

Los datos completos están en `resultados/`, y las capturas en `resultados/capturas/`.

### Qué es aproximado

- **El Elo de los rivales.** El orden está comprobado; la cifra es orientativa. Se ajustó con predicciones de Maia 3, no con partidas contra personas.
- **El nivel táctico.** La dificultad de cada ejercicio es la medida en Lichess, donde las cifras van algo por encima del Elo de juego; la conversión entre ambas (× 0,85) es una estimación.
- **El sonido.** Imita la madera por síntesis; no son grabaciones.
<!-- /resultados -->

## Licencias

Tempo se distribuye con licencia GPL-3.0 porque incluye Stockfish. El detalle de motores, piezas, iconos y tipografía está en `public/licencias.txt` y en la aplicación, en *Ajustes → Licencias*.
