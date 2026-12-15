/* Motor de ajedrez autocontenido: generación de jugadas, reglas completas,
   evaluación por tablas, búsqueda alfa-beta y buscador de mates.
   Debe seguir siendo una sola función sin referencias externas: se serializa
   tal cual para el Web Worker. */
function createEngine() {
  const FILES = 'abcdefgh';
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  const PH = { p: 0, n: 1, b: 1, r: 2, q: 4, k: 0 };
  const MATE = 100000;
  const sqName = i => FILES[i & 7] + (8 - (i >> 3));
  const sqIdx = n => (8 - +n[1]) * 8 + FILES.indexOf(n[0]);
  const isW = p => p < 'a';

  const KN = [], KG = [], RAYS = [];
  const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]];
  const inB = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
  for (let s = 0; s < 64; s++) {
    const r = s >> 3, c = s & 7;
    KN[s] = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]
      .filter(([a, b]) => inB(r + a, c + b)).map(([a, b]) => (r + a) * 8 + c + b);
    KG[s] = DIRS.filter(([a, b]) => inB(r + a, c + b)).map(([a, b]) => (r + a) * 8 + c + b);
    RAYS[s] = DIRS.map(([a, b]) => {
      const out = []; let rr = r + a, cc = c + b;
      while (inB(rr, cc)) { out.push(rr * 8 + cc); rr += a; cc += b; }
      return out;
    });
  }

  // Tablas de posición (perspectiva blanca, índice 0 = a8)
  const PST = {
    p: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5,
        0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
    n: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30,
        -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
    b: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10,
        -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
    r: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5,
        -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
    q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5,
        0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20]
  };
  const KMID = [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10,
    20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20];
  const KEND = [-50,-40,-30,-20,-20,-30,-40,-50, -30,-20,-10,0,0,-10,-20,-30, -30,-10,20,30,30,20,-10,-30,
    -30,-10,30,40,40,30,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,20,30,30,20,-10,-30,
    -30,-30,0,0,0,0,-30,-30, -50,-30,-30,-30,-30,-30,-30,-50];

  const mv = (f, t, p, c, pr, fl) => ({ f, t, p, c, pr, fl });
  const uci = m => sqName(m.f) + sqName(m.t) + (m.pr || '');

  class Pos {
    constructor(fen) { this.load(fen || START); }
    load(fen) {
      const [b, t, c, e, h, f] = fen.trim().split(/\s+/);
      this.b = new Array(64).fill('');
      let i = 0;
      for (const ch of b) {
        if (ch === '/') continue;
        if (ch >= '1' && ch <= '8') i += +ch; else this.b[i++] = ch;
      }
      this.turn = t || 'w';
      this.cas = c && c !== '-' ? c : '';
      this.ep = e && e !== '-' ? sqIdx(e) : -1;
      this.half = +h || 0;
      this.full = +f || 1;
      this.stack = [];
      this.hist = [this.key()];
      this.played = [];
    }
    clone() { const p = new Pos(this.fen()); p.hist = this.hist.slice(); return p; }
    fen() {
      let s = '';
      for (let r = 0; r < 8; r++) {
        let e = 0;
        for (let c = 0; c < 8; c++) {
          const p = this.b[r * 8 + c];
          if (!p) e++; else { if (e) { s += e; e = 0; } s += p; }
        }
        if (e) s += e;
        if (r < 7) s += '/';
      }
      return `${s} ${this.turn} ${this.cas || '-'} ${this.ep >= 0 ? sqName(this.ep) : '-'} ${this.half} ${this.full}`;
    }
    key() { return this.b.join(',') + this.turn + this.cas + this.ep; }
    attacked(s, byW) {
      const b = this.b, r = s >> 3, c = s & 7;
      if (byW) { if (r < 7) { if (c > 0 && b[s + 7] === 'P') return true; if (c < 7 && b[s + 9] === 'P') return true; } }
      else if (r > 0) { if (c > 0 && b[s - 9] === 'p') return true; if (c < 7 && b[s - 7] === 'p') return true; }
      const N = byW ? 'N' : 'n', K = byW ? 'K' : 'k', Q = byW ? 'Q' : 'q', R = byW ? 'R' : 'r', B = byW ? 'B' : 'b';
      for (const t of KN[s]) if (b[t] === N) return true;
      for (const t of KG[s]) if (b[t] === K) return true;
      for (let d = 0; d < 8; d++) {
        for (const t of RAYS[s][d]) {
          const p = b[t];
          if (p) { if (p === Q || (d < 4 ? p === R : p === B)) return true; break; }
        }
      }
      return false;
    }
    kingAttacked(w) { const k = this.b.indexOf(w ? 'K' : 'k'); return k >= 0 && this.attacked(k, !w); }
    inCheck() { return this.kingAttacked(this.turn === 'w'); }
    pseudo(caps) {
      const b = this.b, w = this.turn === 'w', out = [];
      for (let s = 0; s < 64; s++) {
        const p = b[s];
        if (!p || isW(p) !== w) continue;
        const t = p.toLowerCase();
        if (t === 'p') {
          const dir = w ? -8 : 8, r = s >> 3, c = s & 7, startR = w ? 6 : 1, promoR = w ? 1 : 6, one = s + dir;
          if (!b[one]) {
            if (r === promoR) { out.push(mv(s, one, p, '', 'q', 'n')); if (!caps) for (const pr of 'rbn') out.push(mv(s, one, p, '', pr, 'n')); }
            else if (!caps) {
              out.push(mv(s, one, p, '', '', 'n'));
              if (r === startR && !b[one + dir]) out.push(mv(s, one + dir, p, '', '', 'b'));
            }
          }
          for (const dc of [-1, 1]) {
            const cc = c + dc;
            if (cc < 0 || cc > 7) continue;
            const to = one + dc, q = b[to];
            if (q && isW(q) !== w) {
              if (r === promoR) { for (const pr of (caps ? 'q' : 'qrbn')) out.push(mv(s, to, p, q, pr, 'c')); }
              else out.push(mv(s, to, p, q, '', 'c'));
            } else if (to === this.ep && !q) out.push(mv(s, to, p, w ? 'p' : 'P', '', 'e'));
          }
        } else if (t === 'n' || t === 'k') {
          for (const to of (t === 'n' ? KN : KG)[s]) {
            const q = b[to];
            if (!q) { if (!caps) out.push(mv(s, to, p, '', '', 'n')); }
            else if (isW(q) !== w) out.push(mv(s, to, p, q, '', 'c'));
          }
          if (t === 'k' && !caps && this.cas) {
            if (w && s === 60) {
              if (this.cas.includes('K') && b[63] === 'R' && !b[61] && !b[62] && !this.attacked(60, false) && !this.attacked(61, false) && !this.attacked(62, false)) out.push(mv(60, 62, p, '', '', 'k'));
              if (this.cas.includes('Q') && b[56] === 'R' && !b[59] && !b[58] && !b[57] && !this.attacked(60, false) && !this.attacked(59, false) && !this.attacked(58, false)) out.push(mv(60, 58, p, '', '', 'q'));
            } else if (!w && s === 4) {
              if (this.cas.includes('k') && b[7] === 'r' && !b[5] && !b[6] && !this.attacked(4, true) && !this.attacked(5, true) && !this.attacked(6, true)) out.push(mv(4, 6, p, '', '', 'k'));
              if (this.cas.includes('q') && b[0] === 'r' && !b[3] && !b[2] && !b[1] && !this.attacked(4, true) && !this.attacked(3, true) && !this.attacked(2, true)) out.push(mv(4, 2, p, '', '', 'q'));
            }
          }
        } else {
          const d0 = t === 'b' ? 4 : 0, d1 = t === 'r' ? 4 : 8;
          for (let d = d0; d < d1; d++) {
            for (const to of RAYS[s][d]) {
              const q = b[to];
              if (!q) { if (!caps) out.push(mv(s, to, p, '', '', 'n')); }
              else { if (isW(q) !== w) out.push(mv(s, to, p, q, '', 'c')); break; }
            }
          }
        }
      }
      return out;
    }
    make(m) {
      const b = this.b, w = this.turn === 'w';
      this.stack.push([this.cas, this.ep, this.half]);
      b[m.f] = '';
      if (m.fl === 'e') b[m.t + (w ? 8 : -8)] = '';
      b[m.t] = m.pr ? (w ? m.pr.toUpperCase() : m.pr) : m.p;
      if (m.fl === 'k') { if (w) { b[63] = ''; b[61] = 'R'; } else { b[7] = ''; b[5] = 'r'; } }
      else if (m.fl === 'q') { if (w) { b[56] = ''; b[59] = 'R'; } else { b[0] = ''; b[3] = 'r'; } }
      if (this.cas) {
        let c = this.cas;
        if (m.p === 'K') c = c.replace('K', '').replace('Q', '');
        if (m.p === 'k') c = c.replace('k', '').replace('q', '');
        if (m.f === 63 || m.t === 63) c = c.replace('K', '');
        if (m.f === 56 || m.t === 56) c = c.replace('Q', '');
        if (m.f === 7 || m.t === 7) c = c.replace('k', '');
        if (m.f === 0 || m.t === 0) c = c.replace('q', '');
        this.cas = c;
      }
      this.ep = m.fl === 'b' ? (m.f + m.t) / 2 : -1;
      this.half = (m.p === 'P' || m.p === 'p' || m.c) ? 0 : this.half + 1;
      if (!w) this.full++;
      this.turn = w ? 'b' : 'w';
    }
    unmake(m) {
      const b = this.b;
      this.turn = this.turn === 'w' ? 'b' : 'w';
      const w = this.turn === 'w';
      if (!w) this.full--;
      const [c, e, h] = this.stack.pop();
      this.cas = c; this.ep = e; this.half = h;
      b[m.f] = m.p;
      if (m.fl === 'e') { b[m.t] = ''; b[m.t + (w ? 8 : -8)] = m.c; }
      else b[m.t] = m.c || '';
      if (m.fl === 'k') { if (w) { b[61] = ''; b[63] = 'R'; } else { b[5] = ''; b[7] = 'r'; } }
      else if (m.fl === 'q') { if (w) { b[59] = ''; b[56] = 'R'; } else { b[3] = ''; b[0] = 'r'; } }
    }
    moves() {
      const out = [], w = this.turn === 'w';
      for (const m of this.pseudo(false)) {
        this.make(m);
        if (!this.kingAttacked(w)) out.push(m);
        this.unmake(m);
      }
      return out;
    }
    find(u) { return this.moves().find(m => uci(m) === u || (uci(m) === u + 'q' && u.length === 4)) || null; }
    san(m) {
      let s;
      if (m.fl === 'k') s = 'O-O';
      else if (m.fl === 'q') s = 'O-O-O';
      else {
        const t = m.p.toLowerCase();
        if (t === 'p') s = (m.c ? FILES[m.f & 7] + 'x' : '') + sqName(m.t) + (m.pr ? '=' + m.pr.toUpperCase() : '');
        else {
          s = t.toUpperCase();
          const amb = this.moves().filter(o => o.p === m.p && o.t === m.t && o.f !== m.f);
          if (amb.length) {
            const sameF = amb.some(o => (o.f & 7) === (m.f & 7)), sameR = amb.some(o => (o.f >> 3) === (m.f >> 3));
            s += !sameF ? FILES[m.f & 7] : !sameR ? (8 - (m.f >> 3)) : sqName(m.f);
          }
          s += (m.c ? 'x' : '') + sqName(m.t);
        }
      }
      this.make(m);
      if (this.inCheck()) s += this.moves().length ? '+' : '#';
      this.unmake(m);
      return s;
    }
    // Jugada "de partida": guarda historial para repeticiones y deshacer
    play(m) {
      const san = this.san(m);
      this.make(m);
      this.hist.push(this.key());
      this.played.push({ m, san });
      return san;
    }
    undo() {
      const last = this.played.pop();
      if (!last) return null;
      this.unmake(last.m);
      this.hist.pop();
      return last;
    }
    insufficient() {
      let minors = 0;
      for (const p of this.b) {
        if (!p) continue;
        const t = p.toLowerCase();
        if (t === 'p' || t === 'r' || t === 'q') return false;
        if (t === 'n' || t === 'b') minors++;
      }
      return minors <= 1;
    }
    status() {
      const legal = this.moves();
      if (!legal.length) return this.inCheck() ? 'mate' : 'ahogado';
      if (this.half >= 100) return 'cincuenta';
      if (this.insufficient()) return 'material';
      const k = this.hist[this.hist.length - 1];
      if (this.hist.filter(x => x === k).length >= 3) return 'repeticion';
      return null;
    }
    evaluate() {
      const b = this.b;
      let mg = 0, eg = 0, phase = 0, wm = 0, bm = 0, wb = 0, bb = 0;
      for (let s = 0; s < 64; s++) {
        const p = b[s];
        if (!p) continue;
        const t = p.toLowerCase(), w = isW(p), idx = w ? s : (s ^ 56), sign = w ? 1 : -1;
        if (t === 'k') { mg += sign * KMID[idx]; eg += sign * KEND[idx]; continue; }
        const v = VAL[t] + PST[t][idx];
        mg += sign * v; eg += sign * v;
        phase += PH[t];
        if (w) { wm += VAL[t]; if (t === 'b') wb++; } else { bm += VAL[t]; if (t === 'b') bb++; }
      }
      phase = Math.min(phase, 24);
      let score = (mg * phase + eg * (24 - phase)) / 24;
      if (wb >= 2) score += 30;
      if (bb >= 2) score -= 30;
      if (phase <= 8) {
        const diff = wm - bm;
        if (Math.abs(diff) >= 300) {
          const sw = diff > 0, wk = b.indexOf('K'), bk = b.indexOf('k');
          if (wk >= 0 && bk >= 0) {
            const lo = sw ? bk : wk, wi = sw ? wk : bk, lr = lo >> 3, lc = lo & 7;
            const cd = Math.max(3 - lr, lr - 4) + Math.max(3 - lc, lc - 4);
            const kd = Math.abs(lr - (wi >> 3)) + Math.abs(lc - (wi & 7));
            const bonus = cd * 12 + (14 - kd) * 5;
            score += sw ? bonus : -bonus;
          }
        }
      }
      return this.turn === 'w' ? score : -score;
    }
  }

  function search(pos, opt) {
    opt = opt || {};
    const maxDepth = opt.depth || 4, time = opt.time || 1000, noise = opt.noise || 0;
    const start = Date.now();
    let nodes = 0, stop = false;
    const killers = [];
    const pathKeys = pos.hist.slice(-12);
    const score = (m, pv, ply) => {
      if (pv && m.f === pv.f && m.t === pv.t && m.pr === pv.pr) return 1e7;
      if (m.c) return 1e6 + VAL[m.c.toLowerCase()] * 10 - VAL[m.p.toLowerCase()] / 10;
      if (m.pr) return 9e5;
      const k = killers[ply];
      if (k && k.f === m.f && k.t === m.t) return 8e5;
      return 0;
    };
    const order = (ms, pv, ply) => {
      for (const m of ms) m.o = score(m, pv, ply);
      ms.sort((a, b) => b.o - a.o);
      return ms;
    };
    const timeUp = () => {
      if ((++nodes & 1023) === 0 && Date.now() - start > time) stop = true;
      return stop;
    };
    function qs(alpha, beta, ply) {
      if (timeUp()) return 0;
      const sp = pos.evaluate();
      if (sp >= beta) return beta;
      if (sp > alpha) alpha = sp;
      if (ply > 30) return alpha;
      for (const m of order(pos.pseudo(true), null, ply)) {
        pos.make(m);
        if (pos.kingAttacked(pos.turn === 'b')) { pos.unmake(m); continue; }
        const s = -qs(-beta, -alpha, ply + 1);
        pos.unmake(m);
        if (stop) return 0;
        if (s >= beta) return beta;
        if (s > alpha) alpha = s;
      }
      return alpha;
    }
    function ab(d, alpha, beta, ply) {
      if (timeUp()) return 0;
      const inC = pos.inCheck();
      if (inC && ply < maxDepth * 2) d++;
      if (d <= 0) return qs(alpha, beta, ply);
      if (pos.half >= 100) return 0;
      const k = pos.key();
      if (pathKeys.includes(k)) return 0;
      pathKeys.push(k);
      let legal = 0;
      for (const m of order(pos.pseudo(false), null, ply)) {
        pos.make(m);
        if (pos.kingAttacked(pos.turn === 'b')) { pos.unmake(m); continue; }
        legal++;
        const s = -ab(d - 1, -beta, -alpha, ply + 1);
        pos.unmake(m);
        if (stop) { pathKeys.pop(); return 0; }
        if (s >= beta) { if (!m.c) killers[ply] = m; pathKeys.pop(); return beta; }
        if (s > alpha) alpha = s;
      }
      pathKeys.pop();
      if (!legal) return inC ? -MATE + ply : 0;
      return alpha;
    }
    const root = pos.moves();
    if (!root.length) return { move: null, score: pos.inCheck() ? -MATE : 0, depth: 0 };
    let best = root[0], bestScore = -Infinity, reached = 0, scored = [];
    for (let d = 1; d <= maxDepth; d++) {
      order(root, best, 0);
      let alpha = -Infinity, cur = null, curScore = -Infinity;
      const list = [];
      for (const m of root) {
        pos.make(m);
        // con ruido necesitamos puntuaciones reales de cada jugada (ventana completa)
        const s = -ab(d - 1, -Infinity, noise ? Infinity : -alpha, 1);
        pos.unmake(m);
        if (stop) break;
        list.push([m, s]);
        if (s > curScore) { curScore = s; cur = m; }
        if (s > alpha) alpha = s;
      }
      if (stop && d > 1) break;
      if (cur) { best = cur; bestScore = curScore; reached = d; scored = list; }
      if (stop || Math.abs(bestScore) > MATE - 500) break;
    }
    if (noise && scored.length > 1) {
      let pick = null, ps = -Infinity;
      for (const [m, s] of scored) {
        const v = s + (Math.random() * 2 - 1) * noise;
        if (v > ps) { ps = v; pick = m; }
      }
      const real = scored.find(x => x[0] === pick);
      return { move: pick, score: real[1], depth: reached, nodes };
    }
    return { move: best, score: bestScore, depth: reached, nodes };
  }

  // ¿Puede el bando que mueve dar mate en <= n jugadas? Devuelve la jugada o null.
  function mateIn(pos, n) {
    for (const m of pos.moves()) {
      pos.make(m);
      const ok = mated(pos, n - 1);
      pos.unmake(m);
      if (ok) return m;
    }
    return null;
  }
  // Tras la jugada atacante: ¿todas las defensas pierden en <= n?
  function mated(pos, n) {
    const rep = pos.moves();
    if (!rep.length) return pos.inCheck();
    if (n <= 0) return false;
    for (const r of rep) {
      pos.make(r);
      const m = mateIn(pos, n);
      pos.unmake(r);
      if (!m) return false;
    }
    return true;
  }

  return { Pos, search, mateIn, mated, sqName, sqIdx, uci, START, VAL, MATE, isW };
}
if (typeof module !== 'undefined') module.exports = createEngine;
