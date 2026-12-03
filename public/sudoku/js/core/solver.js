// Generic constraint-propagation sudoku solver.
// Supports: rows/cols/regions (boxes or jigsaw), extra all-different groups
// (diagonals, hyper windows), anti-knight / anti-king, parity cells,
// killer cages, pair relations (greater-than, kropki, consecutive incl.
// negative constraints), thermometers, arrows and sandwich clues.
//
// Candidates are bitmasks: bit v set => digit v possible (v = 1..n).

const BITS = new Uint8Array(1 << 10);
for (let i = 1; i < BITS.length; i++) BITS[i] = BITS[i >> 1] + (i & 1);
export const popcount = (x) => BITS[x];
export const lowDigit = (m) => 31 - Math.clz32(m & -m);
export const highDigit = (m) => 31 - Math.clz32(m);
const rangeMask = (lo, hi) => {
  if (lo < 1) lo = 1;
  if (hi < lo) return 0;
  return ((1 << (hi + 1)) - 1) & ~((1 << lo) - 1);
};

export function rowsOf(n) {
  const out = [];
  for (let r = 0; r < n; r++) { const g = []; for (let c = 0; c < n; c++) g.push(r * n + c); out.push(g); }
  return out;
}
export function colsOf(n) {
  const out = [];
  for (let c = 0; c < n; c++) { const g = []; for (let r = 0; r < n; r++) g.push(r * n + c); out.push(g); }
  return out;
}
export function regionGroups(spec) {
  const out = [];
  for (let i = 0; i < spec.n * spec.n; i++) {
    const r = spec.regions[i];
    (out[r] || (out[r] = [])).push(i);
  }
  return out;
}

export function boxRegions(n, boxW, boxH) {
  const reg = new Array(n * n);
  const perRow = n / boxW;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    reg[r * n + c] = Math.floor(r / boxH) * perRow + Math.floor(c / boxW);
  }
  return reg;
}

export function chessNeighbours(n, i, kind) {
  const r = Math.floor(i / n), c = i % n;
  const d = kind === 'knight'
    ? [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]
    : [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 1], [1, 0], [0, -1], [-1, 0]];
  const out = [];
  for (const [dr, dc] of d) {
    const rr = r + dr, cc = c + dc;
    if (rr >= 0 && rr < n && cc >= 0 && cc < n) out.push(rr * n + cc);
  }
  return out;
}

// relation predicates for pair constraints, rel(a, b)
export const RELATIONS = {
  lt: (a, b) => a < b,
  w: (a, b) => Math.abs(a - b) === 1,
  b: (a, b) => a === 2 * b || b === 2 * a,
  nw: (a, b) => Math.abs(a - b) !== 1,
  nwb: (a, b) => Math.abs(a - b) !== 1 && a !== 2 * b && b !== 2 * a,
};

export function orthPairs(n) {
  const out = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const i = r * n + c;
    if (c + 1 < n) out.push([i, i + 1]);
    if (r + 1 < n) out.push([i, i + n]);
  }
  return out;
}

function combosFor(n, size, sum) {
  const out = [];
  const rec = (start, left, s, mask) => {
    if (left === 0) { if (s === sum) out.push(mask); return; }
    for (let v = start; v <= n; v++) {
      if (s + v > sum) break;
      rec(v + 1, left - 1, s + v, mask | (1 << v));
    }
  };
  rec(1, size, 0, 0);
  return out;
}

// All the "all-different" groups of a spec (size n groups only).
export function fullGroups(spec) {
  const n = spec.n;
  const g = [...rowsOf(n), ...colsOf(n), ...regionGroups(spec)];
  for (const e of spec.extraGroups || []) g.push(e);
  return g;
}

