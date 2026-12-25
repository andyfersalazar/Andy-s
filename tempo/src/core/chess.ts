// Reglas del ajedrez. Tablero 0x88 con hacer/deshacer; lo comparten la interfaz y el motor ligero.
export const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6
export const WHITE = 0, BLACK = 1
export type Color = 0 | 1
export type Move = number // bits: 0-6 origen, 7-13 destino, 14-16 coronación, 17 captura, 18 al paso, 19 enroque, 20 doble
export const CAPTURE = 1 << 17, EP = 1 << 18, CASTLE = 1 << 19, DOUBLE = 1 << 20

export const from = (m: Move) => m & 127
export const to = (m: Move) => (m >> 7) & 127
export const promo = (m: Move) => (m >> 14) & 7
export const isCapture = (m: Move) => (m & CAPTURE) !== 0
export const isCastle = (m: Move) => (m & CASTLE) !== 0
export const typeOf = (p: number) => p & 7
export const colorOf = (p: number) => (p >> 3) as Color
export const fileOf = (s: number) => s & 7
export const rankOf = (s: number) => s >> 4
export const sqName = (s: number) => 'abcdefgh'[s & 7] + ((s >> 4) + 1)
export const parseSq = (n: string) => (n.charCodeAt(0) - 97) + (n.charCodeAt(1) - 49) * 16
export const uci = (m: Move) => sqName(from(m)) + sqName(to(m)) + (promo(m) ? ' nbrq'[promo(m) - 1] : '')
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
export const VALUE = [0, 100, 320, 330, 500, 950, 20000]

export const KNIGHT = [-33, -31, -18, -14, 14, 18, 31, 33]
export const DIAG = [-17, -15, 15, 17]
export const ORTHO = [-16, -1, 1, 16]
export const ALL8 = [-17, -16, -15, -1, 1, 15, 16, 17]
export const SQUARES: number[] = []
for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) SQUARES.push(r * 16 + f)
const LETTERS = ' pnbrqk'

// Tablas pieza-casilla (PeSTO, dominio público), vistas desde blancas con la octava fila arriba.
const MG_V = [0, 82, 337, 365, 477, 1025, 0], EG_V = [0, 94, 281, 297, 512, 936, 0]
const MG = [[], [
  0,0,0,0,0,0,0,0, 98,134,61,95,68,126,34,-11, -6,7,26,31,65,56,25,-20, -14,13,6,21,23,12,17,-23, -27,-2,-5,12,17,6,10,-25, -26,-4,-4,-10,3,3,33,-12, -35,-1,-20,-23,-15,24,38,-22, 0,0,0,0,0,0,0,0], [
  -167,-89,-34,-49,61,-97,-15,-107, -73,-41,72,36,23,62,7,-17, -47,60,37,65,84,129,73,44, -9,17,19,53,37,69,18,22, -13,4,16,13,28,19,21,-8, -23,-9,12,10,19,17,25,-16, -29,-53,-12,-3,-1,18,-14,-19, -105,-21,-58,-33,-17,-28,-19,-23], [
  -29,4,-82,-37,-25,-42,7,-8, -26,16,-18,-13,30,59,18,-47, -16,37,43,40,35,50,37,-2, -4,5,19,50,37,37,7,-2, -6,13,13,26,34,12,10,4, 0,15,15,15,14,27,18,10, 4,15,16,0,7,21,33,1, -33,-3,-14,-21,-13,-12,-39,-21], [
  32,42,32,51,63,9,31,43, 27,32,58,62,80,67,26,44, -5,19,26,36,17,45,61,16, -24,-11,7,26,24,35,-8,-20, -36,-26,-12,-1,9,-7,6,-23, -45,-25,-16,-17,3,0,-5,-33, -44,-16,-20,-9,-1,11,-6,-71, -19,-13,1,17,16,7,-37,-26], [
  -28,0,29,12,59,44,43,45, -24,-39,-5,1,-16,57,28,54, -13,-17,7,8,29,56,47,57, -27,-27,-16,-16,-1,17,-2,1, -9,-26,-9,-10,-2,-4,3,-3, -14,2,-11,-2,-5,2,14,5, -35,-8,11,2,8,15,-3,1, -1,-18,-9,10,-15,-25,-31,-50], [
  -65,23,16,-15,-56,-34,2,13, 29,-1,-20,-7,-8,-4,-38,-29, -9,24,2,-16,-20,6,22,-22, -17,-20,-12,-27,-30,-25,-14,-36, -49,-1,-27,-39,-46,-44,-33,-51, -14,-14,-22,-46,-44,-30,-15,-27, 1,7,-8,-64,-43,-16,9,8, -15,36,12,-54,8,-28,24,14]]
