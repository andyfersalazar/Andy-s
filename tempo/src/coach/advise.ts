/**
 * El entrenador: lee la intención del rival, busca amenazas, propone un plan y
 * explica los errores. Funciona con el motor ligero y mejora si recibe líneas de Stockfish.
 */
import {
  B, K, N, P, Position, Q, R, WHITE, distance, fileOf, from, isCapture, isCastle, promo, rankOf, sqName, to, uciToMove,
  type Color, type Move, type Square,
} from '../core/chess';
import { Searcher, isMate, mateIn, see } from '../engine/search';
import { winP } from '../rivals/features';
import { enPrise, lineTargets, motifOf, pieces, targets, type Theme } from './motifs';
import { cap, costWords, el, list, moveWords, nameOf, suelto, tu, del } from './words';

export interface Scored { move: Move; score: number; pv: Move[] }
export interface Threat { move: Move; text: string; squares: Square[]; mate: boolean; gain: number }
export interface Tempting { move: Move; text: string; reply: Move }
export interface Advice {
  best: Scored;
  good: Move[];
  scored: Scored[];
  intent: string;
  threat: Threat | null;
  plan: string;
  why: string;
  tempting: Tempting | null;
  /** Pistas graduales: de la pregunta abierta a la casi solución. */
  hints: { text: string; squares: Square[] }[];
  score: number;
  strong: boolean;
}

const V = [0, 1, 3, 3, 5, 9, 0];
const NEG = (s: number) => -s;

export function parseSf(p: Position, lines: { pv: string[]; score: number }[]): Scored[] {
  return lines.map(l => {
    const q = p.clone(), pv: Move[] = [];
    for (const u of l.pv.slice(0, 10)) { const m = uciToMove(q, u); if (!m) break; pv.push(m); q.make(m); }
    return { move: pv[0], score: l.score, pv };
  }).filter(l => l.move);
}

/** ¿Qué haría el rival si yo pasara? */
export function findThreat(s: Searcher, p: Position, ms = 90): Threat | null {
  if (p.inCheck()) return null;
  const us = p.turn, them = (us ^ 1) as Color;
  s.pos = p; s.blind = null;
  p.makeNull();
  try {
    const quiet = -s.quiesceNow(-1);
    const l = s.analyse({ depth: 4, ms, margin: 0 })[0];
    if (!l) return null;
    const m = l.move, pc = p.board[from(m)], t = to(m), victim = p.board[t];
    if (isMate(l.score) && l.score > 0) {
      const n = mateIn(l.score);
      const kk = p.kings[us];
      return { move: m, mate: true, gain: 100, squares: [t, kk], text: n === 1 ? `Amenaza mate: ${moveWords(p, m).replace(', jaque mate', '')}.` : `Prepara un mate en ${n} que empieza con ${moveWords(p, m)}.` };
    }
    void quiet;
    const gain = isCapture(m) ? see(p, m) / 100 : 0;
    if (victim && gain >= 0.9) {
      const def = p.attackers(t, us).length;
      const why = def === 0 && V[victim & 7] <= V[pc & 7] ? `está sin defensa` : V[victim & 7] > V[pc & 7] ? `vale más que ${el(pc)} que la ataca`.replace('la ataca', (victim & 7) === R || (victim & 7) === Q ? 'la ataca' : 'lo ataca') : 'no está bien defendida'.replace('defendida', (victim & 7) === R || (victim & 7) === Q ? 'defendida' : 'defendido');
      return { move: m, mate: false, gain, squares: [t], text: `Quiere tomar ${tu(victim)} de ${sqName(t)} con ${el(pc)}: ${why}.` };
    }
    const mo = motifOf(p, m);
    if (mo && ['horquilla', 'doble', 'descubierta', 'enfilada', 'clavada', 'atrapada', 'promocion'].includes(mo.theme) && l.score > quietScore(p) + 120) {
      const v = mo.targets.filter(x => p.board[x] && p.board[x] >> 3 === us).map(x => tu(p.board[x]));
      if (mo.theme === 'promocion') return { move: m, mate: false, gain: 8, squares: [t], text: `Su peón amenaza coronar en ${sqName(t)}.` };
      if (v.length) return { move: m, mate: false, gain: 3, squares: mo.targets, text: `Prepara ${moveWords(p, m)}, que ${mo.theme === 'atrapada' ? 'deja sin salida a' : 'ataca a la vez'} ${list(v)}.`.replace('ataca a la vez tu', v.length > 1 ? 'ataca a la vez tu' : 'ataca tu') };
    }
    void them;
    return null;
  } finally { p.unmakeNull(); }
}
const quietScore = (p: Position): number => { const v = p.phase > 12 ? p.mg : p.eg; return p.turn === WHITE ? v : -v; };

