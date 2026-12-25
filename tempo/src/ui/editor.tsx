import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks'
import { Icon, IconBtn, Live, Row, Seg, Sheet, copyText, pieceImg, toast, usePromo } from './kit.tsx'
import { back, go } from './router.ts'
import { Stage } from './stage.ts'
import { S, set, type SavedPos } from '../state/store.ts'
import { active } from '../state/progress.ts'
import { issues, possibleCastling, toFen } from '../content/posicion.ts'
import { fenMap, type PieceMap } from '../board/board.ts'
import { Position, START, from, to, sqName, uci, type Move } from '../core/chess.ts'
import { NAMES, cap } from '../core/notation.ts'
import { motifs } from '../coach/explain.ts'
import { toL, voice } from '../coach/live.ts'
import { goodEnough } from '../coach/review.ts'
import { lines, warm } from '../engine/client.ts'
import { winP } from '../engine/uci.ts'
import { newGame } from './match.ts'
import { play } from '../board/sound.ts'

const EMPTY = '4k3/8/8/8/8/8/8/4K3 w - - 0 1', GOALS: [string, string][] = [['ganar', 'Ganar'], ['mate', 'Dar mate'], ['tablas', 'Tablas']]
const GOAL: Record<string, string> = { ganar: 'ganan', mate: 'dan mate', tablas: 'hacen tablas' }
export function Editor({ arg }: { arg: string }) {
  const saved = S.saved.find(x => x.id === arg), f0 = saved?.fen ?? EMPTY, [, up] = useReducer((n: number) => n + 1, 0), [promo, ask] = usePromo(), st = useMemo(() => new Stage(), [])
  const v = useRef({ map: fenMap(f0), turn: (f0.split(' ')[1] === 'b' ? 1 : 0) as 0 | 1, castle: f0.split(' ')[2] !== '-', goal: saved?.goal ?? 'ganar', tool: '' as string, undo: [] as PieceMap[], state: 'edita' as 'edita' | 'piensa' | 'juega' | 'mal' | 'fin' | 'visto', msg: '', wp: .5, best: 0 as Move | 0, n: 0, tk: 0, id: saved?.id ?? '', clean: true, moves: [] as string[] }).current
  const [sheet, setSheet] = useState<'' | 'guardar' | 'pegar' | 'mas'>(''), [flip, setFlip] = useState(false), [text, setText] = useState('')
  const edit = v.state === 'edita', castle = possibleCastling(v.map), fen = () => toFen(v.map, v.turn, v.castle ? castle : '-'), probs = issues(v.map, v.turn)
  st.askPromo = ask
  const put = (m: PieceMap, ms = 120) => { v.undo.push(v.map); if (v.undo.length > 60) v.undo.shift(); v.map = m; st.board?.set(m, ms); paint(); up(0) }
  const paint = () => { st.board?.setArrows([]); st.board?.mark({ last: [], check: null, hint: [], bad: issues(v.map, v.turn).map(i => i.sq!).filter(Boolean) }) }
  useEffect(() => { warm(true); if (saved && !saved.solved) void solve(); else st.board?.set(v.map, 0); paint(); return () => { v.tk++ } }, [])
  const cb = edit ? {
    canPick: () => true, dests: () => v.tool ? [] : Array.from({ length: 64 }, (_, i) => 'abcdefgh'[i & 7] + ((i >> 3) + 1)).filter(s => s !== st.board?.selected),
    tap: (s: string) => { if (!v.tool) return false; const m = { ...v.map }; if (v.tool === 'x' || m[s] === v.tool) delete m[s]; else { if (v.tool[1] === 'k') for (const k in m) if (m[k] === v.tool) delete m[k]; m[s] = v.tool } play('tick'); put(m); return true },
    move: (a: string, b: string) => { const m = { ...v.map }; m[b] = m[a]; delete m[a]; play('move'); put(m) },
  } : st.callbacks()
  const think = async (p: Position) => (await lines({ start: p.fen(), ms: 900, multi: 1 }))[0]
  async function solve() {
    const k = ++v.tk; v.state = 'piensa'; v.msg = ''; v.moves = []; v.clean = true; st.load(fen()); st.locked = true; up(0)
    const r = await think(st.p).catch(() => null); if (k !== v.tk) return
    if (!r) { v.state = 'edita'; toast('El motor no pudo analizarla. Inténtalo otra vez.', 'alert-triangle'); up(0); return }
    v.wp = winP(r.score); v.best = st.p.find(r.uci) as Move; const s = ['blancas', 'negras'][v.turn]
    const no = v.goal === 'mate' && (r.mate === null || r.mate <= 0) ? `No veo un mate forzado para ${s}, pero busca la mejor jugada.` : v.goal === 'ganar' && v.wp < .7 ? `Según el motor, ${s} no llegan a ganar por la fuerza. Aun así, busca la mejor jugada.` : v.goal === 'tablas' && v.wp < .35 ? `Según el motor, ${s} pierden aquí. Busca la defensa más dura.` : ''
    v.msg = no || (r.mate && r.mate > 0 && v.goal === 'mate' ? `Hay mate en ${r.mate}.` : 'Encuentra la mejor jugada.'); v.state = 'juega'; st.locked = false; up(0)
  }
  st.onMove = async (m, before) => {
    if (edit) return
    const k = ++v.tk; st.locked = true; v.moves.push(uci(m)); const best = v.best as Move, mate = st.p.isMate()
    v.state = 'piensa'; up(0)
    const r = mate || uci(m) === uci(best) ? { ok: true, wp: 1 } : await goodEnough(before.fen(), m, v.wp, .15); if (k !== v.tk) return
    if (!r.ok) { v.clean = false; v.state = 'mal'; v.msg = `${cap(voice(m, before))} no basta: ${r.wp < .2 ? 'pierdes la posición' : 'se escapa la ventaja'}.`; play('bad'); st.board?.mark({ bad: [sqName(to(m))] }); up(0); return }
    if (mate || !st.p.hasLegal() || ++v.n >= 6) { win(mate); return }
    const a = await think(st.p); if (k !== v.tk) return
    if (!a) { win(false); return }
    const reply = st.p.find(a.uci) as Move; st.play(reply, 260); v.moves.push(a.uci); if (!st.p.hasLegal()) { win(false); return }
    const nx = await think(st.p); if (k !== v.tk) return
    if (nx && nx.mate === null && v.n >= 3 && winP(nx.score) > .93) { win(false); return }
    v.wp = winP(nx.score); v.best = st.p.find(nx.uci) as Move; v.state = 'juega'; v.msg = 'Bien. ¿Y ahora?'; st.locked = false; up(0)
  }
  const win = (mate: boolean) => { v.state = 'fin'; v.msg = mate ? 'Jaque mate.' : v.goal === 'tablas' ? 'Has aguantado la posición.' : 'La posición ya está decidida.'; st.locked = true; play(mate ? 'mate' : 'good'); active(1); if (v.id) set(s => { const x = s.saved.find(a => a.id === v.id); if (x) x.solved = true }); up(0) }
  const retry = () => { st.back(replay().fen()); v.moves.pop(); st.back(replay().fen()); st.locked = false; v.state = 'juega'; v.msg = 'Otra idea.'; up(0) }
  const replay = () => { const p = new Position(fen()); for (const u of v.moves) p.make(p.find(u) as Move); return p }
  const show = async () => {
    if (v.state === 'mal') v.moves.pop(); const k = ++v.tk; st.back(replay().fen()); st.locked = true; v.state = 'visto'; v.msg = 'Pienso la línea…'; up(0)
    const r = await think(st.p); if (k !== v.tk || !r) return
    const l = toL(st.p, r), x = motifs(st.p, l.m, st.p.turn, { mate: l.mate, pv: l.pv })[0]; v.msg = `${cap(voice(l.m, st.p))}${x ? ': ' + x.text : ''}.${l.mate && l.mate > 0 ? ` Mate en ${l.mate}.` : ''}`; st.arrows([{ from: sqName(from(l.m)), to: sqName(to(l.m)), kind: 'good' }]); up(0)
    for (const m of l.pv.slice(0, 7)) { await new Promise(ok => setTimeout(ok, 1100)); if (k !== v.tk) return; if (!st.p.find(uci(m))) return; st.play(m, 300) }
  }
  const toEdit = () => { v.tk++; v.state = 'edita'; v.n = 0; v.moves = []; st.p = new Position(EMPTY); st.board?.select(null); st.board?.set(v.map, 240); paint(); up(0) }
  const save = (name: string) => { const id = v.id || Date.now().toString(36), x: SavedPos = { id, fen: fen(), goal: v.goal, name: name.trim() || `Posición del ${new Date().toLocaleDateString('es', { day: 'numeric', month: 'long' })}`, at: Date.now() }; set(s => { s.saved = [x, ...s.saved.filter(p => p.id !== id)].slice(0, 200) }); v.id = id; setSheet(''); toast('Guardada en Explorar', 'bookmark') }
  const paste = () => { const t = text.trim(); try { const p = new Position(t); if (!t.includes('/')) throw 0; put(fenMap(p.fen()), 240); v.turn = p.turn; v.castle = p.fen().split(' ')[2] !== '-'; setSheet(''); setText(''); paint(); up(0) } catch { toast('Ese texto no es una posición FEN', 'alert-triangle') } }
  const pal = (c: string) => 'kqrbnp'.split('').map(k => { const id = c + k; return <button key={id} aria-pressed={v.tool === id} aria-label={`Poner ${NAMES[' pnbrqk'.indexOf(k)]} de ${c === 'w' ? 'blancas' : 'negras'}`} style={{ backgroundImage: pieceImg(id) }} onClick={() => { v.tool = v.tool === id ? '' : id; st.board?.select(null); up(0) }} /> })
  return <div class="play">
    <div class="who"><IconBtn n="chevron-left" label="Volver" c="l" onClick={() => edit || saved ? back('entrenar') : toEdit()} /><div class="n"><b>{edit ? 'Editor de posiciones' : saved?.name ?? 'Tu posición'}</b>{!edit && <span>Juegan y {GOAL[v.goal]} {v.turn ? 'negras' : 'blancas'}</span>}</div>{edit ? <><IconBtn n="arrow-back-up" label="Deshacer" disabled={!v.undo.length} onClick={() => { const m = v.undo.pop(); if (m) { v.map = m; st.board?.set(m, 140); paint(); up(0) } }} /><IconBtn n="dots" label="Más opciones" c="r" onClick={() => setSheet('mas')} /></> : <button class="btn txt mini" style="width:auto" onClick={toEdit}>Editar</button>}</div>
    <Live ready={b => { st.board = b; b.set(v.map, 0); if (!edit) st.attach(b) }} cb={cb} flip={flip} />
    <div />
    <div class="panel" style="gap:4px" aria-live="polite">
      {edit ? <><div class="pal">{pal('w')}<button aria-label="Mover piezas" aria-pressed={!v.tool} onClick={() => { v.tool = ''; up(0) }}><Icon n="arrows-move" /></button>{pal('b')}<button aria-label="Borrar piezas" aria-pressed={v.tool === 'x'} onClick={() => { v.tool = v.tool === 'x' ? '' : 'x'; up(0) }}><Icon n="eraser" /></button></div>
        <div class="duo"><div style="flex:1"><Seg label="Turno" value={String(v.turn)} onChange={t => { v.turn = +t as 0 | 1; paint(); up(0) }} items={[['0', 'Blancas'], ['1', 'Negras']]} /></div><select aria-label="Objetivo" value={v.goal} onChange={e => { v.goal = e.currentTarget.value; up(0) }}>{GOALS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></div>
        {probs[0] && <p class="sm bad" style="display:flex;gap:6px;align-items:center"><Icon n="alert-triangle" />{probs[0].text}</p>}</>
        : <div class="in stack" key={v.state} style="gap:6px">{v.state === 'piensa' && <p class="mute">El motor analiza…</p>}{v.state === 'juega' && <><h3>Juegan {v.turn ? 'negras' : 'blancas'}</h3><p class="mute">{v.msg}</p></>}{v.state === 'mal' && <><h3 class="bad"><Icon n="x" />No funciona</h3><p>{v.msg}</p></>}{v.state === 'visto' && <><h3>Solución</h3><p>{v.msg}</p></>}{v.state === 'fin' && <><h3 class="ok"><Icon n="check" />{v.clean ? 'Resuelta' : 'Resuelta, con ayuda'}</h3><p>{v.msg}</p></>}</div>}
    </div>
    <div class="acts" style="gap:8px;padding:4px 0">
      {edit ? <><button class="btn mini sec" onClick={() => setSheet('guardar')} disabled={!!probs.length}>Guardar</button><button class="btn mini" disabled={!!probs.length} onClick={() => { v.n = 0; void solve() }}>Resolver</button></>
        : v.state === 'juega' ? <><button class="btn mini sec" onClick={() => void show()}>Ver solución</button>{!v.id && <button class="btn mini sec" onClick={() => setSheet('guardar')}>Guardar</button>}</>
        : v.state === 'mal' ? <><button class="btn mini sec" onClick={() => void show()}>Ver solución</button><button class="btn mini" onClick={retry}>Otra vez</button></>
        : v.state === 'fin' || v.state === 'visto' ? <><button class="btn mini sec" onClick={() => { v.n = 0; void solve() }}>Repetir</button><button class="btn mini" onClick={() => { newGame({ rival: 'eco', color: v.turn, mode: 'pos', fen: fen(), goal: 'Juega la posición contra el motor' }); go('partida') }}>Jugar contra el motor</button></> : null}
    </div>{promo}
    {sheet === 'mas' && <Sheet label="Opciones del editor" onClose={() => setSheet('')}>
      <Row icon="rotate-2" title="Empezar con la posición inicial" onClick={() => { put(fenMap(START), 240); v.turn = 0; v.castle = true; setSheet('') }} end={<></>} />
      <Row icon="trash" title="Vaciar el tablero" sub="Deja solo los reyes" onClick={() => { put(fenMap(EMPTY), 200); setSheet('') }} end={<></>} />
      <Row icon="arrows-exchange" title="Girar el tablero" onClick={() => { setFlip(!flip); setSheet('') }} end={<></>} />
      {castle && <Row icon="chess-rook" title="Permitir enrocar" sub="Rey y torre están en su casilla inicial" onClick={() => { v.castle = !v.castle; up(0) }} end={<span class="b sm">{v.castle ? 'Sí' : 'No'}</span>} />}
      <Row icon="download" title="Pegar una posición (FEN)" onClick={() => setSheet('pegar')} />
      <Row icon="copy" title="Copiar esta posición (FEN)" onClick={() => void copyText(fen())} end={<></>} />
      {v.id && <Row icon="x" title="Borrar de mis posiciones" onClick={() => { set(s => { s.saved = s.saved.filter(x => x.id !== v.id) }); v.id = ''; toast('Borrada'); go('entrenar', true) }} end={<></>} />}
    </Sheet>}
    {sheet === 'guardar' && <Sheet label="Guardar posición" onClose={() => setSheet('')}><form class="gap" onSubmit={e => { e.preventDefault(); save(text) }}><h2>Guardar posición</h2><input type="text" aria-label="Nombre" placeholder="Nombre, por ejemplo: revista, página 12" value={text} onInput={e => setText(e.currentTarget.value)} maxLength={60} /><button class="btn">Guardar</button></form></Sheet>}
    {sheet === 'pegar' && <Sheet label="Pegar posición" onClose={() => setSheet('')}><div class="gap"><h2>Pegar una posición</h2><textarea rows={3} aria-label="Texto FEN" placeholder="r1bqkbnr/pppp1ppp/2n5/… w KQkq - 0 1" value={text} onInput={e => setText(e.currentTarget.value)} /><button class="btn" onClick={paste}>Colocar</button></div></Sheet>}
  </div>
}