const EG = [[], [
  0,0,0,0,0,0,0,0, 178,173,158,134,147,132,165,187, 94,100,85,67,56,53,82,84, 32,24,13,5,-2,4,17,17, 13,9,-3,-7,-7,-8,3,-1, 4,7,-6,1,0,-5,-1,-8, 13,8,8,10,13,0,2,-7, 0,0,0,0,0,0,0,0], [
  -58,-38,-13,-28,-31,-27,-63,-99, -25,-8,-25,-2,-9,-25,-24,-52, -24,-20,10,9,-1,-9,-19,-41, -17,3,22,22,22,11,8,-18, -18,-6,16,25,16,17,4,-18, -23,-3,-1,15,10,-3,-20,-22, -42,-20,-10,-5,-2,-20,-23,-44, -29,-51,-23,-15,-22,-18,-50,-64], [
  -14,-21,-11,-8,-7,-9,-17,-24, -8,-4,7,-12,-3,-13,-4,-14, 2,-8,0,-1,-2,6,0,4, -3,9,12,9,14,10,3,2, -6,3,13,19,7,10,-3,-9, -12,-3,8,10,13,3,-7,-15, -14,-18,-7,-1,4,-9,-15,-27, -23,-9,-23,-5,-9,-16,-5,-17], [
  13,10,18,15,12,12,8,5, 11,13,13,11,-3,3,8,3, 7,7,7,5,4,-3,-5,-3, 4,3,13,1,2,1,-1,2, 3,5,8,4,-5,-6,-8,-11, -4,0,-5,-1,-7,-12,-8,-16, -6,-6,0,2,-9,-9,-11,-3, -9,2,3,-1,-5,-13,4,-20], [
  -9,22,22,27,27,19,10,20, -17,20,32,41,58,25,30,0, -20,6,9,49,47,35,19,9, 3,22,24,45,57,40,57,36, -18,28,19,47,31,34,39,23, -16,-27,15,6,9,17,10,5, -22,-23,-30,-16,-16,-23,-36,-32, -33,-28,-22,-43,-5,-32,-20,-41], [
  -74,-35,-18,-18,-11,15,4,-17, -12,17,14,17,17,38,23,11, 10,17,23,15,20,45,44,13, -8,22,24,27,26,33,26,3, -18,-4,21,24,27,23,9,-11, -19,-3,11,21,23,16,7,-9, -27,-11,4,13,14,4,-5,-17, -53,-34,-21,-11,-28,-14,-24,-43]]
export const PHASE = [0, 0, 1, 1, 2, 4, 0]
const PMG = new Int32Array(16 * 128), PEG = new Int32Array(16 * 128)
for (let t = 1; t <= 6; t++) for (const s of SQUARES) {
  const wi = (7 - (s >> 4)) * 8 + (s & 7), bi = (s >> 4) * 8 + (s & 7)
  PMG[t * 128 + s] = MG_V[t] + MG[t][wi]; PEG[t * 128 + s] = EG_V[t] + EG[t][wi]
  PMG[(t | 8) * 128 + s] = -(MG_V[t] + MG[t][bi]); PEG[(t | 8) * 128 + s] = -(EG_V[t] + EG[t][bi])
}

let seed = 0x2545f491
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0 }
const ZL = new Int32Array(16 * 128).map(rnd), ZH = new Int32Array(16 * 128).map(rnd)
const ZCL = new Int32Array(16).map(rnd), ZCH = new Int32Array(16).map(rnd)
const ZEL = new Int32Array(128).map(rnd), ZEH = new Int32Array(128).map(rnd)
const ZTL = rnd(), ZTH = rnd()