/** Qué buscaba el rival con su última jugada. `before` es la posición previa. */
export function readIntent(before: Position, m: Move, threat: Threat | null): string {
  const c = before.turn, us = (c ^ 1) as Color, pc = before.board[from(m)], t = to(m), victim = before.board[t];
  const p = before.clone();
  const prevTo = before.ply ? to(before.lastMove()) : -1, prevCap = before.lastCaptured();
  const wasAttacked = enPrise(before, c).some(x => x.sq === from(m));
  p.make(m);
  if (threat?.mate) return threat.text;
  if (isCastle(m)) return 'Ha puesto a salvo su rey con el enroque y activa la torre.';
  if (victim && t === prevTo && prevCap) return `Ha recapturado en ${sqName(t)}.` + tail();
  if (victim) {
    const back = p.attackers(t, us).length;
    return `Ha tomado ${tu(victim)} en ${sqName(t)}.` + (back && !p.inCheck() ? ' Mira si puedes recapturar.' : tail());
  }
  if (promo(m)) return `Ha coronado ${nameOf(promo(m) | (c << 3))} en ${sqName(t)}.`;
  if (p.inCheck()) {
    // Solo se ofrecen las salidas que de verdad existen.
    const ms = p.moves(), o: string[] = [];
    if (ms.some(x => (p.board[from(x)] & 7) !== K && !isCapture(x))) o.push('tapar');
    if (ms.some(x => to(x) === t)) o.push('capturar');
    if (ms.some(x => (p.board[from(x)] & 7) === K && to(x) !== t)) o.push('mover el rey');
    return `Te da jaque con ${el(pc)}.` + (o.length > 1 ? ` Puedes ${o.slice(0, -1).join(', ')} o ${o.at(-1)}.` : o.length ? ` Solo puedes ${o[0]}.` : '');
  }
  if (threat) return threat.text;
  // ¿Defiende algo suyo que estabas atacando?
  const danger = enPrise(before, c), still = enPrise(p, c), saved = danger.find(x => x.sq !== from(m) && p.canAttack(t, x.sq) && !still.some(y => y.sq === x.sq));
  if (saved) return `Defiende ${el(p.board[saved.sq]).replace(/^(el|la) /, 'su ')} de ${sqName(saved.sq)}, que estabas atacando.`;
  const newT = targets(p, t).filter(x => !before.canAttack(from(m), x));
  if (newT.length && (p.board[newT[0]] & 7) !== K) return `Con ${el(pc)} a ${sqName(t)} apunta a ${tu(p.board[newT[0]])} de ${sqName(newT[0])}.`;
  if (wasAttacked) return `Ha retirado ${el(pc).replace(/^(el|la) /, 'su ')}, que estaba en peligro.`;
  const ln = lineTargets(p, t);
  if (ln) return ln.kind === 'clavada' ? `Su ${nameOf(pc)} clava ${tu(p.board[ln.front])} de ${sqName(ln.front)}.` : `Su ${nameOf(pc)} presiona ${tu(p.board[ln.front])}.`;
  const home = c === WHITE ? 0 : 7;
  if (((pc & 7) === N || (pc & 7) === B) && rankOf(from(m)) === home) return `Desarrolla ${el(pc)}${canCastleSoon(p, c) ? ' y prepara el enroque' : ''}.`;
  if ((pc & 7) === P && (fileOf(t) === 3 || fileOf(t) === 4) && p.full < 14) return 'Ocupa el centro con un peón y abre paso a sus piezas.';
  if ((pc & 7) === P && Math.abs(rankOf(t) - (c === WHITE ? 7 : 0)) <= 2) return 'Acerca un peón a la coronación. Vigílalo.';
  if ((pc & 7) === R && !pieces(p, c).some(s => (p.board[s] & 7) === P && fileOf(s) === fileOf(t))) return `Lleva la torre a la columna ${sqName(t)[0]}, que está abierta para ella.`;
  if ((pc & 7) !== P && distance(t, p.kings[us]) < distance(from(m), p.kings[us]) && distance(t, p.kings[us]) <= 3) return `Acerca ${el(pc)} a tu rey. No hay amenaza inmediata.`;
  if ((pc & 7) === P) return 'Gana espacio con un peón. No amenaza nada por ahora.';
  if ((pc & 7) === K) return 'Mueve el rey. No amenaza nada por ahora.';
  return `Recoloca ${el(pc)}. No hay amenaza inmediata.`;
  function tail(): string { return threat && !threat.mate ? ' ' + threat.text : ''; }
}

function canCastleSoon(p: Position, c: Color): boolean {
  const r = c === WHITE ? 0 : 0x70, ks = c === WHITE ? 1 : 4;
  return !!(p.castling & ks) && !p.board[r + 5] && !p.board[r + 6];
}

