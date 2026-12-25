/** Reconocedor de motivos tácticos. Siempre con el tablero justo ANTES de la jugada. */
import {
  B, DIAG, K, KING, N, ORTH, P, Position, Q, R, distance, from, isCapture, promo, rankOf, to, type Color, type Move, type Square,
} from '../core/chess';
import { see } from '../engine/search';

export type Theme =
  | 'colgada' | 'horquilla' | 'clavada' | 'enfilada' | 'descubierta' | 'doble' | 'atrapada' | 'defensor' | 'pasillo'
  | 'mate1' | 'mate2' | 'mate3' | 'promocion' | 'ataque' | 'final' | 'defensa' | 'sacrificio';

export const THEME_NAMES: Record<Theme, string> = {
  colgada: 'Piezas sin defensa', horquilla: 'Horquilla', clavada: 'Clavada', enfilada: 'Enfilada', descubierta: 'Ataque a la descubierta',
  doble: 'Ataque doble', atrapada: 'Pieza atrapada', defensor: 'Eliminar al defensor', pasillo: 'Mate del pasillo', mate1: 'Mate en 1', mate2: 'Mate en 2',
  mate3: 'Mate en 3', promocion: 'Coronación', ataque: 'Ataque al rey', final: 'Finales', defensa: 'Defensa', sacrificio: 'Sacrificio',
};
export const THEME_HINTS: Record<Theme, string> = {
  colgada: 'Hay una pieza sin defensa suficiente.', horquilla: 'Una sola pieza puede atacar a dos.', clavada: 'Hay una pieza que no puede moverse sin perder algo mayor.',
  enfilada: 'Ataca la pieza valiosa: detrás hay otra.', descubierta: 'Al apartar una pieza, otra ataca.', doble: 'Busca dos amenazas en una jugada.',
  atrapada: 'Hay una pieza sin escapatoria.', defensor: '¿Quién sostiene la posición? Quítalo.', pasillo: 'El rey no tiene salida en su última fila.',
  mate1: 'Hay mate en una jugada.', mate2: 'Hay mate en dos. Empieza por los jaques.', mate3: 'Hay mate en tres. Jaques y capturas primero.',
  promocion: 'Un peón está cerca de coronar.', ataque: 'El rey rival está expuesto.', final: 'Pocas piezas: cada paso cuenta.', defensa: 'Primero, detén la amenaza.',
  sacrificio: 'Entregar algo puede valer la pena.',
};
const V = [0, 1, 3, 3, 5, 9, 100];

export function pieces(p: Position, c: Color): Square[] {
  const o: Square[] = [];
  for (let i = 0; i < p.count[c]; i++) o.push(p.list[c * 32 + i]);
  return o;
}

/** Piezas de `c` que el rival puede ganar ahora mismo, de mayor a menor pérdida. */
export function enPrise(p: Position, c: Color): { sq: Square; by: Square; loss: number }[] {
  const them = (c ^ 1) as Color, out: { sq: Square; by: Square; loss: number }[] = [];
  const flip = p.turn !== them;
  if (flip) p.makeNull();
  for (const s of pieces(p, c)) {
    if ((p.board[s] & 7) === K) continue;
    let best = 0, by = -1;
    for (const a of p.attackers(s, them)) {
      const m = a | (s << 7) | (1 << 17), v = see(p, m) / 100;
      if (v > best && legalish(p, m)) { best = v; by = a; }
    }
    if (best >= 0.9) out.push({ sq: s, by, loss: best });
  }
  if (flip) p.unmakeNull();
  return out.sort((a, b) => b.loss - a.loss);
}

function legalish(p: Position, m: Move): boolean {
  const last = rankOf(to(m)) === 7 || rankOf(to(m)) === 0;
  const mm = (p.board[from(m)] & 7) === P && last ? m | (Q << 14) : m;
  if (!p.make(mm)) return false;
  p.unmake();
  return true;
}

/** Objetivos que la pieza recién llegada a `s` ataca con provecho. */
export function targets(p: Position, s: Square): Square[] {
  const pc = p.board[s], us = (pc >> 3) as Color, them = (us ^ 1) as Color, t = pc & 7;
  return pieces(p, them).filter(x => {
    if (!p.canAttack(s, x)) return false;
    const v = p.board[x] & 7;
    if (v === K) return true;
    if (v === P) return false;
    return V[v] > V[t] || p.attackers(x, them).length === 0;
  });
}

/** Clavadas y enfiladas creadas por la pieza en `s`: [delante, detrás]. */
export function lineTargets(p: Position, s: Square): { front: Square; back: Square; kind: 'clavada' | 'enfilada' } | null {
  const pc = p.board[s], t = pc & 7, us = pc >> 3;
  if (t !== B && t !== R && t !== Q) return null;
  const ds = t === B ? DIAG : t === R ? ORTH : KING;
  for (const d of ds) {
    let front = -1;
    for (let x = s + d; !(x & 0x88); x += d) {
      const q = p.board[x];
      if (!q) continue;
      if (q >> 3 === us) break;
      if (front < 0) { front = x; continue; }
      const a = p.board[front] & 7, b = q & 7;
      if (a === P && b !== K) break;
      if (b === K && a !== P) return { front, back: x, kind: 'clavada' };
      if ((a === K && b !== P) || (V[a] > V[b] && b !== P && a === Q && V[t] < 9)) return { front, back: x, kind: 'enfilada' };
      if (V[b] > V[a] && V[b] > V[t] && a !== P) return { front, back: x, kind: 'clavada' };
      break;
    }
  }
  return null;
}

