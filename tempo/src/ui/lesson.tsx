import { useEffect, useMemo, useReducer, useRef } from 'preact/hooks'
import { Bar, Icon, IconBtn, Live, Sheet, burst, usePromo } from './kit.tsx'
import { back, go } from './router.ts'
import { Stage } from './stage.ts'
import { lessonById, type Step } from '../content/lessons.ts'
import { pick, ref, type Pz } from '../content/puzzles.ts'
import { nextStage } from '../content/path.ts'
import { THEMES } from '../content/themes.ts'
import { S, set } from '../state/store.ts'
import { active, themeResult } from '../state/progress.ts'
import { Position, uci, to, from, sqName, type Move } from '../core/chess.ts'
import { play } from '../board/sound.ts'
import { fenMap, still } from '../board/board.ts'

export function LessonScreen({ arg }: { arg: string }) {
  const l = lessonById(arg), [, up] = useReducer((n: number) => n + 1, 0), [promo, ask] = usePromo(), st = useMemo(() => new Stage(), [])
  // Los pasos «pz» se convierten en ejercicios sueltos del tema.
  const steps = useMemo(() => (l?.steps ?? []).flatMap((s): Step[] => s.t === 'pz' ? Array.from({ length: s.n }, () => ({ ...s, n: 1 })) : [s]), [arg])
  const v = useRef({ i: 0, ok: false, msg: '', tries: 0, left: [] as string[], pz: null as Pz | null, k: 1, fin: false, tk: 0 }).current, s = steps[v.i]
  st.askPromo = ask
  const flipOf = () => s?.t === 'pz' ? !!v.pz && new Position(v.pz.fen).turn === 0 : !!(s as { flip?: boolean })?.flip
  const enter = async () => {
    const s = steps[v.i]; v.ok = s.t === 'info'; v.msg = ''; v.tries = 0; v.left = []; v.pz = null; st.solo = s.t === 'reach'; v.tk++; const tk = v.tk
    if (s.t === 'pz') {
      st.locked = true; v.msg = 'Buscando un ejercicio…'; up(0)
      const p = await pick(Math.min(s.max - 100, Math.max(550, S.pz - 150)), s.theme, new Set(S.seen)).catch(() => undefined); if (tk !== v.tk) return
      if (!p) { v.ok = true; v.msg = 'Sin conexión no puedo traer el ejercicio. Puedes seguir.'; up(0); return }
      v.pz = p; v.k = 1; v.msg = ''; set(x => { x.seen = [...x.seen, ref(p)].slice(-900) }); st.load(p.fen); st.locked = true; up(0)
      setTimeout(() => { if (tk !== v.tk) return; st.play(st.p.find(p.moves[0]) as Move, 320); st.locked = false; up(0) }, 420); return
    }
    st.load(s.fen, v.i ? 240 : 0); st.locked = s.t === 'info' || s.t === 'quiz'
    if (s.t === 'info') { st.arrows((s.arrows ?? []).map(a => ({ from: a.slice(0, 2), to: a.slice(2), kind: 'idea' }))); st.mark({ hint: s.marks ?? [] }) }
    if (s.t === 'reach') { v.left = [...s.stars]; st.mark({ hint: v.left }) }
    up(0)
  }
  useEffect(() => { if (l) void enter(); else go('entrenar', true); return () => { v.tk++ } }, [])
  const good = (msg: string) => { v.ok = true; v.msg = msg; st.locked = true; play('good'); st.board?.ring(st.last[1] ?? 'e4', 'ok'); up(0) }
  st.onMove = (m, before) => {
    const s = steps[v.i]
    if (s.t === 'reach') { const q = sqName(to(m)); if (v.left.includes(q)) { v.left = v.left.filter(x => x !== q); play('good') } st.mark({ hint: v.left }); if (!v.left.length) good(s.done); else up(0); return }
    if (s.t === 'pz') {
      const p = v.pz!, mate = st.p.isMate()
      if (uci(m) === p.moves[v.k] || mate) { v.k++; if (mate || v.k >= p.moves.length) { if (!v.tries) themeResult(p.themes, true, p.rating); set(x => { x.done['t.' + s.theme] = (x.done['t.' + s.theme] ?? 0) + 1 }); good(THEMES[s.theme].why) } else { st.locked = true; setTimeout(() => { st.play(st.p.find(p.moves[v.k]) as Move, 260); v.k++; st.locked = false; up(0) }, 380) } return }
    } else {
      const ok = s.t === 'mate' ? st.p.isMate() : s.t === 'move' && (s.ok.includes(uci(m)))
      if (ok) { good((s as { done: string }).done); return }
      if (s.t === 'mate' && l!.id === 'pasillo' && uci(m) === 'd2d8') { st.locked = true; setTimeout(() => { st.play(st.p.legal()[0], 260); v.msg = 'Remata: la torre está lista.'; up(0) }, 400); setTimeout(() => { good(s.done) }, 1500); return }
    }
    v.tries++; play('bad'); st.locked = true; v.msg = v.tries > 1 && 'hint' in s ? s.hint : 'Prueba otra vez.'; up(0)
    const f = before.fen(), last = st.last; void last; setTimeout(() => { st.back(f); st.locked = false; if (v.tries > 2 && s.t === 'pz') { const x = st.p.find(v.pz!.moves[v.k]) as Move; st.mark({ hint: [sqName(from(x))] }); v.msg = 'Mira la pieza marcada.' } else if (v.tries > 2 && s.t === 'move') st.arrows([{ from: s.ok[0].slice(0, 2), to: s.ok[0].slice(2, 4), kind: 'good' }]); up(0) }, still() ? 500 : 650)
  }
  const quiz = (i: number) => { if (s.t !== 'quiz' || v.ok) return; if (i === s.a) good(s.done); else { v.tries++; play('bad'); v.msg = 'No. Míralo otra vez.'; up(0) } }
  const next = () => { if (v.i + 1 >= steps.length) { v.fin = true; const first = !S.done['l.' + arg]; set(x => { x.done['l.' + arg] ??= Date.now() }); active(2); if (first) burst('level'); up(0) } else { v.i++; void enter() } }
  if (!l || !s) return null
  const n = nextStage(S)
  return <div class="play">
    <div class="who"><IconBtn n="chevron-left" label="Salir de la lección" c="l" onClick={() => back('entrenar')} /><div class="n"><b>{l.title}</b><span>{v.i + 1} de {steps.length}</span></div></div>
    <Live ready={b => { st.attach(b); b.set(fenMap(st.p.fen()), 0) }} cb={st.callbacks()} flip={flipOf()} />
    <div style="padding:10px 0 0"><Bar v={(v.i + (v.ok ? 1 : 0)) / steps.length} /></div>
    <div class="panel" aria-live="polite"><div class="in stack" key={v.i} style="gap:8px"><p>{s.t === 'pz' ? (v.pz ? `Juegan ${new Position(v.pz.fen).turn ? 'blancas' : 'negras'}. Encuentra ${s.theme.startsWith('mate') ? 'el mate' : 'la jugada'}.` : '') : s.text}</p>{v.msg && <p class={v.ok && s.t !== 'info' ? 'ok b' : 'mute'}>{v.msg}</p>}
      {s.t === 'quiz' && !v.ok && <div class="duo">{s.opts.map((o, i) => <button key={o} class="btn mini sec" onClick={() => quiz(i)}>{o}</button>)}</div>}</div></div>
    <div class="acts" style="padding:4px 0;min-height:60px">{v.ok && <button class="btn" onClick={next}>{v.i + 1 >= steps.length ? 'Terminar' : 'Continuar'}</button>}</div>
    {promo}
    {v.fin && <Sheet label="Lección terminada" onClose={() => go('entrenar', true)}><div class="gap cen"><div style="display:grid;place-items:center;color:var(--accent)"><Icon n="star-f" /></div><h1>Lección superada</h1><p class="mute">Siguiente: {n.title.toLowerCase().startsWith('vence') ? n.title : `«${n.title}»`}.</p><button class="btn" onClick={() => { go(n.go, true) }}>Continuar el camino</button><button class="btn txt" onClick={() => go('hoy', true)}>Volver a Hoy</button></div></Sheet>}
  </div>
}
