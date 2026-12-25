// Los diez rivales y Eco, que se adapta. `adj` suma a los pesos ajustados con partidas reales; ahí vive el carácter y el punto débil de cada uno.
import type { Feature } from '../engine/human.ts'
export interface Rival {
  id: string; name: string; elo: number; style: string; weak: string; tip: string; hello: string; win: string; lose: string; quips: { capture?: string[]; check?: string[]; worse?: string[]; better?: string[] }
  white: string[]; black: string[]
  band?: number; net?: 1100 | 1500 | 1900; maia?: number; temp?: number; depth?: number; adj?: Partial<Record<Feature, number>>; mul?: Partial<Record<Feature, number>>
  slip?: number; blind?: 'n' | 'far'; endgame?: number
  sf?: { nodes: number; cp: number; maia: number }; bias?: 'trades' | 'nodraw' | 'closed'
  pace: number; resigns: boolean; hue: number
}
export const RIVALS: Rival[] = [
  { id: 'nilo', name: 'Nilo', elo: 350, style: 'Acaba de aprender y mueve con ilusión', weak: 'No ve los ataques que llegan desde lejos', tip: 'Coloca alfiles y torres lejos de sus piezas y espera a que se despiste.',
    hello: 'Hola. Ya sé mover el caballo sin mirar las reglas.', win: '¿He ganado? ¡He ganado!', lose: 'Vale, esa no la vi venir. ¿Otra?', quips: { capture: ['¡Esta me la quedo!', '¿Era gratis? ¡Pues mía!'], check: ['¿Eso es jaque? ¡Es jaque!', '¡Jaque! Esta me la sé.'], worse: ['Uy, esa no la vi.', 'Creo que me he liado.', '¿Cuántas piezas me quedan?'], better: ['Creo que voy bien.', '¡Tengo más piezas que tú!'] },
    white: ['e4', 'd4', 'e4 e5 Nf3', 'e4 e5 Bc4'], black: ['e4 e5', 'd4 d5', 'e4 e5 Nf3 Nc6'],
    band: 600, net: 1100, maia: .2, temp: 2.15, depth: 1, blind: 'far', adj: { cuelgaCerca: -7.5, motor2: .75, gana: -.2, salva: 1, peonPasado: -1.2 }, mul: { cuelgaLejos: 0, recaptura: .7, corona: 1 }, slip: .1, pace: .7, resigns: false, hue: 38 },
  { id: 'lola', name: 'Lola', elo: 600, style: 'Saca la dama cuanto antes', weak: 'Su dama pasea sola y se queda sin casillas', tip: 'Desarrolla piezas atacando a su dama: ganarás tiempo en cada jugada.',
    hello: 'La dama es la mejor pieza, así que la uso ya.', win: 'Te lo dije: la dama manda.', lose: 'Me has perseguido la dama toda la partida…', quips: { capture: ['¡Ñam!', 'Eso estaba pidiendo a gritos que lo tomara.'], check: ['¡Jaque! ¿A que asusta?', '¡Jaque otra vez!'], worse: ['No me agobies tanto.', 'Esto se me complica.'], better: ['Esto pinta de maravilla.', 'Me lo estoy pasando genial.'] },
    white: ['e4 e5 Qh5', 'e4 e5 Qf3', 'e4 c5 Qf3'], black: ['e4 e5 Nf3 Qf6', 'd4 e6 Nf3 Qf6', 'e4 e5 Bc4 Qg5'],
    band: 600, net: 1100, maia: .42, temp: 1.3, depth: 1, adj: { damaPronto: 1.7, jaque: .7, cuelgaCerca: -2.6, motor2: .35 }, slip: .1, pace: .8, resigns: false, hue: 338 },
  { id: 'bruno', name: 'Bruno', elo: 850, style: 'Ataca sin mirar atrás', weak: 'Olvida enrocar y su rey se queda en el centro', tip: 'Enroca pronto y abre la columna del rey.',
    hello: 'Yo no me defiendo. Yo ataco.', win: 'La mejor defensa… ya sabes.', lose: 'Tendría que haber enrocado, ¿verdad?', quips: { capture: ['¡Adentro!', 'Lo que se mueve, se toma.'], check: ['¡Jaque! Y vendrán más.', '¡Jaque! Corre, corre.'], worse: ['Mi rey nota corriente.', 'Da igual, sigo atacando.'], better: ['Huele a mate.', 'Ya te tengo donde quería.'] },
    white: ['e4 e5 Bc4 Nc6 Qf3', 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5', 'e4 c5 Bc4'], black: ['e4 e5 Nf3 Nc6 Bc4 Nd4', 'd4 Nf6 c4 e5', 'e4 d5'],
    band: 900, net: 1100, maia: .56, temp: 1.12, depth: 1, adj: { enroque: -3, jaque: .8, amenaza: .22, retrocede: -.5, cuelgaCerca: -1.6 }, slip: .08, pace: .8, resigns: false, hue: 12 },
  { id: 'carmen', name: 'Carmen', elo: 1100, style: 'Ordenada: desarrolla, enroca y espera', weak: 'No ve los saltos de caballo', tip: 'Busca horquillas de caballo: casi nunca las espera.',
    hello: 'Con calma. Primero desarrollo, luego ya veremos.', win: 'Paso a paso se llega.', lose: 'Otra vez ese caballo…', quips: { capture: ['Una pieza menos de la que preocuparse.', 'Esta la guardo yo.'], check: ['Jaque, con permiso.', 'Jaque. Tómate tu tiempo.'], worse: ['Vaya, esto se ha torcido.', 'Paciencia, aún queda partida.'], better: ['Todo en su sitio.', 'Ahora, sin precipitarse.'] },
    white: ['e4 e5 Nf3 Nc6 Bc4 Bc5 c3', 'd4 d5 Nf3 Nf6 e3', 'e4 c5 Nf3'], black: ['e4 e5 Nf3 Nc6 Bc4 Bc5', 'd4 d5 c4 e6', 'e4 e5 Nf3 d6'],
    band: 1100, net: 1100, maia: .85, temp: .78, depth: 2, blind: 'n', adj: { enroque: .6, desarrolla: .3, cuelgaCerca: -.7, motor2: -.5 }, slip: .04, pace: 1, resigns: true, hue: 268 },
  { id: 'mateo', name: 'Mateo', elo: 1350, style: 'Gambitos y peones al ataque', weak: 'Debilita a su propio rey', tip: 'Acepta el gambito, devuelve material si hace falta y contraataca por el centro.',
    hello: 'Te regalo un peón. O dos. Tú verás.', win: '¡Eso es ajedrez!', lose: 'Me quedé sin peones… y sin rey.', quips: { capture: ['¡Fuego!', 'Las columnas abiertas son mías.'], check: ['Jaque. Esto se anima.', '¡Jaque! ¿Seguimos?'], worse: ['Tranquilo, está todo calculado. Creo.', 'Bueno, por el espectáculo.'], better: ['Ahora viene lo bueno.', 'Ese ataque ya no se para.'] },
    white: ['e4 e5 f4', 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4', 'e4 c5 d4 cxd4 c3', 'e4 e5 d4 exd4 c3'], black: ['e4 e5 Nf3 f5', 'd4 d5 c4 e5', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6'],
    band: 1300, net: 1500, maia: .9, temp: .74, depth: 3, adj: { flanco: .5, amenaza: .1, jaque: .3, motor2: -.45 }, slip: .06, pace: 1, resigns: true, hue: 24 },
  { id: 'ines', name: 'Inés', elo: 1600, style: 'Posicional: mejora piezas y no corre', weak: 'Es pasiva cuando atacas a su rey', tip: 'Gana espacio con tus peones y lleva piezas hacia su enroque.',
    hello: 'No tengo prisa. Las piezas mejor colocadas ganan solas.', win: 'Pequeñas ventajas, nada más.', lose: 'Me quedé sin aire. Buen ataque.', quips: { capture: ['Cambio conveniente.', 'Una preocupación menos.'], check: ['Jaque, solo para recolocarme.', 'Jaque. Sin prisa.'], worse: ['Estoy un poco apretada.', 'Tendré que defender un buen rato.'], better: ['Mis piezas ya están donde quería.', 'Poco a poco.'] },
    white: ['d4 d5 Bf4 Nf6 e3', 'd4 Nf6 Bf4', 'c4 e5 Nc3'], black: ['e4 c6 d4 d5', 'd4 Nf6 c4 e6 Nf3 b6', 'd4 d5 c4 c6'],
    band: 1500, net: 1500, maia: .95, temp: .54, depth: 3, adj: { retrocede: .35, amenaza: -.12, motor2: -1.9 }, pace: 1.15, resigns: true, hue: 160 },
  { id: 'tomas', name: 'Tomás', elo: 1850, style: 'Táctico: vive de las combinaciones', weak: 'Pierde precisión en los finales', tip: 'Cambia piezas, sobre todo las damas, y llega a un final igualado.',
    hello: 'Cuidado con las piezas sueltas. Las huelo.', win: 'Estaba todo colgando de un hilo.', lose: 'Los finales… mi asignatura pendiente.', quips: { capture: ['Era lo que buscaba.', 'Estaba suelta.'], check: ['Jaque. Calcula bien.', 'Jaque. Mira todas las respuestas.'], worse: ['Aún hay trucos.', 'Busca la trampa, que la hay.'], better: ['¿Ves la combinación?', 'Las piezas empiezan a coordinarse.'] },
    white: ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4', 'e4 e6 d4 d5 Nc3'], black: ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6', 'c4 e5'],
    band: 1700, net: 1900, maia: .95, temp: .46, depth: 5, adj: { amenaza: .1, motor2: -3.4, motorMucho: -2 }, endgame: 1.9, pace: 1.1, resigns: true, hue: 208 },
  { id: 'valeria', name: 'Valeria', elo: 2150, style: 'Completa: juega bien cualquier posición', weak: 'Se impacienta en posiciones cerradas', tip: 'Cierra el centro con cadenas de peones y maniobra sin prisa.',
    hello: 'Juguemos en serio.', win: 'Buena resistencia.', lose: 'Has jugado mejor. Sin excusas.', quips: { capture: ['Correcto.', 'Había que tomar.'], check: ['Jaque.', 'Jaque. Con cuidado.'], worse: ['Me toca sufrir.', 'Bien jugado hasta aquí.'], better: ['La ventaja ya es seria.', 'Ahora toca convertirla.'] },
    white: ['e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O', 'd4 Nf6 c4 e6 Nc3 Bb4', 'e4 c5 Nf3 e6 d4'], black: ['e4 e5 Nf3 Nc6 Bb5 a6', 'd4 Nf6 c4 e6 Nc3 Bb4', 'e4 c5 Nf3 e6'],
    net: 1900, sf: { nodes: 14000, cp: 26, maia: .6 }, bias: 'closed', pace: 1.2, resigns: true, hue: 300 },
  { id: 'akira', name: 'Akira', elo: 2500, style: 'Técnica pura: simplifica y remata', weak: 'Cambia piezas aunque no le convenga', tip: 'Ofrécele cambios que mejoren tu estructura de peones.',
    hello: 'Un placer. Que sea una buena partida.', win: 'Gracias por la partida.', lose: 'Excelente. La estudiaré.', quips: { capture: ['Simplifiquemos.', 'Con menos piezas se ve mejor.'], check: ['Jaque.'], worse: ['Interesante.', 'No lo había valorado así.'], better: ['Ahora es cuestión de técnica.', 'El plan está claro.'] },
    white: ['d4 Nf6 c4 e6 Nf3 d5 Nc3', 'Nf3 d5 g3', 'd4 d5 c4 e6 Nc3 Nf6 cxd5'], black: ['e4 e5 Nf3 Nc6 Bb5 Nf6', 'd4 Nf6 c4 e6 Nf3 d5', 'e4 c6 d4 d5'],
    net: 1900, sf: { nodes: 60000, cp: 9, maia: .3 }, bias: 'trades', pace: 1.1, resigns: true, hue: 184 },
  { id: 'vera', name: 'Vera', elo: 3000, style: 'Calcula más que nadie', weak: 'Nunca acepta las tablas: arriesga para evitarlas', tip: 'Mantén la posición igualada. Repetir jugadas la saca de quicio.',
    hello: 'Adelante. Yo ya he empezado a calcular.', win: 'Mate hace once jugadas. Bien aguantado.', lose: 'Imposible… enhorabuena.', quips: { capture: ['Previsto.', 'Estaba en mis cálculos.'], check: ['Jaque.'], worse: ['Curioso.', 'Reviso mis cálculos.'], better: ['Ya está decidido.', 'Quedan pocas dudas.'] },
    white: ['e4 e5 Nf3 Nc6 Bb5', 'd4 Nf6 c4', 'c4'], black: ['e4 c5 Nf3 d6', 'd4 Nf6 c4 g6', 'e4 e5 Nf3 Nc6'],
    sf: { nodes: 350000, cp: 0, maia: 0 }, bias: 'nodraw', pace: 1, resigns: true, hue: 226 },
]
export const ECO: Rival = { id: 'eco', name: 'Eco', elo: 0, style: 'Se ajusta a tu nivel partida a partida', weak: 'Falla donde tú también fallas', tip: 'Juega sin pensar en el resultado: siempre estará a tu altura.', hello: 'Voy a jugar justo a tu altura.', win: 'Por poco. La próxima aflojo un punto.', lose: 'Bien jugado. La próxima subo un punto.', quips: {}, white: ['e4 e5 Nf3', 'd4 d5 c4', 'e4 c5 Nf3'], black: ['e4 e5', 'd4 d5', 'e4 c5'], pace: 1, resigns: true, hue: 90 }
export const rivalById = (id: string) => id === 'eco' ? ECO : RIVALS.find(r => r.id === id)

