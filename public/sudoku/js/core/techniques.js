// Human solving techniques. Used by the Academy to find real, verified
// examples inside generated puzzles (so every exercise is genuine and
// "otro ejemplo" can produce endless fresh ones).

import { compile, fullGroups, popcount, lowDigit } from './solver.js';

export const digitsOf = (m) => { const out = []; for (let d = 1; d <= 9; d++) if ((m >> d) & 1) out.push(d); return out; };

// Describe every all-different unit of a spec in human terms.
export function unitsOf(spec) {
  const n = spec.n;
  const groups = fullGroups(spec);
  const out = [];
  groups.forEach((cells, k) => {
    let kind, num;
    if (k < n) { kind = 'fila'; num = k + 1; }
    else if (k < 2 * n) { kind = 'columna'; num = k - n + 1; }
    else if (k < 3 * n) { kind = spec.features?.jigsaw ? 'región' : 'caja'; num = k - 2 * n + 1; }
    else {
      const e = k - 3 * n;
      if (spec.features?.diag && e < 2) { kind = 'diagonal'; num = e + 1; }
      else { kind = 'ventana'; num = e - (spec.features?.diag ? 2 : 0) + 1; }
    }
    const label = kind === 'diagonal' ? (num === 1 ? 'la diagonal ↘' : 'la diagonal ↙')
      : `${kind === 'fila' || kind === 'columna' || kind === 'caja' || kind === 'región' || kind === 'ventana' ? 'la' : 'el'} ${kind} ${num}`;
    out.push({ cells, kind, num, label, k });
  });
  return out;
}

export const cellName = (n, i) => `F${Math.floor(i / n) + 1}C${(i % n) + 1}`;

// Working state: values + candidate masks (candidates persist so that
// eliminations accumulate like a human's pencil marks).
export class SolveState {
  constructor(spec, values) {
    this.spec = spec;
    this.n = spec.n; this.N = spec.n * spec.n;
    this.model = compile(spec);
    this.units = unitsOf(spec);
    this.unitsOfCell = Array.from({ length: this.N }, () => []);
    this.units.forEach((u, k) => u.cells.forEach((c) => this.unitsOfCell[c].push(k)));
    this.values = Int8Array.from(values);
    this.cands = new Uint16Array(this.N);
    this.recalc();
  }
  recalc() {
    for (let i = 0; i < this.N; i++) this.cands[i] = this.values[i] ? 0 : this.basic(i);
  }
  basic(i, { usePeers = true } = {}) {
    let m = this.model.init[i];
    if (usePeers) for (const p of this.model.peers[i]) if (this.values[p]) m &= ~(1 << this.values[p]);
    return m;
  }
  sees(a, b) { return a !== b && this.model.peers[a].includes(b); }
  place(i, d) {
    this.values[i] = d; this.cands[i] = 0;
    for (const p of this.model.peers[i]) this.cands[p] &= ~(1 << d);
  }
  eliminate(elims) { for (const e of elims) this.cands[e.cell] &= ~(1 << e.d); }
  clone() {
    const s = Object.create(SolveState.prototype);
    Object.assign(s, this);
    s.values = Int8Array.from(this.values); s.cands = Uint16Array.from(this.cands);
    return s;
  }
  empties(u) { return this.units[u].cells.filter((c) => !this.values[c]); }
}

// ------------------------------------------------------------------ finders
export function nakedSingles(st) {
  const out = [];
  for (let i = 0; i < st.N; i++) if (!st.values[i] && popcount(st.cands[i]) === 1) out.push({ tech: 'nakedSingle', cell: i, d: lowDigit(st.cands[i]), place: { cell: i, d: lowDigit(st.cands[i]) } });
  return out;
}

