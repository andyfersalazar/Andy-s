/**
 * Reglas del ajedrez sobre un tablero 0x88.
 * Casilla = fila * 16 + columna (fila 0 = primera fila de las blancas).
 * Pieza   = tipo (1 peón … 6 rey) | 8 si es negra.
 * Jugada  = entero: origen | destino<<7 | promoción<<14 | marcas<<17.
 */
export const WHITE = 0;
export const BLACK = 1;
export type Color = 0 | 1;
export type Square = number;
export type Piece = number;
export type Move = number;

export const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;

export const F_CAPTURE = 1, F_EP = 2, F_CASTLE = 4, F_DOUBLE = 8;

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const from = (m: Move): Square => m & 127;
export const to = (m: Move): Square => (m >> 7) & 127;
export const promo = (m: Move): number => (m >> 14) & 7;
export const flags = (m: Move): number => m >> 17;
export const isCapture = (m: Move): boolean => ((m >> 17) & (F_CAPTURE | F_EP)) !== 0;
export const isCastle = (m: Move): boolean => ((m >> 17) & F_CASTLE) !== 0;
const mk = (f: number, t: number, p: number, fl: number): Move => f | (t << 7) | (p << 14) | (fl << 17);

export const fileOf = (s: Square): number => s & 7;
export const rankOf = (s: Square): number => s >> 4;
export const sq = (file: number, rank: number): Square => rank * 16 + file;
export const typeOf = (p: Piece): number => p & 7;
export const colorOf = (p: Piece): Color => (p >> 3) as Color;
export const sqName = (s: Square): string => 'abcdefgh'[s & 7] + ((s >> 4) + 1);
export const parseSq = (n: string): Square => sq(n.charCodeAt(0) - 97, n.charCodeAt(1) - 49);
export const distance = (a: Square, b: Square): number =>
  Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 4) - (b >> 4)));
export const isLight = (s: Square): boolean => (((s & 7) + (s >> 4)) & 1) === 1;
export const ALL_SQUARES: Square[] = Array.from({ length: 64 }, (_, i) => sq(i & 7, i >> 3));

const LETTERS = '.PNBRQK..pnbrqk.';
export const pieceLetter = (p: Piece): string => LETTERS[p];
export const letterPiece = (c: string): Piece => LETTERS.indexOf(c);

export const KNIGHT = [31, 33, 14, 18, -31, -33, -14, -18];
export const DIAG = [15, 17, -15, -17];
export const ORTH = [16, 1, -16, -1];
export const KING = [16, 1, -16, -1, 15, 17, -15, -17];

// ---------- Tablas PeSTO (valores de dominio público de R. Friederich) ----------
export const MG_VAL = [0, 82, 337, 365, 477, 1025, 0];
export const EG_VAL = [0, 94, 281, 297, 512, 936, 0];
const PHASE = [0, 0, 1, 1, 2, 4, 0];
const T = (s: string) => s.trim().split(/\s+/).map(Number);
const MG: number[][] = [[],
  T(`0 0 0 0 0 0 0 0 98 134 61 95 68 126 34 -11 -6 7 26 31 65 56 25 -20 -14 13 6 21 23 12 17 -23 -27 -2 -5 12 17 6 10 -25 -26 -4 -4 -10 3 3 33 -12 -35 -1 -20 -23 -15 24 38 -22 0 0 0 0 0 0 0 0`),
  T(`-167 -89 -34 -49 61 -97 -15 -107 -73 -41 72 36 23 62 7 -17 -47 60 37 65 84 129 73 44 -9 17 19 53 37 69 18 22 -13 4 16 13 28 19 21 -8 -23 -9 12 10 19 17 25 -16 -29 -53 -12 -3 -1 18 -14 -19 -105 -21 -58 -33 -17 -28 -19 -23`),
  T(`-29 4 -82 -37 -25 -42 7 -8 -26 16 -18 -13 30 59 18 -47 -16 37 43 40 35 50 37 -2 -4 5 19 50 37 37 7 -2 -6 13 13 26 34 12 10 4 0 15 15 15 14 27 18 10 4 15 16 0 7 21 33 1 -33 -3 -14 -21 -13 -12 -39 -21`),
  T(`32 42 32 51 63 9 31 43 27 32 58 62 80 67 26 44 -5 19 26 36 17 45 61 16 -24 -11 7 26 24 35 -8 -20 -36 -26 -12 -1 9 -7 6 -23 -45 -25 -16 -17 3 0 -5 -33 -44 -16 -20 -9 -1 11 -6 -71 -19 -13 1 17 16 7 -37 -26`),
  T(`-28 0 29 12 59 44 43 45 -24 -39 -5 1 -16 57 28 54 -13 -17 7 8 29 56 47 57 -27 -27 -16 -16 -1 17 -2 1 -9 -26 -9 -10 -2 -4 3 -3 -14 2 -11 -2 -5 2 14 5 -35 -8 11 2 8 15 -3 1 -1 -18 -9 10 -15 -25 -31 -50`),
  T(`-65 23 16 -15 -56 -34 2 13 29 -1 -20 -7 -8 -4 -38 -29 -9 24 2 -16 -20 6 22 -22 -17 -20 -12 -27 -30 -25 -14 -36 -49 -1 -27 -39 -46 -44 -33 -51 -14 -14 -22 -46 -44 -30 -15 -27 1 7 -8 -64 -43 -16 9 8 -15 36 12 -54 8 -28 24 14`)];
