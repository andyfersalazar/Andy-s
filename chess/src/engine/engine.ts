/**
 * Gambito engine — a compact 0x88 chess engine.
 *
 *  - Pseudo-legal move generation + legality filter on make()
 *  - Incremental Zobrist hashing (two 32-bit halves)
 *  - Negamax alpha-beta, iterative deepening, aspiration-free PVS-lite
 *  - Transposition table, killer + history heuristics, MVV-LVA
 *  - Null-move pruning, check extension, quiescence search
 *  - Tapered evaluation (PST + pawn structure + bishop pair + mop-up)
 *  - "Human" strength levels: root multi-PV with gaussian noise & blunders
 *
 * No dependencies; runs in a Web Worker or in Node (tests).
 */

export const WHITE = 8
export const BLACK = 16
export const PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6

const F_CAPTURE = 1, F_EP = 2, F_CASTLE = 4, F_DOUBLE = 8

const KNIGHT_D = [33, 31, 18, 14, -33, -31, -18, -14]
const KING_D = [1, -1, 16, -16, 15, 17, -15, -17]
const BISHOP_D = [15, 17, -15, -17]
const ROOK_D = [1, -1, 16, -16]

export const MATE = 100000
const INF = 1000000

const VAL = [0, 100, 320, 330, 500, 900, 0]
const PHASE_W = [0, 0, 1, 1, 2, 4, 0]

// ---- Piece-square tables (printed from rank 8 down, white's perspective) ----
// prettier-ignore
const PST_P = [0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0]
// prettier-ignore
const PST_P_END = [0,0,0,0,0,0,0,0,90,90,90,90,90,90,90,90,55,55,55,55,55,55,55,55,30,30,30,30,30,30,30,30,15,15,15,15,15,15,15,15,5,5,5,5,5,5,5,5,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
// prettier-ignore
const PST_N = [-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50]
// prettier-ignore
const PST_B = [-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20]
// prettier-ignore
const PST_R = [0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0]
// prettier-ignore
const PST_Q = [-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20]
// prettier-ignore
const PST_K = [-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20]
// prettier-ignore
const PST_K_END = [-50,-40,-30,-20,-20,-30,-40,-50,-30,-20,-10,0,0,-10,-20,-30,-30,-10,20,30,30,20,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,20,30,30,20,-10,-30,-30,-30,0,0,0,0,-30,-30,-50,-30,-30,-30,-30,-30,-30,-50]

const PST_MID = [[], PST_P, PST_N, PST_B, PST_R, PST_Q, PST_K]
const PST_END = [[], PST_P_END, PST_N, PST_B, PST_R, PST_Q, PST_K_END]

// ---- Zobrist ----
function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return (t ^ (t >>> 14)) >>> 0
  }
}
const rnd = mulberry32(0xc0ffee)
const Z_PIECE_LO = new Uint32Array(12 * 128), Z_PIECE_HI = new Uint32Array(12 * 128)
for (let i = 0; i < 12 * 128; i++) { Z_PIECE_LO[i] = rnd(); Z_PIECE_HI[i] = rnd() }
const Z_CASTLE_LO = new Uint32Array(16), Z_CASTLE_HI = new Uint32Array(16)
for (let i = 0; i < 16; i++) { Z_CASTLE_LO[i] = rnd(); Z_CASTLE_HI[i] = rnd() }
const Z_EP_LO = new Uint32Array(8), Z_EP_HI = new Uint32Array(8)
for (let i = 0; i < 8; i++) { Z_EP_LO[i] = rnd(); Z_EP_HI[i] = rnd() }
const Z_SIDE_LO = rnd(), Z_SIDE_HI = rnd()

const zIdx = (p: number, sq: number) => (((p & BLACK) ? 6 : 0) + (p & 7) - 1) * 128 + sq

const CASTLE_MASK = new Uint8Array(128).fill(15)
CASTLE_MASK[0] = 15 & ~2; CASTLE_MASK[4] = 15 & ~3; CASTLE_MASK[7] = 15 & ~1
CASTLE_MASK[112] = 15 & ~8; CASTLE_MASK[116] = 15 & ~12; CASTLE_MASK[119] = 15 & ~4

export const sqName = (sq: number) => 'abcdefgh'[sq & 7] + ((sq >> 4) + 1)
export const sqFrom = (n: string) => (n.charCodeAt(0) - 97) + (n.charCodeAt(1) - 49) * 16

