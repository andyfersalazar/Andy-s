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

### Preparado para después

- **Partidas en línea:** `Session` (`src/game/session.ts`) no sabe de dónde viene la jugada del rival; una partida remota sería otro modo que llama a `apply`. La partida por mensaje ya usa un formato compacto con suma de comprobación.
- **Cuentas:** todo el progreso es un único objeto con versión (`src/store/state.ts`) que se exporta entero; sincronizarlo es enviar ese objeto.
- **Pagos:** el catálogo (`src/train/catalog.ts`) es el único punto por el que pasa el contenido.

<!-- resultados -->

## Licencias

Tempo se distribuye con licencia GPL-3.0 porque incluye Stockfish. El detalle de motores, piezas, iconos y tipografía está en `public/licencias.txt` y en la aplicación, en *Ajustes → Licencias*.
