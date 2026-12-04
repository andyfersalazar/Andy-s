// Example factories for the Academy. Every example is mined from a real,
// uniquely-solvable generated puzzle, so what the student sees is always
// true and "Otro ejemplo" can produce endless fresh situations.

import { generate } from '../core/generator.js';
import { compile, popcount } from '../core/solver.js';
import * as T from '../core/techniques.js';

const MAX_TRIES = 160;

function base(spec, st, extra) {
  return {
    spec,
    values: Array.from(st ? st.values : spec.givens),
    givens: Array.from(spec.givens),
    notes: st ? Array.from(st.cands) : new Array(spec.n * spec.n).fill(0),
    showNotes: false,
    st,
    ...extra,
  };
}

function search(variant, difficulty, seed, fn, size = 9) {
  for (let k = 0; k < MAX_TRIES; k++) {
    const spec = generate({ variant, size, difficulty, seed: `acad:${variant}:${seed}:${k}` });
    const r = fn(spec);
    if (r) return r;
  }
  return null;
}

// Cells holding digit d that "see" a cell of the given unit from outside it.
function sources(st, unitCells, d) {
  const out = [];
  for (let i = 0; i < st.N; i++) {
    if (st.values[i] !== d || unitCells.includes(i)) continue;
    if (unitCells.some((c) => !st.values[c] && st.sees(i, c))) out.push(i);
  }
  return out;
}

function beamKind(n, src, unitCells, st) {
  const r = Math.floor(src / n), c = src % n;
  const emp = unitCells.filter((x) => !st.values[x]);
  if (emp.some((x) => x % n === c)) return 'col';
  if (emp.some((x) => Math.floor(x / n) === r)) return 'row';
  return 'box';
}

const noSingles = (s) => !T.nakedSingles(s).length && !T.hiddenSingles(s).length;