const EG: number[][] = [[],
  T(`0 0 0 0 0 0 0 0 178 173 158 134 147 132 165 187 94 100 85 67 56 53 82 84 32 24 13 5 -2 4 17 17 13 9 -3 -7 -7 -8 3 -1 4 7 -6 1 0 -5 -1 -8 13 8 8 10 13 0 2 -7 0 0 0 0 0 0 0 0`),
  T(`-58 -38 -13 -28 -31 -27 -63 -99 -25 -8 -25 -2 -9 -25 -24 -52 -24 -20 10 9 -1 -9 -19 -41 -17 3 22 22 22 11 8 -18 -18 -6 16 25 16 17 4 -18 -23 -3 -1 15 10 -3 -20 -22 -42 -20 -10 -5 -2 -20 -23 -44 -29 -51 -23 -15 -22 -18 -50 -64`),
  T(`-14 -21 -11 -8 -7 -9 -17 -24 -8 -4 7 -12 -3 -13 -4 -14 2 -8 0 -1 -2 6 0 4 -3 9 12 9 14 10 3 2 -6 3 13 19 7 10 -3 -9 -12 -3 8 10 13 3 -7 -15 -14 -18 -7 -1 4 -9 -15 -27 -23 -9 -23 -5 -9 -16 -5 -17`),
  T(`13 10 18 15 12 12 8 5 11 13 13 11 -3 3 8 3 7 7 7 5 4 -3 -5 -3 4 3 13 1 2 1 -1 2 3 5 8 4 -5 -6 -8 -11 -4 0 -5 -1 -7 -12 -8 -16 -6 -6 0 2 -9 -9 -11 -3 -9 2 3 -1 -5 -13 4 -20`),
  T(`-9 22 22 27 27 19 10 20 -17 20 32 41 58 25 30 0 -20 6 9 49 47 35 19 9 3 22 24 45 57 40 57 36 -18 28 19 47 31 34 39 23 -16 -27 15 6 9 17 10 5 -22 -23 -30 -16 -16 -23 -36 -32 -33 -28 -22 -43 -5 -32 -20 -41`),
  T(`-74 -35 -18 -18 -11 15 4 -17 -12 17 14 17 17 38 23 11 10 17 23 15 20 45 44 13 -8 22 24 27 26 33 26 3 -18 -4 21 24 27 23 9 -11 -19 -3 11 21 23 16 7 -9 -27 -11 4 13 14 4 -5 -17 -53 -34 -21 -11 -28 -14 -24 -43`)];

