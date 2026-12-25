import { useEffect, useState } from 'preact/hooks'
import { Bar, Icon, IconBtn, Row, ago } from './kit.tsx'
import { go } from './router.ts'
import { LineChart } from './chart.tsx'
import { useS, addDays, dayKey, type GameRec } from '../state/store.ts'
import { ACHS, streakNow, weakest, weekSummary } from '../state/progress.ts'
import { games as all } from '../state/backup.ts'
import { THEMES } from '../content/themes.ts'
import { NAMES_R } from '../content/names.ts'
import { RIVALS } from '../content/rivals.ts'

const RES = (g: GameRec) => g.mode === 'dos' ? (g.res === 1 ? 'Ganan blancas' : g.res === 0 ? 'Ganan negras' : 'Tablas') : g.res === 1 ? 'Victoria' : g.res === 0 ? 'Derrota' : 'Tablas'
export const who = (g: GameRec) => g.mode === 'dos' ? 'Dos jugadores' : g.mode === 'amigo' ? 'Con un amigo' : g.mode === 'pos' ? 'Posición contra el motor' : `Contra ${NAMES_R[g.rival] ?? 'el motor'}`
export function Progress(_: { arg: string }) {
  const s = useS(), [gs, setGs] = useState<GameRec[] | null>(null), [more, setMore] = useState(6), [allAch, setAll] = useState(false), log = s.eloLog.slice(-60), w = weekSummary(s), weak = weakest(s, 3), st = streakNow(s), today = dayKey()
  useEffect(() => { void all().then(setGs) }, [])
  const ys = log.map(e => e[1]), pad = 40, wd = (new Date().getDay() + 6) % 7, cells = Array.from({ length: 28 }, (_, i) => addDays(today, i - 21 - wd)), got = ACHS.filter(a => s.ach[a.id]), list = allAch ? ACHS : [...got.slice(-2), ...ACHS.filter(a => !s.ach[a.id]).slice(0, 2)], rated = s.eloLog.length, near = RIVALS.reduce((a, r) => Math.abs(r.elo - s.elo) < Math.abs(a.elo - s.elo) ? r : a), top = weak[0]
  return <div class="scr"><div class="wrap">
    <header class="top"><h1>Progreso</h1><IconBtn n="settings" label="Ajustes" c="r" onClick={() => go('ajustes')} /></header>
    <section style="padding-top:8px"><div style="display:flex;align-items:flex-end;gap:12px"><div class="big">{s.elo}</div><p class="mute" style="padding-bottom:6px">{rated ? <>Elo{w.elo ? <b class={`b ${w.elo > 0 ? 'ok' : ''}`}> {w.elo > 0 ? '+' : '−'}{Math.abs(w.elo)} esta semana</b> : ''}</> : 'Elo de partida'}</p></div>
      <p class="mute sm" style="margin:6px 0 10px">{rated ? `Al nivel de ${near.name}${s.peak > s.elo ? ` · tu mejor marca: ${s.peak}` : ''}` : 'Juega una partida puntuada para empezar a medirlo.'}</p>
      {log.length > 1 && <LineChart height={112} min={Math.min(...ys) - pad} max={Math.max(...ys) + pad} pts={log.map(e => ({ y: e[1], label: `${e[1]} · ${ago(e[0])}` }))} label={`Evolución del Elo: de ${ys[0]} a ${ys[ys.length - 1]} en ${ys.length} partidas`} />}</section>
    <div class="stat" style="margin-top:16px"><div><b>{s.games}</b><span>{s.games === 1 ? 'partida' : 'partidas'}</span></div><div><b>{s.pzN}</b><span>ejercicios</span></div><div><b>{s.pz}</b><span>nivel táctico</span></div></div>
    <h3 class="sec-t">Qué corregir</h3>
    {weak.length ? <>{weak.map(x => <Row key={x.theme} icon="target" title={THEMES[x.theme].name} sub={x.games > .3 ? `${x.pct !== null ? `Aciertas ${Math.round(x.pct * 100)} % en ejercicios, pero a` : 'A'}parece en tus partidas` : `Aciertas ${Math.round((x.pct ?? 0) * 100)} % en ejercicios`} onClick={() => go('ejercicio-tema.' + x.theme)} />)}<button class="btn" style="margin-top:10px" onClick={() => go('ejercicio-tema.' + top.theme)}>Practicar {THEMES[top.theme].short}</button></> : <p class="mute" style="padding:8px 0">Todavía no hay un patrón claro. Revisa una partida y aquí verás los temas que más puntos te cuestan.</p>}
    <h3 class="sec-t">Tus partidas</h3>
    {gs && !gs.length && <p class="mute" style="padding:8px 0">Aquí quedarán guardadas, listas para revisar.</p>}
    {gs?.slice(0, more).map(g => <Row key={g.id} title={<>{who(g)} <span style="display:inline" class={g.mode === 'dos' ? 'mute' : g.res === 1 ? 'ok' : g.res === 0 ? 'bad' : 'mute'}>{RES(g)}</span></>} sub={`${ago(g.at)} · ${Math.ceil(g.moves.length / 2)} jugadas${g.delta ? ` · ${g.delta > 0 ? '+' : '−'}${Math.abs(g.delta)}` : ''}${g.review ? ` · precisión ${g.review.acc[0]} %` : ''}`} onClick={g.moves.length > 3 ? () => go('revision-' + g.id) : undefined} />)}
    {gs && gs.length > more && <button class="btn txt" onClick={() => setMore(more + 20)}>Ver más partidas</button>}
    <h3 class="sec-t">Constancia</h3>
    <p class="mute sm">{st ? `${st} ${st === 1 ? 'día' : 'días'} de racha${s.best > st ? `, tu máximo es ${s.best}` : ''}. ` : 'Un rato corto cada día es lo que más ayuda. '}{s.shield > 0 ? `Protección: ${s.shield === 1 ? 'un día' : `${s.shield} días`} de descanso sin perderla.` : 'La protección vuelve con cinco días seguidos.'}</p>
    <div class="cal" role="img" aria-label={`Últimas cuatro semanas: ${cells.filter(d => (s.days[d] ?? 0) > 0).length} días con actividad`}>{['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(d => <span key={d}>{d}</span>)}{cells.map(d => <i key={d} title={d} class={d > today ? 'f' : (s.days[d] ?? 0) > 0 ? 'on' : s.days[d] === -1 ? 'sh' : ''} data-t={d === today ? '' : undefined}>{s.days[d] === -1 ? <Icon n="shield-check" /> : +d.slice(8)}</i>)}</div>
    <Row icon="calendar-week" title="Tu semana" sub={w.active ? `${w.active} ${w.active === 1 ? 'día activo' : 'días activos'}, ${w.games} ${w.games === 1 ? 'partida puntuada' : 'partidas puntuadas'}${w.elo ? ` y ${w.elo > 0 ? '+' : '−'}${Math.abs(w.elo)} de Elo` : ''}` : 'Aún sin actividad estos siete días'} />
    <div style="display:flex;align-items:center;gap:12px" class="sec-t"><h3 style="flex:1">Logros</h3><span class="mute sm">{got.length} de {ACHS.length}</span></div><div style="margin:8px 0"><Bar v={got.length / ACHS.length} label="Logros" /></div>
    {list.map(a => <Row key={a.id} icon={a.icon} ac={!!s.ach[a.id]} title={a.name} sub={s.ach[a.id] ? `Conseguido ${ago(s.ach[a.id])}` : a.how} />)}
    {!allAch && <button class="btn txt" onClick={() => setAll(true)}>Ver todos los logros</button>}
  </div></div>
}
