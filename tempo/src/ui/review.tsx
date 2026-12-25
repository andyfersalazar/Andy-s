import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks'
import { Bar, Icon, IconBtn, Live, usePromo } from './kit.tsx'
import { back, go } from './router.ts'
import { Stage } from './stage.ts'
import { LineChart } from './chart.tsx'
import { game, saveGame } from '../state/backup.ts'
import { set, type GameRec } from '../state/store.ts'
import { check } from '../state/progress.ts'
import { review, goodEnough, state, type Report } from '../coach/review.ts'
import { warm } from '../engine/client.ts'
import { NAMES_R } from '../content/names.ts'
import { THEMES } from '../content/themes.ts'
import { Position, START, from, to, sqName, uci } from '../core/chess.ts'
import { Game } from '../core/game.ts'
import { cap } from '../core/notation.ts'
import { voice } from '../coach/live.ts'
import { play } from '../board/sound.ts'

const reports = new Map<string, Report>()
export function Review({ arg }: { arg: string }) {
  const [g, setG] = useState<GameRec | null>(null), [rep, setRep] = useState<Report | null>(reports.get(arg) ?? null), [pr, setPr] = useState(0), [i, setI] = useState(-1), [look, setLook] = useState(-1), [, up] = useReducer((n: number) => n + 1, 0), [promo, ask] = usePromo()
  const st = useMemo(() => new Stage(), []), t = useRef({ mode: 'ver' as 'ver' | 'intento' | 'bien' | 'mal' | 'mira', msg: '', best: 1 }).current
  st.askPromo = ask; st.locked = t.mode !== 'intento'
  const G = useMemo(() => g ? new Game(g.fen ?? START, g.moves) : null, [g]), mo = rep && i >= 0 && i < rep.moments.length ? rep.moments[i] : null, last = rep ? i >= rep.moments.length : false
  useEffect(() => {
    let dead = false; warm(true)
    void (async () => {
      const x = await game(arg); if (dead) return
      if (!x) { go('progreso', true); return }
      setG(x); if (reports.has(arg)) return
      await new Promise(r => setTimeout(r, 350))
      const r = await review(x, x.color, v => { if (!dead) setPr(v) }, () => dead).catch(() => null)
      if (dead || !r) return
      reports.set(arg, r); setRep(r)
      if (!x.review && x.mode !== 'dos' && x.mode !== 'amigo') set(s => { for (const m of r.moments) if (!m.good && !m.soft) s.weak[m.theme] = Math.min(6, (s.weak[m.theme] ?? 0) + Math.min(1, m.loss * 2)) })
      x.review = { acc: r.acc, keys: r.moments.filter(m => !m.good).map(m => ({ ply: m.ply, theme: m.theme, loss: m.loss })) }; void saveGame(x)
    })(); return () => { dead = true }
  }, [arg])
  useEffect(() => { if (G && !rep) st.load(G.fens[G.ply]); if (G && rep) show() }, [G, rep, i, look])
  const show = () => {
    t.mode = 'ver'; t.msg = ''
    if (mo) { const p = new Position(mo.fen); st.load(p.fen(), 240); st.play(mo.m, 260, true); st.locked = true; st.board?.mark(mo.good ? { hint: [sqName(to(mo.m))] } : { bad: [sqName(to(mo.m))] }); if (!mo.good) st.arrows([...(mo.reply ? [{ from: sqName(from(mo.reply)), to: sqName(to(mo.reply)), kind: 'bad' as const }] : [])]) }
    else if (G) { const n = look >= 0 ? look : G.ply; st.load(G.fens[n], 200); const m = G.moves[n - 1]; if (m) { st.last = [sqName(from(m)), sqName(to(m))]; st.mark() } st.locked = true }
    up(0)
  }
  st.onMove = async m => {
    if (!mo) return
    st.locked = true; t.mode = 'mira'; up(0)
    const r = uci(m) === uci(mo.best) ? { ok: true, wp: mo.before, best: true } : await goodEnough(mo.fen, m, mo.before, mo.loss)
    if (r.ok) { t.mode = 'bien'; t.msg = r.best ? `Esa es. ${mo.alt}` : `Buena jugada: mantiene la posición ${state(r.wp)}. El motor prefería ${voice(mo.best, new Position(mo.fen))}.`; play('good'); st.board?.ring(sqName(to(m)), 'ok'); set(s => { s.done['corrige'] ??= Date.now() }); check() }
    else { t.mode = 'mal'; t.msg = uci(m) === uci(mo.m) ? 'Es la misma jugada que hiciste. Busca otra.' : `Tampoco: la posición queda ${state(r.wp)}. Otra vez.`; play('bad') }
    up(0)
  }
  const retry = () => { st.load(mo!.fen, 260); t.mode = 'intento'; t.msg = ''; st.locked = false; up(0) }
  const reveal = () => { st.load(mo!.fen, 200); t.mode = 'bien'; t.msg = mo!.alt; st.arrows([{ from: sqName(from(mo!.best)), to: sqName(to(mo!.best)), kind: 'good' }]); st.locked = true; up(0) }
  if (!g || !G) return <div class="scr" aria-busy="true" />
  const nm = g.mode === 'dos' || g.mode === 'amigo' ? 'Partida entre dos' : `Contra ${NAMES_R[g.rival] ?? 'el motor'}`, R = g.res === 1 ? 'Victoria' : g.res === 0 ? 'Derrota' : 'Tablas', n = rep?.moments.length ?? 0, th = rep?.main && THEMES[rep.main] ? rep.main : null
  return <div class="play">
    <div class="who"><IconBtn n="chevron-left" label="Volver" c="l" onClick={() => back('progreso')} /><div class="n"><b>{mo ? (mo.good ? 'Tu mejor momento' : `Momento clave ${rep!.moments.filter((x, k) => !x.good && k <= i).length}`) : 'Revisión'}</b><span>{mo ? `Jugada ${mo.move} · ${nm}` : `${nm} · ${R}${rep ? ` · precisión ${rep.acc[0]} %` : ''}`}</span></div>{rep && i < 0 && <><IconBtn n="chevron-left" label="Jugada anterior" disabled={look === 0} onClick={() => setLook(Math.max(0, (look < 0 ? G.ply : look) - 1))} /><IconBtn n="chevron-right" label="Jugada siguiente" disabled={look < 0} onClick={() => setLook(look + 1 >= G.ply ? -1 : look + 1)} /></>}</div>
    <Live ready={b => st.attach(b)} cb={st.callbacks()} flip={g.color === 1} />
    <div />
    <div class="panel" aria-live="polite">
      {!rep && <div class="stack" style="padding-top:10px"><h3>Miro la partida jugada a jugada…</h3><Bar v={pr} label="Análisis" /><p class="mute sm">Busco los momentos que la decidieron.</p></div>}
      {rep && i < 0 && <div class="in stack"><p>{rep.story.join(' ')}</p>
        <LineChart height={74} min={0} max={1} base={.5} sel={look >= 0 ? look : undefined} dots={rep.moments.filter(m => !m.good).map(m => m.ply + 1)} onPick={setLook} label={`Evolución de la partida. Precisión: tú ${rep.acc[0]} %, rival ${rep.acc[1]} %.`} pts={rep.wp.map((y, k) => ({ y, label: k ? `Jugada ${Math.ceil(k / 2)}: ${state(y)}` : 'Inicio' }))} /></div>}
      {mo && <div class="in stack" key={i + t.mode} style="gap:6px">
        {t.mode === 'ver' && <><h3 class={mo.good ? 'ok' : ''}>{cap(voice(mo.m, new Position(mo.fen)))}</h3><p>{mo.text}</p>{!mo.good && <p class="mute sm">Te costó pasar de una posición <b class="b">{state(mo.before)}</b> a una <b class="b">{state(mo.after)}</b> ({Math.round(mo.before * 100)} % → {Math.round(mo.after * 100)} %).</p>}</>}
        {t.mode === 'intento' && <><h3>¿Qué jugarías ahora?</h3><p class="mute">Vale cualquier jugada buena, no solo la mejor.</p></>}
        {t.mode === 'mira' && <p class="mute">La compruebo…</p>}
        {t.mode === 'bien' && <><h3 class="ok"><Icon n="check" />{t.msg.startsWith('Esa') || t.msg.startsWith('Buena') ? 'Mucho mejor' : 'Era esta'}</h3><p>{t.msg}</p></>}
        {t.mode === 'mal' && <><h3 class="bad"><Icon n="x" />Aún no</h3><p>{t.msg}</p></>}</div>}
      {last && <div class="in stack">{th ? <><h3>Tu tema de hoy: {THEMES[th].name.toLowerCase()}</h3><p>{THEMES[th].why} Haz cinco ejercicios y vuelve a jugar.</p></> : <><h3>Partida limpia</h3><p>No encontré errores graves. Sube un peldaño: prueba con un rival más fuerte.</p></>}</div>}
    </div>
    <div class="acts" style="gap:8px;padding:4px 0">
      {rep && i < 0 && <button class="btn" onClick={() => setI(0)}>{n ? `Ver ${n === 1 ? 'el momento clave' : `los ${n} momentos clave`}` : 'Continuar'}</button>}
      {mo && !mo.good && t.mode === 'ver' && <><button class="btn mini sec" onClick={() => setI(i + 1)}>Siguiente</button><button class="btn mini" onClick={retry}>Intentarlo otra vez</button></>}
      {mo && !mo.good && t.mode === 'intento' && <button class="btn mini sec" onClick={reveal}>Ver la respuesta</button>}
      {mo && t.mode === 'mal' && <><button class="btn mini sec" onClick={reveal}>Ver la respuesta</button><button class="btn mini" onClick={retry}>Otra vez</button></>}
      {mo && (t.mode === 'bien' || mo.good) && <button class="btn" onClick={() => setI(i + 1)}>Siguiente</button>}
      {last && <>{th && <button class="btn mini sec" onClick={() => go('jugar', true)}>Jugar otra</button>}<button class="btn mini" onClick={() => go(th ? 'ejercicio-error.' + th : 'jugar', true)}>{th ? `Practicar ${THEMES[th].short}` : 'Jugar otra partida'}</button></>}
    </div>{promo}
  </div>
}
