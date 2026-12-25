/**
 * Motor ligero: búsqueda alfa-beta con tabla de transposición, pensado para
 * responder en milisegundos y para puntuar TODAS las jugadas de la raíz
 * (lo que necesitan los rivales humanos y el entrenador).
 */
import {
  B, BLACK, DIAG, K, KING, KNIGHT, MG_VAL, Move, N, ORTH, P, Position, Q, R, WHITE, from, promo, to,
  fileOf, rankOf, isCapture, type Color,
} from '../core/chess';

export const MATE = 30000;
export const isMate = (s: number): boolean => Math.abs(s) > MATE - 500;
/** Jugadas (no medias jugadas) hasta el mate; negativo si lo recibe quien mueve. */
export const mateIn = (s: number): number => (s > 0 ? Math.ceil((MATE - s) / 2) : -Math.ceil((MATE + s) / 2));
const INF = 32000;

const PASSED_MG = [0, 0, 5, 12, 25, 50, 90, 0], PASSED_EG = [0, 8, 14, 30, 55, 95, 150, 0];
const whiteFile = new Uint8Array(8), blackFile = new Uint8Array(8);
const wMin = new Uint8Array(8), bMax = new Uint8Array(8);

/** Evaluación estática en centipeones desde el punto de vista de quien mueve. */
export function evaluate(p: Position): number {
  let mg = p.mg, eg = p.eg;
  const bd = p.board, list = p.list;
  whiteFile.fill(0); blackFile.fill(0); wMin.fill(9); bMax.fill(0);
  const nw = p.count[0], nb = p.count[1];
  let wB = 0, bB = 0;
  for (let i = 0; i < nw; i++) {
    const s = list[i], t = bd[s];
    if (t === P) { const f = s & 7, r = s >> 4; whiteFile[f]++; if (r < wMin[f]) wMin[f] = r; } else if (t === B) wB++;
  }
  for (let i = 0; i < nb; i++) {
    const s = list[32 + i], t = bd[s] & 7;
    if (t === P) { const f = s & 7, r = s >> 4; blackFile[f]++; if (r > bMax[f]) bMax[f] = r; } else if (t === B) bB++;
  }
  if (wB > 1) { mg += 28; eg += 45; }
  if (bB > 1) { mg -= 28; eg -= 45; }
  const wk = p.kings[0], bk = p.kings[1];
  let wAtt = 0, bAtt = 0;
  for (let c = 0; c < 2; c++) {
    const n = p.count[c], base = c * 32, sgn = c === WHITE ? 1 : -1;
    const own = c === WHITE ? whiteFile : blackFile, opp = c === WHITE ? blackFile : whiteFile;
    const ok = c === WHITE ? bk : wk;
    let m = 0, e = 0, att = 0;
    for (let i = 0; i < n; i++) {
      const s = list[base + i], t = bd[s] & 7, f = s & 7;
      if (t === P) {
        const l = f > 0 ? own[f - 1] : 0, r = f < 7 ? own[f + 1] : 0;
        if (!l && !r) { m -= 13; e -= 14; }
        if (own[f] > 1) { m -= 6; e -= 14; }
        const rk = s >> 4;
        let passed: boolean;
        if (c === WHITE) passed = bMax[f] <= rk && (f === 0 || bMax[f - 1] <= rk) && (f === 7 || bMax[f + 1] <= rk) || false;
        else passed = wMin[f] >= rk && (f === 0 || wMin[f - 1] >= rk) && (f === 7 || wMin[f + 1] >= rk);
        if (passed) {
          const rr = c === WHITE ? rk : 7 - rk;
          m += PASSED_MG[rr]; e += PASSED_EG[rr];
          const ahead = c === WHITE ? s + 16 : s - 16;
          if (bd[ahead]) e -= PASSED_EG[rr] >> 1;
          if (ok >= 0) {
            const dk = Math.max(Math.abs((ok & 7) - f), Math.abs((ok >> 4) - rk));
            const uk = p.kings[c];
            const du = Math.max(Math.abs((uk & 7) - f), Math.abs((uk >> 4) - rk));
            e += (dk - du) * 5 * (rr > 2 ? 2 : 1);
          }
        }
      } else if (t === N) {
        let mob = 0;
        for (let k = 0; k < 8; k++) {
          const x = s + KNIGHT[k];
          if (x & 0x88) continue;
          const q = bd[x];
          if (!q || q >> 3 !== c) mob++;
          if (ok >= 0 && Math.abs((x & 7) - (ok & 7)) <= 1 && Math.abs((x >> 4) - (ok >> 4)) <= 1) att += 2;
        }
        m += (mob - 4) * 4; e += (mob - 4) * 4;
      } else if (t !== K) {
        const ds = t === B ? DIAG : t === R ? ORTH : KING, len = t === Q ? 8 : 4;
        let mob = 0;
        for (let k = 0; k < len; k++) {
          const d = ds[k];
          for (let x = s + d; !(x & 0x88); x += d) {
            const q = bd[x];
            if (!q || q >> 3 !== c) {
              mob++;
              if (ok >= 0 && Math.abs((x & 7) - (ok & 7)) <= 1 && Math.abs((x >> 4) - (ok >> 4)) <= 1) att += t === Q ? 4 : t === R ? 3 : 2;
            }
            if (q) break;
          }
        }
        if (t === B) { m += (mob - 6) * 5; e += (mob - 6) * 5; }
        else if (t === R) {
          m += (mob - 7) * 2; e += (mob - 7) * 4;
          if (!own[f]) { m += opp[f] ? 12 : 24; e += 8; }
        } else { m += (mob - 13); e += (mob - 13) * 2; }
      }
    }
    if (c === WHITE) wAtt = att; else bAtt = att;
    // Escudo de peones del rey.
    const k = p.kings[c];
    if (k >= 0) {
      const kf = k & 7, fr = c === WHITE ? k + 16 : k - 16;
      let sh = 0;
      for (let f = -1; f <= 1; f++) {
        if (kf + f < 0 || kf + f > 7) continue;
        const a = fr + f, b2 = a + (c === WHITE ? 16 : -16), pw = P | (c << 3);
        if (!(a & 0x88) && bd[a] === pw) sh += 12;
        else if (!(b2 & 0x88) && bd[b2] === pw) sh += 6;
        if (!own[kf + f]) sh -= 10;
      }
      m += sh;
    }
    mg += sgn * m; eg += sgn * e;
  }
  const q0 = Math.min(wAtt, 40), q1 = Math.min(bAtt, 40);
  mg += ((q0 * q0) >> 3) - ((q1 * q1) >> 3);
  const ph = Math.min(24, p.phase);
  // Sin peones ni contrajuego: empujar al rey débil al borde.
  if (ph <= 8 && Math.abs(eg) > 350 && wk >= 0 && bk >= 0) {
    const strong = eg > 0 ? WHITE : BLACK, lose = strong === WHITE ? bk : wk, sg = strong === WHITE ? 1 : -1;
    const edge = Math.max(Math.abs(2 * fileOf(lose) - 7), Math.abs(2 * rankOf(lose) - 7)) + Math.min(Math.abs(2 * fileOf(lose) - 7), Math.abs(2 * rankOf(lose) - 7)) * 0.6;
    const near = Math.abs(fileOf(wk) - fileOf(bk)) + Math.abs(rankOf(wk) - rankOf(bk));
    if (p.count[strong ^ 1] <= 2) eg += (sg * (edge * 9 + (14 - near) * 8)) | 0;
  }
  let v = ((mg * ph + eg * (24 - ph)) / 24) | 0;
  if (ph <= 6 && nw + nb <= 5) { // sin peones el bando fuerte necesita algo más que una pieza menor
    const st = v > 0 ? WHITE : BLACK;
    if (!p.canMate(st as Color) || (Math.abs(p.eg) < 400 && !hasPawn(p, st))) v = (v / 8) | 0;
  }
  return (p.turn === WHITE ? v : -v) + 10;
}