export const mFrom = (m: number) => m & 127
export const mTo = (m: number) => (m >> 7) & 127
export const mPromo = (m: number) => (m >> 14) & 7
export const mFlags = (m: number) => (m >> 17) & 15
const mk = (from: number, to: number, promo: number, flags: number) => from | (to << 7) | (promo << 14) | (flags << 17)

export function moveToUci(m: number) {
  const p = mPromo(m)
  return sqName(mFrom(m)) + sqName(mTo(m)) + (p ? ' pnbrqk'[p] : '')
}

interface Undo { m: number; cap: number; castle: number; ep: number; half: number; lo: number; hi: number }

export class Position {
  b = new Int8Array(128)
  side = WHITE
  castle = 0
  ep = -1
  half = 0
  full = 1
  kings = [4, 116]
  lo = 0
  hi = 0
  stack: Undo[] = []
  /** hashes of positions reached (for repetition detection) */
  hist: number[] = []

  constructor(fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1') { this.load(fen) }

  load(fen: string) {
    this.b.fill(0); this.stack = []; this.hist = []
    const [pl, side, cas, ep, half, full] = fen.trim().split(/\s+/)
    let r = 7, f = 0
    for (const c of pl) {
      if (c === '/') { r--; f = 0; continue }
      if (c >= '1' && c <= '8') { f += +c; continue }
      const lower = c.toLowerCase()
      const t = ' pnbrqk'.indexOf(lower)
      const col = c === lower ? BLACK : WHITE
      const sq = r * 16 + f
      this.b[sq] = col | t
      if (t === KING) this.kings[col === WHITE ? 0 : 1] = sq
      f++
    }
    this.side = side === 'b' ? BLACK : WHITE
    this.castle = 0
    if (cas && cas !== '-') {
      if (cas.includes('K')) this.castle |= 1
      if (cas.includes('Q')) this.castle |= 2
      if (cas.includes('k')) this.castle |= 4
      if (cas.includes('q')) this.castle |= 8
    }
    this.ep = ep && ep !== '-' ? sqFrom(ep) : -1
    this.half = half ? +half : 0
    this.full = full ? +full : 1
    this.rehash()
  }

  rehash() {
    let lo = 0, hi = 0
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue }
      const p = this.b[sq]
      if (p) { const i = zIdx(p, sq); lo ^= Z_PIECE_LO[i]; hi ^= Z_PIECE_HI[i] }
    }
    lo ^= Z_CASTLE_LO[this.castle]; hi ^= Z_CASTLE_HI[this.castle]
    if (this.ep >= 0) { lo ^= Z_EP_LO[this.ep & 7]; hi ^= Z_EP_HI[this.ep & 7] }
    if (this.side === BLACK) { lo ^= Z_SIDE_LO; hi ^= Z_SIDE_HI }
    this.lo = lo >>> 0; this.hi = hi >>> 0
  }

  fen() {
    let s = ''
    for (let r = 7; r >= 0; r--) {
      let e = 0
      for (let f = 0; f < 8; f++) {
        const p = this.b[r * 16 + f]
        if (!p) { e++; continue }
        if (e) { s += e; e = 0 }
        const ch = ' pnbrqk'[p & 7]
        s += p & WHITE ? ch.toUpperCase() : ch
      }
      if (e) s += e
      if (r) s += '/'
    }
    let c = ''
    if (this.castle & 1) c += 'K'
    if (this.castle & 2) c += 'Q'
    if (this.castle & 4) c += 'k'
    if (this.castle & 8) c += 'q'
    return `${s} ${this.side === WHITE ? 'w' : 'b'} ${c || '-'} ${this.ep >= 0 ? sqName(this.ep) : '-'} ${this.half} ${this.full}`
  }

  attacked(sq: number, by: number): boolean {
    const b = this.b
    if (by === WHITE) {
      let s = sq - 15; if (!(s & 0x88) && b[s] === (WHITE | PAWN)) return true
      s = sq - 17; if (!(s & 0x88) && b[s] === (WHITE | PAWN)) return true
    } else {
      let s = sq + 15; if (!(s & 0x88) && b[s] === (BLACK | PAWN)) return true
      s = sq + 17; if (!(s & 0x88) && b[s] === (BLACK | PAWN)) return true
    }
    for (let i = 0; i < 8; i++) {
      let s = sq + KNIGHT_D[i]; if (!(s & 0x88) && b[s] === (by | KNIGHT)) return true
      s = sq + KING_D[i]; if (!(s & 0x88) && b[s] === (by | KING)) return true
    }
    for (let i = 0; i < 4; i++) {
      const d = BISHOP_D[i]; let s = sq + d
      while (!(s & 0x88)) {
        const p = b[s]
        if (p) { if (p === (by | BISHOP) || p === (by | QUEEN)) return true; break }
        s += d
      }
      const d2 = ROOK_D[i]; s = sq + d2
      while (!(s & 0x88)) {
        const p = b[s]
        if (p) { if (p === (by | ROOK) || p === (by | QUEEN)) return true; break }
        s += d2
      }
    }
    return false
  }

  inCheck(side = this.side) {
    return this.attacked(this.kings[side === WHITE ? 0 : 1], side === WHITE ? BLACK : WHITE)
  }

  /** Pseudo-legal moves. */
  gen(out: number[], capsOnly = false) {
    const b = this.b, us = this.side, them = us ^ 24
    const dir = us === WHITE ? 16 : -16
    const startR = us === WHITE ? 1 : 6, promoR = us === WHITE ? 7 : 0
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue }
      const p = b[sq]
      if (!p || !(p & us)) continue
      const t = p & 7
      if (t === PAWN) {
        const to = sq + dir
        if (!(to & 0x88) && !b[to]) {
          if (to >> 4 === promoR) {
            out.push(mk(sq, to, QUEEN, 0))
            if (!capsOnly) { out.push(mk(sq, to, KNIGHT, 0)); out.push(mk(sq, to, ROOK, 0)); out.push(mk(sq, to, BISHOP, 0)) }
          } else if (!capsOnly) {
            out.push(mk(sq, to, 0, 0))
            const to2 = to + dir
            if (sq >> 4 === startR && !b[to2]) out.push(mk(sq, to2, 0, F_DOUBLE))
          }
        }
        for (const dd of [dir - 1, dir + 1]) {
          const c = sq + dd
          if (c & 0x88) continue
          if (b[c] && (b[c] & them)) {
            if (c >> 4 === promoR) {
              out.push(mk(sq, c, QUEEN, F_CAPTURE))
              if (!capsOnly) { out.push(mk(sq, c, KNIGHT, F_CAPTURE)); out.push(mk(sq, c, ROOK, F_CAPTURE)); out.push(mk(sq, c, BISHOP, F_CAPTURE)) }
            } else out.push(mk(sq, c, 0, F_CAPTURE))
          } else if (c === this.ep) out.push(mk(sq, c, 0, F_CAPTURE | F_EP))
        }
      } else if (t === KNIGHT || t === KING) {
        const D = t === KNIGHT ? KNIGHT_D : KING_D
        for (let i = 0; i < 8; i++) {
          const to = sq + D[i]
          if (to & 0x88) continue
          const q = b[to]
          if (!q) { if (!capsOnly) out.push(mk(sq, to, 0, 0)) }
          else if (q & them) out.push(mk(sq, to, 0, F_CAPTURE))
        }
      } else {
        const D = t === BISHOP ? BISHOP_D : t === ROOK ? ROOK_D : KING_D
        for (let i = 0; i < D.length; i++) {
          const d = D[i]; let to = sq + d
          while (!(to & 0x88)) {
            const q = b[to]
            if (!q) { if (!capsOnly) out.push(mk(sq, to, 0, 0)) }
            else { if (q & them) out.push(mk(sq, to, 0, F_CAPTURE)); break }
            to += d
          }
        }
      }
    }
    if (!capsOnly) {
      if (us === WHITE) {
        if ((this.castle & 1) && !b[5] && !b[6] && b[7] === (WHITE | ROOK) && !this.attacked(4, BLACK) && !this.attacked(5, BLACK) && !this.attacked(6, BLACK)) out.push(mk(4, 6, 0, F_CASTLE))
        if ((this.castle & 2) && !b[3] && !b[2] && !b[1] && b[0] === (WHITE | ROOK) && !this.attacked(4, BLACK) && !this.attacked(3, BLACK) && !this.attacked(2, BLACK)) out.push(mk(4, 2, 0, F_CASTLE))
      } else {
        if ((this.castle & 4) && !b[117] && !b[118] && b[119] === (BLACK | ROOK) && !this.attacked(116, WHITE) && !this.attacked(117, WHITE) && !this.attacked(118, WHITE)) out.push(mk(116, 118, 0, F_CASTLE))
        if ((this.castle & 8) && !b[115] && !b[114] && !b[113] && b[112] === (BLACK | ROOK) && !this.attacked(116, WHITE) && !this.attacked(115, WHITE) && !this.attacked(114, WHITE)) out.push(mk(116, 114, 0, F_CASTLE))
      }
    }
    return out
  }

  private xorPiece(p: number, sq: number) {
    const i = zIdx(p, sq)
    this.lo ^= Z_PIECE_LO[i]; this.hi ^= Z_PIECE_HI[i]
  }

  /** Makes a pseudo-legal move; returns false (and restores) if it leaves own king in check. */
  make(m: number): boolean {
    const b = this.b, from = mFrom(m), to = mTo(m), fl = mFlags(m), promo = mPromo(m)
    const p = b[from], us = this.side, them = us ^ 24
    let capSq = to
    if (fl & F_EP) capSq = us === WHITE ? to - 16 : to + 16
    const cap = b[capSq]
    this.stack.push({ m, cap, castle: this.castle, ep: this.ep, half: this.half, lo: this.lo, hi: this.hi })
    this.hist.push(this.lo ^ (this.hi * 31))

    this.xorPiece(p, from)
    if (cap) { this.xorPiece(cap, capSq); b[capSq] = 0 }
    b[from] = 0
    const np = promo ? (us | promo) : p
    b[to] = np
    this.xorPiece(np, to)

    if (fl & F_CASTLE) {
      let rf: number, rt: number
      if (to === 6) { rf = 7; rt = 5 } else if (to === 2) { rf = 0; rt = 3 } else if (to === 118) { rf = 119; rt = 117 } else { rf = 112; rt = 115 }
      const r = b[rf]; b[rf] = 0; b[rt] = r
      this.xorPiece(r, rf); this.xorPiece(r, rt)
    }
    if ((p & 7) === KING) this.kings[us === WHITE ? 0 : 1] = to

    this.lo ^= Z_CASTLE_LO[this.castle]; this.hi ^= Z_CASTLE_HI[this.castle]
    this.castle &= CASTLE_MASK[from] & CASTLE_MASK[to]
    this.lo ^= Z_CASTLE_LO[this.castle]; this.hi ^= Z_CASTLE_HI[this.castle]

    if (this.ep >= 0) { this.lo ^= Z_EP_LO[this.ep & 7]; this.hi ^= Z_EP_HI[this.ep & 7] }
    this.ep = fl & F_DOUBLE ? (from + to) >> 1 : -1
    if (this.ep >= 0) { this.lo ^= Z_EP_LO[this.ep & 7]; this.hi ^= Z_EP_HI[this.ep & 7] }

    this.half = (p & 7) === PAWN || cap ? 0 : this.half + 1
    if (us === BLACK) this.full++
    this.side = them
    this.lo ^= Z_SIDE_LO; this.hi ^= Z_SIDE_HI
    this.lo >>>= 0; this.hi >>>= 0

    if (this.attacked(this.kings[us === WHITE ? 0 : 1], them)) { this.unmake(); return false }
    return true
  }

  unmake() {
    const u = this.stack.pop()!
    this.hist.pop()
    const b = this.b, m = u.m, from = mFrom(m), to = mTo(m), fl = mFlags(m), promo = mPromo(m)
    this.side ^= 24
    const us = this.side
    const p = promo ? (us | PAWN) : b[to]
    b[from] = p
    b[to] = 0
    if (fl & F_EP) b[us === WHITE ? to - 16 : to + 16] = u.cap
    else b[to] = u.cap
    if (fl & F_CASTLE) {
      let rf: number, rt: number
      if (to === 6) { rf = 7; rt = 5 } else if (to === 2) { rf = 0; rt = 3 } else if (to === 118) { rf = 119; rt = 117 } else { rf = 112; rt = 115 }
      b[rf] = b[rt]; b[rt] = 0
    }
    if ((p & 7) === KING) this.kings[us === WHITE ? 0 : 1] = from
    if (us === BLACK) this.full--
    this.castle = u.castle; this.ep = u.ep; this.half = u.half; this.lo = u.lo; this.hi = u.hi
  }

  makeNull() {
    this.stack.push({ m: 0, cap: 0, castle: this.castle, ep: this.ep, half: this.half, lo: this.lo, hi: this.hi })
    this.hist.push(this.lo ^ (this.hi * 31))
    if (this.ep >= 0) { this.lo ^= Z_EP_LO[this.ep & 7]; this.hi ^= Z_EP_HI[this.ep & 7] }
    this.ep = -1
    this.side ^= 24
    this.lo = (this.lo ^ Z_SIDE_LO) >>> 0; this.hi = (this.hi ^ Z_SIDE_HI) >>> 0
  }
  unmakeNull() {
    const u = this.stack.pop()!
    this.hist.pop()
    this.side ^= 24
    this.ep = u.ep; this.lo = u.lo; this.hi = u.hi
  }

  legal(): number[] {
    const out: number[] = []
    for (const m of this.gen([])) if (this.make(m)) { this.unmake(); out.push(m) }
    return out
  }

  key() { return this.lo ^ (this.hi * 31) }

  isRepetition() {
    const k = this.key()
    const h = this.hist
    const lim = Math.max(0, h.length - this.half - 1)
    for (let i = h.length - 2; i >= lim; i -= 2) if (h[i] === k) return true
    return false
  }

  hasNonPawn(side: number) {
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue }
      const p = this.b[sq]
      if (p && (p & side) && (p & 7) !== PAWN && (p & 7) !== KING) return true
    }
    return false
  }

  /** Static evaluation from the side to move's perspective. */
  evaluate(): number {
    const b = this.b
    let mgW = 0, mgB = 0, egW = 0, egB = 0, phase = 0
    let bW = 0, bB = 0, matW = 0, matB = 0, pawnsW = 0, pawnsB = 0
    const fileW = new Int8Array(8), fileB = new Int8Array(8)
    const pawnSqW: number[] = [], pawnSqB: number[] = []
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue }
      const p = b[sq]
      if (!p) continue
      const t = p & 7, r = sq >> 4, f = sq & 7
      phase += PHASE_W[t]
      if (p & WHITE) {
        const i = (7 - r) * 8 + f
        mgW += VAL[t] + PST_MID[t][i]; egW += VAL[t] + PST_END[t][i]
        if (t === BISHOP) bW++
        if (t === PAWN) { fileW[f]++; pawnSqW.push(sq); pawnsW++ } else if (t !== KING) matW += VAL[t]
      } else {
        const i = r * 8 + f
        mgB += VAL[t] + PST_MID[t][i]; egB += VAL[t] + PST_END[t][i]
        if (t === BISHOP) bB++
        if (t === PAWN) { fileB[f]++; pawnSqB.push(sq); pawnsB++ } else if (t !== KING) matB += VAL[t]
      }
    }
    // pawn structure
    let psW = 0, psB = 0
    for (const sq of pawnSqW) {
      const f = sq & 7, r = sq >> 4
      if (fileW[f] > 1) psW -= 8
      if ((f === 0 || !fileW[f - 1]) && (f === 7 || !fileW[f + 1])) psW -= 12
      let passed = true
      for (let ff = Math.max(0, f - 1); ff <= Math.min(7, f + 1) && passed; ff++)
        for (let rr = r + 1; rr < 7; rr++) if (b[rr * 16 + ff] === (BLACK | PAWN)) { passed = false; break }
      if (passed) psW += [0, 5, 10, 20, 35, 60, 100, 0][r]
    }
    for (const sq of pawnSqB) {
      const f = sq & 7, r = sq >> 4
      if (fileB[f] > 1) psB -= 8
      if ((f === 0 || !fileB[f - 1]) && (f === 7 || !fileB[f + 1])) psB -= 12
      let passed = true
      for (let ff = Math.max(0, f - 1); ff <= Math.min(7, f + 1) && passed; ff++)
        for (let rr = r - 1; rr > 0; rr--) if (b[rr * 16 + ff] === (WHITE | PAWN)) { passed = false; break }
      if (passed) psB += [0, 100, 60, 35, 20, 10, 5, 0][r]
    }
    if (phase > 24) phase = 24
    let mg = mgW - mgB, eg = egW - egB
    if (bW >= 2) { mg += 30; eg += 45 }
    if (bB >= 2) { mg -= 30; eg -= 45 }
    mg += psW - psB; eg += (psW - psB) * 1.5
    let score = (mg * phase + eg * (24 - phase)) / 24

    // Mop-up: drive a lone king to the edge when clearly winning without pawns on the weak side
    const kW = this.kings[0], kB = this.kings[1]
    const dist = Math.max(Math.abs((kW & 7) - (kB & 7)), Math.abs((kW >> 4) - (kB >> 4)))
    if (pawnsB === 0 && matB === 0 && matW >= 500) {
      const cd = centerDist(kB)
      score += 10 * cd + 4 * (7 - dist) + 200
    } else if (pawnsW === 0 && matW === 0 && matB >= 500) {
      const cd = centerDist(kW)
      score -= 10 * cd + 4 * (7 - dist) + 200
    }
    // insufficient material dampening
    if (pawnsW === 0 && matW < 400 && score > 0) score /= 8
    if (pawnsB === 0 && matB < 400 && score < 0) score /= 8

    score = Math.round(score)
    return this.side === WHITE ? score : -score
  }
}