const WON = ['', 'un peón', 'dos peones', 'una pieza', 'una pieza y un peón', 'una torre', 'dos piezas', 'mucho material'];
/** Por qué funciona la solución de un ejercicio: la idea de la primera jugada y qué se gana al final de la línea. */
export function whyLine(p: Position, line: Move[], mate: boolean): string {
  const text = whyGood(p, { move: line[0], score: mate ? 30000 - line.length : 400, pv: line }, null);
  if (mate || /Gana (?!espacio)|Recupera/.test(text)) return text;
  const count = (q: Position): number => { let t = 0; for (const x of q.board) if (x && (x & 7) !== K) t += (x >> 3) === p.turn ? V[x & 7] : -V[x & 7]; return t; };
  const q = p.clone(); for (const m of line) q.make(m);
  const won = Math.round(count(q) - count(p));
  return won < 1 ? text : `${text} Al final de la línea ganas ${won >= 8 ? 'el valor de una dama' : WON[won]}.`;
}

/** Por qué es buena una jugada. */
export function whyGood(p: Position, l: Scored, threat: Threat | null): string {
  const us = p.turn, them = (us ^ 1) as Color, m = l.move, pc = p.board[from(m)], t = to(m), victim = p.board[t];
  if (isMate(l.score) && l.score > 0) { const n = mateIn(l.score); return n === 1 ? 'Es jaque mate.' : `Lleva a mate en ${n}, sin que el rival pueda evitarlo.`; }
  const mo = motifOf(p, m), out: string[] = [];
  if (p.inCheck()) out.push(isCapture(m) ? 'Elimina la pieza que da jaque.' : (pc & 7) === K ? 'Saca al rey del jaque hacia la casilla más segura.' : 'Tapa el jaque sin perder nada.');
  const gain = isCapture(m) ? see(p, m) / 100 : 0;
  if (mo) {
    const v = mo.targets.filter(x => p.board[x] && p.board[x] >> 3 === them).map(x => el(p.board[x]) + ' de ' + sqName(x));
    // Con jaque, el rey siempre se salva: lo que se pierde es lo demás.
    const rest = mo.targets.filter(x => p.board[x] && p.board[x] >> 3 === them && (p.board[x] & 7) !== K), chk = rest.length && rest.length < v.length;
    const both = chk ? `da jaque y ataca a la vez ${list(rest.map(x => el(p.board[x]) + ' de ' + sqName(x)))}. Cuando salve al rey, ${rest.length > 1 ? 'caerá una de las dos' : `podrás tomar${isFem(p.board[rest[0]]) ? 'la' : 'lo'}`}.` : '';
    switch (mo.theme) {
      case 'horquilla': out.push(both ? `Es una horquilla: ${both}` : `Es una horquilla: ataca a la vez ${list(v)}.`); break;
      case 'doble': out.push(both ? cap(both) : `Ataca a la vez ${list(v)}; solo podrá salvar una.`); break;
      case 'descubierta': out.push(`Al apartarse abre el ataque sobre ${list(v)}.`); break;
      case 'clavada': out.push(`Clava ${el(p.board[mo.targets[0]])}: ${(p.board[mo.targets[1]] & 7) === K ? 'no puede moverse porque detrás está su rey' : `si se mueve, cae ${el(p.board[mo.targets[1]])}`}.`); break;
      case 'enfilada': {
        const a = p.board[mo.targets[0]], b = p.board[mo.targets[1]], what = b ? `${el(b)} de ${sqName(mo.targets[1])}` : 'lo que hay detrás';
        out.push((a & 7) === K ? `Da jaque: cuando el rey se aparte, cae ${what}.` : `Ataca ${el(a)}; cuando se aparte, cae ${what}.`); break;
      }
      case 'defensor': out.push(`Elimina al defensor y deja sin protección ${list(v)}.`); break;
      case 'atrapada': out.push(`Deja sin salida ${list(v)}.`); break;
      case 'promocion': out.push('Corona y consigue una pieza nueva.'); break;
      case 'colgada': if (victim) out.push(p.lastCaptured() && to(p.lastMove()) === t ? 'Recupera el material.' : p.attackers(t, them).length ? `Gana material: ${el(victim)} vale más de lo que entregas.` : `Gana ${el(victim)}, que estaba sin defensa.`); break;
    }
  } else if (victim && gain >= 0.9) {
    p.make(m);
    const more = enPrise(p, them).find(x => x.loss >= 1.8 && p.canAttack(t, x.sq)), w = more ? ` y ataca ${el(p.board[more.sq])} de ${sqName(more.sq)}` : '';
    p.unmake();
    out.push(`Gana ${el(victim)} de ${sqName(t)}${w}.`);
  }
  else if (victim && p.lastCaptured() && to(p.lastMove()) === t) out.push('Recupera el material.');
  else if (victim && gain > -0.5) out.push((V[victim & 7] === 1 ? 'Toma un peón y mejora tu posición.' : ((victim & 7) === (pc & 7) ? `Cambia ${['', 'los peones', 'los caballos', 'los alfiles', 'las torres', 'las damas'][pc & 7]}` : `Cambia ${el(pc)} por ${el(victim)}`) + (l.score > 200 ? ': con ventaja, los cambios te convienen.' : ' en buenas condiciones.')));
  if (threat && !p.inCheck()) {
    const hit = threat.squares[0];
    if (to(m) === from(threat.move)) out.push('Y elimina la pieza que te amenazaba.');
    else if (threat.mate) out.push(isMate(l.score) ? 'Es la que más resiste.' : 'Detiene la amenaza de mate.');
    else if (from(m) === hit) out.push(out.length ? `Y pones a salvo ${tu(pc)}.` : `Pone a salvo ${tu(pc)}.`);
    else if (p.board[hit] && p.board[hit] >> 3 === us) {
      p.make(m);
      if (p.attackers(hit, us).length && !enPrise(p, us).some(x => x.sq === hit)) out.push(`Protege ${tu(p.board[hit])} de ${sqName(hit)}.`);
      p.unmake();
    }
  }
  if (out.length < 2 && !(mo && mo.theme.startsWith('mate'))) { const k = mateThreat(p, m); if (k) out.push(`${out.length ? 'Además, amenaza' : 'Amenaza'} mate con ${k}.`); }
  if (out.length) return out.slice(0, 2).join(' ');
  if (isCastle(m)) return 'Pone el rey a salvo y conecta tu torre con el juego.';
  const home = us === WHITE ? 0 : 7, t2 = pc & 7;
  p.make(m);
  const tg = targets(p, t).filter(x => (p.board[x] & 7) !== K), soon = canCastleSoon(p, us), chk = p.inCheck();
  p.unmake();
  if ((t2 === N || t2 === B) && rankOf(from(m)) === home) return `Desarrolla ${el(pc)}${tg.length ? ` y ataca ${el(p.board[tg[0]])} de ${sqName(tg[0])}` : soon ? ' y prepara el enroque' : ' hacia una casilla activa'}.`;
  if (tg.length) return `Ataca ${el(p.board[tg[0]])} de ${sqName(tg[0])} y obliga al rival a responder.`;
  if (chk) return 'Da jaque y gana tiempo para lo que viene después.';
  if (t2 === P) {
    if (p.phase <= 10) return 'Avanza hacia la coronación mientras el rival no puede frenarlo.';
    return fileOf(t) >= 2 && fileOf(t) <= 5 ? 'Gana espacio en el centro y abre camino a tus piezas.' : 'Limita las piezas del rival y da aire a tu rey.';
  }
  if (t2 === R) return pieces(p, us).some(s => (p.board[s] & 7) === P && fileOf(s) === fileOf(t)) ? 'Activa la torre donde pronto habrá juego.' : `Coloca la torre en la columna ${sqName(t)[0]}, donde tiene camino libre.`;
  if (t2 === K) return p.phase <= 10 ? 'En el final, el rey también ataca: llévalo al centro.' : 'Aparta el rey de una posible amenaza.';
  return `Mejora ${tu(pc)}: desde ${sqName(t)} controla más casillas importantes.`;
}