export function hiddenSingles(st, kinds = null) {
  const out = [];
  st.units.forEach((u, k) => {
    if (kinds && !kinds.includes(u.kind)) return;
    for (let d = 1; d <= st.n; d++) {
      if (u.cells.some((c) => st.values[c] === d)) continue;
      const spots = u.cells.filter((c) => !st.values[c] && (st.cands[c] >> d) & 1);
      if (spots.length === 1) out.push({ tech: 'hiddenSingle', unit: k, cell: spots[0], d, place: { cell: spots[0], d } });
    }
  });
  return out;
}

function combos(arr, k, start = 0, acc = [], out = []) {
  if (acc.length === k) { out.push(acc.slice()); return out; }
  for (let i = start; i < arr.length; i++) { acc.push(arr[i]); combos(arr, k, i + 1, acc, out); acc.pop(); }
  return out;
}

export function nakedSubsets(st, size) {
  const out = [];
  st.units.forEach((u, k) => {
    const emp = st.empties(k).filter((c) => { const p = popcount(st.cands[c]); return p >= 2 && p <= size; });
    for (const set of combos(emp, size)) {
      let mask = 0; for (const c of set) mask |= st.cands[c];
      if (popcount(mask) !== size) continue;
      const elims = [];
      for (const c of st.empties(k)) if (!set.includes(c)) for (const d of digitsOf(st.cands[c] & mask)) elims.push({ cell: c, d });
      if (elims.length) out.push({ tech: size === 2 ? 'nakedPair' : 'nakedTriple', unit: k, cells: set, digits: digitsOf(mask), elims });
    }
  });
  return out;
}

export function hiddenPairs(st) {
  const out = [];
  st.units.forEach((u, k) => {
    const emp = st.empties(k);
    const where = {};
    for (let d = 1; d <= st.n; d++) where[d] = emp.filter((c) => (st.cands[c] >> d) & 1);
    for (let a = 1; a <= st.n; a++) for (let b = a + 1; b <= st.n; b++) {
      if (where[a].length !== 2 || where[b].length !== 2) continue;
      if (where[a][0] !== where[b][0] || where[a][1] !== where[b][1]) continue;
      const keep = (1 << a) | (1 << b);
      const elims = [];
      for (const c of where[a]) for (const d of digitsOf(st.cands[c] & ~keep)) elims.push({ cell: c, d });
      if (elims.length) out.push({ tech: 'hiddenPair', unit: k, cells: where[a], digits: [a, b], elims });
    }
  });
  return out;
}

// box -> line (pointing) and line -> box (claiming / box-line reduction)
export function intersections(st) {
  const out = [];
  const boxes = st.units.map((u, k) => k).filter((k) => st.units[k].kind === 'caja' || st.units[k].kind === 'región');
  const lines = st.units.map((u, k) => k).filter((k) => st.units[k].kind === 'fila' || st.units[k].kind === 'columna');
  for (let d = 1; d <= st.n; d++) {
    const has = (c) => !st.values[c] && (st.cands[c] >> d) & 1;
    for (const b of boxes) {
      const spots = st.units[b].cells.filter(has);
      if (spots.length < 2) continue;
      for (const l of lines) {
        const lc = st.units[l].cells;
        if (!spots.every((c) => lc.includes(c))) continue;
        const elims = lc.filter((c) => has(c) && !st.units[b].cells.includes(c)).map((c) => ({ cell: c, d }));
        if (elims.length) out.push({ tech: 'pointing', unit: b, line: l, cells: spots, d, digits: [d], elims });
      }
    }
    for (const l of lines) {
      const spots = st.units[l].cells.filter(has);
      if (spots.length < 2) continue;
      for (const b of boxes) {
        const bc = st.units[b].cells;
        if (!spots.every((c) => bc.includes(c))) continue;
        const elims = bc.filter((c) => has(c) && !st.units[l].cells.includes(c)).map((c) => ({ cell: c, d }));
        if (elims.length) out.push({ tech: 'claiming', unit: l, box: b, cells: spots, d, digits: [d], elims });
      }
    }
  }
  return out;
}