function centerDist(sq: number) {
  const f = sq & 7, r = sq >> 4
  return Math.max(3 - f, f - 4) + Math.max(3 - r, r - 4)
}

// ----------------------------------------------------------------------------
// Search
// ----------------------------------------------------------------------------

const TT_EXACT = 0, TT_LOWER = 1, TT_UPPER = 2
interface TTE { hi: number; depth: number; score: number; flag: number; move: number }

class Abort extends Error {}

export interface SearchOptions {
  depth?: number
  timeMs?: number
}
export interface SearchResult {
  move: number
  uci: string
  score: number // centipawns, side to move
  mate: number | null // mate in N moves (positive: side to move mates)
  depth: number
  nodes: number
  pv: string[]
}

export class Searcher {
  pos: Position
  tt = new Map<number, TTE>()
  killers: number[][] = []
  histT = new Int32Array(128 * 128)
  nodes = 0
  deadline = Infinity
  ply = 0

  constructor(pos: Position) { this.pos = pos }

  private scoreMove(m: number, ttMove: number, ply: number) {
    if (m === ttMove) return 1e7
    const fl = mFlags(m)
    if (fl & F_CAPTURE) {
      const victim = fl & F_EP ? PAWN : (this.pos.b[mTo(m)] & 7)
      const att = this.pos.b[mFrom(m)] & 7
      return 1e6 + VAL[victim] * 10 - VAL[att] / 10 + (mPromo(m) ? 900 : 0)
    }
    if (mPromo(m)) return 9e5 + VAL[mPromo(m)]
    const k = this.killers[ply]
    if (k && (k[0] === m || k[1] === m)) return 8e5
    return this.histT[mFrom(m) * 128 + mTo(m)]
  }