function hasPawn(p: Position, c: number): boolean {
  for (let i = 0; i < p.count[c]; i++) if ((p.board[p.list[c * 32 + i]] & 7) === P) return true;
  return false;
}

const SEE_VAL = [0, 100, 320, 330, 500, 950, 20000];
const occ = new Uint8Array(128);

/** Balance de cambios en la casilla de destino (en centipeones), jugando ambos lo mejor. */
export function see(p: Position, m: Move): number {
  const t = to(m), f = from(m);
  occ.set(p.board);
  let us: number = p.turn;
  const captured = occ[t] & 7 || (isCapture(m) ? P : 0);
  const gain = [SEE_VAL[captured]];
  let cur = promo(m) || occ[f] & 7;
  if (promo(m)) gain[0] += SEE_VAL[promo(m)] - 100;
  if (!occ[t] && isCapture(m)) occ[us === WHITE ? t - 16 : t + 16] = 0;
  occ[f] = 0;
  let d = 0;
  for (;;) {
    us ^= 1;
    const a = leastAttacker(t, us as Color);
    if (a < 0) break;
    d++;
    gain[d] = SEE_VAL[cur] - gain[d - 1];
    cur = occ[a] & 7;
    occ[a] = 0;
    if (cur === K && leastAttacker(t, (us ^ 1) as Color) >= 0) { d--; break; }
  }
  while (d > 0) { gain[d - 1] = -Math.max(-gain[d - 1], gain[d]); d--; }
  return gain[0];
}

