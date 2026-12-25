import { useEffect, useMemo, useReducer, useRef } from 'preact/hooks'
import { Bar, Icon, IconBtn, Live } from './kit.tsx'
import { back, go } from './router.ts'
import { Stage } from './stage.ts'
import { openingById } from '../content/openings.ts'
import { START, Position, uci, from, to, sqName, type Move } from '../core/chess.ts'
import { Game } from '../core/game.ts'
import { voice } from '../coach/live.ts'
import { set } from '../state/store.ts'
import { active } from '../state/progress.ts'
import { newGame } from './match.ts'
import { play } from '../board/sound.ts'
/** Primero se aprende con el porqué de cada jugada; después se repite de memoria. */
export function OpeningScreen({ arg }: { arg: string }) {
  const o = openingById(arg)!, G = useMemo(() => Game.fromSans(o.line.map(x => x[0]).join(' ')), [arg]), st = useMemo(() => new Stage(), []), [, up] = useReducer((n: number) => n + 1, 0)
  const v = useRef({ i: 0, memo: false, why: '', miss: 0, end: false, tk: 0 }).current
  const step = () => {
    const tk = ++v.tk
    if (v.i >= G.ply) { v.end = true; st.locked = true; if (v.memo) { set(s => { s.done['a.' + arg] ??= Date.now() }); active(2) } play('good'); up(0); return }
    if (v.i % 2 !== o.side) { st.locked = true; setTimeout(() => { if (tk !== v.tk) return; st.play(G.moves[v.i], 260); v.i++; step() }, v.i ? 620 : 420) }
    else { st.locked = false; if (!v.memo) { const m = G.moves[v.i]; st.arrows([{ from: sqName(from(m)), to: sqName(to(m)), kind: 'idea' }]) } }
    up(0)
  }
  const begin = (memo: boolean) => { v.i = 0; v.memo = memo; v.why = ''; v.end = false; v.miss = 0; st.load(START, 260); step() }
  useEffect(() => { begin(false); return () => { v.tk++ } }, [])
  st.onMove = (m, before) => {
    if (uci(m) === uci(G.moves[v.i])) { v.why = o.line[v.i][1] ?? ''; v.i++; v.miss = 0; step(); return }
    v.miss++; play('bad'); st.locked = true; v.why = v.miss > 1 ? `Era ${voice(G.moves[v.i], before)}. ${o.line[v.i][1]}` : 'Se puede jugar, pero no es esta línea. Prueba otra.'; up(0)
    setTimeout(() => { st.back(before.fen()); st.locked = false; if (v.miss > 1) { const x = G.moves[v.i]; st.arrows([{ from: sqName(from(x)), to: sqName(to(x)), kind: 'good' }]) } up(0) }, 600)
  }
  const cur: Move | undefined = G.moves[v.i], mine = v.i % 2 === o.side
  return <div class="play">
    <div class="who"><IconBtn n="chevron-left" label="Volver" c="l" onClick={() => back('entrenar')} /><div class="n"><b>{o.name}</b><span>{v.memo ? 'De memoria' : 'Aprende las ideas'} · con {o.side ? 'negras' : 'blancas'}</span></div></div>
    <Live ready={b => st.attach(b)} cb={st.callbacks()} flip={o.side === 1} />
    <div style="padding:10px 0 0"><Bar v={v.i / G.ply} /></div>
    <div class="panel" aria-live="polite">{v.end ? <div class="in stack"><h3><Icon n="target" />Qué buscar después</h3><ul>{o.plans.map(p => <li key={p} class="sm" style="padding:2px 0">{p}</li>)}</ul></div>
      : <div class="in stack" key={v.i} style="gap:6px">{v.why && <p>{v.why}</p>}{mine && cur !== undefined && <p class={v.why ? 'mute' : ''}>{v.memo ? 'Tu jugada.' : `Ahora, ${voice(cur, new Position(G.fens[v.i]))}. ${v.why ? '' : o.line[v.i][1] ?? ''}`}</p>}</div>}</div>
    <div class="acts" style="gap:8px;padding:4px 0;min-height:60px">{v.end && !v.memo && <button class="btn" onClick={() => begin(true)}>Repetir de memoria</button>}{v.end && v.memo && <><button class="btn mini sec" onClick={() => begin(true)}>Otra vez</button><button class="btn mini" onClick={() => { newGame({ rival: 'eco', color: o.side, mode: 'coach', moves: G.ucis() }); go('partida', true) }}>Jugar desde aquí</button></>}</div>
  </div>
}
