/** Una partida en curso: reglas, reloj, rival, premovimientos y entrenador. */
import { signal, type Signal } from '@preact/signals';
import {
  P, Position, START_FEN, flags, from, isCapture, isCastle, promo, rankOf, to, type Color, type Move, type Outcome, type Square,
} from '../core/chess';
import { findCause, type Advice, type Judgement } from '../coach/advise';
import { moveWords } from '../coach/words';
import { play } from '../audio/wood';
import { speak } from '../audio/voice';
import { advise, judge, loadStockfish, stockfish, strong, think } from '../engine/client';
import { acceptsDraw, sfBudget, usesStockfish } from '../rivals/mind';
import { rivalById, type Rival } from '../rivals/rivals';
import { noteTheme, state, update, type SavedGame } from '../store/state';

export type Mode = 'rival' | 'local' | 'final' | 'posicion';
export interface Config {
  mode: Mode; start?: string; moves?: Move[]; rival?: string; mind?: number; rivalElo?: number; color: Color; coach: boolean;
  clock: { base: number; inc: number } | null; left?: [number, number]; endId?: string;
  /** Finales: cuándo se da por conseguido el objetivo. */
  rule?: 'gana' | 'corona' | 'tablas';
}
export interface Result { score: 0 | 0.5 | 1; winner: Color | null; why: string }
export type CoachState =
  | { k: 'nada' } | { k: 'piensa' } | { k: 'consejo'; a: Advice; hint: number; shown: boolean }
  | { k: 'error'; j: Judgement; cause: Judgement | null; showing: boolean } | { k: 'causa'; j: Judgement };

const WHY: Record<string, string> = { ahogado: 'por ahogado', material: 'por falta de material', repeticion: 'por triple repetición', cincuenta: 'por la regla de 50 jugadas' };
let uid = 0;

export class Session {
  readonly id = ++uid;
  readonly cfg: Config;
  readonly start: string;
  readonly rival: Rival | null;
  pos: Position;
  moves: Move[] = [];
  /** Cambia con cada actualización visible. */
  tick = signal(0);
  view: Signal<number>;
  result = signal<Result | null>(null);
  thinking = signal(false);
  premove = signal<{ from: Square; to: Square } | null>(null);
  promo = signal<{ from: Square; to: Square } | null>(null);
  say = signal('');
  coach = signal<CoachState>({ k: 'nada' });
  /** Secuencia que se enseña en el tablero (castigo de un error). */
  demo = signal<{ pos: Position; last: Move } | null>(null);
  clock: [number, number] = [0, 0];
  clockTick = signal(0);
  drawOffered = signal(false);
  judgements: Judgement[] = [];
  evals: number[] = [];
  onEnd: ((r: Result) => void) | null = null;
  private stamp = 0;
  private timer = 0;
  private gen = 0;
  private seed = (Math.random() * 1e9) | 0;
  private lastSay = 0;
  private advised: { ply: number; a: Advice } | null = null;
  startedAt = Date.now();

  constructor(cfg: Config) {
    this.cfg = cfg;
    this.start = cfg.start ?? START_FEN;
    this.rival = cfg.mode === 'rival' ? rivalById(cfg.rival!) : null;
    this.pos = new Position(this.start);
    for (const m of cfg.moves ?? []) { this.pos.make(m); this.moves.push(m); }
    this.view = signal(this.moves.length);
    if (cfg.clock) this.clock = cfg.left ? [...cfg.left] : [cfg.clock.base * 1000, cfg.clock.base * 1000];
    const o = this.pos.outcome();
    if (o) this.finish(o);
  }

  get mind(): number { return this.cfg.mind ?? this.rival?.mind ?? 1200; }
  get over(): boolean { return this.result.value !== null; }
  get myTurn(): boolean { return this.cfg.mode === 'local' || this.pos.turn === this.cfg.color; }
  /** En finales y posiciones propias el entrenador da pistas, no la solución. */
  get arrows(): boolean { return state.value.settings.coach === 'flechas' && this.cfg.mode === 'rival'; }
  get coached(): boolean { return this.cfg.coach && this.cfg.mode !== 'local'; }
  posAt(ply: number): Position { const p = new Position(this.start); for (let i = 0; i < ply; i++) p.make(this.moves[i]); return p; }
  bump(): void { this.tick.value++; }

