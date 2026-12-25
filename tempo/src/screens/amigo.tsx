import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { BoardBox, Icon, Item, Seg, Top, closeSheet, copyText, notify, openSheet } from '../ui/kit';
import type { Board } from '../ui/board';
import { Position, START_FEN, from, isCapture, isCastle, promo, to, type Color, type Move, type Square } from '../core/chess';
import { moveWords } from '../coach/words';
import { play } from '../audio/wood';
import { decode, encode, merge, newId } from '../game/friend';
import { putGame } from '../store/archive';
import { logDay, state, update, type FriendGame } from '../store/state';
import { openingName } from '../data/names';
import { go } from '../ui/router';
import { MoveList, PromoPick } from './partida';
import { Confirm } from './ajustes';

const at = (moves: Move[]): Position => { const p = new Position(START_FEN); for (const m of moves) p.make(m); return p; };
const put = (g: FriendGame): void => update(s => { s.friends = [g, ...s.friends.filter(x => x.id !== g.id)]; });
const link = (code: string): string => location.href.split('#')[0] + '#amigo-' + code;

/** Recibe un código y abre la partida que contiene. */
function receive(text: string): string | null {
  const c = decode(text);
  if (!c) { notify('Ese mensaje no contiene una jugada válida', 'alert-triangle'); return null; }
  const mine = state.value.friends.find(f => f.id === c.id);
  if (!mine) { put({ id: c.id, moves: c.moves, me: (c.moves.length & 1) as Color, name: '', at: Date.now() }); return c.id; }
  const r = merge(mine.moves, c.moves);
  if (r === 'nuevo') put({ ...mine, moves: c.moves, at: Date.now() });
  else if (r === 'antiguo') notify('Ese mensaje es de una jugada anterior', 'history');
  else if (r === 'distinto') notify('Las jugadas no coinciden con tu partida', 'alert-triangle');
  return c.id;
}

export default function Amigo({ arg }: { arg: string }): JSX.Element | null {
  const s = state.value, known = s.friends.find(f => f.id === arg);
  useEffect(() => { if (arg && !known) { const id = receive(arg); go(id ? 'amigo-' + id : 'amigo', true); } }, [arg]);
  if (known) return <Game g={known} />;
  if (arg) return null;
  return <Lobby />;
}

export function Paste({ done }: { done?: () => void }): JSX.Element {
  const [t, setT] = useState('');
  return <div class="stack g12"><p class="mute">Pega el mensaje completo de tu amigo o solo el código.</p><textarea class="inp" rows={4} aria-label="Mensaje recibido" value={t} onInput={e => setT(e.currentTarget.value)} /><button class="btn" disabled={!t.trim()} onClick={() => { const id = receive(t); if (id) { closeSheet(); go('amigo-' + id); done?.(); } }}>Abrir la jugada</button></div>;
}

function Lobby(): JSX.Element {
  const list = state.value.friends, [col, setCol] = useState<'b' | 'n'>('b');
  const start = () => { const id = newId(); put({ id, moves: [], me: col === 'b' ? 0 : 1, name: '', at: Date.now() }); go('amigo-' + id); };
  return (
    <div>
      <Top title="Partida por mensaje" onBack={() => go('jugar')} />
      <p class="lead mt8">Haz tu jugada, envíala por el chat que uses y espera la respuesta. Sin cuentas y sin prisa.</p>
      <div class="mt16"><Seg label="Tu color" value={col} opts={[['b', 'Empiezo yo'], ['n', 'Empieza mi amigo']]} on={setCol} /></div>
      <button class="btn mt12" onClick={start}>Nueva partida</button>
      <button class="btn alt mt8" onClick={() => openSheet('Pegar un mensaje', () => <Paste />)}><Icon n="message-circle" s={20} />Pegar un mensaje recibido</button>
      {!!list.length && <section class="sec"><h2>Tus partidas</h2>{list.map(g => { const p = at(g.moves), turn = p.turn === g.me; return <Item key={g.id} icon={g.done ? 'check' : turn ? 'player-play' : 'clock'} title={g.name || `Partida ${g.id.toUpperCase()}`} sub={g.done ?? (g.moves.length ? `Jugada ${p.full}. ${turn ? 'Te toca' : 'Esperando respuesta'}` : 'Sin empezar')} onClick={() => go('amigo-' + g.id)} />; })}</section>}
    </div>
  );
}