/** Valor de pieza+casilla ya resuelto por color: [pieza<<7 | casilla]. */
export const PST_MG = new Int16Array(16 * 128);
export const PST_EG = new Int16Array(16 * 128);
for (let t = 1; t <= 6; t++) for (const s of ALL_SQUARES) {
  const w = (7 - rankOf(s)) * 8 + fileOf(s), b = rankOf(s) * 8 + fileOf(s);
  PST_MG[(t << 7) | s] = MG_VAL[t] + MG[t][w];
  PST_EG[(t << 7) | s] = EG_VAL[t] + EG[t][w];
  PST_MG[((t | 8) << 7) | s] = -(MG_VAL[t] + MG[t][b]);
  PST_EG[((t | 8) << 7) | s] = -(EG_VAL[t] + EG[t][b]);
}

// ---------- Zobrist ----------
let seed = 0x9e3779b9;
const rnd32 = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return (t ^ (t >>> 14)) | 0;
};
const Z1 = new Int32Array(16 * 128).map(rnd32), Z2 = new Int32Array(16 * 128).map(rnd32);
const ZC1 = new Int32Array(16).map(rnd32), ZC2 = new Int32Array(16).map(rnd32);
const ZE1 = new Int32Array(128).map(rnd32), ZE2 = new Int32Array(128).map(rnd32);
const ZT1 = rnd32(), ZT2 = rnd32();

// Derechos de enroque que sobreviven al tocar cada casilla (1 K, 2 Q, 4 k, 8 q).
const CASTLE_MASK = new Uint8Array(128).fill(15);
CASTLE_MASK[0x04] = 12; CASTLE_MASK[0x07] = 14; CASTLE_MASK[0x00] = 13;
CASTLE_MASK[0x74] = 3; CASTLE_MASK[0x77] = 11; CASTLE_MASK[0x70] = 7;

const MAXPLY = 1200;

export type Outcome =
  | { kind: 'mate'; winner: Color }
  | { kind: 'draw'; why: 'ahogado' | 'material' | 'repeticion' | 'cincuenta' };

export class Position {
  board = new Uint8Array(128);
  turn: Color = WHITE;
  castling = 0;
  ep = -1;
  half = 0;
  full = 1;
  h1 = 0;
  h2 = 0;
  mg = 0;
  eg = 0;
  phase = 0;
  kings = new Int32Array([-1, -1]);
  /** Listas de casillas ocupadas: [0..31] blancas, [32..63] negras. */
  list = new Uint8Array(64);
  count = new Int32Array(2);
  private idx = new Uint8Array(128);
  ply = 0;
  private uMove = new Int32Array(MAXPLY);
  private uCap = new Uint8Array(MAXPLY);
  private uCastle = new Uint8Array(MAXPLY);
  private uEp = new Int16Array(MAXPLY);
  private uHalf = new Int16Array(MAXPLY);
  private uH1 = new Int32Array(MAXPLY);
  private uH2 = new Int32Array(MAXPLY);

  constructor(fen: string = START_FEN) { this.load(fen); }

  clone(): Position {
    const p = new Position('8/8/8/8/8/8/8/8 w - - 0 1');
    p.board.set(this.board); p.list.set(this.list); p.count.set(this.count);
    p.idx.set(this.idx); p.kings.set(this.kings);
    p.turn = this.turn; p.castling = this.castling; p.ep = this.ep; p.half = this.half; p.full = this.full;
    p.h1 = this.h1; p.h2 = this.h2; p.mg = this.mg; p.eg = this.eg; p.phase = this.phase; p.ply = this.ply;
    p.uMove.set(this.uMove); p.uCap.set(this.uCap); p.uCastle.set(this.uCastle);
    p.uEp.set(this.uEp); p.uHalf.set(this.uHalf); p.uH1.set(this.uH1); p.uH2.set(this.uH2);
    return p;
  }

  clear(): void {
    this.board.fill(0); this.count.fill(0); this.kings.fill(-1);
    this.turn = WHITE; this.castling = 0; this.ep = -1; this.half = 0; this.full = 1;
    this.h1 = 0; this.h2 = 0; this.mg = 0; this.eg = 0; this.phase = 0; this.ply = 0;
  }

