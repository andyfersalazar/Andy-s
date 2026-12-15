# Gambito — documento de diseño

App web móvil para **jugar y aprender ajedrez**, con estética Liquid Glass y un sistema de progresión pensado para que cada sesión de 3 a 10 minutos deje algo: experiencia, una misión, una racha o un rival nuevo.

- Jugar: `public/ajedrez/index.html` (un solo archivo, funciona sin conexión salvo las fuentes)
- Código fuente: `ajedrez/src/` → `node ajedrez/tools/build.js` genera el archivo final
- Validación: `node ajedrez/tools/validate.js` comprueba cada lección y problema contra el motor

---

## 1. Bucles de juego

| Bucle | Duración | Qué recibe el jugador |
|---|---|---|
| **Micro** — una jugada, un problema, un paso de lección | segundos | sonido, vibración, animación, «¡Correcto!», estrella recogida |
| **Sesión** — una partida, una lección o una Contrarreloj | 3–10 min | XP desglosada, ELO, precisión, misiones que avanzan |
| **Diario** — 3 misiones + cofre + racha + problema del día | 1 vez al día | gemas, protector de racha, 100 XP del cofre |
| **Meta** — niveles, ligas, torre de rivales, curso, logros | semanas | títulos, avatares, tableros, jefes, insignias legendarias |

Cada bucle alimenta al siguiente: una partida avanza misiones, las misiones abren el cofre, el cofre da gemas, las gemas compran tableros o protectores de racha.

## 2. Tres medidas de progreso, separadas a propósito

1. **Nivel (XP)** — mide *esfuerzo*. Siempre sube, nunca baja. Recompensa jugar, aunque pierdas.
2. **ELO de partidas** — mide *habilidad*. Sube y baja. Determina tu liga.
3. **ELO de problemas** — mide *visión táctica*. Independiente del anterior.

Separarlas evita el problema clásico: un jugador que pierde mucho sigue sintiendo progreso (nivel), y un jugador fuerte no puede «comprar» ELO a base de horas.

### Curva de niveles
XP necesaria para pasar del nivel *n* al *n+1*: `60 + 40·n^1.45`

| Nivel | XP para subir | Título |
|---|---|---|
| 1 | 100 | Novato |
| 5 | 473 | Aprendiz |
| 10 | 1 187 | Táctico |
| 15 | 2 090 | Estratega |
| 20 | 3 140 | Experto |
| 30 | 5 605 | Maestro |
| 40 | 8 475 | Leyenda |

Primeros niveles rápidos (enganche), después una pendiente suave. Cada subida da `20 + 5·nivel` gemas; los niveles 3, 6, 10, 14, 18, 22 y 30 desbloquean tableros y los 3, 5, 8 y 12 desbloquean avatares.

### Fuentes de XP

| Acción | XP |
|---|---|
| Victoria / tablas / derrota | 60 / 30 / 15 |
| Bonus por rival | `(ELO del rival − 300) / 25` |
| Bonus por precisión | `(precisión − 50) · 0,6` |
| Primera victoria del día | +50 |
| Racha de victorias | +10 % por victoria seguida (máx. +50 %) |
| Primera victoria contra un rival | +40 (jefes: +120) |
| Partida amistosa | todo ×0,5 |
| Lección (primera vez) | 20 + 5 por estrella |
| Problema clasificatorio | 8 + dificultad/150 |
| Contrarreloj | 6 por punto |
| Misión diaria | 25–50 |
| Cofre diario | 100 |

## 3. ELO y ligas

- Fórmula Elo estándar. **Factor K dinámico**: 50 durante 5 partidas de calibración, 36 bajo 1200, 28 bajo 1800, 20 después. Al empezar, el jugador elige su nivel (600 / 800 / 1000 / 1200) para no arrancar en el sitio equivocado.
- Antes de cada partida se muestra **lo que está en juego** (+X / ±Y / −Z). Saber cuánto puedes ganar convierte cada partida en una decisión.
- **Ligas**: Madera (0), Bronce (800), Plata (1000), Oro (1200), Platino (1400), Diamante (1600), Maestro (1900), Gran Maestro (2200).
- **Escudo de liga**: al ascender recibes 3 escudos. Mientras tengas escudos, una derrota no te baja de división. Esto elimina la ansiedad justo después del momento más feliz, y es cuando más abandonan los jugadores en otros juegos.

## 4. La torre de rivales

Ocho bots con personalidad, frases propias (saludo, captura, jaque, victoria, derrota) y fuerza real distinta:

| Rival | ELO | Profundidad | Ruido (centipeones) |
|---|---|---|---|
| Pipo, peón curioso | 400 | 1 | 260 |
| Lola, torre traviesa | 650 | 1 | 130 |
| Tito, alfil diagonal | 900 | 2 | 90 |
| Kai, caballero saltarín | 1150 | 2 | 45 |
| Rita, reina estratega | 1400 | 3 | 22 |
| Rocco, rey de los finales | 1700 | 4 | 10 |
| Gala, gran maestra (jefa) | 2000 | 5 | 3 |
| Oráculo (jefe final) | 2300 | 8 | 0 |