function Game({ g }: { g: FriendGame }): JSX.Element {
  const pos = useMemo(() => at(g.moves), [g.moves]), [pending, setP] = useState<Move>(0), [pick, setPick] = useState<{ a: Square; b: Square } | null>(null), [view, setView] = useState<number | null>(null), [sent, setSent] = useState(false);
  const board = useRef<Board | null>(null), me = g.me as Color, mine = pos.turn === me, shown = pending ? (() => { const q = pos.clone(); q.make(pending); return q; })() : pos, o = shown.outcome(), over = !!g.done || (!pending && !!pos.outcome());
  const code = encode(g.id, pending ? [...g.moves, pending] : g.moves), n = g.moves.length;
  useEffect(() => { setSent(false); setView(null); }, [n]);
  const move = (a: Square, b: Square, pr = 0) => {
    const c = pos.moves().filter(m => from(m) === a && to(m) === b);
    if (!c.length || !mine || pending) return;
    if (c.length > 1 && !pr) { setPick({ a, b }); return; }
    setPick(null);
    const m = c.length > 1 ? c.find(x => promo(x) === pr)! : c[0];
    play(isCastle(m) ? 'enrocar' : isCapture(m) ? 'capturar' : 'mover'); setP(m);
  };
  const ending = (p: Position): string | undefined => { const r = p.outcome(); return r ? (r.kind === 'mate' ? (r.winner === me ? 'Ganaste por jaque mate' : 'Perdiste por jaque mate') : 'Tablas') : undefined; };
  const close = (moves: Move[], done: string) => { void putGame({ id: 'a' + g.id, at: Date.now(), start: START_FEN, moves, color: me, rivalName: g.name || 'tu amigo', result: done.startsWith('Ganaste') ? 1 : done.startsWith('Tablas') ? 0.5 : 0, why: done.includes('mate') ? 'por jaque mate' : done.includes('rend') ? 'por rendición' : 'por acuerdo', rated: false, mode: 'amigo', opening: openingName(moves) }); logDay({ games: 1, wins: done.startsWith('Ganaste') ? 1 : 0 }); };
  useEffect(() => { const d = !g.done && ending(pos); if (d) { put({ ...g, done: d }); close(g.moves, d); } }, [n]);
  const send = async () => {
    const moves = pending ? [...g.moves, pending] : g.moves, p = at(moves), d = ending(p);
    const text = `${pending ? `Mi jugada: ${moveWords(pos, pending)}.` : n ? 'Te toca en nuestra partida.' : 'Te reto a una partida de ajedrez. Empiezas tú.'}${d ? '' : ' Abre el enlace para responder:'} ${link(code)}`;
    const commit = () => { if (pending) { const gg = { ...g, moves, at: Date.now(), ...(d ? { done: d } : {}) }; put(gg); if (d) close(moves, d); setP(0); } setSent(true); };
    if (matchMedia('(pointer:coarse)').matches && navigator.share) { try { await navigator.share({ text }); commit(); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
    if (await copyText(text)) { commit(); notify('Mensaje copiado. Pégalo en vuestro chat', 'copy'); }
    else openSheet('Copia este mensaje', () => <div class="stack g12"><textarea class="inp" rows={5} readOnly value={text} aria-label="Mensaje para enviar" /><button class="btn" onClick={() => { commit(); closeSheet(); }}>Ya lo he copiado</button></div>);
  };
  const v = view ?? n, look = view !== null && view !== n;
  const Name = (): JSX.Element => { const [t, setT] = useState(g.name); return <form class="stack g12" onSubmit={e => { e.preventDefault(); put({ ...g, name: t.trim() }); closeSheet(); }}><input class="inp" aria-label="Nombre de tu amigo" placeholder="Nombre de tu amigo" maxLength={30} value={t} onInput={e => setT(e.currentTarget.value)} /><button class="btn" type="submit">Guardar</button></form>; };
  return (
    <div class="game">
      <Top title={g.name || `Partida ${g.id.toUpperCase()}`} onBack={() => go('amigo')} right={<button class="ib" aria-label="Opciones" onClick={() => openSheet('Partida', () => <div>
        <Item icon="pencil" title="Poner nombre" onClick={() => openSheet('Nombre', () => <Name />)} />
        {!over && <Item icon="flag" title="Rendirse" onClick={() => openSheet('Rendirse', () => <Confirm t="La partida termina y gana tu amigo. Avísale por el chat." yes="Rendirse" bad on={() => { put({ ...g, done: 'Te rendiste' }); close(g.moves, 'Te rendiste'); closeSheet(); }} />)} />}
        <Item icon="trash" title="Borrar la partida" onClick={() => openSheet('Borrar la partida', () => <Confirm t="Se borra de este dispositivo." yes="Borrar" bad on={() => { closeSheet(); go('amigo'); update(s => { s.friends = s.friends.filter(x => x.id !== g.id); }); }} />)} />
      </div>)}><Icon n="dots" /></button>} />
      <div style={{ position: 'relative' }}>
        <BoardBox pos={look ? at(g.moves.slice(0, v)) : shown} last={look ? g.moves[v - 1] ?? 0 : pending || (n ? g.moves[n - 1] : 0)} flip={me === 1} free={mine && !pending && !over && !look ? me : null} coords={state.value.settings.coords} board={b => { board.current = b; }} onMove={(a, b) => move(a, b)} onIllegal={() => { play('ilegal'); board.current?.shake(); }} label={`Partida por mensaje. Juegas con ${me ? 'negras' : 'blancas'}`} />
        {pick && <PromoPick color={me} pick={t => move(pick.a, pick.b, t)} cancel={() => setPick(null)} />}
      </div>
      <div class="coach" role="status" style={{ paddingTop: '10px' }}>
        {n > 0 && <MoveList start={START_FEN} moves={g.moves} view={v} set={setView} />}
        <div class="txt"><p class="lead">{over ? `${g.done ?? ending(pos)}.` : pending ? <><b>{o ? (o.kind === 'mate' ? '¡Jaque mate!' : 'Tablas.') : 'Buena.'}</b> Envía la jugada para que tu amigo responda.</> : mine ? 'Te toca mover.' : sent || n ? 'Esperando a tu amigo. Cuando responda, abre su enlace o pega su mensaje.' : 'Envía la invitación: empieza tu amigo.'}</p></div>
        {over ? <button class="btn" onClick={() => go('revision-a' + g.id)}>Revisar la partida</button>
          : pending ? <><button class="btn" onClick={() => void send()}><Icon n="share" s={20} />Enviar la jugada</button><button class="btn bare" onClick={() => { setP(0); play('mover'); }}>Cambiar la jugada</button></>
          : !mine ? <><button class="btn" onClick={() => openSheet('Pegar un mensaje', () => <Paste />)}>Pegar su respuesta</button><button class="btn bare" onClick={() => void send()}>{n ? 'Volver a enviar mi jugada' : 'Enviar la invitación'}</button></> : null}
      </div>
    </div>
  );
}
