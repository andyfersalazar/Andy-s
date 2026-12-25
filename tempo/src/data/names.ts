/** Nombres de aperturas en español, reconocidos por sus jugadas (SAN inglés). */
import { Position, parseSan, type Move } from '../core/chess';
const RAW = `Apertura del peón de rey|e4
Apertura del peón de dama|d4
Apertura Inglesa|c4
Apertura Réti|Nf3
Defensa abierta|e4 e5
Defensa Siciliana|e4 c5
Defensa Francesa|e4 e6
Defensa Caro-Kann|e4 c6
Defensa Escandinava|e4 d5
Defensa Pirc|e4 d6
Defensa Moderna|e4 g6
Defensa Alekhine|e4 Nf6
Apertura de caballo de rey|e4 e5 Nf3
Defensa Petrov|e4 e5 Nf3 Nf6
Defensa Philidor|e4 e5 Nf3 d6
Apertura Italiana|e4 e5 Nf3 Nc6 Bc4
Giuoco Piano|e4 e5 Nf3 Nc6 Bc4 Bc5
Gambito Evans|e4 e5 Nf3 Nc6 Bc4 Bc5 b4
Defensa de los dos caballos|e4 e5 Nf3 Nc6 Bc4 Nf6
Apertura Española|e4 e5 Nf3 Nc6 Bb5
Española, defensa Berlinesa|e4 e5 Nf3 Nc6 Bb5 Nf6
Española, defensa Morphy|e4 e5 Nf3 Nc6 Bb5 a6
Apertura Escocesa|e4 e5 Nf3 Nc6 d4
Apertura de los tres caballos|e4 e5 Nf3 Nc6 Nc3
Apertura de los cuatro caballos|e4 e5 Nf3 Nc6 Nc3 Nf6
Apertura Ponziani|e4 e5 Nf3 Nc6 c3
Gambito de Rey|e4 e5 f4
Apertura de alfil|e4 e5 Bc4
Apertura Vienesa|e4 e5 Nc3
Ataque de la dama|e4 e5 Qh5
Siciliana, variante abierta|e4 c5 Nf3 d6 d4
Siciliana Najdorf|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6
Siciliana Dragón|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6
Siciliana Sveshnikov|e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5
Siciliana Alapin|e4 c5 c3
Siciliana cerrada|e4 c5 Nc3
Gambito Morra|e4 c5 d4
Francesa, variante del avance|e4 e6 d4 d5 e5
Francesa, variante del cambio|e4 e6 d4 d5 exd5
Francesa Winawer|e4 e6 d4 d5 Nc3 Bb4
Francesa Clásica|e4 e6 d4 d5 Nc3 Nf6
Francesa Tarrasch|e4 e6 d4 d5 Nd2
Caro-Kann, variante del avance|e4 c6 d4 d5 e5
Caro-Kann, variante del cambio|e4 c6 d4 d5 exd5
Caro-Kann Clásica|e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5
Juego cerrado|d4 d5
Gambito de Dama|d4 d5 c4
Gambito de Dama rehusado|d4 d5 c4 e6
Gambito de Dama aceptado|d4 d5 c4 dxc4
Defensa Eslava|d4 d5 c4 c6
Sistema Londres|d4 d5 Bf4
Sistema Londres|d4 Nf6 Bf4
Sistema Londres|d4 d5 Nf3 Nf6 Bf4
Defensa India|d4 Nf6
Defensa India de Rey|d4 Nf6 c4 g6
Defensa Nimzoindia|d4 Nf6 c4 e6 Nc3 Bb4
Defensa India de Dama|d4 Nf6 c4 e6 Nf3 b6
Apertura Catalana|d4 Nf6 c4 e6 g3
Defensa Benoni|d4 Nf6 c4 c5
Gambito Budapest|d4 Nf6 c4 e5
Defensa Grünfeld|d4 Nf6 c4 g6 Nc3 d5
Defensa Holandesa|d4 f5
Gambito Englund|d4 e5
Apertura Bird|f4
Apertura Larsen|b3`;
let tree: Map<string, string> | null = null;
export function openingName(moves: Move[]): string | undefined {
  if (!tree) {
    tree = new Map();
    for (const l of RAW.split('\n')) {
      const [n, s] = l.split('|'), p = new Position(), ms: Move[] = [];
      for (const x of s.split(' ')) { const m = parseSan(p, x); ms.push(m); p.make(m); }
      tree.set(ms.join(), n);
    }
  }
  for (let n = Math.min(12, moves.length); n > 0; n--) { const k = tree.get(moves.slice(0, n).join()); if (k) return k; }
  return undefined;
}