  begin(): void {
    if (this.cfg.clock) { this.stamp = performance.now(); this.timer = window.setInterval(() => this.runClock(), 100); }
    if (this.over) return;
    if (!this.moves.length && this.rival) this.talk('start', true);
    if (this.cfg.mode !== 'local' && (this.coached || usesStockfish(this.mind))) void loadStockfish();
    this.next();
  }
  dispose(): void { clearInterval(this.timer); this.gen++; }

  // ---------- Reloj ----------
  private runClock(): void {
    if (this.over || !this.cfg.clock) return;
    const now = performance.now(), dt = now - this.stamp;
    this.stamp = now;
    // El reloj arranca tras la primera jugada de cada bando; el entrenador lo detiene.
    if (this.moves.length < 2 || document.hidden && this.coached || this.coach.value.k === 'error') return;
    const c = this.pos.turn;
    this.clock[c] = Math.max(0, this.clock[c] - dt);
    this.clockTick.value++;
    if (this.clock[c] <= 0) {
      const w = (c ^ 1) as Color;
      this.end(this.pos.canMate(w) ? { score: this.score(w), winner: w, why: 'por tiempo' } : { score: 0.5, winner: null, why: 'por tiempo, sin material para dar mate' });
    }
  }
  private score(w: Color): 0 | 1 { return w === this.cfg.color ? 1 : 0; }

  // ---------- Jugadas ----------
  /** Intento del jugador. Devuelve false si no es legal. */
  tryMove(a: Square, b: Square, pr = 0): boolean {
    if (this.over || !this.myTurn || this.demo.value || this.coach.value.k === 'error') return false;
    const c = this.pos.moves().filter(m => from(m) === a && to(m) === b);
    if (!c.length) return false;
    if (c.length > 1 && !pr) {
      if (state.value.settings.autoQueen) pr = 5; else { this.promo.value = { from: a, to: b }; return true; }
    }
    this.promo.value = null;
    const m = c.length > 1 ? c.find(x => promo(x) === pr)! : c[0];
    const ply = this.moves.length, prior = this.moves.slice();
    this.apply(m);
    if (this.over) { if (this.coached) void this.judgeMove(prior, m, ply, true); return true; }
    if (this.coached) void this.judgeMove(prior, m, ply, false); else this.next();
    return true;
  }

  private apply(m: Move): void {
    const mover = this.pos.turn, words = state.value.settings.voice ? moveWords(this.pos, m) : '';
    this.pos.make(m);
    this.moves.push(m);
    if (this.cfg.clock && this.moves.length > 2) this.clock[mover] += this.cfg.clock.inc * 1000;
    this.stamp = performance.now();
    this.view.value = this.moves.length;
    this.drawOffered.value = false;
    const o = this.pos.outcome();
    if (o?.kind === 'mate') play('mate');
    else if (this.pos.inCheck()) play('jaque');
    else if (promo(m)) play('coronar');
    else if (isCastle(m)) play('enrocar');
    else play(isCapture(m) ? 'capturar' : 'mover');
    if (words) speak(words);
    if (o) this.finish(o);
    this.bump();
    this.store();
  }

  private finish(o: Outcome): void {
    this.end(o.kind === 'mate' ? { score: this.score(o.winner), winner: o.winner, why: 'por jaque mate' } : { score: 0.5, winner: null, why: WHY[o.why] });
  }
  end(r: Result): void {
    if (this.over) return;
    this.gen++;
    this.thinking.value = false;
    this.premove.value = null;
    this.coach.value = { k: 'nada' };
    this.result.value = r;
    if (this.rival) this.talk(r.score === 1 ? (r.why.includes('rend') ? 'resign' : 'lose') : r.score ? 'draw' : 'win', true);
    this.store();
    this.onEnd?.(r);
  }

