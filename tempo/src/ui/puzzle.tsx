import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks'
import { Bar, Icon, IconBtn, Live, Sheet, burst, usePromo } from './kit.tsx'
import { back, go } from './router.ts'
import { Stage } from './stage.ts'
import { S, set, dayKey } from '../state/store.ts'
import { active, due, srsAdd, srsDone, themeResult, check } from '../state/progress.ts'
import { band, bandOf, byRef, pick, ref, type Pz } from '../content/puzzles.ts'
import { THEMES } from '../content/themes.ts'
import { dailyPuzzle } from './today.tsx'
import { Position, uci, from, to, sqName, typeOf, type Move, type Color } from '../core/chess.ts'
import { cap, el } from '../core/notation.ts'
import { motifs, fault } from '../coach/explain.ts'
import { toL, voice } from '../coach/live.ts'
import { lines, warm } from '../engine/client.ts'
import { play } from '../board/sound.ts'
type Mode = 'reto' | 'repaso' | 'tema' | 'nivel' | 'carrera' | 'ritmo' | 'error'
const TITLE: Record<Mode, string> = { reto: 'Reto del día', repaso: 'Repaso', tema: '', nivel: 'Prueba de nivel', carrera: 'Contrarreloj', ritmo: 'A tu nivel', error: 'Corrige tu error' }
const LEN: Record<Mode, number> = { reto: 1, repaso: 10, tema: 5, nivel: 10, carrera: 999, ritmo: 10, error: 5 }
const DELTA = [260, 220, 180, 150, 120, 100, 80, 70, 60, 50]