  private order(moves: number[], ttMove: number, ply: number) {
    const sc = moves.map(m => this.scoreMove(m, ttMove, ply))
    const idx = moves.map((_, i) => i).sort((a, b) => sc[b] - sc[a])
    return idx.map(i => moves[i])
  }

  private tick() {
    if ((++this.nodes & 2047) === 0 && Date.now() > this.deadline) throw new Abort()
  }

  quiesce(alpha: number, beta: number, ply: number): number {
    this.tick()
    const stand = this.pos.evaluate()
    if (stand >= beta) return stand
    if (stand > alpha) alpha = stand
    if (ply > 40) return stand
    const moves = this.order(this.pos.gen([], true), 0, ply)
    for (const m of moves) {
      // delta pruning
      const fl = mFlags(m)
      const victim = fl & F_EP ? PAWN : (this.pos.b[mTo(m)] & 7)
      if (!mPromo(m) && stand + VAL[victim] + 200 < alpha) continue
      if (!this.pos.make(m)) continue
      const s = -this.quiesce(-beta, -alpha, ply + 1)
      this.pos.unmake()
      if (s >= beta) return s
      if (s > alpha) alpha = s
    }
    return alpha
  }

  search(depth: number, alpha: number, beta: number, ply: number, allowNull = true): number {
    const pos = this.pos
    if (ply > 0) {
      if (pos.half >= 100 || pos.isRepetition()) return 0
      // mate distance pruning
      alpha = Math.max(alpha, -MATE + ply)
      beta = Math.min(beta, MATE - ply - 1)
      if (alpha >= beta) return alpha
    }
    const inCheck = pos.inCheck()
    if (inCheck) depth++
    if (depth <= 0) return this.quiesce(alpha, beta, ply)
    this.tick()

    const key = pos.lo
    const tte = this.tt.get(key)
    let ttMove = 0
    if (tte && tte.hi === pos.hi) {
      ttMove = tte.move
      if (ply > 0 && tte.depth >= depth) {
        let s = tte.score
        if (s > MATE - 1000) s -= ply; else if (s < -MATE + 1000) s += ply
        if (tte.flag === TT_EXACT) return s
        if (tte.flag === TT_LOWER && s >= beta) return s
        if (tte.flag === TT_UPPER && s <= alpha) return s
      }
    }

    // null move pruning
    if (allowNull && !inCheck && depth >= 3 && ply > 0 && beta < MATE - 1000 && pos.hasNonPawn(pos.side) && pos.evaluate() >= beta) {
      pos.makeNull()
      const s = -this.search(depth - 3, -beta, -beta + 1, ply + 1, false)
      pos.unmakeNull()
      if (s >= beta) return beta
    }

    const moves = this.order(pos.gen([]), ttMove, ply)
    let best = -INF, bestMove = 0, legal = 0
    const a0 = alpha
    for (const m of moves) {
      if (!pos.make(m)) continue
      legal++
      let s: number
      const quiet = !(mFlags(m) & F_CAPTURE) && !mPromo(m)
      if (legal === 1) s = -this.search(depth - 1, -beta, -alpha, ply + 1)
      else {
        // late move reduction for quiet late moves
        let r = 0
        if (depth >= 3 && legal > 4 && quiet && !inCheck && !pos.inCheck()) r = 1
        s = -this.search(depth - 1 - r, -alpha - 1, -alpha, ply + 1)
        if (s > alpha && s < beta) s = -this.search(depth - 1, -beta, -alpha, ply + 1)
      }
      pos.unmake()
      if (s > best) { best = s; bestMove = m }
      if (s > alpha) alpha = s
      if (alpha >= beta) {
        if (quiet) {
          const k = this.killers[ply] || (this.killers[ply] = [0, 0])
          if (k[0] !== m) { k[1] = k[0]; k[0] = m }
          this.histT[mFrom(m) * 128 + mTo(m)] += depth * depth
        }
        break
      }
    }
    if (!legal) return inCheck ? -MATE + ply : 0

    let store = best
    if (store > MATE - 1000) store += ply; else if (store < -MATE + 1000) store -= ply
    if (this.tt.size > 400000) this.tt.clear()
    this.tt.set(key, { hi: pos.hi, depth, score: store, flag: best <= a0 ? TT_UPPER : best >= beta ? TT_LOWER : TT_EXACT, move: bestMove })
    return best
  }