  put(p: Piece, s: Square): void {
    this.board[s] = p;
    const c = p >> 3;
    const i = c * 32 + this.count[c]++;
    this.list[i] = s; this.idx[s] = i;
    const k = (p << 7) | s;
    this.mg += PST_MG[k]; this.eg += PST_EG[k]; this.phase += PHASE[p & 7];
    this.h1 ^= Z1[k]; this.h2 ^= Z2[k];
    if ((p & 7) === K) this.kings[c] = s;
  }

  remove(s: Square): void {
    const p = this.board[s], c = p >> 3;
    this.board[s] = 0;
    const i = this.idx[s], last = this.list[c * 32 + --this.count[c]];
    this.list[i] = last; this.idx[last] = i;
    const k = (p << 7) | s;
    this.mg -= PST_MG[k]; this.eg -= PST_EG[k]; this.phase -= PHASE[p & 7];
    this.h1 ^= Z1[k]; this.h2 ^= Z2[k];
  }

  private shift(a: Square, b: Square): void {
    const p = this.board[a];
    this.board[a] = 0; this.board[b] = p;
    const i = this.idx[a];
    this.list[i] = b; this.idx[b] = i;
    const ka = (p << 7) | a, kb = (p << 7) | b;
    this.mg += PST_MG[kb] - PST_MG[ka]; this.eg += PST_EG[kb] - PST_EG[ka];
    this.h1 ^= Z1[ka] ^ Z1[kb]; this.h2 ^= Z2[ka] ^ Z2[kb];
    if ((p & 7) === K) this.kings[p >> 3] = b;
  }

  load(fen: string): void {
    this.clear();
    const [b, t, c, e, h, f] = fen.trim().split(/\s+/);
    b.split('/').forEach((row, i) => {
      let file = 0;
      for (const ch of row) {
        if (ch >= '1' && ch <= '8') file += +ch;
        else { const pc = letterPiece(ch); if (pc > 0 && file < 8) this.put(pc, sq(file, 7 - i)); file++; }
      }
    });
    this.turn = t === 'b' ? BLACK : WHITE;
    if (c && c !== '-') for (const ch of c) this.castling |= ch === 'K' ? 1 : ch === 'Q' ? 2 : ch === 'k' ? 4 : 8;
    // Solo se conservan derechos que la posición permite de verdad.
    const bd = this.board;
    if (bd[0x04] !== K) this.castling &= 12;
    if (bd[0x74] !== (K | 8)) this.castling &= 3;
    if (bd[0x07] !== R) this.castling &= 14;
    if (bd[0x00] !== R) this.castling &= 13;
    if (bd[0x77] !== (R | 8)) this.castling &= 11;
    if (bd[0x70] !== (R | 8)) this.castling &= 7;
    this.ep = e && e !== '-' ? parseSq(e) : -1;
    if (this.ep >= 0 && !this.epUsable(this.ep)) this.ep = -1;
    this.half = +(h || 0); this.full = +(f || 1);
    this.h1 ^= ZC1[this.castling]; this.h2 ^= ZC2[this.castling];
    if (this.ep >= 0) { this.h1 ^= ZE1[this.ep]; this.h2 ^= ZE2[this.ep]; }
    if (this.turn) { this.h1 ^= ZT1; this.h2 ^= ZT2; }
  }

  /** ¿Hay algún peón del bando que mueve capaz de tomar al paso en esa casilla? */
  private epUsable(s: Square): boolean {
    const d = this.turn === WHITE ? -16 : 16, pw = this.turn === WHITE ? P : P | 8;
    const a = s + d - 1, b = s + d + 1;
    return (!(a & 0x88) && this.board[a] === pw) || (!(b & 0x88) && this.board[b] === pw);
  }