export function compile(spec) {
  const n = spec.n, N = n * n;
  const ALL = rangeMask(1, n);
  const full = fullGroups(spec);
  const peerSets = Array.from({ length: N }, () => new Set());
  const addGroup = (g) => { for (const a of g) for (const b of g) if (a !== b) peerSets[a].add(b); };
  full.forEach(addGroup);
  for (const cage of spec.cages || []) addGroup(cage.cells);
  if (spec.chess) {
    for (const kind of ['knight', 'king']) {
      if (!spec.chess[kind]) continue;
      for (let i = 0; i < N; i++) for (const j of chessNeighbours(n, i, kind)) { peerSets[i].add(j); peerSets[j].add(i); }
    }
  }
  const peers = peerSets.map((s) => Int16Array.from(s));

  const init = new Uint16Array(N).fill(ALL);
  if (spec.parity) {
    let odd = 0, even = 0;
    for (let v = 1; v <= n; v++) (v % 2 ? (odd |= 1 << v) : (even |= 1 << v));
    for (let i = 0; i < N; i++) {
      if (spec.parity[i] === 1) init[i] &= odd;
      else if (spec.parity[i] === 2) init[i] &= even;
    }
  }

  // pair relations
  const pairs = [];
  const addPair = (a, b, t) => {
    const rel = RELATIONS[t];
    const ab = new Uint16Array(n + 1), ba = new Uint16Array(n + 1);
    for (let x = 1; x <= n; x++) for (let y = 1; y <= n; y++) {
      if (rel(x, y)) { ab[x] |= 1 << y; ba[y] |= 1 << x; }
    }
    pairs.push({ a, b, ab, ba });
  };
  const marked = new Set();
  for (const p of spec.pairs || []) {
    addPair(p.a, p.b, p.t);
    marked.add(Math.min(p.a, p.b) + ',' + Math.max(p.a, p.b));
  }
  if (spec.negative) {
    const t = spec.negative === 'kropki' ? 'nwb' : 'nw';
    for (const [a, b] of orthPairs(n)) if (!marked.has(a + ',' + b)) addPair(a, b, t);
  }
  for (const th of spec.thermos || []) for (let k = 0; k + 1 < th.length; k++) addPair(th[k], th[k + 1], 'lt');

  const cages = (spec.cages || []).map((c) => {
    const combos = combosFor(n, c.cells.length, c.sum);
    let u = 0; for (const m of combos) u |= m;
    for (const i of c.cells) init[i] &= u;
    return { cells: c.cells, sum: c.sum, combos };
  });

  const arrows = (spec.arrows || []).map((a) => ({ circle: a.circle, path: a.path }));

  // sandwich lines
  const sandwiches = [];
  if (spec.sandwich) {
    const minS = [], maxS = [];
    const inner = []; for (let v = 2; v < n; v++) inner.push(v);
    for (let m = 0; m <= n - 2; m++) {
      minS[m] = inner.slice(0, m).reduce((s, v) => s + v, 0);
      maxS[m] = inner.slice(inner.length - m).reduce((s, v) => s + v, 0);
    }
    const lines = [...rowsOf(n).map((g, k) => [g, spec.sandwich.rows[k]]), ...colsOf(n).map((g, k) => [g, spec.sandwich.cols[k]])];
    for (const [cells, sum] of lines) {
      if (sum == null || sum < 0) continue;
      const okDist = new Uint8Array(n + 1);
      for (let m = 0; m <= n - 2; m++) if (sum >= minS[m] && sum <= maxS[m] && (m > 0 || sum === 0)) okDist[m + 1] = 1;
      sandwiches.push({ cells, sum, okDist });
    }
  }

  return { n, N, ALL, full, peers, init, pairs, cages, arrows, sandwiches, spec };
}

export function initialCandidates(model, givens) {
  const c = Uint16Array.from(model.init);
  if (givens) for (let i = 0; i < model.N; i++) if (givens[i]) c[i] &= 1 << givens[i];
  return c;
}

