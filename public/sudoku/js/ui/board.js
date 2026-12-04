// SVG board renderer. Draws every supported variant decoration
// (regions, cages, thermos, arrows, dots, inequalities, sandwich clues…)
// and updates cell states cheaply on each move.

import { svgEl } from './dom.js';
import { chessNeighbours } from '../core/solver.js';

const S = 100; // cell size in SVG units
const REGION_HUES = [210, 340, 160, 40, 270, 190, 15, 95, 300];

export class Board {
  constructor(spec, { onCell, mini = false } = {}) {
    this.spec = spec;
    this.n = spec.n;
    this.N = spec.n * spec.n;
    this.mini = mini;
    this.onCell = onCell;
    const hasSandwich = !!spec.sandwich;
    this.M = hasSandwich ? 64 : 6;
    this.E = 6;
    const W = this.M + this.n * S + this.E;
    this.svg = svgEl('svg', { viewBox: `0 0 ${W} ${W}`, class: 'board' + (mini ? ' mini' : ''), role: 'grid' });
    this.build();
    if (onCell) {
      this.svg.addEventListener('pointerdown', (e) => {
        const i = this.cellAt(e.clientX, e.clientY);
        if (i >= 0) { e.preventDefault(); onCell(i, e); }
      });
    }
  }

  x(i) { return this.M + (i % this.n) * S; }
  y(i) { return this.M + Math.floor(i / this.n) * S; }
  cx(i) { return this.x(i) + S / 2; }
  cy(i) { return this.y(i) + S / 2; }

  cellAt(clientX, clientY) {
    const pt = this.svg.createSVGPoint();
    pt.x = clientX; pt.y = clientY;
    const m = this.svg.getScreenCTM();
    if (!m) return -1;
    const p = pt.matrixTransform(m.inverse());
    const c = Math.floor((p.x - this.M) / S), r = Math.floor((p.y - this.M) / S);
    if (c < 0 || r < 0 || c >= this.n || r >= this.n) return -1;
    return r * this.n + c;
  }

  cellClientCenter(i) {
    const r = this.svg.getBoundingClientRect();
    const W = this.M + this.n * S + this.E;
    const k = r.width / W;
    return { x: r.left + this.cx(i) * k, y: r.top + this.cy(i) * k };
  }

  g(cls) { const g = svgEl('g', { class: cls }); this.svg.appendChild(g); return g; }