  fen(): string {
    let out = '';
    for (let r = 7; r >= 0; r--) {
      let gap = 0;
      for (let f = 0; f < 8; f++) {
        const p = this.board[sq(f, r)];
        if (!p) gap++;
        else { if (gap) out += gap; gap = 0; out += LETTERS[p]; }
      }
      if (gap) out += gap;
      if (r) out += '/';
    }
    const c = this.castling;
    const cs = (c & 1 ? 'K' : '') + (c & 2 ? 'Q' : '') + (c & 4 ? 'k' : '') + (c & 8 ? 'q' : '');
    return `${out} ${this.turn ? 'b' : 'w'} ${cs || '-'} ${this.ep >= 0 ? sqName(this.ep) : '-'} ${this.half} ${this.full}`;
  }

  /** Clave de posición sin contadores (para repasar o comparar posiciones). */
  key(): string { return this.fen().split(' ').slice(0, 4).join(' '); }

  attacked(s: Square, by: Color): boolean {
    const bd = this.board, c8 = by << 3;
    const pd = by === WHITE ? -16 : 16;
    let t = s + pd - 1;
    if (!(t & 0x88) && bd[t] === (P | c8)) return true;
    t = s + pd + 1;
    if (!(t & 0x88) && bd[t] === (P | c8)) return true;
    for (let i = 0; i < 8; i++) {
      t = s + KNIGHT[i];
      if (!(t & 0x88) && bd[t] === (N | c8)) return true;
      t = s + KING[i];
      if (!(t & 0x88) && bd[t] === (K | c8)) return true;
    }
    for (let i = 0; i < 4; i++) {
      let d = ORTH[i];
      for (t = s + d; !(t & 0x88); t += d) {
        const p = bd[t];
        if (p) { if (p === (R | c8) || p === (Q | c8)) return true; break; }
      }
      d = DIAG[i];
      for (t = s + d; !(t & 0x88); t += d) {
        const p = bd[t];
        if (p) { if (p === (B | c8) || p === (Q | c8)) return true; break; }
      }
    }
    return false;
  }

  /** Casillas desde las que `by` ataca `s`. */
  attackers(s: Square, by: Color): Square[] {
    const out: Square[] = [], bd = this.board, base = by * 32;
    for (let i = 0; i < this.count[by]; i++) {
      const f = this.list[base + i];
      if (this.canAttack(f, s, bd[f])) out.push(f);
    }
    return out;
  }

  /** ¿La pieza p situada en f controla la casilla s? (sin mirar clavadas) */
  canAttack(f: Square, s: Square, p: Piece = this.board[f]): boolean {
    if (f === s) return false;
    const t = p & 7, dx = (s & 7) - (f & 7), dy = (s >> 4) - (f >> 4), ax = Math.abs(dx), ay = Math.abs(dy);
    if (t === P) return ax === 1 && dy === (p & 8 ? -1 : 1);
    if (t === N) return (ax === 1 && ay === 2) || (ax === 2 && ay === 1);
    if (t === K) return ax <= 1 && ay <= 1;
    const diag = ax === ay, orth = ax === 0 || ay === 0;
    if (!((diag && t !== R) || (orth && t !== B))) return false;
    const step = Math.sign(dy) * 16 + Math.sign(dx);
    for (let x = f + step; x !== s; x += step) if (this.board[x]) return false;
    return true;
  }

  inCheck(c: Color = this.turn): boolean {
    return this.kings[c] >= 0 && this.attacked(this.kings[c], (c ^ 1) as Color);
  }