/** Tras jugar `m`, ¿habría mate en una si el rival no hace nada? Devuelve la jugada en palabras. */
function mateThreat(p: Position, m: Move): string {
  if (!p.make(m)) return '';
  let out = '';
  if (!p.inCheck()) {
    p.makeNull();
    for (const x of p.moves()) { const w = p.clone(); w.make(x); if (w.inCheck() && !w.hasMoves()) { out = moveWords(p, x).replace(', jaque mate', ''); break; } }
    p.unmakeNull();
  }
  p.unmake();
  return out;
}

/** Plan general, siempre compatible con la mejor jugada. */
export function planFor(p: Position, l: Scored, threat: Threat | null): string {
  const us = p.turn, them = (us ^ 1) as Color, m = l.move, home = us === WHITE ? 0 : 7;
  if (isMate(l.score) && l.score > 0) return 'Termina la partida: cada jugada, un jaque o una amenaza que no pueda parar.';
  if (isMate(l.score)) return 'Complica todo lo que puedas: tu rival aún tiene que encontrar el mate.';
  if (threat?.mate) return 'Primero la seguridad de tu rey. Después ya habrá tiempo de atacar.';
  if (threat && threat.gain >= 2) return 'Resuelve la amenaza y después sigue con lo tuyo.';
  const undev = pieces(p, us).filter(s => ((p.board[s] & 7) === N || (p.board[s] & 7) === B) && rankOf(s) === home);
  const canC = p.castling & (us === WHITE ? 3 : 12), wk = p.kings[us];
  if (p.phase <= 8) {
    const passed = passedPawn(p, us);
    if (passed >= 0) return `Apoya tu peón pasado de ${sqName(passed)} con el rey: es tu mejor baza.`;
    return l.score > 150 ? 'Acerca el rey y gana peones: con ventaja, sin prisa.' : 'Activa el rey y no dejes pasar sus peones.';
  }
  if (p.full <= 14 && (undev.length || canC)) {
    const a: string[] = [];
    if (undev.length) a.push(`saca ${list(undev.slice(0, 2).map(s => tu(p.board[s]) + ' de ' + sqName(s)))}`);
    if (canC && !isCastle(m) && fileOf(wk) === 4) a.push('enroca');
    if (a.length) return cap(a.join(' y ')) + ' antes de atacar.';
  }
  if (l.score > 250) return 'Tienes ventaja: cambia piezas, no peones, y evita complicaciones.';
  if (l.score < -250) return 'Vas por detrás: conserva piezas y busca complicar el juego.';
  const ek = p.kings[them], near = pieces(p, us).filter(s => ![P, K].includes(p.board[s] & 7) && distance(s, ek) <= 4).length;
  if (near >= 3) return 'Tienes varias piezas cerca de su rey: busca jaques y capturas.';
  const open = [0, 1, 2, 3, 4, 5, 6, 7].find(f => !pieces(p, us).some(s => (p.board[s] & 7) === P && fileOf(s) === f));
  const lazy = pieces(p, us).find(s => (p.board[s] & 7) === R && fileOf(s) !== open && rankOf(s) === home);
  if (open !== undefined && lazy !== undefined) return `La columna ${'abcdefgh'[open]} está libre de peones tuyos: llévale una torre.`;
  const worst = pieces(p, us).filter(s => (p.board[s] & 7) === N || (p.board[s] & 7) === B).sort((a, b) => mobility(p, a) - mobility(p, b))[0];
  if (worst !== undefined && mobility(p, worst) <= 3) return `Mejora tu peor pieza: ${tu(p.board[worst])} de ${sqName(worst)} casi no participa.`;
  return 'Coordina tus piezas hacia el centro y busca un punto débil al que atacar.';
}

