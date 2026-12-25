import { useEffect, useReducer, useRef, useState } from 'preact/hooks'
import { Icon, IconBtn, Live, Row, Sheet, burst, copyText, nf, pieceImg, toast, usePromo } from './kit.tsx'
import { go, back } from './router.ts'
import { Match, newGame } from './match.ts'
import { Face } from './faces.tsx'
import { S, set } from '../state/store.ts'
import { Position } from '../core/chess.ts'
import { cap, sanEs } from '../core/notation.ts'
import { voice } from '../coach/live.ts'
import { still } from '../board/board.ts'
import { RIVALS } from '../content/rivals.ts'

const WHY: Record<string, string> = { mate: 'por jaque mate', ahogado: 'por ahogado: no quedaban jugadas legales', material: 'por falta de material para dar mate', repeticion: 'por repetición de la posición', cincuenta: 'por 50 jugadas sin capturas ni peones', abandono: 'por abandono', tiempo: 'por tiempo', acuerdo: 'de mutuo acuerdo' }
const fmt = (ms: number) => { const s = Math.max(0, ms) / 1000; return s < 10 ? s.toFixed(1).replace('.', ',') : `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}` }
function Took({ m, c }: { m: Match; c: 0 | 1 }) { // piezas que ha capturado el color c
  const t = m.g.captured()[c ^ 1].sort((a, b) => b - a), v = (x: number[]) => x.reduce((s, k) => s + [0, 1, 3, 3, 5, 9][k], 0), d = v(m.g.captured()[c ^ 1]) - v(m.g.captured()[c])
  return <span class="cap-m" aria-label={t.length ? `Ha capturado ${t.length}` : undefined}>{t.map((k, i) => <i key={i} style={{ backgroundImage: pieceImg((c ? 'w' : 'b') + ' pnbrq'[k]) }} />)}{d > 0 && <em>+{d}</em>}</span>
}
export function GameScreen(_: { arg: string }) {
  const [, up] = useReducer((n: number) => n + 1, 0), [promo, ask] = usePromo(), [sheet, setSheet] = useState<'' | 'menu' | 'rendirse' | 'fin'>(''), [flip, setFlip] = useState(false), mr = useRef<Match>()
  if (!mr.current && S.live) { mr.current = new Match(S.live) }
  const m = mr.current
  useEffect(() => {
    if (!m) { go('jugar', true); return }
    m.on = () => up(0); m.askPromo = ask; m.start(); up(0)
    const vis = () => { if (document.hidden) set(() => {}) }; document.addEventListener('visibilitychange', vis)
    const key = (e: KeyboardEvent) => { if (e.altKey && e.key === 'ArrowLeft') m.look(-1); else if (e.altKey && e.key === 'ArrowRight') m.look(1) }; addEventListener('keydown', key)
    return () => { m.destroy(); document.removeEventListener('visibilitychange', vis); removeEventListener('keydown', key) }
  }, [])
  useEffect(() => { if (m?.over && m.rec) { const t = setTimeout(() => setSheet('fin'), m.over.why === 'mate' ? 1150 : 350); return () => clearTimeout(t) } }, [m?.over])
  if (!m) return null
  const bottom = (m.me ^ +flip) as 0 | 1, top = (bottom ^ 1) as 0 | 1, rated = m.mode === 'rated', q = S.settings.coach === 'preguntas'
  const Who = ({ c }: { c: 0 | 1 }) => {
    const mine = !m.two && c === m.me, on = m.turn === c && !m.over, t = m.time?.[c ? 'b' : 'w']
    return <div class="who">{!mine && !m.two && <Face r={m.rival} s={38} />}
      <div class="n"><b>{m.two ? (c ? 'Negras' : 'Blancas') : mine ? 'Tú' : m.rival.name}</b> {!m.two && m.mode !== 'pos' && <span style="display:inline" class="mute">{mine ? nf(S.elo) : m.rival.elo || ''}</span>} <Took m={m} c={c} />
        {!mine && !m.two && <span>{m.bubble ? `«${m.bubble}»` : m.thinking ? 'Pensando…' : m.rival.style}</span>}</div>
      {t !== undefined && <span class={`clk ${on ? 'on' : ''} ${t < 20000 ? 'low' : ''}`} role="timer">{fmt(t)}</span>}</div>
  }
  return <div class="play">
    <div style="display:flex;align-items:center;gap:2px" class="who"><IconBtn n="chevron-left" label="Salir (la partida se guarda)" c="l" onClick={() => back('jugar')} /><div style="flex:1"><Who c={top} /></div></div>
    <Live ready={b => m.attach(b)} cb={m.callbacks()} flip={bottom === 1} />
    <Who c={bottom} />
    <div class="panel" aria-live="polite">{m.mode === 'coach' ? <Coach m={m} q={q} up={() => up(0)} /> : <Quiet m={m} />}</div>
    <div class="acts">
      {!rated && <button onClick={() => m.undo()} disabled={!m.g.ply || (m.g.ply < 2 && !m.two && m.me === 1)}><Icon n="arrow-back-up" />Deshacer</button>}
      {rated && <button onClick={() => { const r = m.offerDraw(); if (r) { m.bubble = r; up(0) } }} disabled={!!m.over || (m.g.ply < 10)}><Icon n="heart-handshake" />{m.g.claimable() ? 'Reclamar' : 'Tablas'}</button>}
      <button onClick={() => m.look(-1)} disabled={!m.g.ply || m.view === 0} aria-label="Jugada anterior"><Icon n="chevron-left" />Atrás</button>
      <button onClick={() => m.look(1)} disabled={m.view < 0} aria-label="Jugada siguiente"><Icon n="chevron-right" />Adelante</button>
      {rated && <button onClick={() => setSheet('rendirse')} disabled={!!m.over}><Icon n="flag" />Rendirse</button>}
      <button onClick={() => setSheet('menu')}><Icon n="dots" />Más</button>
    </div>
    {promo}
    {sheet === 'rendirse' && <Sheet label="Rendirse" onClose={() => setSheet('')}><div class="gap cen"><h2>¿Te rindes?</h2><p class="mute">Contará como derrota{rated ? ' y afectará a tu Elo' : ''}.</p><button class="btn" onClick={() => setSheet('')}>Seguir luchando</button><button class="btn red" onClick={() => { setSheet(''); m.resign() }}>Rendirme</button></div></Sheet>}
    {sheet === 'menu' && <Sheet label="Opciones de partida" onClose={() => setSheet('')}>
      <Row icon="arrows-exchange" title="Girar el tablero" onClick={() => { setFlip(!flip); setSheet('') }} end={<></>} />
      {m.mode === 'coach' && <Row icon="bulb" title="Estilo del entrenador" sub={q ? 'Con preguntas y pistas' : 'Con flechas'} end={<span class="sm b" style="color:var(--accent)">Cambiar</span>} onClick={() => { set(s => { s.settings = { ...s.settings, coach: q ? 'flechas' : 'preguntas' } }); m.hint = 0; m.marks(); up(0) }} />}
      {!m.over && !rated && <Row icon="heart-handshake" title={m.g.claimable() ? 'Reclamar tablas' : m.two ? 'Acordar tablas' : 'Ofrecer tablas'} onClick={() => { setSheet(''); const r = m.offerDraw(); if (r) toast(`${m.rival.name}: «${r}»`) }} end={<></>} />}
      {!m.over && !rated && <Row icon="flag" title="Rendirse" onClick={() => setSheet('rendirse')} end={<></>} />}
      <Row icon="copy" title="Copiar la partida (PGN)" onClick={() => void copyText(m.g.pgn())} end={<></>} />
    </Sheet>}
    {sheet === 'fin' && m.over && m.rec && <End m={m} close={() => setSheet('')} />}
  </div>
}
const low = (t: string) => t.charAt(0).toLowerCase() + t.slice(1)
function Quiet({ m }: { m: Match }) {
  if (m.over) return <p class="in b">{m.over.winner === null ? 'Tablas' : m.two ? (m.over.winner ? 'Ganan negras' : 'Ganan blancas') : m.over.winner === m.me ? 'Has ganado' : 'Has perdido'} {WHY[m.over.why]}.</p>
  const n0 = Math.max(0, m.g.ply - 6), last = m.g.moves.slice(n0).map((x, i) => sanEs(new Position(m.g.fens[n0 + i]), x))
  return <>{m.view >= 0 ? <p class="mute">Estás viendo la jugada {m.view}. Pulsa «Adelante» para volver.</p> : m.goal ? <h3><Icon n="target" />{m.goal}</h3> : m.pre ? <p class="mute">Jugada preparada: {m.pre[0]} a {m.pre[1]}.</p> : m.g.pos.inCheck() && m.myTurn ? <h3 class="bad"><Icon n="alert-triangle" />Jaque</h3> : <p class="mute">{m.two ? `Mueven ${m.turn ? 'negras' : 'blancas'}` : m.myTurn ? 'Tu turno' : 'Turno del rival. Puedes preparar tu respuesta.'}</p>}
    {last.length > 0 && <p class="mute sm" aria-label="Últimas jugadas">{last.map((x, i) => `${(n0 + i) % 2 ? (i ? '' : (n0 + 1) / 2 + '… ') : (n0 + i) / 2 + 1 + '. '}${x}`).join('  ')}</p>}</>
}
function Coach({ m, q, up }: { m: Match; q: boolean; up: () => void }) {
  const a = m.advice, v = m.verdict
  if (m.over) return <Quiet m={m} />
  if (m.view >= 0) return <Quiet m={m} />
  if (v?.fault) return <div class="in stack"><h3 class="bad"><Icon n="alert-triangle" />{v.drop > .3 ? 'Eso es un error grave' : 'Esa jugada tiene un problema'}</h3><p>{v.fault.text}</p>
    <div class="duo tri"><button class="btn mini" onClick={() => m.undo()}>Repensar</button>{v.after && <button class="btn mini sec" onClick={() => void m.punish()}>Ver castigo</button>}<button class="btn mini txt" onClick={() => m.accept()}>Seguir</button></div></div>
  if (!m.myTurn) return <p class="mute">{m.advising ? 'Miro tu jugada…' : `Turno de ${m.rival.name}…`}</p>
  if (!a) return <p class="mute">{m.advising ? 'Miro la posición…' : 'Tu turno.'}</p>
  const pos = m.g.pos, danger = a.threat && <p><i class="key o" />{a.threat.text}</p>
  const cause = m.cause && <button class="row" style="min-height:44px;border:0;padding:0" onClick={() => { const p = m.cause!.ply; m.goTo(p); up() }}><Icon n="history" c="ac" /><div class="t"><span style="color:var(--ink)">{m.cause.text} <b style="display:inline;color:var(--accent)">Volver ahí</b></span></div></button>
  if (q) return <div class="in stack" key={m.g.ply}><h3><Icon n="question-mark" />{a.ask[Math.min(m.hint, 0)]}</h3>{m.hint === 0 && a.intent && m.g.ply > 0 && <p class="mute">{m.rival.name} {low(a.intent)}</p>}{m.hint >= 1 && <p>{a.ask[1]}</p>}{m.hint >= 2 && <p><i class="key g" />{a.ask[2]}</p>}{m.hint >= 2 && danger}{cause}
    {m.hint < 2 && <button class="btn mini sec" onClick={() => m.moreHint()}><Icon n="bulb" />{m.hint ? 'Dime la jugada' : 'Una pista'}</button>}</div>
  return <div class="in stack" style="gap:6px" key={m.g.ply}>
    {danger || (a.intent && m.g.ply > 0 && <p class="mute">{m.rival.name} {low(a.intent)}</p>)}
    <p><i class="key g" /><b class="b">{cap(voice(a.best.m, pos))}.</b> {a.why}</p>
    {a.bad && <p><i class="key r" />Tienta {voice(a.bad.m, pos)}, pero no: {low(a.bad.why)}</p>}
    {cause || <p class="mute sm">{a.plan}</p>}</div>
}
function End({ m, close }: { m: Match; close: () => void }) {
  const r = m.result!, won = m.rec!.res === 1, rated = m.mode === 'rated', [elo, setElo] = useState(rated ? r.before : r.after), i = RIVALS.findIndex(x => x.id === m.rival.id), nx = RIVALS[i + 1]
  useEffect(() => {
    if (r.firstWin) burst('win'); else if (r.record) burst('level')
    if (!rated || still()) { setElo(r.after); return }
    let f = 0; const t0 = performance.now(), run = (t: number) => { const k = Math.min(1, (t - t0) / 800); setElo(Math.round(r.before + (r.after - r.before) * (1 - (1 - k) ** 3))); if (k < 1) f = requestAnimationFrame(run) }; f = requestAnimationFrame(run); return () => cancelAnimationFrame(f)
  }, [])
  const met = m.mode === 'pos' && !!m.key && m.rec!.res >= m.need, title = met ? '¡Objetivo conseguido!' : m.over!.winner === null ? 'Tablas' : m.two ? (m.over!.winner ? 'Ganan negras' : 'Ganan blancas') : won ? (r.firstWin ? `¡Has vencido a ${m.rival.name}!` : 'Has ganado') : `Gana ${m.rival.name}`
  const again = () => { const o = { rival: m.rival.id === 'motor' ? 'eco' : m.rival.id, color: (m.two ? 0 : m.mode === 'pos' ? m.me : m.me ^ 1) as 0 | 1, mode: m.mode, fen: m.g.start.startsWith('rnbqkbnr/pppppppp') ? undefined : m.g.start, mins: m.time?.base, inc: m.time?.inc, goal: m.goal, key: m.key, need: m.need }; newGame(o); close(); go('jugar', true); requestAnimationFrame(() => go('partida', true)) }
  return <Sheet label="Fin de la partida" onClose={close}><div class="gap cen">
    {!m.two && m.mode !== 'pos' && <div style="display:grid;place-items:center"><Face r={m.rival} s={72} /></div>}
    <div><h1>{title}</h1><p class="mute" style="margin-top:4px">{cap(WHY[m.over!.why])}{m.bubble && !m.two ? `. «${m.bubble}»` : ''}</p></div>
    {rated && <div><div class="big">{elo}</div><p class={r.delta >= 0 ? 'ok b' : 'mute b'}>{r.delta >= 0 ? '+' : '−'}{Math.abs(r.delta)} de Elo{r.record ? ' · tu mejor marca' : ''}</p></div>}
    {m.mode === 'coach' && <p class="mute sm">Partida con entrenador: no cambia tu Elo.</p>}
    {!m.two && m.rec!.moves.length > 7 ? <button class="btn" onClick={() => go('revision-' + m.rec!.id, true)}><Icon n="search" />Revisar la partida</button> : null}
    <div class="duo"><button class="btn sec" onClick={again}>{m.mode === 'pos' ? 'Repetir' : 'Revancha'}</button>{r.firstWin && nx ? <button class="btn sec" onClick={() => go('jugar-' + nx.id, true)}>Contra {nx.name}</button> : <button class="btn sec" onClick={() => go('hoy', true)}>Terminar</button>}</div>
  </div></Sheet>
}