  /** Jugadas pseudolegales en `out`; devuelve cuántas. */
  gen(out: Int32Array | number[], capsOnly = false): number {
    const bd = this.board, us = this.turn, c8 = us << 3, base = us * 32;
    let n = 0;
    for (let i = this.count[us] - 1; i >= 0; i--) {
      const f = this.list[base + i], t = bd[f] & 7;
      if (t === P) {
        const d = us === WHITE ? 16 : -16, last = us === WHITE ? 7 : 0, home = us === WHITE ? 1 : 6;
        for (let k = -1; k <= 1; k += 2) {
          const x = f + d + k;
          if (x & 0x88) continue;
          const p = bd[x];
          if (p && (p >> 3) !== us) {
            if (x >> 4 === last) for (let q = Q; q >= N; q--) out[n++] = mk(f, x, q, F_CAPTURE);
            else out[n++] = mk(f, x, 0, F_CAPTURE);
          } else if (x === this.ep) out[n++] = mk(f, x, 0, F_EP);
        }
        const x = f + d;
        if (!bd[x]) {
          if (x >> 4 === last) { for (let q = Q; q >= N; q--) out[n++] = mk(f, x, q, 0); }
          else if (!capsOnly) {
            out[n++] = mk(f, x, 0, 0);
            if (f >> 4 === home && !bd[x + d]) out[n++] = mk(f, x + d, 0, F_DOUBLE);
          }
        }
      } else if (t === N || t === K) {
        const ds = t === N ? KNIGHT : KING;
        for (let k = 0; k < 8; k++) {
          const x = f + ds[k];
          if (x & 0x88) continue;
          const p = bd[x];
          if (!p) { if (!capsOnly) out[n++] = mk(f, x, 0, 0); }
          else if ((p >> 3) !== us) out[n++] = mk(f, x, 0, F_CAPTURE);
        }
        if (t === K && !capsOnly) {
          const r = us === WHITE ? 0 : 0x70, ks = us === WHITE ? 1 : 4, qs = us === WHITE ? 2 : 8;
          const them = (us ^ 1) as Color;
          if (f === r + 4 && this.castling & (ks | qs) && !this.attacked(f, them)) {
            if (this.castling & ks && !bd[r + 5] && !bd[r + 6] && bd[r + 7] === (R | c8) &&
              !this.attacked(r + 5, them)) out[n++] = mk(f, r + 6, 0, F_CASTLE);
            if (this.castling & qs && !bd[r + 3] && !bd[r + 2] && !bd[r + 1] && bd[r] === (R | c8) &&
              !this.attacked(r + 3, them)) out[n++] = mk(f, r + 2, 0, F_CASTLE);
          }
        }
      } else {
        const ds = t === B ? DIAG : t === R ? ORTH : KING, len = t === Q ? 8 : 4;
        for (let k = 0; k < len; k++) {
          const d = ds[k];
          for (let x = f + d; !(x & 0x88); x += d) {
            const p = bd[x];
            if (!p) { if (!capsOnly) out[n++] = mk(f, x, 0, 0); continue; }
            if ((p >> 3) !== us) out[n++] = mk(f, x, 0, F_CAPTURE);
            break;
          }
        }
      }
    }
    return n;
  }

  /** Hace la jugada. Devuelve false (y la deshace) si deja al propio rey en jaque. */
  make(m: Move): boolean {
    const f = m & 127, t = (m >> 7) & 127, pr = (m >> 14) & 7, fl = m >> 17;
    const us = this.turn, pc = this.board[f], n = this.ply++;
    this.uMove[n] = m; this.uCastle[n] = this.castling; this.uEp[n] = this.ep; this.uHalf[n] = this.half;
    this.uH1[n] = this.h1; this.uH2[n] = this.h2;
    let cap = 0;
    if (fl & F_CAPTURE) { cap = this.board[t]; this.remove(t); }
    else if (fl & F_EP) { const cs = us === WHITE ? t - 16 : t + 16; cap = this.board[cs]; this.remove(cs); }
    this.uCap[n] = cap;
    if (pr) { this.remove(f); this.put(pr | (us << 3), t); } else this.shift(f, t);
    if (fl & F_CASTLE) {
      if ((t & 7) === 6) this.shift(t + 1, t - 1); else this.shift(t - 2, t + 1);
    }
    this.h1 ^= ZC1[this.castling]; this.h2 ^= ZC2[this.castling];
    this.castling &= CASTLE_MASK[f] & CASTLE_MASK[t];
    this.h1 ^= ZC1[this.castling]; this.h2 ^= ZC2[this.castling];
    if (this.ep >= 0) { this.h1 ^= ZE1[this.ep]; this.h2 ^= ZE2[this.ep]; }
    this.ep = -1;
    this.half = cap || (pc & 7) === P ? 0 : this.half + 1;
    if (us === BLACK) this.full++;
    this.turn = (us ^ 1) as Color;
    this.h1 ^= ZT1; this.h2 ^= ZT2;
    if (fl & F_DOUBLE) {
      const e = (f + t) >> 1;
      if (this.epUsable(e)) { this.ep = e; this.h1 ^= ZE1[e]; this.h2 ^= ZE2[e]; }
    }
    if (this.kings[us] >= 0 && this.attacked(this.kings[us], this.turn)) { this.unmake(); return false; }
    return true;
  }

