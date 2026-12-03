// Puzzle generator. Builds a solution grid satisfying the structural rules,
// derives variant clues from that solution, then digs out givens while the
// puzzle keeps a unique solution (and stays solvable by pure logic on the
// easier difficulties). Fully deterministic for a given seed.

import { makeRng } from './rng.js';
import { VARIANTS } from './variants.js';
import { boxRegions, compile, initialCandidates, solve, logicSolvable, orthPairs } from './solver.js';

const DIMS = { 4: [2, 2], 6: [3, 2], 9: [3, 3] };

function neighbours4(n, i) {
  const r = Math.floor(i / n), c = i % n, out = [];
  if (r > 0) out.push(i - n);
  if (r < n - 1) out.push(i + n);
  if (c > 0) out.push(i - 1);
  if (c < n - 1) out.push(i + 1);
  return out;
}
function neighbours8(n, i) {
  const r = Math.floor(i / n), c = i % n, out = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue;
    const rr = r + dr, cc = c + dc;
    if (rr >= 0 && rr < n && cc >= 0 && cc < n) out.push(rr * n + cc);
  }
  return out;
}

function connected(reg, n, id) {
  const cells = [];
  for (let i = 0; i < reg.length; i++) if (reg[i] === id) cells.push(i);
  if (!cells.length) return false;
  const seen = new Set([cells[0]]), stack = [cells[0]];
  while (stack.length) {
    const x = stack.pop();
    for (const y of neighbours4(n, x)) if (reg[y] === id && !seen.has(y)) { seen.add(y); stack.push(y); }
  }
  return seen.size === cells.length;
}

function makeJigsaw(n, boxW, boxH, rng) {
  const N = n * n;
  const reg = boxRegions(n, boxW, boxH);
  const target = n * n * 2;
  let done = 0;
  for (let t = 0; t < target * 25 && done < target; t++) {
    const a = rng.int(0, N - 1);
    const nb = neighbours4(n, a);
    const b = rng.pick(nb);
    if (reg[a] === reg[b]) continue;
    const R1 = reg[a], R2 = reg[b];
    const cands = [];
    for (let d = 0; d < N; d++) {
      if (reg[d] !== R2 || d === b) continue;
      if (neighbours4(n, d).some((x) => x !== a && reg[x] === R1)) cands.push(d);
    }
    if (!cands.length) continue;
    const d = rng.pick(cands);
    reg[a] = R2; reg[d] = R1;
    if (connected(reg, n, R1) && connected(reg, n, R2)) done++;
    else { reg[a] = R1; reg[d] = R2; }
  }
  return reg;
}

function diagGroups(n) {
  const a = [], b = [];
  for (let i = 0; i < n; i++) { a.push(i * n + i); b.push(i * n + (n - 1 - i)); }
  return [a, b];
}
function hyperGroups() {
  const out = [];
  for (const r0 of [1, 5]) for (const c0 of [1, 5]) {
    const g = [];
    for (let r = r0; r < r0 + 3; r++) for (let c = c0; c < c0 + 3; c++) g.push(r * 9 + c);
    out.push(g);
  }
  return out;
}

function pickChaos(rng) {
  const structural = rng.pick([{}, { diag: true }, { hyper: true }, { jigsaw: true }, { king: true }, { knight: true }]);
  const clueTypes = rng.shuffle(['killer', 'thermo', 'arrow', 'kropki', 'sandwich', 'parity', 'greater', 'consec']);
  const f = { ...structural };
  f[clueTypes[0]] = true;
  let second = clueTypes[1];
  if ((second === 'kropki' && f.consec) || (second === 'consec' && f.kropki)) second = clueTypes[2];
  if (rng.chance(0.7)) f[second] = true;
  return f;
}

