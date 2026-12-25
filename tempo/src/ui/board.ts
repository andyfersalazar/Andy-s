/**
 * Tablero sin marco: mueve elementos con transform para que todo lo resuelva
 * el compositor. Las animaciones se pueden interrumpir en cualquier momento.
 */
import { Position, WHITE, fileOf, from, promo, rankOf, sq, sqName, to, type Color, type Move, type Piece, type Square } from '../core/chess';
import { squareWords } from '../coach/words';
import { reduced } from './theme';

export interface Arrow { from: Square; to: Square; kind: 'buena' | 'mala' | 'amenaza' | 'tuya' }
export interface Mark { sq: Square; kind: 'buena' | 'mala' | 'amenaza' | 'foco' }
export interface BoardProps {
  pos: Position;
  flip?: boolean;
  last?: Move;
  /** Color que puede mover con el dedo; 'both' en dos jugadores; null si es solo lectura. */
  free?: Color | 'both' | null;
  premove?: { from: Square; to: Square } | null;
  /** Permite preparar una jugada cuando no es el turno. */
  canPremove?: boolean;
  arrows?: Arrow[];
  marks?: Mark[];
  coords?: boolean;
  label?: string;
  still?: boolean;
  onMove?: (from: Square, to: Square, byDrag: boolean) => void;
  onPremove?: (p: { from: Square; to: Square } | null) => void;
  onIllegal?: () => void;
  onSelect?: () => void;
  /** Para el editor: toque en cualquier casilla. */
  onTap?: (s: Square) => void;
}

const EASE = 'cubic-bezier(.3,.05,.08,1)';
const PC = (p: Piece): string => `pc pc-${p & 8 ? 'b' : 'w'}${'.pnbrqk'[p & 7]}`;
interface Pc { el: HTMLDivElement; p: Piece; s: Square; anim?: Animation }