  /** Turno siguiente: piensa el rival o aconseja el entrenador. */
  private next(): void {
    if (this.over) return;
    if (this.cfg.mode === 'local') return;
    if (this.myTurn) {
      const pm = this.premove.value;
      if (pm) {
        this.premove.value = null;
        const c = this.pos.moves().filter(m => from(m) === pm.from && to(m) === pm.to);
        if (c.length) { setTimeout(() => this.tryMove(pm.from, pm.to, c.length > 1 ? 5 : 0), 60); return; }
      }
      if (this.coached) void this.advice();
    } else void this.rivalMove();
  }

  private async rivalMove(): Promise<void> {
    const g = ++this.gen, t0 = performance.now(), start = this.start, moves = this.moves.slice(), mind = this.mind;
    this.thinking.value = true;
    try {
      let sf;
      if (this.cfg.mode !== 'rival') {
        // Finales y posiciones: defensa fuerte.
        if (!strong()) await Promise.race([loadStockfish(), new Promise(r => setTimeout(r, 2500))]);
        const l = strong() ? await stockfish({ start, moves, ms: 350 }) : [];
        if (g !== this.gen) return;
        const { uciToMove } = await import('../core/chess');
        let m = l.length ? uciToMove(this.pos, l[0].pv[0]) : 0;
        if (!m) m = (await think({ start, moves, rival: rivalById('sombra'), mind: 2000, seed: this.seed })).move;
        await this.pause(t0, 420);
        if (g !== this.gen) return;
        this.thinking.value = false;
        const met = this.goalMet(l[0]?.score);
        if (met) { this.end(met); return; }
        this.apply(m);
        this.next();
        return;
      }
      const r = this.rival!;
      if (usesStockfish(mind)) {
        if (!strong()) await Promise.race([loadStockfish(), new Promise(res => setTimeout(res, 4000))]);
        if (g !== this.gen) return;
        const b = sfBudget(mind);
        if (strong()) sf = (await stockfish({ start, moves, nodes: b.nodes, multipv: b.multipv })).map(l => ({ move: l.pv[0], score: l.score }));
      }
      if (g !== this.gen) return;
      const t = await think({ start, moves, rival: r, mind, seed: this.seed, sf, evals: this.evals, msLimit: 700 });
      if (g !== this.gen) return;
      await this.pause(t0, this.pace(t.difficulty, t.book));
      if (g !== this.gen) return;
      this.thinking.value = false;
      if (t.resign) { this.end({ score: 1, winner: this.cfg.color, why: 'por rendición' }); return; }
      const prev = this.evals.at(-1) ?? 0;
      if (!t.book) this.evals.push(t.score);
      const took = isCapture(t.move) ? this.pos.board[to(t.move)] & 7 : 0;
      this.apply(t.move);
      if (!this.over && this.moves.length - this.lastSay > 9) {
        if (took >= 3 && t.score > prev + 150) this.talk('good');
        else if (t.score < prev - 180 && t.score < -120) this.talk('bad');
        else if (this.moves.length - this.lastSay > 14) this.say.value = '';
      }
      this.next();
    } catch (e) {
      // Si el motor falla, la partida no se queda colgada.
      if (g !== this.gen) return;
      console.warn('motor', e);
      this.thinking.value = false;
      const ms = this.pos.moves();
      if (ms.length) { this.apply(ms[0]); this.next(); }
    }
  }
  /** Un final se da por logrado al coronar con ventaja decisiva o al sostener las tablas. */
  private goalMet(rivalScore?: number): Result | null {
    const { rule, color } = this.cfg, last = this.moves.at(-1);
    if (!rule || rivalScore === undefined || !last) return null;
    if (rule === 'corona' && promo(last) && rivalScore < -500) return { score: 1, winner: color, why: 'al coronar con ventaja decisiva' };
    if (rule === 'tablas' && this.moves.length >= 30 && Math.abs(rivalScore) < 120) return { score: 0.5, winner: null, why: 'defensa sostenida quince jugadas' };
    return null;
  }
  private pause(t0: number, ms: number): Promise<void> { return new Promise(r => setTimeout(r, Math.max(0, ms - (performance.now() - t0)))); }
  /** Las posiciones difíciles se piensan más; con poco reloj, menos. */
  private pace(d: number, book: boolean): number {
    const fast = (globalThis as any).__tempoFast;
    if (fast) return 0;
    let ms = book ? 450 : 400 + d * d * 2600 + Math.random() * 450;
    if (this.cfg.clock) { const left = this.clock[this.pos.turn], per = left / 28; ms = Math.min(ms, Math.max(150, per)); if (left > 240e3) ms *= 1.25; }
    return ms;
  }