  build() {
    const { spec, n, N, M } = this;
    const sp = spec;
    // ---- base + tint + highlight layers ----
    const base = this.g('l-base');
    base.appendChild(svgEl('rect', { x: M, y: M, width: n * S, height: n * S, rx: 14, class: 'b-bg' }));
    const tints = this.g('l-tint');
    const jig = sp.features?.jigsaw;
    const altBox = !jig && !sp.extraGroups?.length;
    for (let i = 0; i < N; i++) {
      const reg = sp.regions[i];
      if (jig) tints.appendChild(svgEl('rect', { x: this.x(i), y: this.y(i), width: S, height: S, class: 'tint-r', fill: `hsl(${REGION_HUES[reg % 9]} 75% 60%)` }));
      else if (altBox && reg % 2 === 1) tints.appendChild(svgEl('rect', { x: this.x(i), y: this.y(i), width: S, height: S, class: 'tint-alt' }));
    }
    if (sp.features?.hyper) {
      for (const g of sp.extraGroups.slice(-4)) {
        const i = g[0];
        tints.appendChild(svgEl('rect', { x: this.x(i), y: this.y(i), width: 3 * S, height: 3 * S, class: 'tint-hyper' }));
      }
    }
    if (sp.features?.diag) {
      for (let k = 0; k < n; k++) {
        for (const i of [k * n + k, k * n + (n - 1 - k)]) tints.appendChild(svgEl('rect', { x: this.x(i), y: this.y(i), width: S, height: S, class: 'tint-diag' }));
      }
    }
    if (sp.parity) {
      for (let i = 0; i < N; i++) if (sp.parity[i] === 2) tints.appendChild(svgEl('rect', { x: this.x(i) + 13, y: this.y(i) + 13, width: S - 26, height: S - 26, rx: 12, class: 'parity-even' }));
    }
    this.hl = [];
    const hlg = this.g('l-hl');
    for (let i = 0; i < N; i++) {
      const r = svgEl('rect', { x: this.x(i) + 2, y: this.y(i) + 2, width: S - 4, height: S - 4, rx: 8, class: 'hl' });
      hlg.appendChild(r); this.hl.push(r);
    }
    this.annoUnder = this.g('l-anno-u');

    // ---- decorations under digits ----
    const deco = this.g('l-deco');
    if (sp.features?.diag) {
      deco.appendChild(svgEl('line', { x1: M + 8, y1: M + 8, x2: M + n * S - 8, y2: M + n * S - 8, class: 'diag-line' }));
      deco.appendChild(svgEl('line', { x1: M + n * S - 8, y1: M + 8, x2: M + 8, y2: M + n * S - 8, class: 'diag-line' }));
    }
    for (const th of sp.thermos || []) {
      const pts = th.map((i) => `${this.cx(i)},${this.cy(i)}`).join(' ');
      deco.appendChild(svgEl('polyline', { points: pts, class: 'thermo-line' }));
      deco.appendChild(svgEl('circle', { cx: this.cx(th[0]), cy: this.cy(th[0]), r: 33, class: 'thermo-bulb' }));
    }
    for (const a of sp.arrows || []) {
      const first = a.path[0];
      const dx = this.cx(first) - this.cx(a.circle), dy = this.cy(first) - this.cy(a.circle);
      const len = Math.hypot(dx, dy);
      const sx = this.cx(a.circle) + (dx / len) * 38, sy = this.cy(a.circle) + (dy / len) * 38;
      const pts = [[sx, sy], ...a.path.map((i) => [this.cx(i), this.cy(i)])];
      const [lx, ly] = pts[pts.length - 1], [px, py] = pts[pts.length - 2];
      const ang = Math.atan2(ly - py, lx - px);
      const ex = lx + Math.cos(ang) * 14, ey = ly + Math.sin(ang) * 14;
      pts[pts.length - 1] = [ex, ey];
      deco.appendChild(svgEl('polyline', { points: pts.map((p) => p.join(',')).join(' '), class: 'arrow-line' }));
      const ah = 20;
      const p1 = [ex - Math.cos(ang - 0.55) * ah, ey - Math.sin(ang - 0.55) * ah];
      const p2 = [ex - Math.cos(ang + 0.55) * ah, ey - Math.sin(ang + 0.55) * ah];
      deco.appendChild(svgEl('polyline', { points: `${p1.join(',')} ${ex},${ey} ${p2.join(',')}`, class: 'arrow-line' }));
      deco.appendChild(svgEl('circle', { cx: this.cx(a.circle), cy: this.cy(a.circle), r: 38, class: 'arrow-circle' }));
    }

    // ---- grid ----
    const grid = this.g('l-grid');
    const reg = sp.regions;
    let thin = '', thick = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const i = r * n + c, x = M + c * S, y = M + r * S;
      if (c < n - 1) {
        const seg = `M${x + S} ${y}V${y + S}`;
        if (reg[i] !== reg[i + 1]) thick += seg; else thin += seg;
      }
      if (r < n - 1) {
        const seg = `M${x} ${y + S}H${x + S}`;
        if (reg[i] !== reg[i + n]) thick += seg; else thin += seg;
      }
    }
    grid.appendChild(svgEl('path', { d: thin, class: 'grid-thin' }));
    grid.appendChild(svgEl('path', { d: thick, class: 'grid-thick' }));
    grid.appendChild(svgEl('rect', { x: M, y: M, width: n * S, height: n * S, rx: 14, class: 'grid-outer' }));