export function isBackRankMate(p: Position): boolean {
  const c = p.turn, k = p.kings[c], home = c === 0 ? 0 : 7;
  if (rankOf(k) !== home) return false;
  const a = p.attackers(k, (c ^ 1) as Color)[0];
  if (a === undefined || rankOf(a) !== home) return false;
  let blocked = 0;
  for (let f = -1; f <= 1; f++) { const x = k + (home ? -16 : 16) + f; if (!(x & 0x88) && p.board[x] && p.board[x] >> 3 === c) blocked++; }
  return blocked >= 2;
}

export interface Motif { theme: Theme; targets: Square[]; from: Square; at: Square }

/** Motivo principal de una jugada concreta. */
export function motifOf(p: Position, m: Move): Motif | null {
  const us = p.turn, them = (us ^ 1) as Color, f = from(m), t = to(m), mover = p.board[f] & 7, capd = p.board[t];
  const val = isCapture(m) ? see(p, m) / 100 : 0;
  // ¿Alguna pieza rival ya estaba atada a defender?
  const hangingBefore = new Set(enPrise(p, them).map(x => x.sq));
  const lines = pieces(p, us).filter(s => s !== f && [B, R, Q].includes(p.board[s] & 7));
  const before = new Map(lines.map(s => [s, new Set(targets(p, s))]));
  // Lo que defendía la pieza capturada: solo entonces se puede hablar de eliminar al defensor.
  const guarded = new Set(capd ? pieces(p, them).filter(x => x !== t && p.canAttack(t, x)) : []);
  if (!p.make(m)) return null;
  try {
    const chk = p.inCheck();
    if (chk && !p.hasMoves()) return { theme: isBackRankMate(p) ? 'pasillo' : 'mate1', targets: [p.kings[them]], from: f, at: t };
    if (promo(m)) return { theme: 'promocion', targets: [t], from: f, at: t };
    const landed = p.board[t] & 7, safe = !enPrise(p, us).some(x => x.sq === t);
    // Descubierta: una línea que se abre tras la pieza que se aparta.
    for (const s of lines) {
      const now = targets(p, s).filter(x => !before.get(s)!.has(x) && x !== t);
      if (now.length && (chk || (p.board[now[0]] & 7) !== K)) {
        const own = targets(p, t);
        if ((p.board[now[0]] & 7) === K || own.length || val > 0) return { theme: 'descubierta', targets: now, from: s, at: t };
      }
    }
    const tg = targets(p, t);
    if (safe && tg.length >= 2) return { theme: landed === N || landed === P ? 'horquilla' : 'doble', targets: tg, from: f, at: t };
    const ln = safe ? lineTargets(p, t) : null;
    if (ln && !(val >= 2.5)) return { theme: ln.kind, targets: [ln.front, ln.back], from: f, at: t };
    if (capd && val >= 1.8) {
      return { theme: 'colgada', targets: [t], from: f, at: t };
    }
    if (capd) {
      // Eliminar al defensor: tras el cambio, otra pieza rival queda colgando.
      const extra = enPrise(p, them).filter(x => guarded.has(x.sq) && !hangingBefore.has(x.sq) && x.loss >= 1.8);
      if (extra.length) return { theme: 'defensor', targets: [extra[0].sq], from: f, at: t };
    }
    const trapped = enPrise(p, them).filter(x => !hangingBefore.has(x.sq) && x.loss >= 1.8 && (p.board[x.sq] & 7) !== P);
    if (trapped.length && safe) {
      const s = trapped[0].sq, esc = p.moves().filter(x => from(x) === s);
      const stuck = esc.every(x => { p.make(x); const bad = enPrise(p, them).some(y => y.sq === to(x)); p.unmake(); return bad; });
      if (stuck) return { theme: 'atrapada', targets: [s], from: f, at: t };
    }
    void mover;
    return null;
  } finally { p.unmake(); }
}

/** Temas de una línea ganadora completa (para clasificar ejercicios y errores). */
export function themesOf(p: Position, line: Move[]): Theme[] {
  const out = new Set<Theme>(), us = p.turn;
  let made = 0, sac = false, mate = false;
  for (let i = 0; i < line.length; i++) {
    if (i % 2 === 0) {
      const m = motifOf(p, line[i]);
      if (m && m.theme !== 'mate1') out.add(m.theme);
      if (isCapture(line[i]) ? see(p, line[i]) <= -180 : false) sac = true;
      const back = p.board[from(line[i])] & 7;
      if (!isCapture(line[i]) && back !== P) { if (p.make(line[i])) { if (enPrise(p, us).some(x => x.sq === to(line[i]) && x.loss >= 2)) sac = true; p.unmake(); } }
    }
    if (!p.make(line[i])) break;
    made++;
    if (p.inCheck() && !p.hasMoves() && i % 2 === 0) mate = true;
  }
  const pawnEnd = p.phase <= 6;
  while (made--) p.unmake();
  if (mate) { const n = Math.ceil(line.length / 2); out.add(n === 1 ? 'mate1' : n === 2 ? 'mate2' : 'mate3'); out.delete('colgada'); }
  if (sac) out.add('sacrificio');
  if (pawnEnd && !mate) out.add('final');
  if (!out.size) out.add('ataque');
  return [...out];
}

export const kingDistance = (p: Position, s: Square, c: Color): number => distance(s, p.kings[c]);