const CASTLE_MASK = new Uint8Array(128).fill(15)
CASTLE_MASK[4] = 12; CASTLE_MASK[0] = 13; CASTLE_MASK[7] = 14; CASTLE_MASK[0x74] = 3; CASTLE_MASK[0x70] = 7; CASTLE_MASK[0x77] = 11

export class Position {
  b = new Uint8Array(128)
  turn: Color = 0
  castling = 0 // 1 K, 2 Q, 4 k, 8 q
  ep = -1
  half = 0
  full = 1
  kings = [4, 0x74]
  lo = 0; hi = 0
  mg = 0; eg = 0; phase = 0
  private st: number[] = []
  hist: number[] = [] // hashes anteriores (lo, hi)

  constructor(fen = START) { this.load(fen) }

  load(fen: string) {
    const [bd, t, c, e, h, f] = fen.trim().split(/\s+/)
    this.b.fill(0); this.st = []; this.hist = []
    this.lo = this.hi = this.mg = this.eg = this.phase = 0
    this.kings = [-1, -1]
    let r = 7, x = 0
    for (const ch of bd) {
      if (ch === '/') { r--; x = 0 } else if (ch >= '1' && ch <= '8') x += +ch
      else {
        const l = LETTERS.indexOf(ch.toLowerCase()), p = l | (ch === ch.toLowerCase() ? 8 : 0)
        if (l < 1 || r < 0 || x > 7) throw new Error('FEN no válida')
        this.put(r * 16 + x, p); x++
      }
    }
    this.turn = t === 'b' ? 1 : 0
    this.castling = 0
    for (const ch of c || '-') this.castling |= ch === 'K' ? 1 : ch === 'Q' ? 2 : ch === 'k' ? 4 : ch === 'q' ? 8 : 0
    const at = (s: number, p: number) => this.b[s] === p
    if (!at(4, K)) this.castling &= 12
    if (!at(7, R)) this.castling &= 14
    if (!at(0, R)) this.castling &= 13
    if (!at(0x74, K | 8)) this.castling &= 3
    if (!at(0x77, R | 8)) this.castling &= 11
    if (!at(0x70, R | 8)) this.castling &= 7
    this.ep = e && e !== '-' ? parseSq(e) : -1
    this.half = +(h || 0) || 0; this.full = +(f || 1) || 1
    this.lo ^= ZCL[this.castling]; this.hi ^= ZCH[this.castling]
    if (this.ep >= 0 && !this.epUseful()) this.ep = -1
    if (this.ep >= 0) { this.lo ^= ZEL[this.ep]; this.hi ^= ZEH[this.ep] }
    if (this.turn) { this.lo ^= ZTL; this.hi ^= ZTH }
    return this
  }

  fen() {
    let s = ''
    for (let r = 7; r >= 0; r--) {
      let e = 0
      for (let f = 0; f < 8; f++) {
        const p = this.b[r * 16 + f]
        if (!p) { e++; continue }
        if (e) { s += e; e = 0 }
        const l = LETTERS[p & 7]; s += p & 8 ? l : l.toUpperCase()
      }
      if (e) s += e
      if (r) s += '/'
    }
    const c = (this.castling & 1 ? 'K' : '') + (this.castling & 2 ? 'Q' : '') + (this.castling & 4 ? 'k' : '') + (this.castling & 8 ? 'q' : '')
    return `${s} ${this.turn ? 'b' : 'w'} ${c || '-'} ${this.ep >= 0 ? sqName(this.ep) : '-'} ${this.half} ${this.full}`
  }

  put(s: number, p: number) {
    this.b[s] = p; const i = p * 128 + s
    this.lo ^= ZL[i]; this.hi ^= ZH[i]; this.mg += PMG[i]; this.eg += PEG[i]; this.phase += PHASE[p & 7]
    if ((p & 7) === K) this.kings[p >> 3] = s
  }
  take(s: number) {
    const p = this.b[s]; this.b[s] = 0; const i = p * 128 + s
    this.lo ^= ZL[i]; this.hi ^= ZH[i]; this.mg -= PMG[i]; this.eg -= PEG[i]; this.phase -= PHASE[p & 7]
    return p
  }
  private epUseful() { // solo cuenta si algún peón puede capturar de verdad
    const us = this.turn, d = us ? 16 : -16, pawn = P | (us << 3)
    for (const x of [-1, 1]) { const s = this.ep + d + x; if (!(s & 0x88) && this.b[s] === pawn) return true }
    return false
  }

