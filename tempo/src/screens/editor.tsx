import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { BoardBox, Icon, Item, Seg, Top, cls, closeSheet, copyText, notify, openSheet } from '../ui/kit';
import type { Arrow } from '../ui/board';
import { Position, START_FEN, from, isCapture, to, type Color, type Move, type Piece, type Square } from '../core/chess';
import { check, fromFen, toFen, type Placement } from '../train/position-check';
import { whyGood } from '../coach/advise';
import { balanceWords, cap, moveWords } from '../coach/words';
import { bestLines, loadStockfish, strong, type Evaled } from '../engine/client';
import { isMate, mateIn } from '../engine/search';
import { play } from '../audio/wood';
import { startGame } from '../game/live';
import { logDay, state, update, type CustomPos } from '../store/state';
import { go } from '../ui/router';
import { Confirm } from './ajustes';

type Goal = 'mejor' | 'ganar' | 'mate1' | 'mate2' | 'mate3' | 'mate4' | 'tablas';
const GOALS: [Goal, string][] = [['mejor', 'Encontrar la mejor jugada'], ['ganar', 'Ganar'], ['mate1', 'Mate en 1'], ['mate2', 'Mate en 2'], ['mate3', 'Mate en 3'], ['mate4', 'Mate en 4'], ['tablas', 'Conseguir tablas']];
const goalName = (g: string): string => GOALS.find(x => x[0] === g)?.[1] ?? 'Encontrar la mejor jugada';
const EMPTY = '4k3/8/8/8/8/8/8/4K3 w - - 0 1';