// ---------- clue builders ----------
function makeCages(sol, n, rng) {
  const N = n * n, cage = new Int16Array(N).fill(-1);
  const order = rng.shuffle([...Array(N).keys()]);
  const cages = [];
  const maxSize = n === 9 ? 5 : n === 6 ? 4 : 3;
  for (const start of order) {
    if (cage[start] >= 0) continue;
    const roll = rng();
    let size = roll < 0.06 ? 1 : roll < 0.42 ? 2 : roll < 0.78 ? 3 : roll < 0.94 ? 4 : 5;
    size = Math.min(size, maxSize);
    const id = cages.length, cells = [start], digits = new Set([sol[start]]);
    cage[start] = id;
    while (cells.length < size) {
      const front = [];
      for (const c of cells) for (const x of neighbours4(n, c)) if (cage[x] < 0 && !digits.has(sol[x]) && !front.includes(x)) front.push(x);
      if (!front.length) break;
      const x = rng.pick(front);
      cage[x] = id; cells.push(x); digits.add(sol[x]);
    }
    cages.push({ cells, sum: 0 });
  }
  // merge stray singletons into a neighbouring cage when possible (keeps it fair but not trivial)
  for (const cg of cages) {
    if (cg.cells.length !== 1 || rng.chance(0.35)) continue;
    const x = cg.cells[0];
    for (const y of rng.shuffle(neighbours4(n, x))) {
      const other = cages[cage[y]];
      if (other === cg || other.cells.length >= maxSize) continue;
      if (other.cells.some((c) => sol[c] === sol[x])) continue;
      other.cells.push(x); cage[x] = cage[y]; cg.cells = [];
      break;
    }
  }
  const out = cages.filter((c) => c.cells.length);
  for (const c of out) { c.cells.sort((a, b) => a - b); c.sum = c.cells.reduce((s, i) => s + sol[i], 0); }
  return out;
}

function edgeKey(a, b) { return a < b ? a + ',' + b : b + ',' + a; }

function crossesUsed(n, a, b, diagEdges) {
  const ra = Math.floor(a / n), ca = a % n, rb = Math.floor(b / n), cb = b % n;
  if (ra === rb || ca === cb) return false;
  return diagEdges.has(edgeKey(ra * n + cb, rb * n + ca));
}

function makeThermos(sol, n, rng, used, diagEdges, count) {
  const N = n * n, out = [];
  for (let t = 0; t < 600 && out.length < count; t++) {
    const start = rng.int(0, N - 1);
    if (used.has(start) || sol[start] > n - 2) continue;
    const path = [start];
    const len = rng.int(3, n === 9 ? 6 : 4);
    while (path.length < len) {
      const cur = path[path.length - 1];
      const nb = neighbours8(n, cur).filter((x) => !used.has(x) && !path.includes(x) && sol[x] > sol[cur] && !crossesUsed(n, cur, x, diagEdges));
      if (!nb.length) break;
      nb.sort((x, y) => sol[x] - sol[y]);
      path.push(nb[rng.int(0, Math.min(1, nb.length - 1))]);
    }
    if (path.length < 3) continue;
    for (let k = 0; k < path.length; k++) {
      used.add(path[k]);
      if (k) diagEdges.add(edgeKey(path[k - 1], path[k]));
    }
    out.push(path);
  }
  return out;
}

function makeArrows(sol, n, rng, used, diagEdges, count) {
  const N = n * n, out = [];
  for (let t = 0; t < 600 && out.length < count; t++) {
    const circle = rng.int(0, N - 1);
    if (used.has(circle) || sol[circle] < 3) continue;
    const V = sol[circle];
    const maxLen = Math.min(4, V - 1);
    let found = null;
    const dfs = (path, sum, prev) => {
      if (found) return;
      if (sum === V && path.length >= 2) { found = path.slice(); return; }
      if (path.length >= maxLen) return;
      for (const x of rng.shuffle(neighbours8(n, prev))) {
        if (x === circle || used.has(x) || path.includes(x) || crossesUsed(n, prev, x, diagEdges)) continue;
        if (sum + sol[x] > V) continue;
        path.push(x); dfs(path, sum + sol[x], x); path.pop();
        if (found) return;
      }
    };
    dfs([], 0, circle);
    if (!found) continue;
    used.add(circle);
    let prev = circle;
    for (const x of found) { used.add(x); diagEdges.add(edgeKey(prev, x)); prev = x; }
    out.push({ circle, path: found });
  }
  return out;
}

function sandwichClues(sol, n) {
  const line = (cells) => {
    const vals = cells.map((i) => sol[i]);
    const a = vals.indexOf(1), b = vals.indexOf(n);
    let s = 0;
    for (let k = Math.min(a, b) + 1; k < Math.max(a, b); k++) s += vals[k];
    return s;
  };
  const rows = [], cols = [];
  for (let r = 0; r < n; r++) rows.push(line([...Array(n).keys()].map((c) => r * n + c)));
  for (let c = 0; c < n; c++) cols.push(line([...Array(n).keys()].map((r) => r * n + c)));
  return { rows, cols };
}

const CLUE_HEAVY = ['killer', 'thermo', 'arrow', 'kropki', 'sandwich', 'parity', 'greater', 'consec'];

