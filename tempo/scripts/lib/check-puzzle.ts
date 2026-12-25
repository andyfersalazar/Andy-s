import { isCapture, Position, to, uciToMove } from '../../src/core/chess';
import { winP } from '../../src/rivals/features';
import type { SF } from './sf';

export type Raw = [string, string, number, string];
/**
 * Reglas de un ejercicio válido: todo es legal, cada jugada de la solución es la mejor
 * con diferencia clara (o la única que da mate) y los mates acaban en mate.
 * Con `strict` se pide más margen: lo que entra en el banco no queda en el límite de la comprobación.
 * Devuelve '' si es correcto o el motivo del fallo.
 */
export async function checkPuzzle(sf: SF, [fen, line, , themes]: Raw, nodes: number, strict = false): Promise<string> {
  const p = new Position(fen), ms = line.split(' '), mate = /mate|pasillo/.test(themes);
  sf.newGame(); // sin memoria de otros ejercicios: el resultado no depende del orden
  if (p.inCheck((p.turn ^ 1) as 0 | 1)) return 'posición imposible';
  if (ms.length % 2) return 'la línea no acaba en jugada propia';
  for (let i = 0; i < ms.length; i++) {
    const m = uciToMove(p, ms[i]);
    if (!m) return `ilegal ${ms[i]}`;
    if (i % 2) {
      const l = await sf.go({ fen: p.fen(), nodes, multipv: 2 }), [a, b] = l;
      if (a.pv[0] !== ms[i]) {
        // Se acepta si ambas dan mate a la vez en la última jugada (la aplicación admite cualquier mate).
        if (strict || !(mate && i === ms.length - 1)) return `mejor ${a.pv[0]} (${a.score}) que ${ms[i]}`;
      }
      if (a.score < (strict ? 230 : 170)) return `ventaja insuficiente ${a.score}`;
      if (b) {
        if (a.score > 29000) { if (b.score > 29000 && !(i === ms.length - 1 && mate)) return 'otro mate posible'; if (b.score > 900 && !mate) return 'otra jugada también gana'; }
        else if (winP(a.score) - winP(b.score) < (strict ? 0.26 : 0.18)) return `no es única (${a.score}/${b.score})`;
      }
    }
    void isCapture; void to;
    p.make(m);
  }
  const end = p.outcome();
  if (mate && end?.kind !== 'mate') return 'no acaba en mate';
  if (end && end.kind !== 'mate') return 'acaba en tablas';
  return '';
}