  attacked(s: number, by: Color): boolean {
    const b = this.b, c = by << 3
    const pd = by ? 16 : -16
    let t = s + pd - 1; if (!(t & 0x88) && b[t] === (P | c)) return true
    t = s + pd + 1; if (!(t & 0x88) && b[t] === (P | c)) return true
    for (let i = 0; i < 8; i++) { t = s + KNIGHT[i]; if (!(t & 0x88) && b[t] === (N | c)) return true }
    for (let i = 0; i < 8; i++) {
      const d = ALL8[i], diag = d === -17 || d === -15 || d === 15 || d === 17
      t = s + d
      if (t & 0x88) continue
      if (b[t] === (K | c)) return true
      while (!(t & 0x88)) {
        const p = b[t]
        if (p) { if ((p & 8) === c) { const k = p & 7; if (k === Q || k === (diag ? B : R)) return true } break }
        t += d
      }
    }
    return false
  }
  inCheck(c: Color = this.turn) { return this.kings[c] >= 0 && this.attacked(this.kings[c], (c ^ 1) as Color) }

  /** Casillas con piezas de `by` que atacan `s` (sin rayos X). */
  attackers(s: number, by: Color): number[] {
    const b = this.b, c = by << 3, out: number[] = [], pd = by ? 16 : -16
    for (const x of [-1, 1]) { const t = s + pd + x; if (!(t & 0x88) && b[t] === (P | c)) out.push(t) }
    for (const d of KNIGHT) { const t = s + d; if (!(t & 0x88) && b[t] === (N | c)) out.push(t) }
    for (const d of ALL8) {
      const diag = d === -17 || d === -15 || d === 15 || d === 17
      let t = s + d
      if (!(t & 0x88) && b[t] === (K | c)) out.push(t)
      while (!(t & 0x88)) {
        const p = b[t]
        if (p) { if ((p & 8) === c) { const k = p & 7; if (k === Q || k === (diag ? B : R)) out.push(t) } break }
        t += d
      }
    }
    return out
  }

  /** Movimientos pseudolegales. Con `caps`, solo capturas y coronaciones a dama. */
  pseudo(caps = false, out: Move[] = []): Move[] {
    const b = this.b, us = this.turn, c = us << 3, fwd = us ? -16 : 16, last = us ? 0 : 7, home = us ? 6 : 1
    for (let s = 0; s < 120; s++) {
      if (s & 0x88) { s += 7; continue }
      const p = b[s]
      if (!p || (p & 8) !== c) continue
      const k = p & 7
      if (k === P) {
        let t = s + fwd
        if (!(t & 0x88) && !b[t]) {
          if (t >> 4 === last) {
            out.push(s | t << 7 | Q << 14)
            if (!caps) out.push(s | t << 7 | N << 14, s | t << 7 | R << 14, s | t << 7 | B << 14)
          } else if (!caps) {
            out.push(s | t << 7)
            if (s >> 4 === home && !b[t + fwd]) out.push(s | (t + fwd) << 7 | DOUBLE)
          }
        }
        for (let x = -1; x <= 1; x += 2) {
          t = s + fwd + x
          if (t & 0x88) continue
          const q = b[t]
          if (q && (q & 8) !== c) {
            if (t >> 4 === last) {
              out.push(s | t << 7 | Q << 14 | CAPTURE)
              if (!caps) out.push(s | t << 7 | N << 14 | CAPTURE, s | t << 7 | R << 14 | CAPTURE, s | t << 7 | B << 14 | CAPTURE)
            } else out.push(s | t << 7 | CAPTURE)
          } else if (t === this.ep) out.push(s | t << 7 | CAPTURE | EP)
        }
      } else if (k === N || k === K) {
        const D = k === N ? KNIGHT : ALL8
        for (let i = 0; i < 8; i++) {
          const t = s + D[i]
          if (t & 0x88) continue
          const q = b[t]
          if (!q) { if (!caps) out.push(s | t << 7) } else if ((q & 8) !== c) out.push(s | t << 7 | CAPTURE)
        }
        if (k === K && !caps && this.castling & (us ? 12 : 3)) {
          const r = us ? 0x70 : 0, th = (us ^ 1) as Color
          if (this.castling & (us ? 4 : 1) && !b[r + 5] && !b[r + 6] && !this.attacked(r + 4, th) && !this.attacked(r + 5, th)) out.push(s | (r + 6) << 7 | CASTLE)
          if (this.castling & (us ? 8 : 2) && !b[r + 3] && !b[r + 2] && !b[r + 1] && !this.attacked(r + 4, th) && !this.attacked(r + 3, th)) out.push(s | (r + 2) << 7 | CASTLE)
        }
      } else {
        const D = k === B ? DIAG : k === R ? ORTHO : ALL8
        for (let i = 0; i < D.length; i++) {
          const d = D[i]
          let t = s + d
          while (!(t & 0x88)) {
            const q = b[t]
            if (!q) { if (!caps) out.push(s | t << 7) } else { if ((q & 8) !== c) out.push(s | t << 7 | CAPTURE); break }
            t += d
          }
        }
      }
    }
    return out
  }