function leastAttacker(s: number, c: Color): number {
  const c8 = c << 3, pd = c === WHITE ? -16 : 16;
  let t = s + pd - 1;
  if (!(t & 0x88) && occ[t] === (P | c8)) return t;
  t = s + pd + 1;
  if (!(t & 0x88) && occ[t] === (P | c8)) return t;
  for (let i = 0; i < 8; i++) { t = s + KNIGHT[i]; if (!(t & 0x88) && occ[t] === (N | c8)) return t; }
  let rook = -1, queen = -1;
  for (let i = 0; i < 4; i++) {
    let d = DIAG[i];
    for (t = s + d; !(t & 0x88); t += d) { const q = occ[t]; if (q) { if (q === (B | c8)) return t; if (q === (Q | c8)) queen = t; break; } }
    d = ORTH[i];
    for (t = s + d; !(t & 0x88); t += d) { const q = occ[t]; if (q) { if (q === (R | c8)) rook = t; else if (q === (Q | c8)) queen = t; break; } }
  }
  if (rook >= 0) return rook;
  if (queen >= 0) return queen;
  for (let i = 0; i < 8; i++) { t = s + KING[i]; if (!(t & 0x88) && occ[t] === (K | c8)) return t; }
  return -1;
}

export interface Line { move: Move; score: number; depth: number; pv: Move[] }

const TT_BITS = 18, TT_SIZE = 1 << TT_BITS, TT_MASK = TT_SIZE - 1;
const EXACT = 1, LOWER = 2, UPPER = 3;
const MAX_PLY = 64;

export class Searcher {
  private tk = new Int32Array(TT_SIZE);
  private tm = new Int32Array(TT_SIZE);
  private ts = new Int16Array(TT_SIZE);
  private td = new Int8Array(TT_SIZE);
  private tf = new Uint8Array(TT_SIZE);
  private killers = new Int32Array(MAX_PLY * 2);
  private history = new Int32Array(16 * 128);
  private bufs = Array.from({ length: MAX_PLY + 1 }, () => new Int32Array(256));
  private ords = Array.from({ length: MAX_PLY + 1 }, () => new Int32Array(256));
  nodes = 0;
  private limit = Infinity;
  private deadline = Infinity;
  private stop = false;
  /** Lo que este jugador no ve: jugadas que se le escapan al calcular (nunca en la raíz). */
  blind: ((m: Move, mover: Color) => boolean) | null = null;
  constructor(public pos: Position = new Position()) {}

  newGame(): void { this.tk.fill(0); this.tf.fill(0); this.history.fill(0); this.killers.fill(0); }

  private tick(): void {
    if (this.nodes >= this.limit || ((this.nodes & 1023) === 0 && performance.now() > this.deadline)) this.stop = true;
  }

  private order(ply: number, n: number, ttMove: Move): void {
    const mv = this.bufs[ply], o = this.ords[ply], bd = this.pos.board, k1 = this.killers[ply * 2], k2 = this.killers[ply * 2 + 1];
    for (let i = 0; i < n; i++) {
      const m = mv[i];
      if (m === ttMove) o[i] = 1 << 28;
      else if ((m >> 17) & 3) {
        const v = MG_VAL[bd[to(m)] & 7 || P], a = MG_VAL[bd[from(m)] & 7];
        o[i] = (v >= a || see(this.pos, m) >= 0 ? 1 << 26 : 1 << 18) + v * 16 - (a >> 3);
      } else if ((m >> 14) & 7) o[i] = promo(m) === Q ? 1 << 25 : 0;
      else if (m === k1) o[i] = (1 << 24) + 1;
      else if (m === k2) o[i] = 1 << 24;
      else o[i] = this.history[(bd[from(m)] << 7) | to(m)];
    }
  }

  private pick(ply: number, i: number, n: number): Move {
    const mv = this.bufs[ply], o = this.ords[ply];
    let b = i;
    for (let j = i + 1; j < n; j++) if (o[j] > o[b]) b = j;
    const m = mv[b], x = o[b];
    mv[b] = mv[i]; o[b] = o[i]; mv[i] = m; o[i] = x;
    return m;
  }