export default function Editor({ arg }: { arg: string }): JSX.Element {
  const saved = state.value.custom.find(c => c.id === arg), f0 = fromFen(saved?.fen ?? sessionStorage.getItem('tempo:editor') ?? EMPTY)!;
  const [b, setB] = useState<Placement>(f0.board), [turn, setTurn] = useState<Color>(f0.turn), [tool, setTool] = useState<Piece | -1>(1), [goal, setGoal] = useState<Goal>((saved?.goal as Goal) ?? 'mejor'), [flip, setFlip] = useState(false);
  const [sol, setSol] = useState<{ best: Evaled; second: Evaled | null; text: string } | 'busca' | null>(null), [demo, setDemo] = useState<{ pos: Position; last: Move } | null>(null);
  const alive = useRef(true), run = useRef(0);
  useEffect(() => { alive.current = true; void loadStockfish(); return () => { alive.current = false; }; }, []);
  const c = useMemo(() => check(b, turn), [b, turn]), fen = toFen(b, turn);
  useEffect(() => { try { sessionStorage.setItem('tempo:editor', fen); } catch { /* privado */ } }, [fen]);
  const pos = useMemo(() => { const p = new Position(); p.load(fen); return p; }, [fen]);
  const change = (f: (m: Placement) => void) => { const m = new Map(b); f(m); setB(m); setSol(null); setDemo(null); run.current++; };
  const tap = (s: Square) => { play('toque'); change(m => { if (tool === -1 || m.get(s) === tool) m.delete(s); else { if ((tool & 7) === 6) for (const [k, v] of m) if (v === tool) m.delete(k); m.set(s, tool); } }); };

  const solve = async () => {
    setSol('busca');
    if (!strong()) await Promise.race([loadStockfish(), new Promise(r => setTimeout(r, 8000))]);
    const l = await bestLines(fen, [], { ms: 1600, multipv: 2 }).catch(() => []);
    if (!alive.current) return;
    if (!l[0]) { setSol(null); notify('No se pudo analizar', 'alert-triangle'); return; }
    const [x, y] = l, mate = isMate(x.score) && x.score > 0 ? mateIn(x.score) : 0, want = goal.startsWith('mate') ? +goal.slice(4) : 0;
    let t = '';
    if (want) t = mate && mate <= want ? (mate < want ? `Hay mate incluso antes, en ${mate}.` : `Sí, hay mate en ${want}.`) : mate ? `No hay mate en ${want}: el más corto es en ${mate}. ¿Está bien copiada?` : `No hay mate en ${want}. Revisa si la posición está bien copiada.`;
    else if (goal === 'ganar') t = x.score > 250 ? 'Sí, se gana.' : 'Con juego correcto no se gana. Revisa si está bien copiada.';
    else if (goal === 'tablas') t = Math.abs(x.score) < 80 ? 'Sí, son tablas.' : x.score > 0 ? 'Incluso puedes ganar.' : 'Con juego correcto no se salva.';
    else t = `${balanceWords(x.score)}.`;
    if (y && !mate && x.score - y.score < 40) t += ` También vale ${moveWords(pos, y.move)}.`;
    setSol({ best: x, second: y ?? null, text: t }); play('bien'); logDay({ lessons: 1 });
  };
  const animate = async () => {
    if (!sol || sol === 'busca') return;
    const id = ++run.current, p = pos.clone();
    for (const m of sol.best.pv.slice(0, 7)) { const k = isCapture(m); p.make(m); setDemo({ pos: p.clone(), last: m }); play(p.outcome()?.kind === 'mate' ? 'mate' : k ? 'capturar' : 'mover'); await new Promise(r => setTimeout(r, 850)); if (!alive.current || id !== run.current) return; }
  };
  const store = (name: string) => {
    const id = saved?.id ?? Date.now().toString(36), it: CustomPos = { id, fen, goal, name: name.trim() || goalName(goal), at: Date.now(), solved: saved?.fen === fen ? saved.solved : false };
    update(s => { s.custom = [it, ...s.custom.filter(x => x.id !== id)]; });
    closeSheet(); notify('Posición guardada', 'check'); return id;
  };
  const try_ = () => { startGame({ mode: 'posicion', start: fen, color: turn, coach: true, clock: null, endId: saved?.fen === fen ? saved.id : undefined, rule: goal === 'tablas' ? 'tablas' : 'gana' }); go('partida'); };
  const Save = (): JSX.Element => { const [n, setN] = useState(saved?.name ?? ''); return <form class="stack g12" onSubmit={e => { e.preventDefault(); store(n); }}><input class="inp" placeholder="Nombre, por ejemplo «Revista, página 12»" aria-label="Nombre" maxLength={60} value={n} onInput={e => setN(e.currentTarget.value)} /><button class="btn" type="submit">Guardar</button></form>; };
  const Fen = (): JSX.Element => { const [t, setT] = useState(''); const go_ = () => { const f = fromFen(t); if (!f) { notify('Ese código no es una posición', 'alert-triangle'); return; } setB(f.board); setTurn(f.turn); setSol(null); closeSheet(); }; return <div class="stack g12"><p class="mute">Si tienes el código FEN de la posición, pégalo aquí.</p><input class="inp" aria-label="Código FEN" value={t} onInput={e => setT(e.currentTarget.value)} /><button class="btn" onClick={go_}>Colocar</button><button class="btn bare" onClick={async () => { notify((await copyText(fen)) ? 'FEN copiado' : 'No se pudo copiar', 'copy'); }}>Copiar el FEN actual</button></div>; };
  const List = (): JSX.Element => <div>{state.value.custom.length ? state.value.custom.map(x => <div class="line" key={x.id}><Item icon={x.solved ? 'check' : 'puzzle'} title={x.name} sub={`${goalName(x.goal)}. ${x.solved ? 'Resuelta' : 'Pendiente'}`} onClick={() => { closeSheet(); go('editor-' + x.id); }} /><button class="ib" aria-label={`Borrar ${x.name}`} onClick={() => openSheet('Borrar posición', () => <Confirm t={`Se borra «${x.name}».`} yes="Borrar" bad on={() => { update(s => { s.custom = s.custom.filter(q => q.id !== x.id); }); closeSheet(); }} />)}><Icon n="trash" s={20} /></button></div>) : <p class="mute" style={{ paddingBottom: '12px' }}>Aquí verás las posiciones que guardes.</p>}</div>;
  const menu = () => openSheet('Posición', () => <div>
    <Item icon="book" title="Mis posiciones" sub={`${state.value.custom.length} guardadas`} onClick={() => openSheet('Mis posiciones', () => <List />)} />
    <Item icon="refresh" title="Posición inicial" right={<span />} onClick={() => { const f = fromFen(START_FEN)!; setB(f.board); setTurn(0); setSol(null); closeSheet(); }} />
    <Item icon="trash" title="Vaciar el tablero" right={<span />} onClick={() => { const f = fromFen(EMPTY)!; setB(f.board); setTurn(0); setSol(null); closeSheet(); }} />
    <Item icon="rotate" title="Girar el tablero" right={<span />} onClick={() => { setFlip(!flip); closeSheet(); }} />
    <Item icon="copy" title="Pegar o copiar FEN" onClick={() => openSheet('Código FEN', () => <Fen />)} />
  </div>);

  if (sol) {
    const s = sol === 'busca' ? null : sol, arrows: Arrow[] = s && !demo ? [{ from: from(s.best.move), to: to(s.best.move), kind: 'buena' }] : [];
    return (
      <div class="game">
        <Top title="Solución" onBack={() => { run.current++; setSol(null); setDemo(null); }} />
        <BoardBox pos={demo?.pos ?? pos} last={demo?.last ?? 0} flip={flip} still arrows={arrows} coords={state.value.settings.coords} label="Solución" />
        <div class="coach" role="status" style={{ paddingTop: '14px' }}>
          <div class="txt">{s ? <><p class="lead"><b>{cap(moveWords(pos, s.best.move))}.</b> {s.text}</p><p>{whyGood(pos, s.best, null)}</p></> : <p class="lead mute">Buscando la solución <span class="dots"><i /><i /><i /></span></p>}</div>
          {s && <><button class="btn" onClick={() => openSheet('Guardar posición', () => <Save />)}>Guardar</button><div class="btns"><button class="btn alt sm" onClick={() => void animate()}><Icon n="player-play" s={20} />Reproducir</button><button class="btn alt sm" onClick={() => { setSol(null); setDemo(null); }}>Editar</button></div></>}
        </div>
      </div>
    );
  }
  const note = c.errors[0] ?? c.warnings[0];
  return (
    <div class="game editor">
      <Top title={saved?.name ?? 'Editor'} onBack={() => go('entrenar')} right={<><button class="ib" aria-label="Guardar posición" disabled={!c.ok} style={{ opacity: c.ok ? 1 : 0.35 }} onClick={() => openSheet('Guardar posición', () => <Save />)}><Icon n="device-floppy" /></button><button class="ib" aria-label="Más opciones" onClick={menu}><Icon n="dots" /></button></>} />
      <BoardBox pos={pos} flip={flip} coords={state.value.settings.coords} onTap={tap} label="Editor. Toca una casilla para poner la pieza elegida" />
      <div class="coach edit">
        <div class="pal" role="radiogroup" aria-label="Pieza para colocar">
          {[0, 1].flatMap(k => [...[6, 5, 4, 3, 2, 1].map(t => { const p = t | (k << 3); return <button key={p} role="radio" aria-checked={tool === p} aria-label={`${['', 'peón', 'caballo', 'alfil', 'torre', 'dama', 'rey'][t]} ${k ? 'negro' : 'blanco'}`.replace(/(torre|dama) (negr|blanc)o/, '$1 $2a')} class={cls(tool === p && 'on')} onClick={() => setTool(p)}><i class={`pc pc-${k ? 'b' : 'w'}${'.pnbrqk'[t]}`} /></button>; }), k ? <button key="flip" aria-label="Limpiar el tablero" onClick={() => change(m => m.clear())}><Icon n="refresh" s={22} /></button> : <button key="del" role="radio" aria-checked={tool === -1} aria-label="Quitar piezas" class={cls(tool === -1 && 'on')} onClick={() => setTool(-1)}><Icon n="trash" s={22} /></button>])}
        </div>
        <div class="line"><div class="grow"><Seg label="Turno" value={turn ? 'n' : 'b'} opts={[['b', 'Blancas'], ['n', 'Negras']]} on={v => { setTurn(v === 'n' ? 1 : 0); setSol(null); }} /></div>
          <button class="chip grow" style={{ justifyContent: 'space-between' }} onClick={() => openSheet('Objetivo', () => <div>{GOALS.map(([k, t]) => <Item key={k} title={t} right={goal === k ? <Icon n="check" /> : <span />} onClick={() => { setGoal(k); closeSheet(); }} />)}</div>)}><span class="clip">{goal === 'mejor' ? 'Mejor jugada' : goalName(goal).replace('Conseguir t', 'T')}</span><Icon n="chevron-down" s={18} /></button></div>
        {note && <p class={cls('small', c.errors.length ? 'warnt' : 'mute')} role="alert">{note}</p>}
        <div class="btns" style={{ marginTop: 'auto' }}><button class="btn sm" disabled={!c.ok || !!c.warnings.length} onClick={try_}>Resolverla yo</button><button class="btn alt sm" disabled={!c.ok || !!c.warnings.length} onClick={() => void solve()}>Ver la solución</button></div>
      </div>
    </div>
  );
}