  unmake(): void {
    const n = --this.ply, m = this.uMove[n];
    const f = m & 127, t = (m >> 7) & 127, pr = (m >> 14) & 7, fl = m >> 17;
    this.turn = (this.turn ^ 1) as Color;
    const us = this.turn;
    if (us === BLACK) this.full--;
    if (fl & F_CASTLE) { if ((t & 7) === 6) this.shift(t - 1, t + 1); else this.shift(t + 1, t - 2); }
    if (pr) { this.remove(t); this.put(P | (us << 3), f); } else this.shift(t, f);
    const cap = this.uCap[n];
    if (cap) this.put(cap, fl & F_EP ? (us === WHITE ? t - 16 : t + 16) : t);
    this.castling = this.uCastle[n]; this.ep = this.uEp[n]; this.half = this.uHalf[n];
    this.h1 = this.uH1[n]; this.h2 = this.uH2[n];
  }

  makeNull(): void {
    const n = this.ply++;
    this.uMove[n] = 0; this.uCap[n] = 0; this.uCastle[n] = this.castling; this.uEp[n] = this.ep; this.uHalf[n] = this.half;
    this.uH1[n] = this.h1; this.uH2[n] = this.h2;
    if (this.ep >= 0) { this.h1 ^= ZE1[this.ep]; this.h2 ^= ZE2[this.ep]; }
    this.ep = -1; this.half++;
    this.turn = (this.turn ^ 1) as Color;
    this.h1 ^= ZT1; this.h2 ^= ZT2;
  }

  unmakeNull(): void {
    const n = --this.ply;
    this.turn = (this.turn ^ 1) as Color;
    this.ep = this.uEp[n]; this.half = this.uHalf[n]; this.h1 = this.uH1[n]; this.h2 = this.uH2[n];
  }

  moves(): Move[] {
    const buf: number[] = [], n = this.gen(buf), out: Move[] = [];
    for (let i = 0; i < n; i++) if (this.make(buf[i])) { this.unmake(); out.push(buf[i]); }
    return out;
  }

  hasMoves(): boolean {
    const buf: number[] = [], n = this.gen(buf);
    for (let i = 0; i < n; i++) if (this.make(buf[i])) { this.unmake(); return true; }
    return false;
  }

  /** Veces que ha aparecido la posición actual (incluida esta). */
  repetitions(): number {
    let c = 1;
    for (let i = this.ply - 2; i >= 0 && i >= this.ply - this.half; i -= 2)
      if (this.uH1[i] === this.h1 && this.uH2[i] === this.h2) c++;
    return c;
  }

  lastMove(): Move { return this.ply ? this.uMove[this.ply - 1] : 0; }
  lastCaptured(): Piece { return this.ply ? this.uCap[this.ply - 1] : 0; }

  /** ¿Puede `c` dar mate con el material que tiene (con ayuda del rival)? */
  canMate(c: Color): boolean {
    let minor = 0;
    for (let i = 0; i < this.count[c]; i++) {
      const t = this.board[this.list[c * 32 + i]] & 7;
      if (t === P || t === R || t === Q) return true;
      if (t !== K) minor++;
    }
    if (minor === 0) return false;
    if (minor > 1) return true;
    return this.count[c ^ 1] > 1; // una pieza menor sola solo da mate con ayuda de material rival
  }