  pv(maxLen = 8): string[] {
    const out: string[] = []
    let n = 0
    for (; n < maxLen; n++) {
      const e = this.tt.get(this.pos.lo)
      if (!e || e.hi !== this.pos.hi || !e.move) break
      const legal = this.pos.legal()
      if (!legal.includes(e.move)) break
      out.push(moveToUci(e.move))
      this.pos.make(e.move)
    }
    for (let i = 0; i < n; i++) this.pos.unmake()
    return out
  }

  run(opts: SearchOptions): SearchResult {
    const maxDepth = opts.depth ?? 64
    const start = Date.now()
    this.deadline = opts.timeMs ? start + opts.timeMs : Infinity
    this.nodes = 0
    const legal = this.pos.legal()
    let result: SearchResult = { move: legal[0] ?? 0, uci: legal[0] ? moveToUci(legal[0]) : '', score: 0, mate: null, depth: 0, nodes: 0, pv: [] }
    if (legal.length === 0) return result
    // A single legal reply is still searched: callers need its score (forced mates!)
    for (let d = 1; d <= maxDepth; d++) {
      try {
        const s = this.search(d, -INF, INF, 0)
        const e = this.tt.get(this.pos.lo)
        const mv = e && e.hi === this.pos.hi && e.move ? e.move : result.move
        result = { move: mv, uci: moveToUci(mv), score: s, mate: mateIn(s), depth: d, nodes: this.nodes, pv: this.pv() }
        if (Math.abs(s) > MATE - 1000 && d > 2) break
        // stop early if we've used over half our time: the next iteration won't finish
        if (opts.timeMs && Date.now() - start > opts.timeMs * 0.5) break
      } catch (e) {
        if (e instanceof Abort) break
        throw e
      }
    }
    result.nodes = this.nodes
    return result
  }

