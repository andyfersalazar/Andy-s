import { useEffect, useMemo, useState } from 'preact/hooks'
import { Icon, Row, Seg, Sheet, Mini } from './kit.tsx'
import { go } from './router.ts'
import { PATH, stageIndex, todos } from '../content/path.ts'
import { ITEMS, search, type Item } from '../content/search.ts'
import { ENDGAMES } from '../content/endgames.ts'
import { useS } from '../state/store.ts'
import { due, weakest } from '../state/progress.ts'
import { THEMES } from '../content/themes.ts'
import { newGame } from './match.ts'

export function Train({ arg }: { arg: string }) {
  const s = useS(), [tab, setTab] = useState<'camino' | 'explorar'>(() => (sessionStorage.getItem('tab') as 'camino') || 'camino'), end = arg.startsWith('final.') ? ENDGAMES.find(e => e.id === arg.slice(6)) : null
  const pick = (t: 'camino' | 'explorar') => { setTab(t); try { sessionStorage.setItem('tab', t) } catch { /* nada */ } }
  return <div class="scr"><div class="wrap">
    <header class="top"><h1>Entrenar</h1></header>
    <Seg label="Sección" value={tab} onChange={pick} items={[['camino', 'Camino'], ['explorar', 'Explorar']]} />
    {tab === 'camino' ? <Camino s={s} /> : <Explorar />}
    {end && <Sheet label={end.title} onClose={() => go('entrenar', true)}><div class="gap"><div style="width:min(100%,38dvh);margin:0 auto"><Mini fen={end.fen} flip={end.side === 1} /></div><div><h2>{end.title}</h2><p class="mute" style="margin-top:4px">{end.goal === 'ganar' ? 'Gana' : 'Consigue tablas'} con {end.side ? 'negras' : 'blancas'} contra el motor. {end.how}</p></div><button class="btn" onClick={() => { newGame({ rival: 'eco', color: end.side, mode: 'pos', fen: end.fen, goal: end.goal === 'ganar' ? 'Gana esta posición' : 'Consigue tablas', key: 'f.' + end.id, need: end.goal === 'ganar' ? 1 : .5 }); go('partida', true) }}>Jugar el final</button></div></Sheet>}
  </div></div>
}
function Camino({ s }: { s: ReturnType<typeof useS> }) {
  const cur = stageIndex(s), [open, setOpen] = useState(cur), list = todos(PATH[open], s), nxt = list.find(t => !t.done), done = list.filter(t => t.done).length
  return <>
    <div style="display:flex;align-items:center;gap:4px;margin-top:14px"><button class="ib l" aria-label="Etapa anterior" disabled={!open} onClick={() => setOpen(open - 1)}><Icon n="chevron-left" /></button><div class="cen" style="flex:1"><h2>{PATH[open].title}</h2><p class="mute sm">Etapa {open + 1} de 10 · {done} de {list.length}{open < cur ? ' · superada' : open > cur ? ' · más adelante' : ''}</p></div><button class="ib r" aria-label="Etapa siguiente" disabled={open > 8} onClick={() => setOpen(open + 1)}><Icon n="chevron-right" /></button></div>
    {nxt && <button class="btn" style="margin:12px 0 4px" onClick={() => go(nxt.go)}>{nxt.cta}: {nxt.title.replace(/^Vence a /, 'contra ')}</button>}
    <ul class="path">{list.map(t => <li key={t.key}><button class="row" onClick={() => go(t.go)}><span class={`dot ${t.done ? 'done' : t === nxt ? 'on' : ''}`}><Icon n={t.done ? 'check' : t.icon} /></span><div class="t"><b>{t.title}</b><span>{t.sub}</span></div></button></li>)}</ul></>
}
const CH: [string, string][] = [['', 'Todo'], ['Lección', 'Lecciones'], ['Ejercicios', 'Ejercicios'], ['Apertura', 'Aperturas'], ['Final', 'Finales'], ['Partida maestra', 'Maestras']]
function Explorar() {
  const s = useS(), [q, setQ] = useState(''), [k, setK] = useState(''), res = useMemo(() => q.trim() ? search(q) : k ? ITEMS.filter(i => i.kind === k) : [], [q, k]), n = due(s).length, w = weakest(s, 2)
  useEffect(() => { if (q) setK('') }, [q])
  const R = (i: Item) => <Row key={i.go} icon={i.icon} title={i.title} sub={q ? `${i.kind} · ${i.sub}` : i.sub} onClick={() => go(i.go)} />
  return <>
    <div class="srch" style="margin-top:14px"><Icon n="search" /><input type="search" aria-label="Buscar en Entrenar" placeholder="Horquilla, Siciliana, torre…" value={q} onInput={e => setQ(e.currentTarget.value)} enterkeyhint="search" autocomplete="off" /></div>
    {!q && <div class="chips" style="margin-top:12px" role="group" aria-label="Filtrar">{CH.map(([v, t]) => <button key={t} class="chip" aria-pressed={k === v} onClick={() => setK(v)}>{t}</button>)}</div>}
    {q && !res.length && <div class="cen" style="padding:36px 0"><p class="b">Nada con «{q}»</p><p class="mute sm">Prueba con un tema, una pieza o una apertura.</p></div>}
    {res.length > 0 && <div style="margin-top:8px">{res.map(R)}</div>}
    {!q && !k && <div style="margin-top:8px">
      <Row icon="puzzle" ac title="Ejercicios a tu nivel" sub={`Diez seguidos, en torno a ${s.pz}`} onClick={() => go('ejercicio-ritmo')} />
      <Row icon="bolt" ac title="Contrarreloj" sub={s.rush ? `Tres minutos. Tu marca: ${s.rush}` : 'Tres minutos, tres vidas'} onClick={() => go('ejercicio-carrera')} />
      <Row icon="refresh" ac title="Repaso" sub={n ? `${n} para hoy` : s.srs.length ? 'Nada pendiente hoy' : 'Aquí vuelven los que falles'} onClick={() => go('ejercicio-repaso')} />
      <Row icon="pencil" ac title="Editor de posiciones" sub="Copia un ejercicio de una revista o de redes" onClick={() => go('editor')} />
      <Row icon="stairs-up" ac title="Prueba de nivel" sub={s.placed ? `Último resultado: ${s.pz}` : 'Diez ejercicios para situarte'} onClick={() => go('ejercicio-nivel')} />
      {w.length > 0 && <><h3 class="sec-t">Para ti</h3>{w.map(x => <Row key={x.theme} icon="target" title={THEMES[x.theme].name} sub={x.games > .3 ? 'Aparece en tus derrotas' : `Aciertas ${Math.round((x.pct ?? 0) * 100)} %`} onClick={() => go('ejercicio-tema.' + x.theme)} />)}</>}
      {s.saved.length > 0 && <><h3 class="sec-t">Tus posiciones</h3>{s.saved.slice(0, 6).map(p => <Row key={p.id} icon="bookmark" title={p.name} sub={p.solved ? 'Resuelta' : 'Sin resolver'} onClick={() => go('editor-' + p.id)} />)}</>}
    </div>}</>
}