La fuerza se regula con **profundidad de búsqueda + ruido aleatorio** sobre la evaluación de cada jugada: los bots débiles cometen errores creíbles en vez de jugadas absurdas. En las 8 primeras jugadas siempre hay algo de ruido, así ninguna partida se repite.

Un rival se desbloquea al vencer al anterior o al tener un ELO 100 puntos por debajo del suyo. Vencer a uno por primera vez muestra al siguiente con su frase de presentación.

## 5. Aprendizaje

**Curso** de 6 unidades y 25 lecciones (las piezas, reglas especiales, jaque y mate, tácticas, mates clásicos, estrategia). Mapa en camino, al estilo de los cursos de idiomas, con la siguiente lección destacada.

Tipos de paso: explicación con diagrama, **recoger estrellas** (con «par» de jugadas, como en golf), jugada concreta, dar jaque, mate en N (cualquier mate vale, se valida con el motor), secuencia táctica con respuesta del rival, desafío contra el motor (rey y dama contra rey; rey y peón) y preguntas.

- **3 vidas** por lección. Sin vidas: recuperarlas por 30 gemas o empezar de nuevo.
- **Estrellas**: 3 sin fallos, 2 con uno, 1 con más. Superar el par cuenta como fallo, pero no quita vida.
- Pistas gratis en lecciones: aprender no se castiga.

**Problemas**: 90 posiciones reales de mate en 1 y en 2, sacadas de partidas del motor contra sí mismo y verificadas una a una. Cada una tiene dificultad (730–1820) y empieza con la jugada previa del rival animada, como en una partida.
- *Clasificatorio*: elige problemas cerca de tu ELO de problemas (K = 24). Usar pista resuelve, pero no suma.
- *Problema del día*: igual para todos ese día, +30 gemas.
- *Contrarreloj*: 3 minutos, 3 vidas, dificultad creciente; récord personal.

## 6. Análisis de partida

Al terminar, el motor evalúa cada posición en segundo plano y calcula la **precisión** con la curva de probabilidad de victoria. Cada jugada se clasifica según cuánta probabilidad de ganar perdiste: Mejor, Excelente, Buena, Imprecisión, Error o Garrafal. La precisión da XP extra y alimenta una misión y un logro.

## 7. Retención diaria

- **Racha**: cuenta los días en que ganas cualquier XP. Calendario semanal en Inicio.
- **Protector de racha** (200 gemas, máximo 2): se gasta solo si fallas un día.
- **3 misiones diarias**, elegidas con una semilla de la fecha entre 11 tipos.
- **Cofre** al completar las tres: 40–90 gemas, 100 XP y un 25 % de probabilidad de protector.
- **Primera victoria del día**: +50 XP.

## 8. Economía de gemas

| Entrada | Gemas |
|---|---|
| Bienvenida | 120 |
| Subida de nivel | 20 + 5·nivel |
| Misión | 10–20 |
| Cofre | 40–90 |
| Logro (común → legendario) | 10 / 25 / 50 / 100 |
| Victoria / tablas / derrota | 10 / 5 / 2 |
| Primera victoria contra un rival | 25 (jefes: 100) |
| Ascenso de liga | 50 |
| Problema del día | 30 |

| Salida | Gemas |
|---|---|
| Pista en partida clasificatoria | 10 |
| Recuperar vidas en lección | 30 |
| Protector de racha | 200 |
| Tablero antes de su nivel | 150–900 |

Las gemas son solo cosméticas o de conveniencia: **nunca compran ELO ni progreso del curso**.

## 9. Logros

33 logros en 4 rarezas (común, raro, épico, legendario), 3 de ellos secretos (capturar al paso, mate con caballo y mate con peón). Se muestran con signo de interrogación hasta conseguirlos.

## 10. Sistema visual: Liquid Glass

- Material de cristal con desenfoque y saturación del fondo, borde con reflejo especular (degradado enmascarado) y brillo interior superior.
- Fondo vivo: cuatro manchas de color difuminadas que se mueven lentamente, para que el cristal tenga algo que refractar.
- Barra de pestañas flotante en cápsula, con una «lente» que se desliza con muelle y se deforma al cambiar de pestaña.
- Tipografía del sistema (SF Pro en iPhone, Inter en el resto), títulos grandes de 34 px.
- Tema claro y oscuro automáticos; respeta «reducir movimiento».
- Sonidos sintetizados en el propio navegador (sin archivos) y vibración en Android.

## 11. Arquitectura

- `engine.js`: generación de jugadas con reglas completas (enroque, al paso, coronación, tablas por repetición, 50 jugadas y material insuficiente). Pasa las 5 pruebas perft estándar. Búsqueda alfa-beta con profundización iterativa, quiescencia, ordenación MVV-LVA, jugadas asesinas y extensión de jaque. Corre en un Web Worker para no congelar la interfaz.
- `data.js`: rivales, curso, misiones, logros y cosméticos como datos: añadir contenido no requiere tocar la lógica.
- `app.js`: estado, progresión, tablero (tocar o arrastrar), pantallas y flujos.
- El progreso se guarda en `localStorage` del dispositivo.