  /** Hace la jugada; devuelve false (y la deshace) si deja al rey en jaque. */
  make(m: Move): boolean {
    const f = m & 127, t = (m >> 7) & 127, us = this.turn
    this.hist.push(this.lo, this.hi)
    let cap = 0
    if (m & CAPTURE) cap = this.take(m & EP ? t + (us ? 16 : -16) : t)
    this.st.push(this.castling, this.ep, this.half, cap)
    let p = this.take(f)
    this.half = (p & 7) === P || cap ? 0 : this.half + 1
    const pr = (m >> 14) & 7
    this.put(t, pr ? pr | (us << 3) : p)
    if (m & CASTLE) { const r = t & 0x70; if ((t & 7) === 6) this.put(r + 5, this.take(r + 7)); else this.put(r + 3, this.take(r)) }
    const nc = this.castling & CASTLE_MASK[f] & CASTLE_MASK[t]
    if (nc !== this.castling) { this.lo ^= ZCL[this.castling] ^ ZCL[nc]; this.hi ^= ZCH[this.castling] ^ ZCH[nc]; this.castling = nc }
    if (this.ep >= 0) { this.lo ^= ZEL[this.ep]; this.hi ^= ZEH[this.ep]; this.ep = -1 }
    this.turn = (us ^ 1) as Color
    this.lo ^= ZTL; this.hi ^= ZTH
    if (us) this.full++
    if (m & DOUBLE) { this.ep = (f + t) >> 1; if (this.epUseful()) { this.lo ^= ZEL[this.ep]; this.hi ^= ZEH[this.ep] } else this.ep = -1 }
    if (this.kings[us] >= 0 && this.attacked(this.kings[us], this.turn)) { this.unmake(m); return false }
    return true
  }
  unmake(m: Move) {
    const f = m & 127, t = (m >> 7) & 127, us = (this.turn ^ 1) as Color
    if (m & CASTLE) { const r = t & 0x70; if ((t & 7) === 6) this.put(r + 7, this.take(r + 5)); else this.put(r, this.take(r + 3)) }
    const p = this.take(t)
    this.put(f, (m >> 14) & 7 ? P | (us << 3) : p)
    const cap = this.st.pop()!
    this.half = this.st.pop()!; this.ep = this.st.pop()!; this.castling = this.st.pop()!
    if (cap) this.put(m & EP ? t + (us ? 16 : -16) : t, cap)
    this.turn = us
    if (us) this.full--
    this.hi = this.hist.pop()!; this.lo = this.hist.pop()!
  }
  /** Pasa el turno (para medir amenazas). */
  makeNull() {
    this.hist.push(this.lo, this.hi); this.st.push(this.castling, this.ep, this.half, 0)
    if (this.ep >= 0) { this.lo ^= ZEL[this.ep]; this.hi ^= ZEH[this.ep]; this.ep = -1 }
    this.half++; this.turn = (this.turn ^ 1) as Color; this.lo ^= ZTL; this.hi ^= ZTH
  }
  unmakeNull() {
    this.st.pop(); this.half = this.st.pop()!; this.ep = this.st.pop()!; this.castling = this.st.pop()!
    this.turn = (this.turn ^ 1) as Color; this.hi = this.hist.pop()!; this.lo = this.hist.pop()!
  }