function mobility(p: Position, s: Square): number {
  let n = 0;
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const x = r * 16 + f, q = p.board[x]; if ((!q || q >> 3 !== p.board[s] >> 3) && p.canAttack(s, x)) n++; }
  return n;
}

export function passedPawn(p: Position, c: Color): Square {
  const them = pieces(p, (c ^ 1) as Color).filter(s => (p.board[s] & 7) === P);
  const mine = pieces(p, c).filter(s => (p.board[s] & 7) === P && !them.some(t => Math.abs(fileOf(t) - fileOf(s)) <= 1 && (c === WHITE ? rankOf(t) > rankOf(s) : rankOf(t) < rankOf(s))));
  return mine.sort((a, b) => (c === WHITE ? rankOf(b) - rankOf(a) : rankOf(a) - rankOf(b)))[0] ?? -1;
}

/** Qué falla en una jugada, dada la mejor respuesta del rival. */
export function whyBad(p: Position, m: Move, reply: Move[], loss: number, best?: Scored): { text: string; theme: Theme; squares: Square[] } {
  const q = p.clone(), us = p.turn;
  const threatBefore = enPrise(p, us)[0];
  q.make(m);
  const r = reply[0];
  if (!r) return { text: 'Hay una opción mucho mejor.', theme: 'defensa', squares: [] };
  const pc = q.board[from(r)], victim = q.board[to(r)], words = moveWords(q, r);
  const last = q.clone();
  let mate = false, n = 0;
  for (const x of reply) { if (!last.make(x)) break; n++; if (last.turn === us && last.inCheck() && !last.hasMoves()) { mate = true; break; } }
  if (mate) { const k = Math.ceil(n / 2); return { text: k === 1 ? `Permite mate: ${words.replace(', jaque mate', '')}.` : `Permite un mate en ${k} que empieza con ${words}.`, theme: k === 1 ? (motifOf(q, r)?.theme === 'pasillo' ? 'pasillo' : 'mate1') : k === 2 ? 'mate2' : 'mate3', squares: [q.kings[us]] }; }
  if (loss > 5000 && best && isMate(best.score)) return { text: `Tenías mate con ${moveWords(p, best.move)} y se ha escapado.`, theme: mateIn(best.score) === 1 ? 'mate1' : mateIn(best.score) === 2 ? 'mate2' : 'mate3', squares: [to(best.move)] };
  const mo = motifOf(q, r);
  if (victim && see(q, r) >= 90) {
    const s = to(r);
    if (s === to(m) && isCapture(m) && see(p, m) > -90) {
      const same = (p.board[s] & 7) === (victim & 7), what = same ? `${isFem(victim) ? 'las' : 'los'} ${nameOf(victim)}${/[nl]$/.test(nameOf(victim)) ? 'es' : 's'}`.replace('peónes', 'peones') : 'piezas';
      return { text: `Solo cambia ${what}.${best ? ` Hay algo mejor: ${moveWords(p, best.move)}.` : ''}`, theme: (best && motifOf(p, best.move)?.theme) || 'defensa', squares: [s] };
    }
    if (s === to(m)) return { text: `${cap(tu(victim))} queda en ${sqName(s)} al alcance ${del(pc)}${q.attackers(s, us).length ? ' y no compensa el cambio' : ` y nadie ${(victim & 7) === R || (victim & 7) === Q ? 'la' : 'lo'} defiende`}.`, theme: 'colgada', squares: [s] };
    if (threatBefore && threatBefore.sq === s) return { text: `${cap(tu(victim))} de ${sqName(s)} ya estaba en peligro y sigue ahí: ${words}.`, theme: 'defensa', squares: [s] };
    if (p.canAttack(from(m), s) && !q.canAttack(to(m), s)) return { text: `${cap(tu(p.board[from(m)]))} defendía ${tu(victim)} de ${sqName(s)}. Al moverse, ${isFem(victim) ? 'la deja' : 'lo deja'} ${suelto(victim)}.`, theme: 'defensor', squares: [s] };
    return { text: `Deja ${tu(victim)} de ${sqName(s)} sin defensa suficiente: ${words}.`, theme: 'colgada', squares: [s] };
  }
  if (mo) {
    const v = mo.targets.filter(x => q.board[x] && q.board[x] >> 3 === us).map(x => tu(q.board[x]));
    if (mo.theme === 'horquilla' || mo.theme === 'doble') return { text: `Permite ${words}, que ataca a la vez ${list(v)}.`, theme: mo.theme, squares: mo.targets };
    if (mo.theme === 'clavada' || mo.theme === 'enfilada') return { text: `Permite ${words}: ${mo.theme === 'clavada' ? 'clava' : 'ataca'} ${v[0] ?? 'tu pieza'} y detrás está ${v[1] ?? 'tu rey'}.`, theme: mo.theme, squares: mo.targets };
    if (mo.theme === 'descubierta') return { text: `Permite un ataque a la descubierta con ${words}.`, theme: 'descubierta', squares: mo.targets };
    if (mo.theme === 'atrapada') return { text: `Tras ${words}, ${v[0] ?? 'tu pieza'} se queda sin salida.`, theme: 'atrapada', squares: mo.targets };
    if (mo.theme === 'promocion') return { text: 'Deja pasar su peón, que corona.', theme: 'promocion', squares: [to(r)] };
  }
  if (best && isCapture(best.move) && see(p, best.move) >= 180) return { text: `Podías ganar ${el(p.board[to(best.move)])} de ${sqName(to(best.move))} y la has dejado escapar.`.replace('la has', isFem(p.board[to(best.move)]) ? 'la has' : 'lo has'), theme: 'colgada', squares: [to(best.move)] };
  if (best) {
    const bm = motifOf(p, best.move);
    if (bm && loss >= 120) return { text: `Había algo mejor: ${moveWords(p, best.move)}. ${whyGood(p, best, null)}`, theme: bm.theme === 'mate1' ? 'mate1' : bm.theme, squares: bm.targets };
  }
  // La pérdida llega unas jugadas después.
  const f = q.clone();
  let lost = '';
  for (let i = 0; i < reply.length; i++) { const v = f.board[to(reply[i])]; if (i % 2 === 0 && v && see(f, reply[i]) >= 180) { lost = tu(v); break; } if (!f.make(reply[i])) break; }
  if (lost) return { text: `Tras ${words} no puedes salvar ${lost}.`, theme: 'doble', squares: [to(r)] };
  const paid = reply.length > 1 ? balance(p, us) - balance(f, us) : 0;
  if (paid >= 1.5 && isCapture(r)) return { text: `Tras ${words}, los cambios te cuestan ${paid >= 8 ? 'la dama' : paid >= 4.5 ? 'una torre' : paid >= 2.5 ? 'una pieza' : 'dos peones'}.`, theme: 'colgada', squares: [to(r)] };
  if (p.phase <= 10) return { text: `En este final, ${words} le da ${loss > 200 ? 'una ventaja decisiva' : 'ventaja'}: cada tiempo cuenta.`, theme: 'final', squares: [to(r)] };
  if (q.kings[us] >= 0 && distance(to(r), q.kings[us]) <= 3) return { text: `Debilita a tu rey: ${words} inicia un ataque.`, theme: 'ataque', squares: [q.kings[us]] };
  return { text: `Tras ${words} pierdes ${costWords(loss)} de ventaja.`, theme: 'defensa', squares: [to(r)] };
}
const balance = (p: Position, c: Color): number => pieces(p, c).reduce((a, x) => a + V[p.board[x] & 7], 0) - pieces(p, (c ^ 1) as Color).reduce((a, x) => a + V[p.board[x] & 7], 0);
/** La misma explicación, para una jugada que todavía no se ha hecho. */
const ifPlayed = (t: string): string => t.replace(/^Podías ganar (.+) y l[ao] has dejado escapar\./, 'Deja escapar $1.').replace(/^Tenías mate con (.+) y se ha escapado\./, 'Deja escapar un mate que empieza con $1.').replace(/^Había algo mejor: ([^.]+)\./, 'Es mucho mejor $1.');
const isFem = (p: number): boolean => (p & 7) === R || (p & 7) === Q;