export function Puzzle({ arg }: { arg: string }) {
  const [mode, theme] = (arg || 'ritmo').split('.') as [Mode, string | undefined], [, up] = useReducer((n: number) => n + 1, 0), [promo, ask] = usePromo()
  const st = useMemo(() => new Stage(), []), v = useRef({ i: 0, step: 1, ok: 0, bad: 0, failed: false, hint: 0, state: 'carga' as 'carga' | 'juega' | 'mal' | 'bien' | 'visto' | 'fin' | 'vacio' | 'error', msg: '', level: S.pz, log: [] as boolean[], pz: null as Pz | null, end: 0, tk: 0, total: LEN[mode] }).current
  const [flip, setFlip] = useState(false), rush = mode === 'carrera', test = mode === 'nivel', alive = useRef(true)
  st.askPromo = ask
  const me = (v.pz ? new Position(v.pz.fen).turn ^ 1 : 0) as Color
  const load = async () => {
    v.state = 'carga'; v.failed = false; v.hint = 0; v.msg = ''; up(0)
    try {
      let p: Pz | undefined
      if (mode === 'reto') p = await dailyPuzzle()
      else if (mode === 'repaso') { const d = due(); v.total = Math.min(10, v.i + d.length); p = d.length ? await byRef(d[0].id) : undefined; if (!p && d.length) { srsDone(d[0].id, true); return load() } }
      else if (rush) { const r = 420 + v.ok * 55, l = (await band(bandOf(r))).filter(x => Math.abs(x.rating - r) < 90 && x.moves.length <= 6); p = l[Math.floor(Math.random() * l.length)] ?? await pick(r) }
      else p = await pick(test ? v.level : theme ? S.pz - 60 : S.pz, theme, new Set(S.seen))
      if (!alive.current) return
      if (!p) { v.state = v.i ? 'fin' : 'vacio'; up(0); return }
      v.pz = p; v.step = 1; setFlip(new Position(p.fen).turn === 0); st.load(p.fen); st.locked = true; up(0)
      set(s => { const r = ref(p!); s.seen = [...s.seen.filter(x => x !== r), r].slice(-900) })
      const k = ++v.tk; setTimeout(() => { if (k !== v.tk || !alive.current) return; st.play(st.p.find(p!.moves[0]) as Move, 320); st.locked = false; v.state = 'juega'; if (rush && !v.end) { v.end = Date.now() + 18e4 } up(0) }, rush ? 160 : 420)
    } catch { v.state = 'error'; up(0) }
  }
  useEffect(() => { warm(true); void load(); return () => { alive.current = false; v.tk++ } }, [])
  useEffect(() => { if (!rush) return; const t = setInterval(() => { if (v.end && v.state !== 'fin' && Date.now() >= v.end) finish(); else if (v.end) up(0) }, 250); return () => clearInterval(t) }, [])
  const record = (ok: boolean) => {
    const p = v.pz!, id = ref(p); v.log.push(ok); ok ? v.ok++ : v.bad++
    if (!rush) themeResult(p.themes, ok, p.rating)
    if (test) v.level = Math.max(350, Math.min(2700, v.level + (ok ? 1 : -1) * DELTA[Math.min(v.i, 9)]))
    if (mode === 'repaso') srsDone(id, ok); else if (!ok && !test) srsAdd(id)
    set(s => { if (ok) for (const t of p.themes) s.done['t.' + t] = (s.done['t.' + t] ?? 0) + 1; if (mode === 'reto') s.daily[dayKey()] ??= ok ? 'ok' : 'ko'; if (mode !== 'reto') { const d = dayKey(); s.plan = s.plan?.d === d ? { d, n: s.plan.n + 1 } : { d, n: 1 } } })
    active()
  }
  const fail = () => { if (!v.failed) { v.failed = true; record(false) } }
  const solved = () => {
    if (!v.failed) record(true)
    const p = new Position(v.pz!.fen); p.make(p.find(v.pz!.moves[0]) as Move); const m = p.find(v.pz!.moves[1]) as Move, x = motifs(p, m, me)[0], main = theme && THEMES[theme] ? theme : v.pz!.themes.find(t => THEMES[t].train)
    v.state = 'bien'; v.msg = `${x && x.w > 40 ? cap(voice(m, p)) + ' ' + x.text + '. ' : ''}${main ? THEMES[main].why : ''}`
    play('good'); st.board?.ring(st.last[1], 'ok'); up(0)
    if (rush) setTimeout(next, 260); else if (test) setTimeout(next, 650)
  }
  st.onMove = async (m, before) => {
    const p = v.pz!, want = p.moves[v.step], fen = before.fen(), mate = st.p.isMate()
    if (uci(m) === want || mate) {
      v.step++; v.hint = 0
      if (mate || v.step >= p.moves.length) { st.locked = true; solved(); return }
      st.locked = true; v.msg = 'Bien. Sigue.'; up(0); const k = v.tk
      setTimeout(() => { if (k !== v.tk) return; st.play(st.p.find(p.moves[v.step]) as Move, 260); v.step++; st.locked = false; up(0) }, rush ? 200 : 380); return
    }
    fail(); st.locked = true; play('bad'); st.board?.mark({ bad: [sqName(to(m))] })
    if (rush) { v.msg = ''; if (v.bad >= 3) { setTimeout(finish, 500); return } setTimeout(next, 420); return }
    if (test) { setTimeout(next, 500); return }
    v.state = 'mal'; v.msg = 'No es la mejor.'; up(0); const k = v.tk
    try {
      const best = before.find(want) as Move, r = (await lines({ start: st.p.fen(), ms: 220 }))[0]
      if (k !== v.tk || (v.state as string) !== 'mal') return
      if (r) { const f = fault(before, m, { m: best, score: 300, mate: null, pv: [best] }, toL(st.p, r), me, voice); v.msg = f.reply ? f.text : 'No consigue nada concreto. Busca algo más forzado.'; if (f.reply) st.arrows([{ from: sqName(from(f.reply)), to: sqName(to(f.reply)), kind: 'bad' }]) }
    } catch { /* basta con el aviso */ }
    ;(v as any).fen = fen; up(0)
  }
  const retry = () => { const p = new Position(v.pz!.fen); for (let i = 0; i < v.step; i++) p.make(p.find(v.pz!.moves[i]) as Move); st.back(p.fen()); st.locked = false; v.state = 'juega'; v.msg = ''; up(0) }
  const hint = () => { v.hint++; fail(); const m = st.p.find(v.pz!.moves[v.step]) as Move; if (v.hint === 1) { st.mark({ hint: [sqName(from(m))] }); v.msg = `Mueve ${el(typeOf(st.p.b[from(m)]))} de ${sqName(from(m))}.` } else { st.arrows([{ from: sqName(from(m)), to: sqName(to(m)), kind: 'good' }]); v.msg = `${cap(voice(m, st.p))}.` } up(0) }
  const show = async () => {
    fail(); retry(); st.locked = true; v.state = 'visto'; const k = ++v.tk; up(0)
    for (; v.step < v.pz!.moves.length; v.step++) { await new Promise(r => setTimeout(r, 650)); if (k !== v.tk) return; st.play(st.p.find(v.pz!.moves[v.step]) as Move, 300) }
    if (k === v.tk) solved()
  }
  const next = () => { v.i++; if (!alive.current) return; if (v.i >= v.total) finish(); else void load() }
  const finish = () => {
    if (v.state === 'fin') return; v.tk++; v.state = 'fin'; st.locked = true
    if (rush && v.ok > S.rush) { set(s => { s.rush = v.ok }); burst('level') }
    if (test) { const l = Math.round(v.level / 10) * 10; set(s => { s.pz = l; s.placed = true; if (s.games < 5) { s.elo = s.peak = Math.max(300, l - 100) } }) }
    if (mode === 'error') set(s => { s.done['ciclo'] = Date.now() })
    check(); up(0)
  }
  const title = mode === 'tema' || mode === 'error' ? THEMES[theme!]?.name ?? 'Ejercicios' : TITLE[mode], left = v.end ? Math.max(0, v.end - Date.now()) : 18e4, white = v.pz && me === 0
  return <div class="play">
    <div class="who"><IconBtn n="chevron-left" label="Salir" c="l" onClick={() => back('entrenar')} /><div class="n"><b>{title}</b>{!rush && v.total > 1 && <span>{Math.min(v.i + 1, v.total)} de {v.total}</span>}{rush && <span>{v.ok} resueltos · {3 - v.bad} {3 - v.bad === 1 ? 'vida' : 'vidas'}</span>}</div>{rush && <span class={`clk on ${left < 2e4 ? 'low' : ''}`} role="timer">{Math.floor(left / 6e4)}:{String(Math.floor(left / 1e3) % 60).padStart(2, '0')}</span>}</div>
    <Live ready={b => st.attach(b)} cb={st.callbacks()} flip={flip} />
    {!rush && v.total > 1 ? <div style="padding:10px 0 0"><Bar v={(v.i + (v.state === 'bien' ? 1 : 0)) / v.total} /></div> : <div />}
    <div class="panel" aria-live="polite">
      {v.state === 'vacio' && <><h3><Icon n="check" />No tienes repasos para hoy</h3><p class="mute">Los ejercicios que falles volverán aquí justo antes de que se te olviden.</p></>}
      {v.state === 'error' && <><h3>No se pudieron cargar los ejercicios</h3><p class="mute">Comprueba la conexión y vuelve a intentarlo.</p></>}
      {v.state === 'juega' && <div class="in stack" style="gap:6px"><h3><span style={{ width: '14px', height: '14px', borderRadius: '50%', background: white ? '#fff' : '#22302e', border: '2px solid var(--mute)' }} />Juegan {white ? 'blancas' : 'negras'}</h3><p class="mute">{v.msg || (test ? 'Elige la mejor jugada. No pasa nada si fallas.' : rush ? 'Rápido y seguro.' : theme ? THEMES[theme]?.why : 'Encuentra la mejor jugada.')}</p></div>}
      {v.state === 'mal' && <div class="in stack" style="gap:6px"><h3 class="bad"><Icon n="x" />Casi</h3><p>{v.msg}</p></div>}
      {(v.state === 'bien') && <div class="in stack" style="gap:6px"><h3 class="ok"><Icon n="check" />{v.failed ? 'Así era' : 'Correcto'}</h3>{!test && !rush && <p>{v.msg}</p>}</div>}
      {v.state === 'visto' && <p class="mute">Mira la solución…</p>}
    </div>
    <div class="acts" style="gap:8px;padding:4px 0">
      {v.state === 'juega' && !test && !rush && <><button class="btn mini sec" style="flex-direction:row" onClick={hint} disabled={v.hint >= 2 || st.locked}><Icon n="bulb" />{v.hint ? 'La jugada' : 'Pista'}</button><button class="btn mini sec" onClick={() => void show()}>Ver solución</button></>}
      {v.state === 'mal' && <><button class="btn mini sec" onClick={() => void show()}>Ver solución</button><button class="btn mini" onClick={retry}>Otra vez</button></>}
      {v.state === 'bien' && !rush && !test && <button class="btn" onClick={next}>{v.i + 1 >= v.total ? 'Terminar' : 'Siguiente'}</button>}
      {(v.state === 'vacio' || v.state === 'error') && <button class="btn" onClick={() => v.state === 'error' ? void load() : go('ejercicio-ritmo', true)}>{v.state === 'error' ? 'Reintentar' : 'Practicar a mi nivel'}</button>}
    </div>
    {promo}
    {v.state === 'fin' && <Sheet label="Resultado" onClose={() => go('entrenar', true)}><Done mode={mode} v={v} theme={theme} again={() => { v.i = v.ok = v.bad = v.end = 0; v.log = []; void load() }} /></Sheet>}
  </div>
}
function Done({ mode, v, theme, again }: { mode: Mode; v: { ok: number; bad: number; i: number; log: boolean[]; level: number }; theme?: string; again: () => void }) {
  if (mode === 'reto') return <div class="gap cen"><h1>{v.ok ? 'Reto resuelto' : 'Reto visto'}</h1><p class="mute">{v.ok ? 'A la primera. Mañana, otro.' : 'Lo he guardado en tu repaso para dentro de un día.'}</p><button class="btn" onClick={() => go('hoy', true)}>Seguir con el plan</button></div>
  if (mode === 'carrera') return <div class="gap cen"><div><div class="big">{v.ok}</div><p class="mute">resueltos · tu mejor marca: {S.rush}</p></div><button class="btn" onClick={again}>Otra vez</button><button class="btn txt" onClick={() => go('entrenar', true)}>Terminar</button></div>
  if (mode === 'nivel') return <div class="gap cen"><div><p class="mute">Tu nivel en ejercicios</p><div class="big">{S.pz}</div></div><p class="mute sm">Es una primera estimación. Se afinará con cada ejercicio y partida.</p><button class="btn" onClick={() => go('hoy', true)}>Ver mi plan</button></div>
  const n = v.log.length, th = theme ? THEMES[theme] : null
  return <div class="gap cen"><div><div class="big">{v.ok}<span class="mute" style="font-size:28px"> / {n}</span></div><p class="mute">a la primera{th ? ` en ${th.name.toLowerCase()}` : ''}</p></div>
    {mode === 'error' ? <><p>{v.ok >= 3 ? 'Ya lo tienes más claro. Pruébalo en una partida.' : 'Este tema volverá en tu repaso. Ahora, a jugar.'}</p><button class="btn" onClick={() => go('jugar', true)}>Jugar otra partida</button></> : <><p class="mute sm">{v.bad ? `Los ${v.bad === 1 ? 'que fallaste volverá' : 'que fallaste volverán'} en tu repaso.`.replace('Los que fallaste volverá', 'El que fallaste volverá') : 'Sin un solo fallo.'}</p><button class="btn" onClick={() => go('hoy', true)}>Seguir con el plan</button></>}
    <button class="btn txt" onClick={again}>Cinco más</button></div>
}
