/** Revisión de una partida terminada: evaluaciones, momentos clave e historia en palabras. */
import { Position, type Color, type Move } from '../core/chess';
import type { Judgement } from '../coach/advise';
import { motifOf, type Theme } from '../coach/motifs';
import { cap, moveWords } from '../coach/words';
import { winP } from '../rivals/features';
import { bestLines, judgeWith, loadStockfish, type Evaled } from '../engine/client';
import { putGame, type GameRecord } from '../store/archive';
import { noteTheme } from '../store/state';
import { themeShort } from '../train/path';

export interface Moment { j: Judgement; good: boolean }
export interface Report { evals: number[]; js: Judgement[]; moments: Moment[]; story: string[]; accuracy: number; theme: Theme | null; times: number }

const running = new Map<string, { p: Promise<Report>; on: Set<(x: number) => void> }>();

/** Analiza la partida una sola vez; las llamadas simultáneas comparten el trabajo. */
export function reviewOf(g: GameRecord, progress?: (x: number) => void): Promise<Report> {
  if (g.review && g.evals) return Promise.resolve(report(g, g.review, g.evals));
  let r = running.get(g.id);
  if (!r) { const on = new Set<(x: number) => void>(); r = { on, p: analyse(g, x => on.forEach(f => f(x))).finally(() => running.delete(g.id)) }; running.set(g.id, r); }
  if (progress) r.on.add(progress);
  return r.p;
}

async function analyse(g: GameRecord, tell: (x: number) => void): Promise<Report> {
  await Promise.race([loadStockfish(), new Promise(res => setTimeout(res, 6000))]);
  const n = g.moves.length, p = new Position(g.start), lines: Evaled[][] = [], evals: number[] = [];
  // Presupuesto por posición: unos ocho segundos para una partida normal.
  const ms = Math.max(45, Math.min(110, 7000 / (n + 1)));
  for (let i = 0; i <= n; i++) {
    const o = p.outcome(), l = o ? [] : await bestLines(g.start, g.moves.slice(0, i), { ms });
    const s = o ? (o.kind === 'mate' ? -30000 : 0) : l[0]?.score ?? 0;
    lines.push(l); evals.push(p.turn === g.color ? s : -s);
    if (i < n) p.make(g.moves[i]);
    tell((i + 1) / (n + 1));
  }
  const js: Judgement[] = [], first = new Position(g.start).turn;
  for (let i = 0; i < n; i++) if (((i + first) & 1) === g.color && lines[i].length) js.push(await judgeWith(g.start, g.moves.slice(0, i), g.moves[i], lines[i], lines[i + 1]));
  const seen = !!g.review, done: GameRecord = { ...g, review: js, evals };
  g.review = js; g.evals = evals;
  await putGame(done);
  const r = report(done, js, evals);
  // Con entrenador los fallos ya se anotaron durante la partida.
  if (!seen && g.mode === 'rival' && g.rated) for (const m of r.moments) if (!m.good) noteTheme(m.j.theme, false);
  return r;
}

export function pickMoments(js: Judgement[], evals: number[], start: string, moves: Move[]): Moment[] {
  const bad = js.filter(j => j.lossW >= 0.06 && j.loss >= 70 && j.text).sort((a, b) => b.lossW - a.lossW), out: Judgement[] = [];
  // Dos fallos seguidos por lo mismo son un solo momento.
  for (const j of bad) if (out.length < 5 && !out.some(o => Math.abs(o.ply - j.ply) <= 2 && o.theme === j.theme)) out.push(j);
  let star: Judgement | null = null, best = 0.1;
  for (const j of js) {
    if (j.verdict !== 'mejor' || j.ply < 2) continue;
    const swing = winP(evals[j.ply]) - winP(evals[j.ply - 1]);
    if (swing <= best) continue;
    const p = new Position(start);
    for (let i = 0; i < j.ply; i++) p.make(moves[i]);
    if (motifOf(p, j.move)) { star = j; best = swing; }
  }
  const all = out.map(j => ({ j, good: false }));
  if (star) { if (all.length === 5) all.pop(); all.push({ j: star, good: true }); }
  return all.sort((a, b) => a.j.ply - b.j.ply);
}

/** Precisión de 0 a 100 a partir de la ventaja perdida en cada jugada. */
export const accuracyOf = (js: Judgement[]): number => (js.length ? Math.round(js.reduce((a, j) => a + Math.max(0, Math.min(100, 103.17 * Math.exp(-4.354 * j.lossW) - 3.17)), 0) / js.length) : 0);