export class Board {
  readonly el: HTMLDivElement;
  private grid: HTMLDivElement;
  private layer: HTMLDivElement;
  private svg: SVGSVGElement;
  private crd: HTMLDivElement;
  private cells = new Map<Square, HTMLDivElement>();
  private pcs = new Map<Square, Pc>();
  private props!: BoardProps;
  private sel: Square = -1;
  private cursor: Square = sq(4, 1);
  private drag: { pc: Pc; id: number; x0: number; y0: number; on: boolean; wasSel: boolean; box: DOMRect; over: Square; touch: boolean } | null = null;
  private lastKey = '';
  private dropped: Square = -1;

  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'board';
    this.grid = document.createElement('div');
    this.grid.className = 'grid';
    this.grid.setAttribute('role', 'grid');
    this.layer = document.createElement('div');
    this.layer.className = 'pcs';
    this.layer.setAttribute('aria-hidden', 'true');
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.svg.setAttribute('viewBox', '0 0 8 8');
    this.svg.setAttribute('class', 'arrows');
    this.svg.setAttribute('aria-hidden', 'true');
    this.crd = document.createElement('div');
    this.crd.className = 'crd';
    this.crd.setAttribute('aria-hidden', 'true');
    this.el.append(this.grid, this.crd, this.layer, this.svg);
    for (let r = 0; r < 8; r++) {
      const row = document.createElement('div');
      row.setAttribute('role', 'row');
      row.className = 'row';
      for (let f = 0; f < 8; f++) { const c = document.createElement('div'); c.setAttribute('role', 'gridcell'); c.tabIndex = -1; row.append(c); }
      this.grid.append(row);
    }
    this.el.addEventListener('pointerdown', this.down);
    this.el.addEventListener('pointermove', this.moveP);
    this.el.addEventListener('pointerup', this.up);
    this.el.addEventListener('pointercancel', this.cancel);
    this.el.addEventListener('contextmenu', e => e.preventDefault());
    this.grid.addEventListener('keydown', this.key);
    // iOS desplaza la página al arrastrar si no se frena aquí.
    this.el.addEventListener('touchmove', e => { if (this.drag?.on || (this.props.free != null && this.sel >= 0)) e.preventDefault(); }, { passive: false });
  }

  private vx(s: Square): number { return this.props.flip ? 7 - fileOf(s) : fileOf(s); }
  private vy(s: Square): number { return this.props.flip ? rankOf(s) : 7 - rankOf(s); }
  private at(s: Square): string { return `translate(${this.vx(s) * 100}%,${this.vy(s) * 100}%)`; }

  set(props: BoardProps): void {
    const first = !this.props, flipped = !first && !!this.props.flip !== !!props.flip;
    this.props = props;
    if (first || flipped) this.layout();
    const key = props.pos.board.join('') + (props.flip ? 1 : 0);
    if (key !== this.lastKey) { this.sync(!first && !flipped && !props.still); this.lastKey = key; }
    if (this.sel >= 0 && !this.movable(this.sel)) this.select(-1);
    this.paint();
  }

  private layout(): void {
    this.cells.clear();
    const all = this.grid.querySelectorAll<HTMLDivElement>('.row > div');
    all.forEach((c, i) => {
      const x = i & 7, y = i >> 3, s = this.props.flip ? sq(7 - x, y) : sq(x, 7 - y);
      this.cells.set(s, c);
      c.dataset.s = sqName(s);
    });
    let h = '';
    for (let i = 0; i < 8; i++) {
      const f = this.props.flip ? 7 - i : i, r = this.props.flip ? i : 7 - i;
      h += `<span style="right:${(7 - i) * 12.5 + 0.7}%;bottom:.8%;color:color-mix(in srgb,var(--sq-${i & 1 ? 'd' : 'l'}) 62%,${i & 1 ? '#000' : '#fff'})">${'abcdefgh'[f]}</span>`;
      h += `<span style="left:.7%;top:${i * 12.5 + 0.9}%;color:color-mix(in srgb,var(--sq-${i & 1 ? 'l' : 'd'}) 62%,${i & 1 ? '#fff' : '#000'})">${r + 1}</span>`;
    }
    this.crd.innerHTML = h;
  }

  private sync(anim: boolean): void {
    const bd = this.props.pos.board, quick = reduced();
    const keep = new Map<Square, Pc>(), gone: Pc[] = [], need: { p: Piece; s: Square }[] = [];
    for (const [s, c] of this.pcs) if (bd[s] === c.p) keep.set(s, c); else gone.push(c);
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const s = sq(f, r); if (bd[s] && !keep.has(s)) need.push({ p: bd[s], s }); }
    const lm = this.props.last ?? 0;
    for (const n of need) {
      // La pieza que ya estaba y ahora aparece en otra casilla: la de la última jugada primero.
      let i = gone.findIndex(g => g.p === n.p && lm && to(lm) === n.s && from(lm) === g.s);
      if (i < 0) i = gone.findIndex(g => g.p === n.p);
      if (i < 0 && lm && to(lm) === n.s && promo(lm)) i = gone.findIndex(g => g.s === from(lm) && (g.p & 7) === 1);
      let c: Pc;
      if (i >= 0) {
        c = gone.splice(i, 1)[0];
        const cur = c.anim && c.anim.playState !== 'finished' ? getComputedStyle(c.el).transform : c.el.style.transform || this.at(c.s);
        c.anim?.cancel();
        const dist = Math.max(Math.abs(this.vx(c.s) - this.vx(n.s)), Math.abs(this.vy(c.s) - this.vy(n.s)));
        c.s = n.s; c.p = n.p; c.el.className = PC(n.p);
        c.el.style.transform = this.at(n.s);
        if (this.dropped === n.s) { this.dropped = -1; c.anim = c.el.animate([{ transform: cur }, { transform: this.at(n.s) }], { duration: quick ? 0 : 90, easing: 'ease-out' }); }
        else if (anim && !quick) {
          c.el.style.zIndex = '3';
          const a = (c.anim = c.el.animate([{ transform: cur }, { transform: this.at(n.s) }], { duration: 190 + dist * 16, easing: EASE }));
          a.onfinish = () => { c.el.style.zIndex = ''; };
        }
      } else {
        const e = document.createElement('div');
        e.className = PC(n.p);
        e.style.transform = this.at(n.s);
        this.layer.append(e);
        c = { el: e, p: n.p, s: n.s };
        if (anim && !quick) e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
      }
      keep.set(n.s, c);
    }
    for (const g of gone) {
      if (anim && !quick) {
        g.el.style.zIndex = '1';
        const t = this.at(g.s);
        g.el.animate([{ opacity: 1, transform: t }, { opacity: 1, transform: t, offset: 0.35 }, { opacity: 0, transform: t + ' scale(.72)' }], { duration: 230, easing: 'ease-in', fill: 'forwards' }).onfinish = () => g.el.remove();
      } else g.el.remove();
    }
    this.pcs = keep;
  }

  private dests(s: Square): Move[] { return s < 0 ? [] : this.props.pos.moves().filter(m => from(m) === s); }
  private movable(s: Square): boolean {
    const p = this.props.pos.board[s], f = this.props.free;
    if (!p || f == null) return false;
    const c = (p >> 3) as Color;
    if (f === 'both') return c === this.props.pos.turn;
    return c === f && (c === this.props.pos.turn || !!this.props.canPremove);
  }
  private myTurn(): boolean { const f = this.props.free; return f === 'both' || f === this.props.pos.turn; }

  select(s: Square): void { if (s !== this.sel) { this.sel = s; this.paint(); if (s >= 0) this.props.onSelect?.(); } }

  private paint(): void {
    const { pos, last, premove, marks, arrows, coords } = this.props;
    const dest = new Map<Square, boolean>();
    if (this.sel >= 0) {
      if (this.myTurn()) for (const m of this.dests(this.sel)) dest.set(to(m), !!pos.board[to(m)] || (m >> 17 & 2) !== 0);
      else for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const s = sq(f, r); if (preOk(pos, this.sel, s)) dest.set(s, false); }
    }
    const chk = pos.kings[pos.turn] >= 0 && pos.inCheck() ? pos.kings[pos.turn] : -1;
    this.grid.setAttribute('aria-label', this.props.label ?? 'Tablero');
    this.crd.hidden = coords === false;
    this.el.classList.toggle('live', this.props.free != null || !!this.props.onTap);
    for (const [s, c] of this.cells) {
      let k = 'sq' + (((fileOf(s) + rankOf(s)) & 1) ? ' l' : ' d');
      if (last && (from(last) === s || to(last) === s)) k += ' last';
      if (premove && (premove.from === s || premove.to === s)) k += ' pre';
      if (s === this.sel) k += ' sel';
      if (dest.has(s)) k += dest.get(s) ? ' cap' : ' dest';
      if (s === chk) k += ' chk';
      if (this.drag?.on && this.drag.over === s) k += ' over';
      const mk = marks?.find(m => m.sq === s);
      if (mk) k += ' m-' + mk.kind;
      if (c.className !== k) c.className = k;
      const lab = squareWords(pos.board[s], s) + (dest.has(s) ? ', puedes mover aquí' : '') + (s === this.sel ? ', seleccionada' : '');
      if (c.getAttribute('aria-label') !== lab) c.setAttribute('aria-label', lab);
      c.tabIndex = s === this.cursor ? 0 : -1;
    }
    this.drawArrows(arrows ?? []);
  }

  private arrowKey = '';
  private drawArrows(as: Arrow[]): void {
    const key = as.map(a => `${a.from}.${a.to}.${a.kind}`).join() + this.props.flip;
    if (key === this.arrowKey) return;
    this.arrowKey = key;
    this.svg.innerHTML = as.map(a => {
      const x1 = this.vx(a.from) + 0.5, y1 = this.vy(a.from) + 0.5, x2 = this.vx(a.to) + 0.5, y2 = this.vy(a.to) + 0.5;
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
      const hx = x2 - ux * 0.12, hy = y2 - uy * 0.12, bx = hx - ux * 0.34, by = hy - uy * 0.34, w = 0.21;
      const sx = x1 + ux * 0.3, sy = y1 + uy * 0.3;
      return `<g class="ar ar-${a.kind}" data-m="${sqName(a.from)}${sqName(a.to)}"><line x1="${sx}" y1="${sy}" x2="${bx}" y2="${by}"/><path d="M${hx} ${hy}L${bx - uy * w} ${by + ux * w}L${bx + uy * w} ${by - ux * w}z"/></g>`;
    }).join('');
  }

  private sqAt(x: number, y: number, box: DOMRect): Square {
    const f = Math.floor(((x - box.left) / box.width) * 8), r = Math.floor(((y - box.top) / box.height) * 8);
    if (f < 0 || f > 7 || r < 0 || r > 7) return -1;
    return this.props.flip ? sq(7 - f, r) : sq(f, 7 - r);
  }

  private down = (e: PointerEvent): void => {
    if (e.button || this.drag) return;
    const box = this.el.getBoundingClientRect(), s = this.sqAt(e.clientX, e.clientY, box);
    if (s < 0) return;
    this.cursor = s;
    if (this.props.onTap) { this.props.onTap(s); return; }
    if (this.props.free == null) return;
    if (this.props.premove && !this.movable(s) && this.sel < 0) { this.props.onPremove?.(null); return; }
    if (this.sel >= 0 && s !== this.sel && this.try(this.sel, s, false)) return;
    if (!this.movable(s)) {
      if (this.sel >= 0) { const own = this.props.pos.board[s]; if (!own) this.props.onIllegal?.(); this.select(-1); }
      return;
    }
    const pc = this.pcs.get(s);
    if (!pc) return;
    const wasSel = this.sel === s;
    this.select(s);
    try { this.el.setPointerCapture(e.pointerId); } catch { /* puntero sintético */ }
    this.drag = { pc, id: e.pointerId, x0: e.clientX, y0: e.clientY, on: false, wasSel, box, over: s, touch: e.pointerType === 'touch' };
  };

  private moveP = (e: PointerEvent): void => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    if (!d.on) {
      if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 5) return;
      d.on = true;
      d.pc.anim?.cancel();
      d.pc.el.classList.add('drag');
    }
    const u = d.box.width / 8, lift = d.touch ? 0.55 : 0;
    const x = (e.clientX - d.box.left) / u - 0.5, y = (e.clientY - d.box.top) / u - 0.5 - lift;
    d.pc.el.style.transform = `translate(${x * 100}%,${y * 100}%) scale(${d.touch ? 1.45 : 1.1})`;
    const o = this.sqAt(e.clientX, e.clientY - (d.touch ? u * 0.15 : 0), d.box);
    if (o !== d.over) { d.over = o; this.paint(); }
  };

  private up = (e: PointerEvent): void => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    this.drag = null;
    if (!d.on) { if (d.wasSel) this.select(-1); return; }
    d.pc.el.classList.remove('drag');
    const t = d.over;
    if (t >= 0 && t !== d.pc.s && this.try(d.pc.s, t, true)) return;
    if (t !== d.pc.s && t >= 0) this.props.onIllegal?.();
    this.home(d.pc);
    if (t === d.pc.s) this.paint(); else this.select(-1);
  };
  private cancel = (e: PointerEvent): void => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    this.drag = null;
    d.pc.el.classList.remove('drag');
    this.home(d.pc); this.paint();
  };
  private home(c: Pc): void {
    const cur = c.el.style.transform;
    c.el.style.transform = this.at(c.s);
    if (!reduced()) c.anim = c.el.animate([{ transform: cur }, { transform: this.at(c.s) }], { duration: 200, easing: EASE });
  }

  private try(a: Square, b: Square, byDrag: boolean): boolean {
    if (this.myTurn()) {
      if (!this.dests(a).some(m => to(m) === b)) return false;
      const c = this.pcs.get(a), before = this.lastKey;
      this.sel = -1;
      if (byDrag) this.dropped = b;
      this.props.onMove?.(a, b, byDrag);
      if (byDrag) queueMicrotask(() => { this.dropped = -1; if (c && this.lastKey === before && c.s === a && !this.drag) this.home(c); });
      this.paint();
      return true;
    }
    if (this.props.canPremove && preOk(this.props.pos, a, b)) {
      const c = this.pcs.get(a);
      this.sel = -1;
      this.props.onPremove?.({ from: a, to: b });
      if (byDrag && c) this.home(c);
      this.paint();
      return true;
    }
    return false;
  }

  private key = (e: KeyboardEvent): void => {
    const d: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    if (d[e.key]) {
      e.preventDefault();
      const x = Math.min(7, Math.max(0, this.vx(this.cursor) + d[e.key][0])), y = Math.min(7, Math.max(0, this.vy(this.cursor) + d[e.key][1]));
      this.cursor = this.props.flip ? sq(7 - x, y) : sq(x, 7 - y);
      this.paint();
      this.cells.get(this.cursor)!.focus();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (this.props.onTap) { this.props.onTap(this.cursor); return; }
      if (this.sel >= 0 && this.sel !== this.cursor && this.try(this.sel, this.cursor, false)) return;
      if (this.movable(this.cursor)) this.select(this.sel === this.cursor ? -1 : this.cursor);
      else if (this.sel >= 0) { this.props.onIllegal?.(); }
    } else if (e.key === 'Escape') { this.select(-1); this.props.onPremove?.(null); }
  };

  /** Pequeña sacudida para una jugada equivocada. */
  shake(): void { if (!reduced()) this.el.animate([{ transform: 'none' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], { duration: 220, easing: 'ease-out' }); }
}

/** Geometría posible de un premovimiento (sin mirar bloqueos: el tablero cambiará). */
export function preOk(p: Position, a: Square, b: Square): boolean {
  if (a === b) return false;
  const pc = p.board[a], t = pc & 7, dx = Math.abs(fileOf(a) - fileOf(b)), dyS = rankOf(b) - rankOf(a), dy = Math.abs(dyS), w = pc >> 3 === WHITE;
  if (t === 1) { const f = w ? dyS : -dyS; return (f === 1 && dx <= 1) || (f === 2 && dx === 0 && rankOf(a) === (w ? 1 : 6)); }
  if (t === 2) return (dx === 1 && dy === 2) || (dx === 2 && dy === 1);
  if (t === 3) return dx === dy;
  if (t === 4) return !dx || !dy;
  if (t === 5) return !dx || !dy || dx === dy;
  return (dx <= 1 && dy <= 1) || (dy === 0 && dx === 2 && fileOf(a) === 4 && (rankOf(a) === 0 || rankOf(a) === 7));
}