export const EXAMPLES = {
  // plain board to talk about anatomy
  anatomy(seed) {
    const spec = generate({ variant: 'classic', size: 9, difficulty: 0, seed: 'acad:anat:' + seed });
    return base(spec, null);
  },

  // hidden single inside a box, solvable by pure scanning
  hsBox(seed) {
    return search('classic', 1, seed, (spec) => {
      const st = new T.SolveState(spec, spec.givens);
      const hits = T.hiddenSingles(st, ['caja']).filter((h) => {
        const emp = st.empties(h.unit).length;
        return emp >= 4 && popcount(st.cands[h.cell]) > 1 && sources(st, st.units[h.unit].cells, h.d).length >= 2;
      });
      if (!hits.length) return null;
      const h = hits[seed % hits.length];
      const src = sources(st, st.units[h.unit].cells, h.d);
      return base(spec, st, { ...h, unitCells: st.units[h.unit].cells, unitLabel: st.units[h.unit].label, src, beams: src.map((s) => ({ from: s, kind: beamKind(9, s, st.units[h.unit].cells, st) })) });
    });
  },

  // hidden single in a row or column
  hsLine(seed) {
    return search('classic', 1, seed, (spec) => {
      const st = new T.SolveState(spec, spec.givens);
      const hits = T.hiddenSingles(st, ['fila', 'columna']).filter((h) => {
        const emp = st.empties(h.unit).length;
        return emp >= 3 && popcount(st.cands[h.cell]) > 1 && !T.hiddenSingles(st, ['caja']).some((x) => x.cell === h.cell && x.d === h.d);
      });
      if (!hits.length) return null;
      const h = hits[seed % hits.length];
      const cells = st.units[h.unit].cells;
      const src = sources(st, cells, h.d);
      return base(spec, st, { ...h, unitCells: cells, unitLabel: st.units[h.unit].label, src, beams: src.map((s) => ({ from: s, kind: beamKind(9, s, cells, st) })) });
    });
  },

  // naked single that needs row + column + box combined
  nakedSingle(seed) {
    return search('classic', 1, seed, (spec) => {
      const st = new T.SolveState(spec, spec.givens);
      const n = 9;
      const hits = T.nakedSingles(st).filter((h) => {
        const us = st.unitsOfCell[h.cell].map((k) => st.units[k]);
        return us.every((u) => u.cells.filter((c) => st.values[c]).length < 8) && !T.hiddenSingles(st).some((x) => x.cell === h.cell);
      });
      if (!hits.length) return null;
      const h = hits[seed % hits.length];
      const seen = {};
      for (const k of st.unitsOfCell[h.cell]) {
        const u = st.units[k];
        seen[u.kind] = [...new Set(u.cells.map((c) => st.values[c]).filter(Boolean))].sort();
      }
      const rowCells = st.units[st.unitsOfCell[h.cell][0]].cells, colCells = st.units[st.unitsOfCell[h.cell][1]].cells, boxCells = st.units[st.unitsOfCell[h.cell][2]].cells;
      return base(spec, st, { ...h, seen, rowCells, colCells, boxCells, n });
    });
  },

  notesBoard(seed) {
    const spec = generate({ variant: 'classic', size: 9, difficulty: 2, seed: 'acad:notes:' + seed });
    const st = new T.SolveState(spec, spec.givens);
    const pick = [...Array(81).keys()].filter((i) => !st.values[i] && popcount(st.cands[i]) === 2);
    return base(spec, st, { showNotes: true, cell: pick[seed % Math.max(1, pick.length)] ?? 0 });
  },

  ...Object.fromEntries([
    ['nakedPair', (s) => T.nakedSubsets(s, 2)],
    ['nakedTriple', (s) => T.nakedSubsets(s, 3)],
    ['hiddenPair', (s) => T.hiddenPairs(s)],
    ['pointing', (s) => T.intersections(s).filter((x) => x.tech === 'pointing')],
    ['claiming', (s) => T.intersections(s).filter((x) => x.tech === 'claiming')],
    ['xWing', (s) => T.xWings(s)],
    ['xyWing', (s) => T.xyWings(s)],
  ].map(([key, finder]) => [key, (seed) => search('classic', 3, seed, (spec) => {
    const st = new T.SolveState(spec, spec.givens);
    const hit = T.walk(st, (s) => {
      if (!noSingles(s)) return null;
      const all = finder(s);
      // prefer an instance that is alone in its unit (unambiguous exercise)
      const lone = all.filter((x) => x.unit == null || all.filter((y) => y.unit === x.unit).length === 1);
      return lone[seed % Math.max(1, lone.length)] || null;
    });
    if (!hit) return null;
    return base(spec, st, { ...hit, showNotes: true, unitCells: hit.unit != null ? st.units[hit.unit].cells : [], unitLabel: hit.unit != null ? st.units[hit.unit].label : '' });
  })])),

  // ---------------- variants ----------------
  ...Object.fromEntries([['diagHS', 'diagonal', 'diagonal'], ['hyperHS', 'hyper', 'ventana'], ['jigsawHS', 'jigsaw', 'región']].map(([key, variant, kind]) => [key, (seed) => search(variant, 1, seed, (spec) => {
    const st = new T.SolveState(spec, spec.givens);
    const hit = T.walk(st, (s) => {
      const hs = T.hiddenSingles(s, [kind]).filter((h) => popcount(s.cands[h.cell]) > 1 && !T.hiddenSingles(s, ['fila', 'columna', 'caja', 'región', 'ventana', 'diagonal'].filter((k) => k !== kind)).some((x) => x.cell === h.cell && x.d === h.d));
      return hs[seed % Math.max(1, hs.length)] || null;
    }, 120);
    if (!hit) return null;
    const cells = st.units[hit.unit].cells;
    return base(spec, st, { ...hit, unitCells: cells, unitLabel: st.units[hit.unit].label, src: sources(st, cells, hit.d) });
  })])),

  // naked single that only exists thanks to a variant rule (parity / chess)
  ...Object.fromEntries([['parityNS', 'evenodd', 'parity'], ['kingNS', 'antiking', 'king'], ['knightNS', 'antiknight', 'knight']].map(([key, variant, rule]) => [key, (seed) => search(variant, 1, seed, (spec) => {
    const st = new T.SolveState(spec, spec.givens);
    const plain = compile({ ...spec, parity: null, chess: null });
    const hit = T.walk(st, (s) => {
      const hs = T.nakedSingles(s).filter((h) => {
        let m = plain.init[h.cell];
        for (const p of plain.peers[h.cell]) if (s.values[p]) m &= ~(1 << s.values[p]);
        return popcount(m) > 1 && !T.hiddenSingles(s).some((x) => x.cell === h.cell);
      });
      return hs[seed % Math.max(1, hs.length)] || null;
    }, 120);
    if (!hit) return null;
    let m = plain.init[hit.cell];
    for (const p of plain.peers[hit.cell]) if (st.values[p]) m &= ~(1 << st.values[p]);
    const attackers = rule === 'parity' ? [] : [...st.model.peers[hit.cell]].filter((p) => !plain.peers[hit.cell].includes(p) && st.values[p]);
    return base(spec, st, { ...hit, without: T.digitsOf(m), attackers, rule });
  })])),

  killerCage(seed) {
    return search('killer', 1, seed, (spec) => {
      const cages = spec.cages.filter((c) => c.cells.length >= 2 && c.cells.length <= 4);
      const combosOf = (size, sum) => { const out = []; const rec = (st, acc, s) => { if (acc.length === size) { if (s === sum) out.push(acc.slice()); return; } for (let v = st; v <= 9; v++) { if (s + v > sum) break; acc.push(v); rec(v + 1, acc, s + v); acc.pop(); } }; rec(1, [], 0); return out; };
      const good = cages.filter((c) => combosOf(c.cells.length, c.sum).length === 1);
      if (!good.length) return null;
      const cage = good[seed % good.length];
      const size = cage.cells.length;
      const correct = combosOf(size, cage.sum)[0];
      // distractors: same size, nearby sums
      const pool = [];
      for (const d of [-2, -1, 1, 2, 3]) for (const c of combosOf(size, cage.sum + d)) pool.push(c);
      const seenOpt = new Set([correct.join()]);
      const opts = [correct.join(' + ')];
      for (const c of pool) if (!seenOpt.has(c.join()) && opts.length < 4) { seenOpt.add(c.join()); opts.push(c.join(' + ')); }
      return { ...base(spec, null), cage, correct, options: opts, answerIdx: 0, cell: cage.cells[0] };
    });
  },

  killerInnie(seed) {
    return search('killer', 1, seed, (spec) => {
      const st = new T.SolveState(spec, spec.givens);
      for (let k0 = 0; k0 < st.units.length; k0++) {
        const u = st.units[(k0 + seed) % st.units.length];
        const inside = spec.cages.filter((c) => c.cells.every((x) => u.cells.includes(x)));
        const covered = new Set(inside.flatMap((c) => c.cells));
        const rest = u.cells.filter((c) => !covered.has(c));
        if (rest.length !== 1 || spec.givens[rest[0]]) continue;
        const sum = inside.reduce((s, c) => s + c.sum, 0);
        return base(spec, null, { unitCells: u.cells, unitLabel: u.label, cell: rest[0], d: 45 - sum, inside, insideSum: sum });
      }
      return null;
    });
  },

  thermoQ(seed) {
    return search('thermo', 1, seed, (spec) => {
      const th = spec.thermos.filter((t) => t.length >= 4);
      if (!th.length) return null;
      const t = th[seed % th.length];
      const k = seed % t.length;
      const lo = k + 1, hi = 9 - (t.length - 1 - k);
      const cand = [[lo, hi], [1, hi], [lo, 9], [1, 9], [lo + 1, hi], [lo, hi - 1], [Math.max(1, lo - 1), Math.min(9, hi + 1)], [lo + 1, 9], [1, hi - 1]];
      const uniq = [...new Set(cand.filter(([a, b]) => a >= 1 && b <= 9 && a <= b).map(([a, b]) => `${a} a ${b}`))];
      return base(spec, null, { thermo: t, k, lo, hi, options: uniq.slice(0, 4), answerIdx: 0, cell: t[k] });
    });
  },

  arrowQ(seed) {
    return search('arrow', 1, seed, (spec) => {
      const model = compile(spec);
      const arrows = spec.arrows.filter((a) => a.path.length >= 2);
      if (!arrows.length) return null;
      const a = arrows[seed % arrows.length];
      let best = 99;
      const rec = (k, vals, s) => {
        if (s >= best) return;
        if (k === a.path.length) { best = s; return; }
        for (let v = 1; v <= 9; v++) {
          if (vals.some((w, j) => w === v && model.peers[a.path[k]].includes(a.path[j]))) continue;
          vals.push(v); rec(k + 1, vals, s + v); vals.pop();
        }
      };
      rec(0, [], 0);
      if (best > 9) return null;
      const repeat = best < (a.path.length * (a.path.length + 1)) / 2;
      return base(spec, null, { arrow: a, min: best, repeat, options: [...new Set([best, best + 1, best > 1 ? best - 1 : best + 3, best + 2])].map(String), answerIdx: 0, cell: a.circle });
    });
  },

  kropkiQ(seed) {
    return search('kropki', 1, seed, (spec) => {
      const pairs = spec.pairs.filter((p) => !(spec.solution[p.a] === 1 && spec.solution[p.b] === 2) && !(spec.solution[p.a] === 2 && spec.solution[p.b] === 1));
      const p = pairs[seed % pairs.length];
      const known = seed % 2 ? p.a : p.b, other = known === p.a ? p.b : p.a;
      const d = spec.solution[known];
      const set = p.t === 'w' ? [d - 1, d + 1].filter((x) => x >= 1 && x <= 9) : [d * 2, d / 2].filter((x) => Number.isInteger(x) && x >= 1 && x <= 9);
      if (!set.length) return null;
      const fmt = (a) => a.slice().sort((x, y) => x - y).join(' o ');
      const wrong = p.t === 'w' ? [[d * 2, d / 2].filter((x) => Number.isInteger(x) && x <= 9 && x >= 1), [d - 2, d + 2].filter((x) => x >= 1 && x <= 9), [d + 1].filter((x) => x <= 9)] : [[d - 1, d + 1].filter((x) => x >= 1 && x <= 9), [d * 3].filter((x) => x <= 9), [d + 2].filter((x) => x <= 9)];
      const opts = [fmt(set), ...wrong.filter((w) => w.length && fmt(w) !== fmt(set)).map(fmt)];
      const uniq = [...new Set(opts)].slice(0, 4);
      const values = spec.givens.slice(); values[known] = d; values[other] = 0;
      return { ...base(spec, null), values, pair: p, known, other, d, set, options: uniq, answerIdx: 0, cell: other };
    });
  },

  consecQ(seed) {
    return search('consecutive', 1, seed, (spec) => {
      const p = spec.pairs[seed % spec.pairs.length];
      const known = seed % 2 ? p.a : p.b, other = known === p.a ? p.b : p.a;
      const d = spec.solution[known];
      const set = [d - 1, d + 1].filter((x) => x >= 1 && x <= 9);
      const values = spec.givens.slice(); values[known] = d; values[other] = 0;
      const fmt = (a) => a.join(' o ');
      const opts = [...new Set([fmt(set), fmt([d - 2, d + 2].filter((x) => x >= 1 && x <= 9)), `Cualquiera menos ${d}`, fmt([d + 1].filter((x) => x <= 9).length ? [d + 1] : [d - 1])])].filter(Boolean);
      return { ...base(spec, null), values, pair: p, known, other, d, set, options: opts.slice(0, 4), answerIdx: 0, cell: other };
    });
  },

  greaterQ(seed) {
    return search('greater', 1, seed, (spec) => {
      // build longest increasing chain a<b<c<... from pair list
      const next = {}; for (const p of spec.pairs) (next[p.a] = next[p.a] || []).push(p.b);
      let best = [];
      const dfs = (c, path) => { if (path.length > best.length) best = path.slice(); for (const x of next[c] || []) { if (!path.includes(x)) { path.push(x); dfs(x, path); path.pop(); } } };
      const starts = Object.keys(next).map(Number);
      for (const s0 of starts) dfs(s0, [s0]);
      if (best.length < 3) return null;
      const L = best.length;
      const max = 9 - (L - 1);
      const opts = [max, max + 1, 9, max - 1].map(String);
      return base(spec, null, { chain: best, L, max, options: [...new Set(opts)], answerIdx: 0, cell: best[0] });
    });
  },

  sandwichQ(seed) {
    return search('sandwich', 1, seed, (spec) => {
      const n = 9;
      for (let k0 = 0; k0 < 18; k0++) {
        const k = (k0 + seed) % 18;
        const isRow = k < 9, idx = k % 9;
        const cells = [...Array(n).keys()].map((j) => (isRow ? idx * n + j : j * n + idx));
        const sum = isRow ? spec.sandwich.rows[idx] : spec.sandwich.cols[idx];
        const vals = cells.map((c) => spec.solution[c]);
        const a = vals.indexOf(1), b = vals.indexOf(9);
        const m = Math.abs(a - b) - 1;
        if (m < 2 || m > 4) continue;
        const combos = []; const rec = (st, acc, s) => { if (acc.length === m) { if (s === sum) combos.push(acc.slice()); return; } for (let v = st; v <= 8; v++) { acc.push(v); rec(v + 1, acc, s + v); acc.pop(); } };
        rec(2, [], 0);
        if (combos.length !== 1) continue;
        const values = spec.givens.slice(); values[cells[a]] = 1; values[cells[b]] = 9;
        const correct = combos[0].join(' + ');
        const others = []; const rec2 = (st, acc, s) => { if (acc.length === m) { if (s !== sum && Math.abs(s - sum) <= 3) others.push(acc.join(' + ')); return; } for (let v = st; v <= 8; v++) { acc.push(v); rec2(v + 1, acc, s + v); acc.pop(); } };
        rec2(2, [], 0);
        const opts = [correct, ...others.slice(seed % 3, (seed % 3) + 3)];
        const between = cells.slice(Math.min(a, b) + 1, Math.max(a, b));
        return { ...base(spec, null), values, line: cells, isRow, idx, sum, m, between, ends: [cells[a], cells[b]], options: opts, answerIdx: 0 };
      }
      return null;
    });
  },

  variantBoard(seed, variant) {
    const spec = generate({ variant, size: 9, difficulty: 1, seed: `acad:vb:${variant}:${seed}` });
    return base(spec, null);
  },
};

// shuffle options deterministically while tracking the answer
export function shuffleOptions(ex, seed) {
  if (!ex || !ex.options) return ex;
  const idx = ex.options.map((_, i) => i);
  let s = (seed * 2654435761) >>> 0;
  for (let i = idx.length - 1; i > 0; i--) { s = (s * 1103515245 + 12345) >>> 0; const j = s % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  ex.options = idx.map((i) => ex.options[i]);
  ex.answerIdx = idx.indexOf(ex.answerIdx);
  return ex;
}

export function makeExample(key, seed, arg) {
  const f = EXAMPLES[key];
  if (!f) throw new Error('Ejemplo desconocido: ' + key);
  let ex = null;
  for (let t = 0; t < 6 && !ex; t++) ex = f(seed + t * 1000, arg);
  if (!ex) throw new Error('No se encontró un ejemplo para ' + key);
  ex.key = key; ex.seed = seed;
  return shuffleOptions(ex, seed);
}