function report(g: GameRecord, js: Judgement[], evals: number[]): Report {
  const moments = pickMoments(js, evals, g.start, g.moves), count = new Map<Theme, number>(), weight = new Map<Theme, number>();
  for (const j of js) if (j.lossW >= 0.06 && j.text) { count.set(j.theme, (count.get(j.theme) ?? 0) + 1); weight.set(j.theme, (weight.get(j.theme) ?? 0) + j.lossW); }
  const theme = [...weight].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return { evals, js, moments, accuracy: accuracyOf(js), theme, times: theme ? count.get(theme)! : 0, story: tell(g, js, evals, theme, theme ? count.get(theme)! : 0) };
}

const state = (e: number): 'gana' | 'mejor' | 'igual' | 'peor' | 'pierde' => (e > 300 ? 'gana' : e > 90 ? 'mejor' : e >= -90 ? 'igual' : e >= -300 ? 'peor' : 'pierde');

/** Cuenta la partida en pocas frases, desde el punto de vista del jugador. */
export function tell(g: Pick<GameRecord, 'start' | 'moves' | 'color' | 'rivalName' | 'result' | 'why' | 'opening'>, js: Judgement[], evals: number[], theme: Theme | null, times: number): string[] {
  const out: string[] = [], n = g.moves.length, p = new Position(g.start), at: { full: number; w: string }[] = [];
  for (const m of g.moves) { at.push({ full: p.full, w: moveWords(p, m) }); p.make(m); }
  const side = g.color ? 'negras' : 'blancas', plain = (w: string) => w.replace(/, jaque$/, '');
  // La apertura llega hasta la jugada diez o hasta el primer vuelco.
  let op = Math.min(n, 20);
  for (let i = 1; i < op; i++) if (Math.abs(winP(evals[i]) - winP(evals[i - 1])) >= 0.12) { op = i - 1; break; }
  const how = { gana: 'saliste de la apertura con ventaja decisiva', mejor: 'saliste de la apertura algo mejor', igual: 'la apertura terminó igualada', peor: 'la apertura te dejó algo peor', pierde: 'la apertura te dejó en apuros' }[state(evals[op] ?? 0)];
  const name = g.opening ? ` ${/^(Gambito|Juego|Giuoco|Sistema|Ataque)/.test(g.opening) ? 'un' : 'una'} ${g.opening}` : '';
  out.push(`Jugaste con ${side}${name}${op >= 8 ? ` y ${how}` : ''}.`.replace('una Apertura del', 'la Apertura del').replace('una Defensa abierta', 'una partida abierta'));
  const mine = js.filter(j => j.lossW >= 0.1).sort((a, b) => b.lossW - a.lossW)[0];
  let gift = -1, best = 0.12;
  const first = new Position(g.start).turn;
  for (let i = 0; i < n; i++) if (((i + first) & 1) !== g.color) { const d = winP(evals[i + 1]) - winP(evals[i]); if (d > best) { best = d; gift = i; } }
  const lines: { ply: number; t: string }[] = [];
  if (mine) {
    const a = state(mine.before), b = state(mine.after);
    const how2 = a !== b && (b === 'pierde' || b === 'peor') ? (a === 'gana' || a === 'mejor' ? 'se te escapó la ventaja' : 'la partida se torció') : a === 'gana' && b !== 'gana' ? 'dejaste escapar una ventaja grande' : 'perdiste terreno';
    lines.push({ ply: mine.ply, t: `En la jugada ${at[mine.ply].full} ${how2} con ${plain(at[mine.ply].w)}. ${mine.text}` });
  }
  if (gift >= 0) {
    const b = evals[gift + 1];
    lines.push({ ply: gift, t: `${g.rivalName} falló en la jugada ${at[gift].full} con ${plain(at[gift].w)}${state(b) === 'gana' ? ' y te dejó la partida en bandeja' : b > 90 ? ' y pasaste a mandar' : ' y volviste a la partida'}.` });
  }
  lines.sort((a, b) => a.ply - b.ply).forEach(l => out.push(l.t));
  if (!mine && gift < 0 && n > 20) out.push('Ninguno cometió errores graves: la diferencia se hizo poco a poco.');
  const last = at[n - 1]?.full ?? 1;
  out.push(g.result === 1 ? `Ganaste ${g.why} en la jugada ${last}.` : g.result === 0.5 ? `Acabó en tablas ${g.why}, en la jugada ${last}.` : `Perdiste ${g.why} en la jugada ${last}.`);
  const end = evals[n] ?? 0;
  if (g.result === 0 && g.why === 'por rendición' && end > -120) out.push(end > 120 ? 'Ojo: al rendirte ibas ganando. Antes de abandonar, cuenta las piezas de los dos.' : 'Al rendirte la partida seguía igualada: aún quedaba mucho por jugar.');
  if (theme && times > 1) out.push(`Lo que más se repitió: ${themeShort(theme)}, ${times} veces.`);
  return out.map(cap);
}

/** Tema con ejercicios más cercano al fallo. */
export const practiceTheme = (t: Theme): Theme => (t === 'defensa' ? 'colgada' : t);
export type { Color };