  insufficient(): boolean {
    const minors: Square[] = [];
    for (let c = 0; c < 2; c++) for (let i = 0; i < this.count[c]; i++) {
      const s = this.list[c * 32 + i], t = this.board[s] & 7;
      if (t === P || t === R || t === Q) return false;
      if (t !== K) minors.push(s);
    }
    if (minors.length <= 1) return true;
    return minors.every(s => (this.board[s] & 7) === B && isLight(s) === isLight(minors[0]));
  }

  outcome(): Outcome | null {
    if (!this.hasMoves()) return this.inCheck() ? { kind: 'mate', winner: (this.turn ^ 1) as Color } : { kind: 'draw', why: 'ahogado' };
    if (this.insufficient()) return { kind: 'draw', why: 'material' };
    if (this.repetitions() >= 3) return { kind: 'draw', why: 'repeticion' };
    if (this.half >= 100) return { kind: 'draw', why: 'cincuenta' };
    return null;
  }
}

// ---------- Notación ----------
export function moveToUci(m: Move): string {
  return sqName(from(m)) + sqName(to(m)) + (promo(m) ? '.pnbrqk'[promo(m)] : '');
}

export function uciToMove(pos: Position, uci: string): Move {
  for (const m of pos.moves()) if (moveToUci(m) === uci) return m;
  return 0;
}

/** Notación algebraica con letras españolas (C, A, T, D, R) o inglesas. */
export function toSan(pos: Position, m: Move, lang: 'es' | 'en' = 'es'): string {
  const L = lang === 'es' ? '.PCATDR' : '.PNBRQK';
  let s = '';
  if (isCastle(m)) s = fileOf(to(m)) === 6 ? 'O-O' : 'O-O-O';
  else {
    const f = from(m), t = to(m), pt = pos.board[f] & 7;
    if (pt === P) s = isCapture(m) ? sqName(f)[0] + 'x' : '';
    else {
      s = L[pt];
      const same = pos.moves().filter(x => x !== m && to(x) === t && (pos.board[from(x)] & 7) === pt && from(x) !== f);
      if (same.length) {
        if (!same.some(x => fileOf(from(x)) === fileOf(f))) s += sqName(f)[0];
        else if (!same.some(x => rankOf(from(x)) === rankOf(f))) s += sqName(f)[1];
        else s += sqName(f);
      }
      if (isCapture(m)) s += 'x';
    }
    s += sqName(t);
    if (promo(m)) s += '=' + L[promo(m)];
  }
  if (pos.make(m)) {
    if (pos.inCheck()) s += pos.hasMoves() ? '+' : '#';
    pos.unmake();
  }
  return s;
}

export function parseSan(pos: Position, san: string, lang: 'es' | 'en' = 'en'): Move {
  const clean = (x: string) => x.replace(/[+#!?=]/g, '').replace(/0/g, 'O').trim();
  const c = clean(san);
  for (const m of pos.moves()) if (clean(toSan(pos, m, lang)) === c) return m;
  // Acepta notación con más datos de los necesarios (p. ej. Nge2 cuando basta Ne2).
  const r = /^([NBRQKCATD]?)([a-h]?)([1-8]?)x?([a-h][1-8])([NBRQCATD]?)$/.exec(c);
  if (!r) return 0;
  const en: Record<string, number> = lang === 'en' ? { '': P, N, B, R, Q, K } : { '': P, C: N, A: B, T: R, D: Q, R: K };
  const cands = pos.moves().filter(m => to(m) === parseSq(r[4]) && (pos.board[from(m)] & 7) === en[r[1]] &&
    (!r[2] || sqName(from(m))[0] === r[2]) && (!r[3] || sqName(from(m))[1] === r[3]) && (!promo(m) || promo(m) === (en[r[5]] || Q)));
  return cands.length === 1 ? cands[0] : 0;
}

export function perft(pos: Position, d: number): number {
  if (d === 0) return 1;
  const buf: number[] = [], n = pos.gen(buf);
  let c = 0;
  for (let i = 0; i < n; i++) if (pos.make(buf[i])) { c += d === 1 ? 1 : perft(pos, d - 1); pos.unmake(); }
  return c;
}