/** Consejo completo para quien mueve. */
export function advise(s: Searcher, start: string, moves: Move[], sf?: { pv: string[]; score: number }[], ms = 320): Advice | null {
  const t0 = performance.now(), spent = (): number => performance.now() - t0;
  const p = new Position(start);
  let before: Position | null = null;
  moves.forEach((m, i) => { if (i === moves.length - 1) before = p.clone(); p.make(m); });
  if (!p.hasMoves()) return null;
  s.pos = p; s.blind = null; s.newGame();
  const quick = s.analyse({ depth: 2, margin: 2000 });
  const shallow = new Map(quick.map(l => [l.move, l.score]));
  let scored: Scored[];
  if (sf?.length) scored = parseSf(p, sf);
  // En un teléfono lento la primera mirada ya se come tiempo: se descuenta para responder antes de un segundo.
  else scored = s.analyse({ ms: Math.max(120, ms - spent() * 1.5), margin: 160 }).map(l => ({ move: l.move, score: l.score, pv: l.pv }));
  const best = scored[0], wb = winP(best.score);
  const good = scored.filter(l => wb - winP(l.score) <= 0.035 && !(isMate(best.score) && best.score > 0 && !isMate(l.score))).map(l => l.move);
  const threat = findThreat(s, p, spent() > 450 ? 50 : Math.min(120, ms * 0.3));
  const intent = before ? readIntent(before, moves[moves.length - 1], threat) : 'La partida empieza: el centro y el desarrollo mandan.';

  // Tentadora pero mala: atractiva a simple vista (captura, jaque, ataque) y claramente peor al calcular.
  let tempting: Tempting | null = null;
  const bs = quick[0].score;
  const cands = quick.filter(l => l.move !== best.move && !good.includes(l.move) && (isCapture(l.move) || attractive(p, l.move)))
    .sort((a, b) => appeal(p, b.move, b.score - bs) - appeal(p, a.move, a.score - bs)).slice(0, 3);
  for (const c of cands) {
    if (spent() > 600) break;
    s.pos = p;
    p.make(c.move);
    const chk = p.outcome();
    const r = chk ? null : s.analyse({ depth: 5, ms: 45, margin: 0 })[0];
    p.unmake();
    if (!r) continue;
    const sc = NEG(r.score), loss = Math.min(best.score, 1500) - Math.max(sc, -1500);
    if (wb - winP(sc) >= 0.12 && loss >= 130) { const w = whyBad(p, c.move, r.pv, loss, best), t = ifPlayed(w.text); tempting = { move: c.move, reply: r.move, text: `${cap(moveWords(p, c.move).replace(/, jaque$/, ''))} parece buena, pero ${t.charAt(0).toLowerCase()}${t.slice(1)}` }; break; }
  }
  const why = whyGood(p, best, threat), plan = planFor(p, best, threat);
  return { best, good, scored, intent, threat, plan, why, tempting, hints: hintsFor(p, best, threat), score: best.score, strong: !!sf?.length || shallow.size === 0 };
}