    // ---- cages (over grid lines, dashed) ----
    if (sp.cages) {
      const cg = this.g('l-cage');
      const cageOf = new Int16Array(N).fill(-1);
      sp.cages.forEach((c, k) => c.cells.forEach((i) => (cageOf[i] = k)));
      const inset = 9;
      let d = '';
      const same = (r, c, k) => r >= 0 && c >= 0 && r < n && c < n && cageOf[r * n + c] === k;
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        const k = cageOf[r * n + c];
        const x0 = M + c * S, y0 = M + r * S, x1 = x0 + S, y1 = y0 + S;
        // top edge
        if (!same(r - 1, c, k)) {
          const sx = same(r, c - 1, k) ? (same(r - 1, c - 1, k) ? x0 - inset : x0) : x0 + inset;
          const ex = same(r, c + 1, k) ? (same(r - 1, c + 1, k) ? x1 + inset : x1) : x1 - inset;
          d += `M${sx} ${y0 + inset}H${ex}`;
        }
        if (!same(r + 1, c, k)) {
          const sx = same(r, c - 1, k) ? (same(r + 1, c - 1, k) ? x0 - inset : x0) : x0 + inset;
          const ex = same(r, c + 1, k) ? (same(r + 1, c + 1, k) ? x1 + inset : x1) : x1 - inset;
          d += `M${sx} ${y1 - inset}H${ex}`;
        }
        if (!same(r, c - 1, k)) {
          const sy = same(r - 1, c, k) ? (same(r - 1, c - 1, k) ? y0 - inset : y0) : y0 + inset;
          const ey = same(r + 1, c, k) ? (same(r + 1, c - 1, k) ? y1 + inset : y1) : y1 - inset;
          d += `M${x0 + inset} ${sy}V${ey}`;
        }
        if (!same(r, c + 1, k)) {
          const sy = same(r - 1, c, k) ? (same(r - 1, c + 1, k) ? y0 - inset : y0) : y0 + inset;
          const ey = same(r + 1, c, k) ? (same(r + 1, c + 1, k) ? y1 + inset : y1) : y1 - inset;
          d += `M${x1 - inset} ${sy}V${ey}`;
        }
      }
      cg.appendChild(svgEl('path', { d, class: 'cage-line' }));
      for (const c of sp.cages) {
        const i = c.cells[0];
        const t = svgEl('text', { x: this.x(i) + 6, y: this.y(i) + 28, class: 'cage-sum' });
        t.textContent = c.sum;
        cg.appendChild(t);
      }
    }

    // ---- edge clues ----
    const edges = this.g('l-edge');
    for (const p of sp.pairs || []) {
      const a = p.a, b = p.b;
      const mx = (this.cx(a) + this.cx(b)) / 2, my = (this.cy(a) + this.cy(b)) / 2;
      const horizontal = Math.floor(a / n) === Math.floor(b / n);
      if (p.t === 'w' && sp.negative === 'consec') {
        edges.appendChild(svgEl('rect', horizontal
          ? { x: mx - 7, y: my - 17, width: 14, height: 34, rx: 5, class: 'consec-bar' }
          : { x: mx - 17, y: my - 7, width: 34, height: 14, rx: 5, class: 'consec-bar' }));
      } else if (p.t === 'w' || p.t === 'b') {
        edges.appendChild(svgEl('circle', { cx: mx, cy: my, r: 11.5, class: p.t === 'w' ? 'dot-white' : 'dot-black' }));
      } else if (p.t === 'lt') {
        // chevron vertex points to the smaller digit (a)
        const ux = this.cx(a) - this.cx(b), uy = this.cy(a) - this.cy(b);
        const L = Math.hypot(ux, uy); const dx = ux / L, dy = uy / L;
        const vx = mx + dx * 8, vy = my + dy * 8; // vertex
        const bx = mx - dx * 7, by = my - dy * 7;
        const px = -dy, py = dx;
        edges.appendChild(svgEl('polyline', { points: `${bx + px * 12},${by + py * 12} ${vx},${vy} ${bx - px * 12},${by - py * 12}`, class: 'ineq' }));
      }
    }
    // ---- sandwich clues ----
    if (sp.sandwich) {
      const sg = this.g('l-sand');
      sp.sandwich.rows.forEach((v, r) => {
        const t = svgEl('text', { x: M / 2, y: M + r * S + S / 2, class: 'sand' }); t.textContent = v; sg.appendChild(t);
      });
      sp.sandwich.cols.forEach((v, c) => {
        const t = svgEl('text', { x: M + c * S + S / 2, y: M / 2, class: 'sand' }); t.textContent = v; sg.appendChild(t);
      });
    }

    // ---- chess hint dots ----
    this.chessG = this.g('l-chess');

    // ---- digits + notes ----
    const dg = this.g('l-digits');
    this.digits = []; this.notes = [];
    const cols = n === 9 ? 3 : n === 6 ? 3 : 2;
    const rows = Math.ceil(n / cols);
    for (let i = 0; i < N; i++) {
      const t = svgEl('text', { x: this.cx(i), y: this.cy(i) + 3, class: 'd' });
      dg.appendChild(t); this.digits.push(t);
      const ng = svgEl('g', { class: 'notes' });
      const list = [];
      for (let v = 1; v <= n; v++) {
        const k = v - 1, cc = k % cols, rr = Math.floor(k / cols);
        const nt = svgEl('text', { x: this.x(i) + (cc + 0.5) * (S / cols), y: this.y(i) + (rr + 0.5) * (S / rows) + 2, class: 'nt' });
        nt.textContent = v;
        ng.appendChild(nt); list.push(nt);
      }
      dg.appendChild(ng); this.notes.push(list);
    }
    this.lastNotes = new Int32Array(N).fill(-1);
    this.noteCols = cols; this.noteRows = rows;
    this.annoOver = this.g('l-anno-o');
  }

  noteXY(i, d) {
    const k = d - 1, cc = k % this.noteCols, rr = Math.floor(k / this.noteCols);
    return [this.x(i) + (cc + 0.5) * (S / this.noteCols), this.y(i) + (rr + 0.5) * (S / this.noteRows) + 2];
  }

  // Teaching overlays. a = {tints, rings, beams, strikes, marks, labels, links, dim}
  annotate(a = {}) {
    const U = this.annoUnder, O = this.annoOver, n = this.n;
    U.textContent = ''; O.textContent = '';
    const focus = new Set();
    for (const t of a.tints || []) for (const i of t.cells) {
      focus.add(i);
      U.appendChild(svgEl('rect', { x: this.x(i) + 1, y: this.y(i) + 1, width: S - 2, height: S - 2, class: 'an-tint ' + (t.tone || 'focus') }));
    }
    if (a.dim) {
      for (let i = 0; i < this.N; i++) if (!focus.has(i) && !(a.keep || []).includes(i)) O.appendChild(svgEl('rect', { x: this.x(i), y: this.y(i), width: S, height: S, class: 'an-dim' }));
    }
    for (const b of a.beams || []) {
      const i = b.from;
      const lines = b.kind === 'row' ? [[this.M + 10, this.cy(i), this.M + n * S - 10, this.cy(i)]]
        : b.kind === 'col' ? [[this.cx(i), this.M + 10, this.cx(i), this.M + n * S - 10]]
        : [[this.M + 10, this.cy(i), this.M + n * S - 10, this.cy(i)], [this.cx(i), this.M + 10, this.cx(i), this.M + n * S - 10]];
      for (const [x1, y1, x2, y2] of lines) O.appendChild(svgEl('line', { x1, y1, x2, y2, class: 'an-beam ' + (b.tone || '') }));
      O.appendChild(svgEl('circle', { cx: this.cx(i), cy: this.cy(i), r: 40, class: 'an-src ' + (b.tone || '') }));
    }
    for (const l of a.links || []) {
      O.appendChild(svgEl('line', { x1: this.cx(l.a), y1: this.cy(l.a), x2: this.cx(l.b), y2: this.cy(l.b), class: 'an-link ' + (l.tone || '') }));
    }
    for (const r of a.rings || []) for (const i of r.cells) {
      O.appendChild(svgEl('rect', { x: this.x(i) + 5, y: this.y(i) + 5, width: S - 10, height: S - 10, rx: 12, class: 'an-ring ' + (r.tone || '') }));
    }
    for (const m of a.marks || []) {
      const [x, y] = this.noteXY(m.cell, m.d);
      U.appendChild(svgEl('circle', { cx: x, cy: y - 2, r: 15, class: 'an-mark ' + (m.tone || 'good') }));
    }
    for (const s of a.strikes || []) {
      const [x, y] = this.noteXY(s.cell, s.d);
      O.appendChild(svgEl('path', { d: `M${x - 12} ${y - 14}L${x + 12} ${y + 10}M${x + 12} ${y - 14}L${x - 12} ${y + 10}`, class: 'an-strike' }));
    }
    for (const l of a.labels || []) {
      const x = this.x(l.cell) + S - 6, y = this.y(l.cell) + 6;
      const g = svgEl('g', { class: 'an-label ' + (l.tone || '') });
      g.appendChild(svgEl('rect', { x: x - 34, y, width: 34, height: 30, rx: 9 }));
      const t = svgEl('text', { x: x - 17, y: y + 16 }); t.textContent = l.text; g.appendChild(t);
      O.appendChild(g);
    }
  }

  // view: {values, givens, notes, wrong, selected, focusDigit, highlight, chess}
  update(v) {
    const { n, N, spec } = this;
    const sel = v.selected ?? -1;
    const selVal = sel >= 0 ? v.values[sel] : 0;
    const focus = v.focusDigit || selVal || 0;
    const peer = new Uint8Array(N);
    if (sel >= 0 && v.highlight) {
      const r = Math.floor(sel / n), c = sel % n, reg = spec.regions[sel];
      for (let i = 0; i < N; i++) if (Math.floor(i / n) === r || i % n === c || spec.regions[i] === reg) peer[i] = 1;
      for (const g of spec.extraGroups || []) if (g.includes(sel)) for (const i of g) peer[i] = 1;
    }
    for (let i = 0; i < N; i++) {
      const val = v.values[i];
      let cls = 'hl';
      if (i === sel) cls += ' sel';
      else if (v.wrong[i]) cls += ' bad';
      else if (focus && val === focus && v.highlight) cls += ' same';
      else if (peer[i]) cls += ' peer';
      if (v.flash?.has(i)) cls += ' flash';
      if (this.hl[i].getAttribute('class') !== cls) this.hl[i].setAttribute('class', cls);
      const t = this.digits[i];
      const txt = val ? String(val) : '';
      if (t.textContent !== txt) t.textContent = txt;
      const dcls = 'd' + (v.givens[i] ? ' given' : v.wrong[i] ? ' wrong' : ' user');
      if (t.getAttribute('class') !== dcls) t.setAttribute('class', dcls);
      const nm = val ? 0 : v.notes[i] | (focus ? 1 << 15 : 0) | (focus << 16);
      if (this.lastNotes[i] !== nm) {
        this.lastNotes[i] = nm;
        const list = this.notes[i];
        for (let d = 1; d <= n; d++) {
          const on = !val && (v.notes[i] >> d) & 1;
          list[d - 1].setAttribute('class', on ? (focus === d && v.highlight ? 'nt on hot' : 'nt on') : 'nt');
        }
      }
    }
    // chess attack dots
    const ch = spec.chess;
    this.chessG.textContent = '';
    if (ch && sel >= 0) {
      for (const kind of ['knight', 'king']) {
        if (!ch[kind]) continue;
        for (const j of chessNeighbours(n, sel, kind)) {
          this.chessG.appendChild(svgEl('circle', { cx: this.x(j) + 14, cy: this.y(j) + S - 14, r: 6, class: 'chess-dot ' + kind }));
        }
      }
    }
  }

  // staggered sweep animation over a list of cells
  sweep(cells, cls = 'sweep', step = 35) {
    cells.forEach((i, k) => {
      const r = this.hl[i];
      setTimeout(() => {
        r.classList.remove(cls); void r.getBoundingClientRect(); r.classList.add(cls);
        setTimeout(() => r.classList.remove(cls), 650);
      }, k * step);
    });
  }

  shake(i) { this.anim(i, 'shake'); }
  pop(i) { this.anim(i, 'pop'); }
  anim(i, cls) {
    const t = this.digits[i];
    t.classList.remove(cls); void t.getBoundingClientRect(); t.classList.add(cls);
  }
}

// Static preview board (rules sheet / map thumbnails): shows a solution.
export function previewBoard(spec, revealFrac = 0.55) {
  const b = new Board(spec, { mini: true });
  const values = spec.solution.map((v, i) => (spec.givens[i] || (i * 7919) % 100 < revealFrac * 100 ? v : 0));
  b.update({ values, givens: spec.givens, notes: new Array(spec.n * spec.n).fill(0), wrong: [], selected: -1, highlight: false });
  return b.svg;
}