  /** Score every root move (naive multi-PV) at a fixed depth. */
  scoreRoot(depth: number, timeMs: number): { move: number; score: number }[] {
    const pos = this.pos
    this.deadline = Date.now() + timeMs
    this.nodes = 0
    const out: { move: number; score: number }[] = []
    for (const m of pos.legal()) {
      pos.make(m)
      let s: number
      try { s = -this.search(depth - 1, -INF, INF, 1) } catch (e) {
        pos.unmake()
        if (e instanceof Abort) { s = NaN; out.push({ move: m, score: s }); continue }
        throw e
      }
      pos.unmake()
      out.push({ move: m, score: s })
    }
    // moves we ran out of time for get a static guess
    for (const o of out) if (Number.isNaN(o.score)) { pos.make(o.move); o.score = -pos.evaluate(); pos.unmake() }
    return out
  }
}

export function mateIn(score: number): number | null {
  if (score > MATE - 1000) return Math.ceil((MATE - score) / 2)
  if (score < -MATE + 1000) return -Math.ceil((MATE + score) / 2)
  return null
}

// ----------------------------------------------------------------------------
// Public API
// ----------------------------------------------------------------------------

export interface Skill {
  depth: number
  timeMs: number
  /** std-dev of gaussian noise added to root scores (cp) */
  noise: number
  /** chance of a "human" blunder: pick a random non-losing-mate move */
  blunder: number
  /** in the opening, pick randomly among moves within this many cp of best */
  variety: number
}