const attractive = (p: Position, m: Move): boolean => {
  p.make(m);
  const a = p.inCheck() || targets(p, to(m)).length > 0;
  p.unmake();
  return a;
};
const appeal = (p: Position, m: Move, d: number): number => (isCapture(m) ? V[p.board[to(m)] & 7] * 40 : 40) + Math.max(-300, d) * 0.3;

function hintsFor(p: Position, best: Scored, threat: Threat | null): Advice['hints'] {
  const us = p.turn, them = (us ^ 1) as Color, m = best.move, pc = p.board[from(m)], out: Advice['hints'] = [];
  const mo = motifOf(p, m), loose = enPrise(p, them)[0];
  if (isMate(best.score) && best.score > 0) out.push({ text: mateIn(best.score) === 1 ? '¿Qué jaques tienes? Uno termina la partida.' : `Hay mate en ${mateIn(best.score)}. ¿Qué jaque reduce más sus opciones?`, squares: [p.kings[them]] });
  else if (p.inCheck()) out.push({ text: 'Estás en jaque. ¿Puedes capturar, tapar o debes mover el rey?', squares: [p.kings[us]] });
  else if (threat) out.push({ text: '¿Qué quiere hacer tu rival en su próxima jugada?', squares: [] });
  else if (loose && to(m) === loose.sq) out.push({ text: '¿Hay alguna pieza rival mal defendida?', squares: [] });
  else if (mo) out.push({ text: '¿Puedes crear dos amenazas a la vez?', squares: [] });
  else if (p.full <= 12) out.push({ text: '¿Qué pieza tuya todavía no participa?', squares: [] });
  else out.push({ text: '¿Cuál es tu pieza peor colocada? ¿Dónde estaría mejor?', squares: [] });
  if (threat && !(isMate(best.score) && best.score > 0)) out.push({ text: threat.text, squares: threat.squares });
  else if (mo && mo.targets.length) out.push({ text: `Fíjate en ${list(mo.targets.filter(x => p.board[x]).slice(0, 2).map(x => `${p.board[x] >> 3 === us ? 'tu ' + nameOf(p.board[x]) : el(p.board[x])} de ${sqName(x)}`)) || 'el rey rival'}.`, squares: mo.targets });
  out.push({ text: `La solución empieza con ${tu(pc)} de ${sqName(from(m))}.`, squares: [from(m)] });
  out.push({ text: `${cap(moveWords(p, m))}. ${whyGood(p, best, threat)}`, squares: [from(m), to(m)] });
  return out;
}