  quiesce(alpha: number, beta: number, ply: number): number {
    this.nodes++; this.tick();
    if (this.stop) return 0;
    const p = this.pos, chk = p.inCheck();
    if (ply >= MAX_PLY - 1) return evaluate(p);
    let best = -INF, stand = 0;
    if (!chk) {
      stand = best = evaluate(p);
      if (best >= beta) return best;
      if (best > alpha) alpha = best;
    }
    const n = p.gen(this.bufs[ply], !chk);
    this.order(ply, n, 0);
    let legal = 0;
    for (let i = 0; i < n; i++) {
      const m = this.pick(ply, i, n);
      if (!chk) {
        if (!promo(m) && stand + SEE_VAL[p.board[to(m)] & 7 || P] + 150 < alpha) continue;
        if (this.ords[ply][i] < 1 << 20) continue; // cambios que pierden material o subcoronaciones
      }
      if (this.blind && this.blind(m, p.turn)) continue;
      if (!p.make(m)) continue;
      legal++;
      const s = -this.quiesce(-beta, -alpha, ply + 1);
      p.unmake();
      if (this.stop) return 0;
      if (s > best) { best = s; if (s > alpha) alpha = s; if (s >= beta) break; }
    }
    if (chk && !legal) return -MATE + ply;
    return best;
  }

  /** Evaluación tranquila de la posición actual, sin límite de tiempo. */
  quiesceNow(_: number): number { this.stop = false; this.limit = Infinity; this.deadline = Infinity; return this.quiesce(-INF, INF, 1); }

  private search(depth: number, alpha: number, beta: number, ply: number, nullOk: boolean): number {
    const p = this.pos;
    if (ply > 0 && (p.half >= 100 || p.insufficient() || p.repetitions() > 1)) return 0;
    const chk = p.inCheck();
    if (chk) depth++;
    if (depth <= 0 || ply >= MAX_PLY - 2) return this.quiesce(alpha, beta, ply);
    this.nodes++; this.tick();
    if (this.stop) return 0;
    const pv = beta - alpha > 1;
    const slot = p.h1 & TT_MASK;
    let ttMove = 0;
    if (this.tk[slot] === p.h2 && this.tf[slot]) {
      ttMove = this.tm[slot];
      if (ply > 0 && this.td[slot] >= depth && !pv) {
        let s = this.ts[slot];
        if (s > MATE - 500) s -= ply; else if (s < -MATE + 500) s += ply;
        const f = this.tf[slot];
        if (f === EXACT || (f === LOWER && s >= beta) || (f === UPPER && s <= alpha)) return s;
      }
    }
    const stat = chk ? 0 : evaluate(p);
    if (!pv && !chk && Math.abs(beta) < MATE - 500) {
      if (depth <= 3 && stat - 110 * depth >= beta) return stat;
      if (nullOk && depth >= 3 && stat >= beta && p.phase > 2 && this.pieces(p.turn)) {
        p.makeNull();
        const s = -this.search(depth - 3 - (depth >> 2), -beta, -beta + 1, ply + 1, false);
        p.unmakeNull();
        if (this.stop) return 0;
        if (s >= beta) return s > MATE - 500 ? beta : s;
      }
    }
    const n = p.gen(this.bufs[ply]);
    this.order(ply, n, ttMove);
    let best = -INF, bestMove = 0, legal = 0, flag = UPPER, hidden = false;
    for (let i = 0; i < n; i++) {
      const m = this.pick(ply, i, n), quiet = !((m >> 17) & 3) && !((m >> 14) & 7);
      const hk = (p.board[from(m)] << 7) | to(m);
      if (this.blind && !chk && this.blind(m, p.turn)) { hidden = true; continue; }
      if (!p.make(m)) continue;
      legal++;
      let s: number;
      if (legal === 1) s = -this.search(depth - 1, -beta, -alpha, ply + 1, true);
      else {
        let r = 0;
        if (depth >= 3 && legal > 3 && quiet && !chk) {
          r = 1 + (legal > 9 ? 1 : 0) + (depth > 6 ? 1 : 0);
          if (pv) r--;
          if (this.history[hk] > 4000) r--;
          if (r < 0) r = 0;
        } else if (!pv && !chk && quiet && depth <= 2 && legal > 6 + depth * 6 && !p.inCheck()) { p.unmake(); continue; }
        s = -this.search(depth - 1 - r, -alpha - 1, -alpha, ply + 1, true);
        if (s > alpha && r) s = -this.search(depth - 1, -alpha - 1, -alpha, ply + 1, true);
        if (s > alpha && s < beta) s = -this.search(depth - 1, -beta, -alpha, ply + 1, true);
      }
      p.unmake();
      if (this.stop) return 0;
      if (s > best) {
        best = s; bestMove = m;
        if (s > alpha) { alpha = s; flag = EXACT; }
        if (s >= beta) {
          flag = LOWER;
          if (quiet) {
            if (this.killers[ply * 2] !== m) { this.killers[ply * 2 + 1] = this.killers[ply * 2]; this.killers[ply * 2] = m; }
            this.history[hk] += depth * depth;
            if (this.history[hk] > 1 << 16) for (let j = 0; j < this.history.length; j++) this.history[j] >>= 1;
          }
          break;
        }
      }
    }
    if (!legal) return chk ? -MATE + ply : hidden ? evaluate(p) : 0;
    let st = best;
    if (st > MATE - 500) st += ply; else if (st < -MATE + 500) st -= ply;
    this.tk[slot] = p.h2; this.tm[slot] = bestMove; this.ts[slot] = st; this.td[slot] = depth; this.tf[slot] = flag;
    return best;
  }

