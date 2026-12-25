import { useEffect, useMemo, useReducer, useRef } from 'preact/hooks'
import { Bar, Icon, IconBtn, Live } from './kit.tsx'
import { back, go } from './router.ts'
import { Stage } from './stage.ts'
import { masterById } from '../content/masters.ts'
import { START, Position, uci, from, to, sqName, typeOf } from '../core/chess.ts'
import { Game } from '../core/game.ts'
import { NAMES, cap } from '../core/notation.ts'
import { voice } from '../coach/live.ts'
import { goodEnough } from '../coach/review.ts'
import { lines, warm } from '../engine/client.ts'
import { winP } from '../engine/uci.ts'
import { set } from '../state/store.ts'
import { active } from '../state/progress.ts'
import { play } from '../board/sound.ts'
export function Master({ arg }: { arg: string }) {
  const g = masterById(arg)!, G = useMemo(() => Game.fromSans(g.moves), [arg]), st = useMemo(() => new Stage(), []), [, up] = useReducer((n: number) => n + 1, 0), v = useRef({ i: 0, pts: 0, max: 0, msg: '', wait: false, end: false, tk: 0, miss: 0 }).current, total = G.moves.filter((_, i) => i >= g.from && i % 2 === g.side).length
  const run = () => {
    const tk = ++v.tk
    if (v.i >= G.ply) { v.end = true; st.locked = true; set(s => { s.done['m.' + arg] ??= Date.now() }); active(2); up(0); return }
    if (v.i < g.from || v.i % 2 !== g.side) { st.locked = true; setTimeout(() => { if (tk !== v.tk) return; st.play(G.moves[v.i], v.i < g.from ? 170 : 260); v.i++; run() }, v.i < g.from ? 330 : 700) }
    else { st.locked = false; v.miss = 0 } up(0)
  }
  useEffect(() => { warm(true); st.load(START); run(); return () => { v.tk++ } }, [])
  const reveal = (msg: string) => { v.wait = true; v.msg = `${msg}${g.notes[v.i] ? ' ' + g.notes[v.i] : ''}`; up(0) }
  const next = () => { v.wait = false; v.msg = ''; v.i++; run() }
  st.onMove = async (m, before) => {
    const real = G.moves[v.i]; st.locked = true; v.max++
    if (uci(m) === uci(real)) { v.pts++; play('good'); st.board?.ring(sqName(to(m)), 'ok'); reveal('¡La misma que el maestro!'); return }
    const b = (await lines({ start: before.fen(), nodes: 40000, ms: 300 }))[0], r = b ? await goodEnough(before.fen(), m, winP(b.score), .1) : { ok: false }
    st.back(before.fen()); const said = `${r.ok ? 'También es buena. ' : ''}El maestro jugó ${voice(real, before)}.`; if (r.ok) v.pts += .5
    setTimeout(() => { st.play(real, 280); reveal(said) }, 420)
  }
  const hint = () => { const m = G.moves[v.i]; v.miss++; if (v.miss === 1) { v.msg = `Mueve ${NAMES[typeOf(st.p.b[from(m)])]}.`; st.mark({ hint: [sqName(from(m))] }) } else { v.msg = cap(voice(m, st.p)) + '.'; st.arrows([{ from: sqName(from(m)), to: sqName(to(m)), kind: 'good' }]) } up(0) }
  return <div class="play">
    <div class="who"><IconBtn n="chevron-left" label="Volver" c="l" onClick={() => back('entrenar')} /><div class="n"><b>{g.title}</b><span>{g.who}, {g.year}</span></div><b>{v.pts} / {total}</b></div>
    <Live ready={b => st.attach(b)} cb={st.callbacks()} flip={g.side === 1} />
    <div style="padding:10px 0 0"><Bar v={v.i / G.ply} /></div>
    <div class="panel" aria-live="polite">{v.end ? <div class="in"><h3><Icon n="crown" />{v.pts} de {total} puntos</h3><p class="mute">{g.sub}. Ahora ya sabes por qué se recuerda.</p></div> : v.msg ? <p class="in" key={v.msg}>{v.msg}</p> : v.i < g.from ? <p class="mute">Las primeras jugadas van solas…</p> : st.locked ? <p class="mute">Responde el rival…</p> : <div class="in"><h3>¿Qué jugó {g.side ? g.who.split(' – ')[1] : g.who.split(' – ')[0]}?</h3><p class="mute">Jugada {new Position(G.fens[v.i]).full}. Adivina la jugada del maestro.</p></div>}</div>
    <div class="acts" style="gap:8px;padding:4px 0;min-height:60px">{v.end ? <button class="btn" onClick={() => go('entrenar', true)}>Terminar</button> : v.wait ? <button class="btn" onClick={next}>Seguir</button> : v.i >= g.from && !st.locked ? <button class="btn sec" onClick={hint} disabled={v.miss > 1}><Icon n="bulb" />Pista</button> : null}</div>
  </div>
}
