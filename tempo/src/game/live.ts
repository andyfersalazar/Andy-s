/** La partida abierta y lo que ocurre al terminarla. */
import { signal } from '@preact/signals';
import type { Color } from '../core/chess';
import { putGame, type GameRecord } from '../store/archive';
import { dayKey } from '../store/days';
import { logDay, newElo, noteTheme, passStep, planDone, state, update } from '../store/state';
import { rivalById } from '../rivals/rivals';
import { openingName } from '../data/names';
import { grant, type Badge } from './badges';
import { levelOf } from './levels';
import { Session, fromSaved, type Config, type Result } from './session';

export const live = signal<Session | null>(null);
export interface Outro { rec: GameRecord; delta: number; levelUp: string | null; firstWin: boolean; badges: Badge[] }
export const outro = signal<Outro | null>(null);

export function startGame(cfg: Config): Session {
  live.value?.dispose();
  outro.value = null;
  const s = new Session(cfg);
  s.onEnd = r => finish(s, r);
  live.value = s;
  s.begin();
  return s;
}
export function resumeGame(): boolean { const g = state.value.current; if (!g) return false; startGame(fromSaved(g)); return true; }

export function playRival(id: string, o: Partial<Config> = {}): Session {
  const r = rivalById(id), st = state.value;
  const color = o.color ?? ((Math.random() < 0.5 ? 0 : 1) as Color);
  return startGame({ mode: 'rival', rival: id, color, coach: true, clock: null, ...(id === 'eco' ? { mind: Math.max(300, Math.min(2800, st.elo)), rivalElo: st.elo } : { rivalElo: r.elo }), ...o });
}

function finish(s: Session, r: Result): void {
  const c = s.cfg;
  if (c.mode === 'final' || c.mode === 'posicion') {
    outro.value = null;
    const won = c.rule === 'tablas' ? r.score >= 0.5 : r.score === 1;
    if (c.endId && won) { if (c.mode === 'final') { passStep('final-' + c.endId); planDone('final-' + c.endId); } else update(x => { x.custom = x.custom.map(p => (p.id === c.endId ? { ...p, solved: true } : p)); }); }
    logDay({ lessons: 1 });
    return;
  }
  if (s.moves.length < 2) { outro.value = null; return; }
  const before = state.value, rival = s.rival, rated = !c.coach && c.mode === 'rival', rElo = c.rivalElo ?? rival?.elo;
  let delta = 0, firstWin = false;
  if (rated && rElo) {
    const n = newElo(before.elo, before.eloGames, rElo, r.score);
    delta = n - before.elo;
    update(x => { x.elo = n; x.eloGames++; x.peak = Math.max(x.eloGames > 1 ? x.peak : n, n); x.eloLog = [...x.eloLog, [dayKey(), n] as [string, number]].slice(-400); });
  }
  if (rival) {
    const w = before.rivals[rival.id] ?? [0, 0, 0];
    firstWin = r.score === 1 && !w[0] && rival.id !== 'eco';
    update(x => { x.rivals = { ...x.rivals, [rival.id]: [w[0] + +(r.score === 1), w[1] + +(r.score === 0.5), w[2] + +(r.score === 0)] }; if (r.score === 1) x.path = { ...x.path, ['rival-' + rival.id]: x.path['rival-' + rival.id] ?? dayKey() }; });
  }
  logDay({ games: 1, wins: r.score === 1 ? 1 : 0, ms: Math.min(36e5, Date.now() - s.startedAt) });
  // Los aciertos en temas con errores previos cuentan como mejora.
  for (const j of s.judgements) if (j.verdict === 'mejor' && before.weak[j.theme] && j.theme !== 'defensa') noteTheme(j.theme, true);
  const rec: GameRecord = {
    id: Date.now().toString(36), at: Date.now(), start: s.start, moves: s.moves.slice(), color: c.color, rival: rival?.id, rivalName: rival?.name ?? 'Dos jugadores', rivalElo: rElo,
    result: r.score, why: r.why, rated, eloAfter: rated ? state.value.elo : undefined, eloDelta: rated ? delta : undefined, mode: c.mode, opening: openingName(s.moves),
  };
  void putGame(rec);
  // Las puntuadas se analizan solas: así el plan de mañana conoce los fallos reales.
  if (rated && rec.moves.length > 7) setTimeout(() => void import('./review').then(m => m.reviewOf(rec)).catch(() => {}), 900);
  const a = levelOf(before.elo), b = levelOf(state.value.elo);
  outro.value = { rec, delta, levelUp: b.i > a.i ? b.name : null, firstWin, badges: grant() };
}
