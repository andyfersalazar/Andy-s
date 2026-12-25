import { useEffect, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { Avatar, Icon, Item, cls, openSheet } from '../ui/kit';
import { Chart } from '../ui/chart';
import { go } from '../ui/router';
import { BADGES } from '../game/badges';
import { levelOf } from '../game/levels';
import { practiceTheme } from '../game/review';
import { rivalById } from '../rivals/rivals';
import { allGames, type GameRecord } from '../store/archive';
import { addDays, dayKey, parseDay, weekStart } from '../store/days';
import { liveStreak, state, weakThemes, type State } from '../store/state';
import { THEME_NAMES } from '../coach/motifs';
import { themeShort } from '../train/path';

const many = (n: number, a: string, b: string): string => `${n} ${n === 1 ? a : b}`;
/** Resumen de la semana que empieza en `from`. */
export function weekOf(s: State, from: string): { days: number; games: number; wins: number; puzzles: number; solved: number; lessons: number; elo: number | null } {
  const ds = Array.from({ length: 7 }, (_, i) => s.days[addDays(from, i)]).filter(Boolean), sum = (k: 'games' | 'wins' | 'puzzles' | 'solved' | 'lessons') => ds.reduce((a, d) => a + d[k], 0);
  const prev = Object.keys(s.days).filter(d => d < from).sort().at(-1), last = ds.at(-1)?.elo;
  return { days: ds.length, games: sum('games'), wins: sum('wins'), puzzles: sum('puzzles'), solved: sum('solved'), lessons: sum('lessons'), elo: prev && last !== undefined && s.days[prev].elo !== undefined ? last - s.days[prev].elo! : null };
}
export function weekText(w: ReturnType<typeof weekOf>): string {
  if (!w.days) return 'Todavía no has practicado esta semana.';
  const a: string[] = [];
  if (w.games) a.push(`${many(w.games, 'partida', 'partidas')} (${many(w.wins, 'ganada', 'ganadas')})`);
  if (w.puzzles) a.push(`${many(w.puzzles, 'ejercicio', 'ejercicios')} con ${Math.round((w.solved / w.puzzles) * 100)} % de acierto`);
  if (w.lessons) a.push(many(w.lessons, 'lección o final', 'lecciones y finales'));
  return `${many(w.days, 'día', 'días')} de práctica: ${a.length ? a.join(', ').replace(/, ([^,]*)$/, ' y $1') : 'un rato'}.`;
}

export default function Progreso(): JSX.Element {
  const s = state.value, [games, setGames] = useState<GameRecord[]>([]), [all, setAll] = useState(false);
  useEffect(() => { void allGames().then(setGames); }, []);
  const lv = levelOf(s.elo), log = s.eloLog.slice(-60), k = dayKey(), mon = weekStart(k), st = liveStreak(s.streak), w = weakThemes(s).map(practiceTheme).filter((t, i, a) => a.indexOf(t) === i).slice(0, 3), wk = weekOf(s, mon), past = weekOf(s, addDays(mon, -7));
  const got = BADGES.filter(b => s.badges[b.id]), ys = log.map(x => x[1]), lo = Math.floor((Math.min(...ys) - 20) / 50) * 50, hi = Math.ceil((Math.max(...ys) + 20) / 50) * 50;
  return (
    <div>
      <header class="head"><h1>Progreso</h1><button class="ib" aria-label="Ajustes" onClick={() => go('ajustes')}><Icon n="settings" /></button></header>
      <div class="mt12">
        <p class="big num" aria-label={`Elo ${s.elo}`}>{s.elo}</p>
        <p class="mt8"><b>{lv.name}</b> <span class="mute">{s.eloGames ? (lv.next ? `a ${lv.next - s.elo} puntos del siguiente nivel` : 'el nivel más alto') : 'Elo estimado. Juega una puntuada para medirlo.'}</span></p>
      </div>
      {ys.length > 1 && <div class="mt24"><Chart h={104} ys={ys} lo={lo} hi={hi} end ticks={[[lo, String(lo)], [hi, String(hi)]]} label={`Elo en las últimas ${ys.length} partidas puntuadas: de ${ys[0]} a ${s.elo}. Máximo ${s.peak}.`} tip={i => `${ys[i]}, ${parseDay(log[i][0]).toLocaleDateString('es', { day: 'numeric', month: 'short' })}`} />
        <p class="small mute mt8">{many(s.eloGames, 'partida puntuada', 'partidas puntuadas')}. Tu máximo: {s.peak}.</p></div>}
      <button class="btn mt16" onClick={() => go(w[0] ? 'ejercicios-tema-' + w[0] : 'jugar')}>{w[0] ? `Practicar ${themeShort(w[0])}` : 'Jugar una partida'}</button>

      <section class="sec"><h2>Qué corregir</h2>
        {w.length ? w.map(t => <Item key={t} icon="target-arrow" title={THEME_NAMES[t]} sub={`${many(s.weak[t]?.miss ?? 1, 'fallo', 'fallos')}, ${many(s.weak[t]?.ok ?? 0, 'acierto', 'aciertos')}`} onClick={() => go('ejercicios-tema-' + t)} />) : <p class="mute">Cuando juegues y revises partidas, aquí verás lo que más se te escapa.</p>}
      </section>

      <section class="sec"><h2>Esta semana</h2>
        <div class="week mt12">{['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d, i) => { const dk = addDays(mon, i), on = !!s.days[dk], sh = s.streak.used.includes(dk); return <div key={d} class={cls(on && 'on', sh && 'sh', dk === k && 'now')}><i>{on ? <Icon n="check" s={18} /> : sh ? <Icon n="shield-check" s={18} /> : null}</i>{d}<span class="sr">{on ? 'practicaste' : sh ? 'día protegido' : 'sin práctica'}</span></div>; })}</div>
        <p class="mt16">{weekText(wk)}{wk.elo ? ` Tu Elo ${wk.elo > 0 ? 'subió' : 'bajó'} ${Math.abs(wk.elo)} puntos.` : ''}</p>
        {past.days > 0 && <p class="mute small mt8">La semana pasada: {weekText(past).toLowerCase()}</p>}
        <p class="mute small mt8">{st.count ? `Racha de ${many(st.count, 'día', 'días')}. ` : 'Sin racha en marcha. '}{s.streak.shields ? `Tienes ${many(s.streak.shields, 'protección', 'protecciones')}: si faltas un día, no la pierdes.` : 'Ganarás una protección al completar siete días seguidos.'}</p>
      </section>

      <section class="sec"><h2>Partidas</h2>
        {games.length ? (all ? games : games.slice(0, 4)).map(g => <Item key={g.id} lead={g.rival ? <Avatar r={rivalById(g.rival)} s={40} /> : <span class="item-i"><Icon n="users" /></span>} title={`${g.mode === 'local' ? 'Dos jugadores' : g.result === 1 ? 'Victoria contra ' + g.rivalName : g.result ? 'Tablas con ' + g.rivalName : 'Derrota contra ' + g.rivalName}`} sub={`${new Date(g.at).toLocaleDateString('es', { day: 'numeric', month: 'short' })}, ${many(Math.ceil(g.moves.length / 2), 'jugada', 'jugadas')}${g.eloDelta !== undefined ? `, ${g.eloDelta >= 0 ? '+' : ''}${g.eloDelta} de Elo` : g.mode === 'rival' ? ', con entrenador' : ''}`} onClick={() => go('revision-' + g.id)} />) : <p class="mute">Tus partidas quedarán aquí para repasarlas.</p>}
        {games.length > 4 && !all && <button class="btn bare" onClick={() => setAll(true)}>Ver las {games.length}</button>}
      </section>

      <section class="sec"><h2>Logros</h2><p class="mute small">{got.length} de {BADGES.length}</p>
        <ul class="badges mt16">{BADGES.map(b => <li key={b.id} class={s.badges[b.id] ? 'on' : ''}><button class="badge" onClick={() => openSheet(b.name, () => <p class="lead" style={{ padding: '4px 0 12px' }}>{b.how}. {s.badges[b.id] ? `Conseguido el ${parseDay(s.badges[b.id]).toLocaleDateString('es', { day: 'numeric', month: 'long' })}.` : ''}</p>)}><i><Icon n={b.icon} s={26} /></i>{b.name}<span class="sr">{s.badges[b.id] ? ', conseguido' : ', pendiente'}</span></button></li>)}</ul>
      </section>
    </div>
  );
}
