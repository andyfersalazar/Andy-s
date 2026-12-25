/** Los diez rivales y Eco, que se adapta al jugador. */
import type { Feature } from './features';

export type Weakness = 'lejos' | 'enroque' | 'caballos' | 'jaques' | 'finales' | 'pasado' | 'encerrado' | 'finalLargo' | 'reyAtacado' | 'tablas' | 'ninguna';

export interface Rival {
  id: string;
  name: string;
  elo: number;
  /** Nivel interno del modelo; se calibra con torneos para que el orden de Elo se cumpla. */
  mind: number;
  piece: 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
  hue: number;
  style: string;
  about: string;
  weak: Weakness;
  weakText: string;
  tip: string;
  /** Preferencias sumadas a los pesos humanos. */
  bias?: Partial<Record<Feature, number>>;
  /** Líneas de apertura que conoce (SAN), con blancas y con negras. */
  white: string[];
  black: string[];
  bookPly: number;
  says: { start: string[]; good: string[]; bad: string[]; win: string[]; lose: string[]; draw: string[]; resign?: string[] };
}

export const RIVALS: Rival[] = [
  {
    id: 'nico', name: 'Nico', elo: 350, mind: 310, piece: 'p', hue: 205, style: 'Curioso',
    about: 'Acaba de aprender. Mueve con ilusión y le encanta tomar piezas.',
    weak: 'lejos', weakText: 'No mira lo que llega de lejos.', tip: 'Coloca alfiles, torres y dama a distancia: rara vez los ve venir.',
    bias: { captura: 0.5 }, white: ['e4', 'd4', 'e4 e5 Nf3'], black: ['e4 e5', 'd4 d5'], bookPly: 2,
    says: { start: ['¡Hola! ¿Jugamos?', '¡Hoy sí que gano!'], good: ['¡Toma ya!', '¿Has visto esa?'], bad: ['Ups…', 'Eso no lo vi venir.'], win: ['¡He ganado! ¡He ganado!'], lose: ['Jo, qué buena. ¿Otra?'], draw: ['¿Empate? ¡Pues ni tan mal!'] },
  },
  {
    id: 'carmen', name: 'Carmen', elo: 600, mind: 540, piece: 'r', hue: 340, style: 'Tranquila',
    about: 'Juega en el parque los domingos. Avanza sus peones con calma.',
    weak: 'enroque', weakText: 'Casi nunca se enroca.', tip: 'Abre el centro pronto: su rey se queda en medio.',
    bias: { enroque: -6, peonBanda: 0.7, jaque: -0.4 }, white: ['e4 e5 d3', 'd4 d5 e3', 'e4 e5 Nc3'], black: ['e4 e5 Nf3 d6', 'd4 d5 c4 e6', 'e4 e6'], bookPly: 4,
    says: { start: ['Con calma, que no hay prisa.', 'A ver qué tal hoy.'], good: ['Pasito a pasito.', 'Mira qué bien.'], bad: ['Vaya por Dios.', 'Eso me pasa por charlar.'], win: ['Los años enseñan, ¿eh?'], lose: ['Muy bien jugado, sí señor.'], draw: ['Tablas y tan amigos.'] },
  },
  {
    id: 'tomas', name: 'Tomás', elo: 850, mind: 960, piece: 'q', hue: 28, style: 'Impaciente',
    about: 'Saca la dama pronto y busca el mate rápido.',
    weak: 'caballos', weakText: 'Se le escapan los saltos de caballo.', tip: 'Busca horquillas: el caballo ataca dos piezas y él no lo ve.',
    bias: { damaPronto: 1.6, jaque: 0.8, haciaRey: 0.15 }, white: ['e4 e5 Qh5', 'e4 e5 Bc4', 'e4 c5 Bc4'], black: ['e4 e5 Nf3 Qf6', 'e4 d5 exd5 Qxd5', 'd4 e5'], bookPly: 4,
    says: { start: ['Esto lo acabo en diez jugadas.', 'Ojo con mi dama.'], good: ['¡Al ataque!', 'Aquí huele a mate.'], bad: ['¡Maldito caballo!', 'Bah, lo tenía controlado.'], win: ['Rapidito, como me gusta.'], lose: ['Me precipité. ¡La revancha!'], draw: ['¿Tablas? Qué aburrido.'] },
  },
  {
    id: 'lucia', name: 'Lucía', elo: 1100, mind: 1050, piece: 'b', hue: 160, style: 'Ordenada',
    about: 'Desarrolla de manual: caballos, alfiles y enroque.',
    weak: 'jaques', weakText: 'Se pone nerviosa si atacas a su rey.', tip: 'Apunta piezas a su rey: calcula mal los jaques.',
    bias: { desarrolla: 0.8, enroque: 0.8, damaPronto: -1 }, white: ['e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3', 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3', 'e4 c5 Nf3 d6 d4', 'e4 e6 d4 d5 Nc3'],
    black: ['e4 e5 Nf3 Nc6 Bc4 Bc5', 'e4 e5 Nf3 Nc6 Bb5 a6', 'd4 d5 c4 e6 Nc3 Nf6', 'd4 d5 Nf3 Nf6'], bookPly: 8,
    says: { start: ['Suerte. Piezas fuera y a jugar.', 'Hoy he repasado la Italiana.'], good: ['Todo en su sitio.', 'Eso estaba en el plan.'], bad: ['Uy, eso me complica.', 'Respira, Lucía…'], win: ['¡El orden da sus frutos!'], lose: ['Me has desordenado todo. Bien jugado.'], draw: ['Justo reparto.'], resign: ['No tengo defensa. Me rindo, bien jugado.'] },
  },
  {
    id: 'bruno', name: 'Bruno', elo: 1350, mind: 1350, piece: 'r', hue: 262, style: 'Práctico',
    about: 'Cambia piezas a la primera ocasión para simplificar.',
    weak: 'finales', weakText: 'Simplifica demasiado y no domina los finales.', tip: 'Acepta los cambios si tu estructura de peones es mejor.',
    bias: { cambioIgual: 1.7, captura: 0.3 }, white: ['e4 e5 Nf3 Nc6 Bb5 a6 Bxc6', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4', 'e4 c6 d4 d5 exd5', 'e4 e6 d4 d5 exd5'],
    black: ['e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4', 'e4 d5 exd5 Qxd5 Nc3 Qa5', 'd4 d5 c4 dxc4', 'd4 d5 c4 c6'], bookPly: 8,
    says: { start: ['Menos piezas, menos líos.', 'Vamos al grano.'], good: ['Una menos.', 'Simple y limpio.'], bad: ['Eso no entraba en la cuenta.', 'Mmm. Incómodo.'], win: ['Lo sencillo funciona.'], lose: ['Cambié de más. Buena partida.'], draw: ['Lógico.'], resign: ['Las cuentas no salen. Me rindo.'] },
  },
  {
    id: 'ines', name: 'Inés', elo: 1600, mind: 1560, piece: 'n', hue: 12, style: 'Atacante',
    about: 'Gambitos, sacrificios y todas las piezas contra tu rey.',
    weak: 'pasado', weakText: 'Entrega material de más por atacar.', tip: 'Acepta el regalo, cambia piezas y defiende con calma.',
    bias: { haciaRey: 0.4, jaque: 0.6, ataca: 0.2, dejaColgada: 0.12, regalo: 0.12, retrocede: -0.5, cambioIgual: -0.9 }, white: ['e4 e5 f4 exf4 Nf3', 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4', 'e4 c5 d4 cxd4 c3', 'e4 e6 d4 d5 Nc3 Bb4 e5'],
    black: ['e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6', 'd4 e5 dxe5 Nc6', 'd4 Nf6 c4 e5'], bookPly: 10,
    says: { start: ['Enrócate bien, que voy.', 'Hoy no hago prisioneros.'], good: ['¡Se abre tu rey!', 'Huele a pólvora.'], bad: ['Quizá me he pasado…', 'Todavía me quedan piezas.'], win: ['¡Ataque hasta el final!'], lose: ['Te defendiste genial.'], draw: ['¡Con lo bien que iba!'], resign: ['Se me acabó la pólvora. Me rindo.'] },
  },
  {
    id: 'mateo', name: 'Mateo', elo: 1900, mind: 1780, piece: 'p', hue: 96, style: 'Muro',
    about: 'Sólido y paciente. Espera tu error detrás de sus peones.',
    weak: 'encerrado', weakText: 'Espera demasiado y cede espacio.', tip: 'Gana espacio con tus peones y prepara la ruptura sin prisa.',
    bias: { haciaRey: -0.15, retrocede: 0.4, cambioIgual: 0.2 }, white: ['d4 d5 Bf4 Nf6 e3 c5 c3', 'd4 Nf6 Bf4 g6 e3 Bg7', 'd4 d5 Nf3 Nf6 Bf4', 'd4 f5 Bf4'],
    black: ['e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5', 'e4 c6 d4 d5 e5 Bf5', 'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6', 'd4 d5 Nf3 Nf6 Bf4 c5'], bookPly: 10,
    says: { start: ['Sin prisa. Tengo toda la tarde.', 'Veamos cómo entras.'], good: ['Ladrillo a ladrillo.', 'Todo cubierto.'], bad: ['Hay una grieta…', 'Eso duele.'], win: ['La paciencia gana partidas.'], lose: ['Encontraste la grieta. Enhorabuena.'], draw: ['El muro aguanta.'], resign: ['El muro ha caído. Me rindo.'] },
  },
  {
    id: 'valeria', name: 'Valeria', elo: 2200, mind: 2060, piece: 'q', hue: 300, style: 'Táctica',
    about: 'Calcula rápido y complica cada posición.',
    weak: 'finalLargo', weakText: 'Pierde precisión en los finales.', tip: 'Cambia damas y lleva la partida a un final largo.',
    bias: { cambioIgual: -0.8, ataca: 0.15 }, white: ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O', 'e4 e6 d4 d5 Nc3 Nf6 Bg5', 'e4 c6 d4 d5 e5 Bf5 Nf3'],
    black: ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5', 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6', 'd4 Nf6 c4 e6 Nc3 Bb4'], bookPly: 12,
    says: { start: ['Calcula bien, que yo también.', '¿Lista la calculadora?'], good: ['Eso lo vi hace tres jugadas.', 'Táctica pura.'], bad: ['Interesante…', 'No contaba con esa.'], win: ['Un cálculo más que tú.'], lose: ['Me superaste. Impresionante.'], draw: ['Equilibrio total.'], resign: ['Ya veo el final. Me rindo.'] },
  },
  {
    id: 'aurelio', name: 'Aurelio', elo: 2600, mind: 2600, piece: 'b', hue: 45, style: 'Maestro',
    about: 'Mejora sus piezas sin que lo notes. Vieja escuela.',
    weak: 'reyAtacado', weakText: 'Confía de más en la defensa de su rey.', tip: 'Prepara el ataque con todas tus piezas: reacciona tarde.',
    white: ['d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O', 'd4 Nf6 c4 e6 Nf3 d5 g3', 'c4 e5 Nc3 Nf6 g3', 'Nf3 d5 g3'],
    black: ['e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7', 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6', 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7', 'd4 Nf6 c4 e6 Nf3 b6'], bookPly: 14,
    says: { start: ['Un placer. Usted primero.', 'Disfrute de la partida.'], good: ['Una pequeña mejora.', 'El detalle importa.'], bad: ['Bien visto.', 'Eso tiene veneno.'], win: ['Gracias por la partida.'], lose: ['Magnífico. Lo recordaré.'], draw: ['Un resultado digno.'], resign: ['Inclino mi rey. Brillante.'] },
  },
  {
    id: 'sombra', name: 'Sombra', elo: 3000, mind: 3000, piece: 'k', hue: 230, style: 'Implacable',
    about: 'Casi nunca falla. Aguantarle treinta jugadas ya es un triunfo.',
    weak: 'tablas', weakText: 'Desprecia las tablas.', tip: 'Iguala la posición: evita repetir jugadas aunque le convenga.',
    white: ['e4 e5 Nf3 Nc6 Bb5 Nf6 O-O', 'd4 Nf6 c4 e6 Nc3 Bb4', 'c4 e5 g3', 'Nf3 Nf6 c4'],
    black: ['e4 e5 Nf3 Nc6 Bb5 Nf6', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', 'd4 Nf6 c4 e6 Nf3 d5', 'd4 d5 c4 c6'], bookPly: 14,
    says: { start: ['…', 'Empieza.'], good: ['Previsible.', 'Era inevitable.'], bad: ['Curioso.', 'No está mal.'], win: ['Volverás.'], lose: ['Imposible.'], draw: ['No me gustan las tablas.'], resign: ['Has ganado. Recuérdalo.'] },
  },
];

export const ECO: Rival = {
  id: 'eco', name: 'Eco', elo: 0, mind: 0, piece: 'n', hue: 185, style: 'A tu medida',
  about: 'Ajusta su nivel al tuyo después de cada partida.',
  weak: 'ninguna', weakText: 'Comete los errores típicos de tu nivel.', tip: 'Es el rival ideal para subir de Elo poco a poco.',
  white: ['e4 e5 Nf3 Nc6 Bc4', 'd4 d5 c4 e6 Nc3', 'e4 c5 Nf3', 'd4 Nf6 c4'], black: ['e4 e5 Nf3 Nc6', 'e4 c5 Nf3 d6', 'd4 d5 c4 e6', 'd4 Nf6 c4 e6'], bookPly: 6,
  says: { start: ['Juego a tu ritmo.', 'Veamos cómo estás hoy.'], good: ['Tomo nota.', 'Voy entrando en calor.'], bad: ['Buena.', 'Has mejorado.'], win: ['Bajaré un punto. ¿Otra?'], lose: ['Subiré un poco el nivel.'], draw: ['Estamos a la par.'], resign: ['Me rindo. La próxima, más difícil.'] },
};

export const rivalById = (id: string): Rival => (id === 'eco' ? ECO : RIVALS.find(r => r.id === id) ?? RIVALS[0]);