  // ---------- Entrenador ----------
  private async advice(): Promise<void> {
    const g = ++this.gen, ply = this.moves.length;
    this.coach.value = { k: 'piensa' };
    const a = await advise(this.start, this.moves.slice()).catch(() => null);
    if (g !== this.gen || !a || this.moves.length !== ply) return;
    this.advised = { ply, a };
    const last = this.judgements.at(-1);
    const cause = findCause(this.judgements, ply - 2, a.score);
    this.coach.value = { k: 'consejo', a, hint: 0, shown: this.arrows && ply > 0 };
    // Si el problema viene de unas jugadas atrás, se señala la causa (justo después del error ya se explicó).
    if (cause && ply - cause.ply >= 6 && !(cause as any).told && last && last !== cause && last.lossW < 0.1) { (cause as any).told = true; this.coach.value = { k: 'causa', j: cause }; }
    if (state.value.settings.voice && this.coach.value.k === 'consejo') speak(a.intent);
  }
  /** Vuelve del aviso de causa al consejo normal. */
  resumeAdvice(): void { const a = this.advised; if (a && a.ply === this.moves.length) this.coach.value = { k: 'consejo', a: a.a, hint: 0, shown: this.arrows }; else if (this.myTurn) void this.advice(); }

  private async judgeMove(prior: Move[], m: Move, ply: number, over: boolean): Promise<void> {
    const g = ++this.gen, known = this.advised?.ply === ply ? this.advised.a.scored : undefined;
    this.coach.value = { k: 'nada' };
    const j = await judge(this.start, prior, m, known).catch(() => null);
    if (j) { this.judgements = this.judgements.filter(x => x.ply < ply); this.judgements.push(j); }
    if (over || g !== this.gen) return;
    if (j && (j.verdict === 'error' || j.verdict === 'grave')) {
      play('mal');
      noteTheme(j.theme, false);
      this.coach.value = { k: 'error', j, cause: null, showing: false };
      if (state.value.settings.voice) speak(j.text);
      return;
    }
    this.next();
  }
  /** Enseña en el tablero cómo castiga el rival el error. */
  async showPunishment(): Promise<void> {
    const c = this.coach.value;
    if (c.k !== 'error') return;
    const g = this.gen;
    this.coach.value = { ...c, showing: true };
    const p = this.pos.clone();
    for (const m of c.j.reply.slice(0, 4)) {
      await new Promise(r => setTimeout(r, 620));
      if (g !== this.gen || this.coach.value.k !== 'error') { this.demo.value = null; return; }
      p.make(m);
      play(isCapture(m) ? 'capturar' : 'mover');
      this.demo.value = { pos: p.clone(), last: m };
    }
    await new Promise(r => setTimeout(r, 1100));
    this.demo.value = null;
    if (g === this.gen && this.coach.value.k === 'error') this.coach.value = { ...this.coach.value, showing: false };
  }
  rethink(): void {
    this.demo.value = null;
    this.judgements = this.judgements.filter(j => j.ply < this.moves.length - 1);
    this.rewind(this.moves.length - 1);
  }
  accept(): void { this.gen++; this.demo.value = null; this.coach.value = { k: 'nada' }; this.next(); }
  nextHint(): void { const c = this.coach.value; if (c.k === 'consejo') { this.coach.value = { ...c, hint: Math.min(c.a.hints.length, c.hint + 1), shown: c.hint + 1 >= c.a.hints.length }; if (state.value.settings.voice) speak(c.a.hints[Math.min(c.hint, c.a.hints.length - 1)].text); } }
  reveal(): void { const c = this.coach.value; if (c.k === 'consejo') this.coach.value = { ...c, shown: true, hint: c.a.hints.length }; }