  private pieces(c: number): boolean {
    const p = this.pos;
    for (let i = 0; i < p.count[c]; i++) { const t = p.board[p.list[c * 32 + i]] & 7; if (t !== P && t !== K) return true; }
    return false;
  }

  private pvFrom(first: Move, len: number): Move[] {
    const p = this.pos, pv = [first];
    let made = 0;
    if (p.make(first)) made++;
    while (made && pv.length < len) {
      const slot = p.h1 & TT_MASK, m = this.tm[slot];
      if (this.tk[slot] !== p.h2 || !m || p.repetitions() > 1) break;
      if (!p.moves().includes(m) || !p.make(m)) break;
      made++; pv.push(m);
    }
    while (made--) p.unmake();
    return pv;
  }

  /**
   * Puntúa todas las jugadas legales (o las de `only`), mejor primero.
   * Solo son exactas las que quedan a menos de `margin` de la mejor.
   */
  analyse(o: { depth?: number; nodes?: number; ms?: number; margin?: number | ((depth: number) => number); only?: Move[]; onDepth?: (d: number, l: Line[]) => void }): Line[] {
    const p = this.pos;
    this.nodes = 0; this.stop = false;
    this.limit = Infinity; this.deadline = Infinity;
    const roots = (o.only ?? p.moves()).slice();
    let lines: Line[] = roots.map(m => ({ move: m, score: 0, depth: 0, pv: [m] }));
    if (!lines.length) return lines;
    // Orden inicial con una búsqueda de capturas.
    for (const l of lines) { p.make(l.move); l.score = -this.quiesce(-INF, INF, 1); p.unmake(); }
    lines.sort((a, b) => b.score - a.score);
    const end = o.ms ? performance.now() + o.ms : Infinity;
    this.deadline = end;
    this.limit = o.nodes ?? Infinity;
    const maxD = o.depth ?? 40;
    for (let d = 1; d <= maxD; d++) {
      const margin = typeof o.margin === 'function' ? o.margin(d) : o.margin ?? 0;
      const next: Line[] = [];
      let best = -INF;
      for (const l of lines) {
        const lo = Math.max(-INF, best - margin);
        p.make(l.move);
        let s: number;
        if (next.length && margin === 0) {
          s = -this.search(d - 1, -best - 1, -best, 1, true);
          if (s > best && !this.stop) s = -this.search(d - 1, -INF, -best, 1, true);
        } else s = -this.search(d - 1, -INF, -lo, 1, true);
        p.unmake();
        if (this.stop) break;
        next.push({ move: l.move, score: s, depth: d, pv: l.pv });
        if (s > best) best = s;
      }
      if (this.stop) {
        // Aprovecha lo ya calculado si la primera jugada se completó.
        if (next.length) {
          const done = new Set(next.map(l => l.move));
          const rest = lines.filter(l => !done.has(l.move));
          const top = next.reduce((a, b) => (b.score > a.score ? b : a));
          if (top.move !== lines[0].move) lines = [top, ...lines.filter(l => l.move !== top.move)];
          else lines = [next[0], ...lines.filter(l => l.move !== next[0].move && (done.has(l.move) || rest.includes(l)))];
        }
        break;
      }
      next.sort((a, b) => b.score - a.score);
      lines = next;
      this.stop = false;
      for (const l of lines.slice(0, 5)) l.pv = this.pvFrom(l.move, Math.max(d, 2));
      o.onDepth?.(d, lines);
      if (lines.length === 1 && !o.only && d >= 6) break;
      if (isMate(best) && d > (MATE - Math.abs(best)) + 2) break;
      if (performance.now() - (end - (o.ms ?? 0)) > (o.ms ?? Infinity) * 0.6) break;
    }
    return lines;
  }
}