export type Verdict = 'mejor' | 'buena' | 'imprecisa' | 'error' | 'grave';
export interface Judgement {
  ply: number; move: Move; verdict: Verdict; loss: number; lossW: number; before: number; after: number;
  best: Move; bestPv: Move[]; reply: Move[]; text: string; theme: Theme; squares: Square[];
}

/** Valora una jugada ya elegida. `known` son las puntuaciones calculadas antes de mover. */
export function judge(s: Searcher, start: string, moves: Move[], m: Move, known?: Scored[], sfAfter?: { pv: string[]; score: number }[], ms = 220): Judgement {
  const p = new Position(start);
  for (const x of moves) p.make(x);
  s.pos = p; s.blind = null;
  const kn = known?.length ? known : s.analyse({ ms, margin: 0 }).slice(0, 1).map(l => ({ move: l.move, score: l.score, pv: l.pv }));
  let best = kn[0];
  const seen = known?.find(l => l.move === m);
  p.make(m);
  let after: number, reply: Move[] = [];
  const o = p.outcome();
  if (o) after = o.kind === 'mate' ? 30000 : 0;
  else if (sfAfter?.length) { const l = parseSf(p, sfAfter)[0]; after = -l.score; reply = l.pv; }
  else if (seen && seen.pv.length > 2) { after = seen.score; reply = seen.pv.slice(1); }
  else { const l = s.analyse({ ms, margin: 0 })[0]; after = -l.score; reply = l.pv; }
  p.unmake();
  if (m === best.move) after = Math.max(after, best.score);
  const lossW = Math.max(0, winP(best.score) - winP(after)), loss = Math.max(0, Math.min(best.score, isMate(best.score) ? 9999 : 1500) - Math.max(after, isMate(after) ? -9999 : -1500));
  const missedMate = isMate(best.score) && best.score > 0 && !(isMate(after) && after > 0);
  const verdict: Verdict = m === best.move ? 'mejor' : (lossW >= 0.2 && loss >= 150) || (missedMate && mateIn(best.score) <= 2 && after < 700) ? 'grave' : lossW >= 0.1 && loss >= 90 ? 'error' : lossW >= 0.05 ? 'imprecisa' : lossW < 0.015 ? 'mejor' : 'buena';
  if (after > best.score) best = { ...best, score: after };
  const w = verdict === 'mejor' || verdict === 'buena' ? { text: '', theme: 'defensa' as Theme, squares: [] } : whyBad(p, m, reply, loss, best);
  return { ply: moves.length, move: m, verdict, loss, lossW, before: best.score, after, best: best.move, bestPv: best.pv, reply, text: w.text, theme: w.theme, squares: w.squares };
}

/**
 * Busca la jugada propia que originó los problemas actuales: la peor desde la última vez que la
 * partida estaba igualada o mejor. Así no se culpa a un error que ya se había compensado.
 */
export function findCause(js: Judgement[], ply: number, scoreNow: number): Judgement | null {
  if (scoreNow > -140) return null;
  const all = js.filter(j => j.ply < ply && j.ply >= ply - 24).sort((a, b) => a.ply - b.ply);
  let turn = -1;
  all.forEach((j, i) => { if (j.before > -60) turn = i; });
  const past = all.slice(Math.max(0, turn)).filter(j => j.lossW >= 0.1 && j.after < -60);
  return past.length ? past.reduce((a, b) => (b.lossW > a.lossW ? b : a)) : null;
}

export { Q, B };