function gauss() {
  let u = 0, v = 0
  while (!u) u = Math.random()
  while (!v) v = Math.random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

function positionWithHistory(fen: string, history: string[] = []) {
  const pos = new Position(fen)
  // Populate repetition history from prior game positions
  for (const f of history) {
    const p = new Position(f)
    pos.hist.push(p.key())
  }
  return pos
}

export function analyze(fen: string, opts: SearchOptions, history?: string[]): SearchResult {
  const pos = positionWithHistory(fen, history)
  return new Searcher(pos).run(opts)
}

export function pickMove(fen: string, skill: Skill, history?: string[]): SearchResult {
  const pos = positionWithHistory(fen, history)
  const legal = pos.legal()
  if (!legal.length) return { move: 0, uci: '', score: 0, mate: null, depth: 0, nodes: 0, pv: [] }
  const s = new Searcher(pos)
  const opening = pos.full <= 6

  // Strong & precise: just search.
  if (skill.noise <= 0 && !(opening && skill.variety > 0)) return s.run({ depth: skill.depth, timeMs: skill.timeMs })

  // Human-like: score all root moves, perturb, choose.
  const d = opening && skill.noise <= 0 ? Math.min(skill.depth, 4) : skill.depth
  const scored = s.scoreRoot(d, skill.timeMs)
  const best = Math.max(...scored.map(o => o.score))
  let choice: { move: number; score: number }

  // A forced mate is always found (bots still look strong when it matters)
  if (best > MATE - 1000) {
    choice = scored.find(o => o.score === best)!
  } else if (Math.random() < skill.blunder) {
    // blunder: random move that doesn't walk into mate-in-1
    const ok = scored.filter(o => o.score > -MATE + 1000)
    const pool = ok.length ? ok : scored
    choice = pool[Math.floor(Math.random() * pool.length)]
  } else if (opening && skill.variety > 0 && skill.noise <= 0) {
    const pool = scored.filter(o => o.score >= best - skill.variety)
    choice = pool[Math.floor(Math.random() * pool.length)]
  } else {
    let bestNoisy = -INF
    choice = scored[0]
    for (const o of scored) {
      const v = o.score + gauss() * skill.noise
      if (v > bestNoisy) { bestNoisy = v; choice = o }
    }
  }
  return { move: choice.move, uci: moveToUci(choice.move), score: choice.score, mate: mateIn(choice.score), depth: d, nodes: s.nodes, pv: [moveToUci(choice.move)] }
}

export function perft(pos: Position, depth: number): number {
  if (depth === 0) return 1
  let n = 0
  for (const m of pos.gen([])) {
    if (!pos.make(m)) continue
    n += perft(pos, depth - 1)
    pos.unmake()
  }
  return n
}