export function xWings(st) {
  const out = [];
  const n = st.n;
  for (let d = 1; d <= n; d++) {
    const has = (c) => !st.values[c] && (st.cands[c] >> d) & 1;
    for (const base of ['fila', 'columna']) {
      const lines = st.units.filter((u) => u.kind === base);
      const pos = lines.map((u) => u.cells.map((c, idx) => (has(c) ? idx : -1)).filter((x) => x >= 0));
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
        if (pos[a].length !== 2 || pos[b].length !== 2) continue;
        if (pos[a][0] !== pos[b][0] || pos[a][1] !== pos[b][1]) continue;
        const cover = st.units.filter((u) => u.kind === (base === 'fila' ? 'columna' : 'fila'));
        const c1 = cover[pos[a][0]], c2 = cover[pos[a][1]];
        const corners = [lines[a].cells[pos[a][0]], lines[a].cells[pos[a][1]], lines[b].cells[pos[b][0]], lines[b].cells[pos[b][1]]];
        const elims = [];
        for (const cu of [c1, c2]) for (const c of cu.cells) if (has(c) && !corners.includes(c)) elims.push({ cell: c, d });
        if (elims.length) out.push({ tech: 'xWing', base, lines: [lines[a].k, lines[b].k], covers: [c1.k, c2.k], cells: corners, d, digits: [d], elims });
      }
    }
  }
  return out;
}

export function xyWings(st) {
  const out = [];
  const bi = []; for (let i = 0; i < st.N; i++) if (!st.values[i] && popcount(st.cands[i]) === 2) bi.push(i);
  for (const p of bi) {
    const [a, b] = digitsOf(st.cands[p]);
    const wings = bi.filter((w) => w !== p && st.sees(p, w));
    for (const w1 of wings) for (const w2 of wings) {
      if (w1 >= w2) continue;
      const m1 = st.cands[w1], m2 = st.cands[w2];
      // w1 = {a,c}, w2 = {b,c}
      for (const [x, y] of [[a, b], [b, a]]) {
        if (!((m1 >> x) & 1) || ((m1 >> y) & 1)) continue;
        if (!((m2 >> y) & 1) || ((m2 >> x) & 1)) continue;
        const c1 = m1 & ~(1 << x), c2 = m2 & ~(1 << y);
        if (c1 !== c2 || popcount(c1) !== 1) continue;
        const z = lowDigit(c1);
        if (z === a || z === b) continue;
        const elims = [];
        for (let i = 0; i < st.N; i++) {
          if (st.values[i] || i === p || i === w1 || i === w2) continue;
          if ((st.cands[i] >> z) & 1 && st.sees(i, w1) && st.sees(i, w2)) elims.push({ cell: i, d: z });
        }
        if (elims.length) out.push({ tech: 'xyWing', pivot: p, wings: [w1, w2], cells: [p, w1, w2], d: z, digits: [a, b, z], ab: [x, y], elims });
      }
    }
  }
  return out;
}

const ORDER = [
  (st) => nakedSingles(st), (st) => hiddenSingles(st), (st) => intersections(st),
  (st) => nakedSubsets(st, 2), (st) => hiddenPairs(st), (st) => nakedSubsets(st, 3),
  (st) => xWings(st), (st) => xyWings(st),
];

export function applyStep(st, s) {
  if (s.place) st.place(s.place.cell, s.place.d);
  else st.eliminate(s.elims);
}

// Walk through a puzzle like a human, calling `probe(state)` before every
// step. probe returns a truthy example to stop.
export function walk(st, probe, maxSteps = 400) {
  for (let k = 0; k < maxSteps; k++) {
    const hit = probe(st);
    if (hit) return hit;
    let applied = false;
    for (const f of ORDER) {
      const found = f(st);
      if (found.length) { applyStep(st, found[0]); applied = true; break; }
    }
    if (!applied) return null;
  }
  return null;
}
