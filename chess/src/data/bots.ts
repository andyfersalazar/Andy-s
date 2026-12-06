import type { Bot } from './types'

const L = (hello: string[], win: string[], lose: string[], capture: string[], check: string[], blunder: string[]) => ({ hello, win, lose, capture, check, blunder })

/** The ELO ladder. Skill knobs are tuned so each rung feels like a real step up. */
export const BOTS: Bot[] = [
  {
    id: 'pipo', name: 'Pipo', elo: 250, title: 'Peón curioso', piece: 'p', hue: 95,
    bio: 'Acaba de aprender cómo se mueve el caballo y está emocionadísimo. Deja piezas colgando a menudo.',
    skill: { depth: 1, timeMs: 300, noise: 260, blunder: 0.35, variety: 0 },
    lines: L(['¡Hola! ¿Jugamos?'], ['¡Gané! ¿Ha sido suerte?'], ['¡Bien jugado! Me lo apunto.'], ['¡Ñam!', '¡Mía!'], ['¡Jaque! ¿Se dice así?'], ['Uy… ¿eso estaba defendido?']),
  },
  {
    id: 'lula', name: 'Lula', elo: 400, title: 'Aprendiz entusiasta', piece: 'n', hue: 330,
    bio: 'Juega cada sábado con su abuelo. Le encantan los caballos y los ataques rápidos.',
    skill: { depth: 1, timeMs: 300, noise: 160, blunder: 0.22, variety: 0 },
    lines: L(['¡Mi abuelo dice que hay que sacar los caballos!'], ['¡Se lo voy a contar a mi abuelo!'], ['Revancha la próxima, ¿vale?'], ['¡Te la quité!'], ['¡Jaque!'], ['Ups, no vi eso.']),
  },
  {
    id: 'bruno', name: 'Bruno', elo: 600, title: 'Jugador de parque', piece: 'b', hue: 30,
    bio: 'Juega relámpago en el parque con sus amigos. Agresivo, rápido y un poco descuidado.',
    skill: { depth: 2, timeMs: 400, noise: 110, blunder: 0.12, variety: 0 },
    lines: L(['A ver qué tal se te da. Yo juego rápido.'], ['Eso ha sido un paseo.'], ['Vale, vale… buena partida.'], ['¡Gracias por el regalo!'], ['¡Jaque, colega!'], ['Bah, ni la necesitaba.']),
  },
  {
    id: 'marta', name: 'Marta', elo: 800, title: 'Capitana del instituto', piece: 'r', hue: 200,
    bio: 'Capitana del equipo de ajedrez de su instituto. Sólida y paciente, castiga los descuidos.',
    skill: { depth: 2, timeMs: 500, noise: 70, blunder: 0.06, variety: 0 },
    lines: L(['Que gane el mejor.'], ['Buena partida. Revisa la apertura.'], ['Muy bien jugado, de verdad.'], ['Gracias.'], ['Jaque.'], ['Mmm, imprecisión mía.']),
  },
  {
    id: 'cronista', name: 'El Cronista', elo: 1000, title: 'Guardián de la historia', piece: 'k', hue: 42,
    bio: 'Ha leído cada partida escrita desde el siglo VI. Juega con estilo clásico: centro, desarrollo, enroque.',
    skill: { depth: 3, timeMs: 700, noise: 45, blunder: 0.03, variety: 0 },
    lines: L(['Cada partida es una página nueva. Escribamos ésta.'], ['Otra página para la crónica.'], ['Tu nombre merece estar en la crónica.'], ['Así lo habría jugado Philidor.'], ['Jaque. Como en Persia.'], ['Hasta los clásicos se equivocan.']),
  },
  {
    id: 'ines', name: 'Inés', elo: 1200, title: 'Jugadora de club', piece: 'q', hue: 280,
    bio: 'Entrena dos tardes por semana en su club. Conoce las aperturas principales y no regala nada.',
    skill: { depth: 3, timeMs: 800, noise: 28, blunder: 0.015, variety: 0 },
    lines: L(['¿Siciliana o española? Tú eliges.'], ['Te faltó un tempo.'], ['Bien. Me has superado.'], ['Material es material.'], ['Jaque.'], ['Vaya, eso no estaba en mi preparación.']),
  },
  {
    id: 'rafa', name: 'Rafa', elo: 1400, title: 'Táctico feroz', piece: 'n', hue: 12,
    bio: 'Vive para las combinaciones. Si dejas una pieza mal defendida, la encontrará.',
    skill: { depth: 4, timeMs: 900, noise: 18, blunder: 0.005, variety: 0 },
    lines: L(['Espero que te gusten los sacrificios.'], ['¡La táctica nunca miente!'], ['Me has calculado mejor. Respeto.'], ['¡Zas!'], ['¡Jaque! Y lo que viene…'], ['Eso no estaba en mis cálculos.']),
  },
  {
    id: 'valentina', name: 'Valentina', elo: 1600, title: 'Experta posicional', piece: 'b', hue: 175,
    bio: 'Estratega paciente. Te ahoga poco a poco: mejores casillas, mejores peones, mejor final.',
    skill: { depth: 4, timeMs: 1200, noise: 10, blunder: 0, variety: 20 },
    lines: L(['Una partida larga, ¿te parece?'], ['La paciencia gana partidas.'], ['Excelente comprensión. Felicidades.'], ['Correcto.'], ['Jaque.'], ['Interesante…']),
  },
  {
    id: 'profesor', name: 'El Profesor', elo: 1800, title: 'Candidato a Maestro', piece: 'k', hue: 220,
    bio: 'Lleva 30 años enseñando ajedrez. Juega con precisión casi académica y explica cada error.',
    skill: { depth: 5, timeMs: 1400, noise: 6, blunder: 0, variety: 15 },
    lines: L(['Veamos qué has aprendido.'], ['Lección del día: revisa la jugada 12.'], ['Matrícula de honor.'], ['Desarrollo con ganancia.'], ['Jaque, querido alumno.'], ['Hasta el profesor aprende.']),
  },
  {
    id: 'kaiser', name: 'Kaiser', elo: 2000, title: 'Maestro FIDE', piece: 'q', hue: 0,
    bio: 'Campeón regional cinco veces. Frío, exacto y con una preparación de aperturas temible.',
    skill: { depth: 6, timeMs: 1600, noise: 0, blunder: 0, variety: 12 },
    lines: L(['Adelante.'], ['Previsible.'], ['…Impresionante.'], ['Gracias.'], ['Jaque.'], ['Hmm.']),
  },
  {
    id: 'nebula', name: 'Nébula', elo: 2300, title: 'Maestra Internacional', piece: 'r', hue: 255,
    bio: 'Una inteligencia artificial entrenada con millones de partidas. Elegante y despiadada.',
    skill: { depth: 9, timeMs: 2200, noise: 0, blunder: 0, variety: 8 },
    lines: L(['Inicializando partida. Buena suerte, humano.'], ['Resultado esperado: confirmado.'], ['Anomalía registrada. Felicidades.'], ['Ventaja material: +1.'], ['Jaque. Probabilidad de victoria en aumento.'], ['Recalculando…']),
  },
  {
    id: 'omega', name: 'Omega', elo: 2600, title: 'Gran Maestro', piece: 'k', hue: 48,
    bio: 'El jefe final. Usa toda la potencia del motor: profundidad máxima y cero piedad.',
    skill: { depth: 30, timeMs: 3000, noise: 0, blunder: 0, variety: 0 },
    lines: L(['Has llegado a la cima. Demuéstralo.'], ['La cima es solitaria.'], ['Has escrito tu leyenda.'], ['Inevitable.'], ['Jaque.'], ['Interesante idea.']),
  },
]

export const botById = (id: string) => BOTS.find(b => b.id === id) ?? BOTS[0]

export interface Tier { name: string; min: number; color: string }
export const TIERS: Tier[] = [
  { name: 'Novato', min: 0, color: '#9aa4a0' },
  { name: 'Aprendiz', min: 500, color: '#7fc96b' },
  { name: 'Aficionado', min: 800, color: '#4fc3b0' },
  { name: 'Jugador de club', min: 1100, color: '#5aa7ff' },
  { name: 'Experto', min: 1500, color: '#a98bff' },
  { name: 'Candidato a Maestro', min: 1800, color: '#ff8fb1' },
  { name: 'Maestro', min: 2100, color: '#ffb547' },
  { name: 'Gran Maestro', min: 2450, color: '#ffd84a' },
]
export const tierFor = (elo: number) => [...TIERS].reverse().find(t => elo >= t.min) ?? TIERS[0]