// Returns false on contradiction. Mutates c.
export function propagate(m, c) {
  const { N, peers, full, ALL, n } = m;
  let changed = true;
  let guard = 0;
  while (changed) {
    changed = false;
    if (++guard > 500) break;
    // naked singles
    for (let i = 0; i < N; i++) {
      const v = c[i];
      if (v === 0) return false;
      if ((v & (v - 1)) === 0) {
        const ps = peers[i];
        for (let k = 0; k < ps.length; k++) {
          const p = ps[k];
          if (c[p] & v) {
            const nv = c[p] & ~v;
            if (nv === 0) return false;
            c[p] = nv; changed = true;
          }
        }
      }
    }
    // hidden singles
    for (let gi = 0; gi < full.length; gi++) {
      const g = full[gi];
      let once = 0, twice = 0, fixed = 0;
      for (let k = 0; k < g.length; k++) {
        const v = c[g[k]];
        twice |= once & v; once |= v;
        if ((v & (v - 1)) === 0) { if (fixed & v) return false; fixed |= v; }
      }
      if (once !== ALL) return false;
      let hs = once & ~twice & ~fixed;
      while (hs) {
        const b = hs & -hs; hs ^= b;
        for (let k = 0; k < g.length; k++) if (c[g[k]] & b) { c[g[k]] = b; changed = true; break; }
      }
    }
    // pair relations
    const pairs = m.pairs;
    for (let pi = 0; pi < pairs.length; pi++) {
      const p = pairs[pi];
      const ca = c[p.a], cb = c[p.b];
      let na = 0;
      for (let v = 1; v <= n; v++) if ((ca >> v) & 1 && (p.ab[v] & cb)) na |= 1 << v;
      if (!na) return false;
      let nb = 0;
      for (let v = 1; v <= n; v++) if ((cb >> v) & 1 && (p.ba[v] & na)) nb |= 1 << v;
      if (!nb) return false;
      if (na !== ca) { c[p.a] = na; changed = true; }
      if (nb !== cb) { c[p.b] = nb; changed = true; }
    }
    // killer cages
    for (const cage of m.cages) {
      const cells = cage.cells;
      let U = 0, F = 0;
      for (const i of cells) { const v = c[i]; U |= v; if ((v & (v - 1)) === 0) F |= v; }
      let feas = 0;
      for (const combo of cage.combos) {
        if ((combo & F) !== F || (combo & U) !== combo) continue;
        let ok = true;
        for (const i of cells) if (!(c[i] & combo)) { ok = false; break; }
        if (ok) feas |= combo;
      }
      if (!feas) return false;
      for (const i of cells) {
        const nv = c[i] & feas;
        if (!nv) return false;
        if (nv !== c[i]) { c[i] = nv; changed = true; }
      }
    }
    // arrows
    for (const a of m.arrows) {
      let sMin = 0, sMax = 0;
      for (const p of a.path) { sMin += lowDigit(c[p]); sMax += highDigit(c[p]); }
      const cc = c[a.circle] & rangeMask(sMin, sMax);
      if (!cc) return false;
      if (cc !== c[a.circle]) { c[a.circle] = cc; changed = true; }
      const cMin = lowDigit(cc), cMax = highDigit(cc);
      for (const p of a.path) {
        const lo = cMin - (sMax - highDigit(c[p]));
        const hi = cMax - (sMin - lowDigit(c[p]));
        const nv = c[p] & rangeMask(lo, hi);
        if (!nv) return false;
        if (nv !== c[p]) { c[p] = nv; changed = true; }
      }
    }
    // sandwiches
    const ONE = 2, TOP = 1 << n;
    for (const s of m.sandwiches) {
      const cells = s.cells;
      let p1 = -1, pn = -1;
      for (let k = 0; k < n; k++) {
        const v = c[cells[k]];
        if (v === ONE) p1 = k; else if (v === TOP) pn = k;
      }
      // distance feasibility for endpoints
      for (let k = 0; k < n; k++) {
        const v = c[cells[k]];
        for (const [bit, other] of [[ONE, TOP], [TOP, ONE]]) {
          if (!(v & bit) || v === bit) continue;
          let ok = false;
          for (let j = 0; j < n; j++) if (s.okDist[Math.abs(j - k)] && (c[cells[j]] & other)) { ok = true; break; }
          if (!ok) { const nv = c[cells[k]] & ~bit; if (!nv) return false; c[cells[k]] = nv; changed = true; }
        }
      }
      if (p1 >= 0 && pn >= 0) {
        const d = Math.abs(p1 - pn);
        if (!s.okDist[d]) return false;
        const lo = Math.min(p1, pn) + 1, hi = Math.max(p1, pn);
        let sMin = 0, sMax = 0;
        for (let k = lo; k < hi; k++) { sMin += lowDigit(c[cells[k]]); sMax += highDigit(c[cells[k]]); }
        if (s.sum < sMin || s.sum > sMax) return false;
        for (let k = lo; k < hi; k++) {
          const v = c[cells[k]];
          const nv = v & rangeMask(s.sum - (sMax - highDigit(v)), s.sum - (sMin - lowDigit(v)));
          if (!nv) return false;
          if (nv !== v) { c[cells[k]] = nv; changed = true; }
        }
      }
    }
  }
  return true;
}

export function isSolved(c) {
  for (let i = 0; i < c.length; i++) if (c[i] & (c[i] - 1)) return false;
  return true;
}

export function toDigits(c) {
  return Array.from(c, (v) => (v && (v & (v - 1)) === 0 ? lowDigit(v) : 0));
}

// Counts solutions up to `limit`. Returns {count, solution, aborted, nodes}.
export function solve(model, cands, { limit = 2, budget = 20000, rng = null } = {}) {
  let count = 0, nodes = 0, aborted = false, solution = null;
  const N = model.N, n = model.n;
  const rec = (c) => {
    if (aborted || count >= limit) return;
    if (++nodes > budget) { aborted = true; return; }
    if (!propagate(model, c)) return;
    let best = -1, bestCount = 99;
    for (let i = 0; i < N; i++) {
      const pc = BITS[c[i]];
      if (pc > 1 && pc < bestCount) { best = i; bestCount = pc; if (pc === 2) break; }
    }
    if (best < 0) { count++; if (!solution) solution = toDigits(c); return; }
    const digits = [];
    for (let v = 1; v <= n; v++) if ((c[best] >> v) & 1) digits.push(v);
    if (rng) rng.shuffle(digits);
    for (const v of digits) {
      const c2 = Uint16Array.from(c);
      c2[best] = 1 << v;
      rec(c2);
      if (aborted || count >= limit) return;
    }
  };
  rec(Uint16Array.from(cands));
  return { count, solution, aborted, nodes };
}

// Pure-logic solvability (no guessing) with the propagator.
export function logicSolvable(model, givens) {
  const c = initialCandidates(model, givens);
  return propagate(model, c) && isSolved(c);
}