/** Eco: parte del rival más cercano y ajusta la temperatura para caer entre dos niveles. */
export function echoFor(elo: number): Rival {
  const e = Math.max(350, Math.min(2900, elo)), i = Math.max(0, RIVALS.findIndex(r => r.elo >= e)), hi = RIVALS[i], lo = RIVALS[Math.max(0, i - 1)]
  const k = hi === lo ? 0 : (hi.elo - e) / (hi.elo - lo.elo) // 0 = como el fuerte, 1 = como el flojo
  if (hi.sf) return { ...ECO, elo: e, net: 1900, sf: { nodes: Math.round(lo.sf ? hi.sf.nodes * (1 - k) + lo.sf.nodes * k : hi.sf.nodes), cp: hi.sf.cp + k * ((lo.sf?.cp ?? 75) - hi.sf.cp), maia: hi.sf.maia + k * ((lo.sf?.maia ?? 1) - hi.sf.maia) } }
  return { ...ECO, elo: e, band: hi.band, net: hi.net, maia: hi.maia! + k * (lo.maia! - hi.maia!), temp: hi.temp! + k * (lo.temp! - hi.temp!), depth: hi.depth, adj: { cuelgaCerca: hi.adj?.cuelgaCerca ?? 0, motor2: hi.adj?.motor2 ?? 0 }, slip: hi.slip, resigns: e >= 1100 }
}