export function generate({ variant = 'classic', size = 9, difficulty = 1, seed = 1 }) {
  const t0 = Date.now();
  const rng = makeRng(seed);
  const vdef = VARIANTS[variant] || VARIANTS.classic;
  let features = vdef.features.chaos ? pickChaos(rng) : { ...vdef.features };
  let n = size;
  if (features.hyper) n = 9;
  if (!DIMS[n]) n = 9;

  for (let attempt = 0; attempt < 40; attempt++) {
    if (attempt === 20 && n !== 9) n = 9; // fallback to 9x9 if a small layout is stubborn
    const [boxW, boxH] = DIMS[n];
    const N = n * n;
    const regions = features.jigsaw ? makeJigsaw(n, boxW, boxH, rng) : boxRegions(n, boxW, boxH);
    const extraGroups = [];
    if (features.diag) extraGroups.push(...diagGroups(n));
    if (features.hyper) extraGroups.push(...hyperGroups());
    const chess = features.king || features.knight ? { king: !!features.king, knight: !!features.knight } : null;
    const base = { n, boxW, boxH, regions, extraGroups, chess };
    const baseModel = compile(base);
    const res = solve(baseModel, initialCandidates(baseModel), { limit: 1, budget: 3000, rng });
    if (!res.solution) continue;
    const sol = res.solution;

    // ---- derive clues ----
    const spec = { ...base, variant, features, size: n, difficulty, seed };
    const used = new Set(), diagEdges = new Set();
    if (features.parity) spec.parity = sol.map((v) => (v % 2 ? 1 : 2));
    if (features.killer) spec.cages = makeCages(sol, n, rng);
    if (features.thermo) spec.thermos = makeThermos(sol, n, rng, used, diagEdges, n === 9 ? rng.int(6, 9) : n === 6 ? 4 : 2);
    if (features.arrow) spec.arrows = makeArrows(sol, n, rng, used, diagEdges, n === 9 ? rng.int(6, 8) : n === 6 ? 4 : 2);
    if (features.sandwich) spec.sandwich = sandwichClues(sol, n);
    const pairs = [];
    if (features.kropki || features.consec) {
      for (const [a, b] of orthPairs(n)) {
        const x = sol[a], y = sol[b];
        const w = Math.abs(x - y) === 1, bl = x === 2 * y || y === 2 * x;
        if (features.kropki) {
          if (w && bl) pairs.push({ a, b, t: rng.chance(0.5) ? 'w' : 'b' });
          else if (w) pairs.push({ a, b, t: 'w' });
          else if (bl) pairs.push({ a, b, t: 'b' });
        } else if (w) pairs.push({ a, b, t: 'w' });
      }
      spec.negative = features.kropki ? 'kropki' : 'consec';
    }
    if (features.greater) {
      for (const [a, b] of orthPairs(n)) {
        if (regions[a] !== regions[b]) continue;
        pairs.push(sol[a] < sol[b] ? { a, b, t: 'lt' } : { a: b, b: a, t: 'lt' });
      }
    }
    if (pairs.length) spec.pairs = pairs;

    const model = compile(spec);
    // sanity: the solution must satisfy the compiled model
    const check = solve(model, initialCandidates(model, sol), { limit: 1, budget: 50 });
    if (check.count !== 1) continue;

    // ---- dig givens ----
    const heavy = Object.keys(features).some((k) => features[k] && CLUE_HEAVY.includes(k));
    const keepFrac = [0.46, 0.37, 0.29, 0][difficulty] * (heavy ? 0.5 : 1);
    const floor = Math.round(N * keepFrac);
    const needLogic = difficulty <= 1;
    const budget = n === 9 ? (difficulty >= 2 ? 2500 : 1200) : 4000;
    const givens = sol.slice();
    let count = N;
    const order = rng.shuffle([...Array(N).keys()]);
    const symmetric = vdef.symmetric && !heavy;
    const seen = new Set();
    for (const i of order) {
      if (count <= floor) break;
      if (seen.has(i)) continue;
      const group = symmetric ? [...new Set([i, N - 1 - i])] : [i];
      group.forEach((x) => seen.add(x));
      if (count - group.length < floor) continue;
      const saved = group.map((x) => givens[x]);
      group.forEach((x) => (givens[x] = 0));
      let ok;
      if (needLogic) ok = logicSolvable(model, givens);
      else {
        const r = solve(model, initialCandidates(model, givens), { limit: 2, budget });
        ok = r.count === 1 && !r.aborted;
      }
      if (ok) count -= group.length;
      else group.forEach((x, k) => (givens[x] = saved[k]));
    }

    // for 'hard' make sure it is not trivially logic-solvable when possible: fine either way.
    spec.givens = givens;
    spec.solution = sol;
    spec.genMs = Date.now() - t0;
    spec.givenCount = count;
    return spec;
  }
  throw new Error('No se pudo generar el puzzle');
}
