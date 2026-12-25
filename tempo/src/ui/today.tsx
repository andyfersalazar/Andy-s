import { useEffect, useState } from 'preact/hooks'
import { Bar, Check, Icon, IconBtn, Mini, Row } from './kit.tsx'
import { go } from './router.ts'
import { S, set, useS, dayKey, dayNumber } from '../state/store.ts'
import { band, bandOf, ref, type Pz } from '../content/puzzles.ts'
import { due, streakNow, weakest } from '../state/progress.ts'
import { THEMES } from '../content/themes.ts'
import { START, Position } from '../core/chess.ts'
import { nextStage } from '../content/path.ts'
import { NAMES_R } from '../content/names.ts'
import { Intro } from './intro.tsx'

/** El reto se fija una vez al día para que no cambie si sube el nivel. */
export async function dailyPuzzle(): Promise<Pz | undefined> {
  const d = dayKey(), saved = S.dq?.d === d ? S.dq.ref : ''
  if (saved) { const [b, id] = saved.split(':'), p = (await band(+b)).find(x => x.id === id); if (p) return p }
  const l = await band(bandOf(S.pz)), p = l[(dayNumber() * 2654435761 >>> 0) % l.length]
  if (p) set(s => { s.dq = { d, ref: ref(p) } })
  return p
}
export function shown(p: Pz) { const q = new Position(p.fen); q.make(q.find(p.moves[0]) as number); return q.fen() }

export function Today(_: { arg: string }) {
  const s = useS(), [pz, setPz] = useState<Pz | null>(null), [err, setErr] = useState(false)
  const today = dayKey(), done = s.daily[today], live = s.live, stage = nextStage(s), weak = weakest(s, 1)[0], rep = due(s).length
  useEffect(() => { dailyPuzzle().then(p => p && setPz(p)).catch(() => setErr(true)) }, [today, s.intro])
  if (!s.intro) return <Intro />
  const mode = live ? 'live' : !done && !err ? 'daily' : 'next'
  const played = s.played === today, trained = s.plan?.d === today && s.plan.n >= 5
  const theme = weak?.theme ?? 'hangingPiece'
  const fen = mode === 'live' ? liveFen(live!) : pz ? shown(pz) : START, flip = mode === 'live' ? live!.color === 1 : pz ? new Position(shown(pz)).turn === 1 : false
  const act = mode === 'live' ? () => go('partida') : mode === 'daily' ? () => go('ejercicio-reto') : () => go(stage.go)
  const plan = [
    { on: !!done, t: 'Reto del día', d: done ? (done === 'ok' ? 'Resuelto a la primera' : 'Visto. Volverá en tu repaso') : 'Una posición, una jugada', go: 'ejercicio-reto' },
    { on: trained, t: rep ? `Repaso: ${rep} ${rep === 1 ? 'ejercicio' : 'ejercicios'}` : `5 ejercicios de ${THEMES[theme].short}`, d: rep ? 'Los que fallaste, justo a tiempo' : weak ? (weak.games > .3 ? 'Es lo que más te cuesta en tus partidas' : 'Tu tema más flojo ahora mismo') : 'El fallo más común al empezar', go: rep ? 'ejercicio-repaso' : 'ejercicio-tema.' + theme },
    { on: played, t: 'Una partida', d: 'Pon en práctica lo de hoy', go: 'jugar' },
  ]
  const n = plan.filter(p => p.on).length, st = streakNow(s)
  return <div class="scr"><div class="wrap">
    <header class="top"><h1>Hoy</h1>{st > 0 && <span class="pill" aria-label={`Racha de ${st} días`}><Icon n={s.days[today] ? 'flame-f' : 'flame'} c={s.days[today] ? 'ok' : ''} />{st}</span>}<IconBtn n="settings" label="Ajustes" c="r" onClick={() => go('ajustes')} /></header>
    <section class="hero">
      {mode === 'next'
        ? <><div class="mini"><Mini fen={stage.fen ?? START} label="Siguiente paso" /></div><div><h2>{stage.title}</h2><p class="mute">{stage.sub}</p></div><button class="btn" onClick={act}>{stage.cta}</button></>
        : <><button class="mini" aria-label={mode === 'live' ? 'Volver a la partida' : 'Abrir el reto del día'} onClick={act}><Mini fen={fen} flip={flip} last={mode === 'daily' && pz ? [pz.moves[0].slice(0, 2), pz.moves[0].slice(2, 4)] : undefined} /></button>
          {mode === 'live' ? <div><h2>{live!.mode === 'dos' ? 'Partida a medias' : `Contra ${NAMES_R[live!.rival] ?? 'tu rival'}`}</h2><p class="mute">Jugada {Math.floor(live!.moves.length / 2) + 1}. La dejaste a medias.</p></div>
            : <div><h2>Reto del día</h2><p class="mute">{pz ? `Juegan ${flip ? 'negras' : 'blancas'}. Encuentra la mejor jugada.` : 'Preparando la posición…'}</p></div>}
          <button class="btn" onClick={act} disabled={mode === 'daily' && !pz}>{mode === 'live' ? 'Seguir jugando' : 'Resolver'}</button></>}
    </section>
    <div style="display:flex;align-items:center;gap:12px;margin-top:24px"><h3 style="flex:1">Plan de hoy</h3><span class="mute sm">{n} de 3</span></div>
    <div style="margin:8px 0 4px"><Bar v={n / 3} label="Plan de hoy" /></div>
    {plan.map(p => <Row key={p.t} lead={<Check on={p.on} />} title={p.t} sub={p.d} onClick={() => go(p.go)} />)}
    {mode !== 'next' && <><h3 class="sec-t">En tu camino</h3><Row icon="route" ac title={stage.title} sub={stage.sub} onClick={() => go(stage.go)} /></>}
  </div></div>
}
export function liveFen(l: NonNullable<typeof S.live>) { const p = new Position(l.fen ?? START); for (const u of l.moves) { const m = p.find(u); if (!m || !p.make(m)) break } return p.fen() }