  // ---------- Deshacer, tablas, rendirse ----------
  get canUndo(): boolean {
    if (this.cfg.mode === 'local') return this.moves.length > 0;
    return (this.coached || this.cfg.mode !== 'rival') && this.moves.length > (this.cfg.color === this.firstTurn() ? 0 : 1);
  }
  private firstTurn(): Color { return this.start.split(' ')[1] === 'b' ? 1 : 0; }
  undo(): void {
    if (!this.canUndo) return;
    let n = this.moves.length - 1;
    if (this.cfg.mode !== 'local') while (n > 0 && ((this.firstTurn() + n) & 1) !== this.cfg.color) n--;
    this.rewind(n);
  }
  /** Vuelve a la posición antes de la jugada `ply` y sigue desde ahí. */
  rewind(ply: number): void {
    this.gen++;
    while (this.moves.length > ply) { this.pos.unmake(); this.moves.pop(); }
    this.judgements = this.judgements.filter(j => j.ply < ply);
    this.evals.length = Math.min(this.evals.length, ply >> 1);
    this.result.value = null; this.premove.value = null; this.promo.value = null; this.demo.value = null; this.thinking.value = false;
    this.coach.value = { k: 'nada' };
    this.view.value = this.moves.length;
    play('mover');
    this.bump(); this.store(); this.next();
  }
  resign(): void { const w = (this.cfg.mode === 'local' ? this.pos.turn ^ 1 : this.cfg.color ^ 1) as Color; this.end({ score: this.score(w), winner: w, why: 'por rendición' }); }
  /** Ofrece tablas; el rival decide según cómo vea la posición. */
  offerDraw(): boolean {
    if (this.cfg.mode === 'local') { this.end({ score: 0.5, winner: null, why: 'de común acuerdo' }); return true; }
    this.drawOffered.value = true;
    if (this.rival && acceptsDraw(this.pos, this.rival, this.evals.at(-1) ?? 0)) { this.end({ score: 0.5, winner: null, why: 'de común acuerdo' }); return true; }
    this.say.value = 'Prefiero seguir jugando.';
    this.lastSay = this.moves.length;
    return false;
  }

  private talk(k: keyof Rival['says'], force = false): void {
    const o = this.rival?.says[k] ?? (k === 'resign' ? this.rival?.says.lose : undefined);
    if (!o?.length || (!force && Math.random() < 0.35)) return;
    this.say.value = o[Math.floor(Math.random() * o.length)];
    this.lastSay = this.moves.length;
  }

  snapshot(): SavedGame {
    return {
      start: this.start, moves: this.moves.slice(), mode: this.cfg.mode, rival: this.cfg.rival, mind: this.cfg.mind, rivalElo: this.cfg.rivalElo, color: this.cfg.color, coach: this.cfg.coach,
      clock: this.cfg.clock, left: this.cfg.clock ? [...this.clock] : undefined, at: Date.now(), endId: this.cfg.endId, rule: this.cfg.rule,
    };
  }
  private store(): void {
    if (this.over) { if (state.value.current) update(s => { s.current = null; }); return; }
    if (this.moves.length) update(s => { s.current = this.snapshot(); });
  }
}
export const fromSaved = (g: SavedGame): Config => ({ ...g, coach: g.coach, clock: g.clock });
export { P, flags, rankOf };