  legal(): Move[] {
    const out: Move[] = []
    for (const m of this.pseudo()) if (this.make(m)) { this.unmake(m); out.push(m) }
    return out
  }
  hasLegal() { for (const m of this.pseudo()) if (this.make(m)) { this.unmake(m); return true } return false }
  find(u: string): Move | 0 {
    const f = parseSq(u), t = parseSq(u.slice(2)), pr = u[4] ? ' nbrq'.indexOf(u[4].toLowerCase()) + 1 : 0
    for (const m of this.legal()) if (from(m) === f && to(m) === t && (promo(m) === pr || (!u[4] && promo(m) === Q))) return m
    return 0
  }
  isMate() { return this.inCheck() && !this.hasLegal() }
  isStalemate() { return !this.inCheck() && !this.hasLegal() }
  repetitions() {
    let n = 1
    for (let i = this.hist.length - 4; i >= 0 && this.hist.length - i <= this.half * 2; i -= 4) if (this.hist[i] === this.lo && this.hist[i + 1] === this.hi) n++
    return n
  }
  insufficient(side?: Color) { // side: ¿puede ese bando dar mate alguna vez?
    const minor: number[][] = [[], []], cols: number[] = []
    for (const s of SQUARES) {
      const p = this.b[s]; if (!p) continue
      const k = p & 7, c = p >> 3
      if (k === K) continue
      if (side !== undefined && c !== side) { continue }
      if (k === P || k === R || k === Q) return false
      minor[c].push(k); if (k === B) cols.push(((s >> 4) + s) & 1); else cols.push(9)
    }
    const n = minor[0].length + minor[1].length
    if (n <= 1) return true
    return cols.every(c => c !== 9 && c === cols[0])
  }

  /** Intercambio estático: ganancia material neta de capturar con `m`. */
  see(m: Move): number {
    const t = to(m), us = this.turn
    const gain = [m & EP ? VALUE[P] : VALUE[this.b[t] & 7] || 0]
    const b = this.b, saved: [number, number][] = []
    const rm = (s: number) => { saved.push([s, b[s]]); b[s] = 0 }
    let on = VALUE[promo(m) || b[from(m)] & 7]
    if (promo(m)) gain[0] += VALUE[promo(m)] - VALUE[P]
    if (m & EP) rm(t + (us ? 16 : -16))
    rm(from(m))
    let side = (us ^ 1) as Color, d = 0
    for (;;) {
      const a = this.attackers(t, side)
      if (!a.length) break
      let best = a[0]; for (const s of a) if (VALUE[b[s] & 7] < VALUE[b[best] & 7]) best = s
      if ((b[best] & 7) === K && this.attackers(t, (side ^ 1) as Color).length) break
      d++; gain[d] = on - gain[d - 1]; on = VALUE[b[best] & 7]
      rm(best); side = (side ^ 1) as Color
    }
    while (saved.length) { const [s, p] = saved.pop()!; b[s] = p }
    while (d > 0) { gain[d - 1] = -Math.max(-gain[d - 1], gain[d]); d-- }
    return gain[0]
  }
  material(c: Color) { let v = 0; for (const s of SQUARES) { const p = this.b[s]; if (p && p >> 3 === c && (p & 7) !== K) v += [0, 1, 3, 3, 5, 9][p & 7] } return v }
  clone() { const q = new Position(this.fen()); q.hist = this.hist.slice(); return q }
}

export function perft(p: Position, d: number): number {
  if (!d) return 1
  let n = 0
  for (const m of p.pseudo()) if (p.make(m)) { n += perft(p, d - 1); p.unmake(m) }
  return n
}
