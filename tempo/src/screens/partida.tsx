import { useEffect, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { play } from '../audio/wood';
import { hush } from '../audio/voice';
import { BoardBox, Avatar, Icon, Item, Seg, Top, cls, closeSheet, copyText, notify, openSheet } from '../ui/kit';
import type { Arrow, Board, Mark } from '../ui/board';
import { Position, START_FEN, from, sqName, to, toSan, type Color, type Move } from '../core/chess';
import { cap, moveWords, balanceWords, costWords } from '../coach/words';
import { live, outro, playRival, resumeGame, startGame } from '../game/live';
import type { Session } from '../game/session';
import { countUp, levelFx, mateFx, winFx } from '../ui/fx';
import { go } from '../ui/router';
import { setting, state } from '../store/state';
import { nextStep } from '../train/path';
import { endgameById } from '../data/endgames';
import { isMate } from '../engine/search';

const VAL = [0, 1, 3, 3, 5, 9, 0];

export function Captured({ pos, c }: { pos: Position; c: Color }): JSX.Element | null {
  // Piezas que `c` ha tomado, según lo que le falta al rival.
  const full = [0, 8, 2, 2, 2, 1], left = [0, 0, 0, 0, 0, 0, 0], mine = [0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < pos.count[c ^ 1]; i++) left[pos.board[pos.list[(c ^ 1) * 32 + i]] & 7]++;
  for (let i = 0; i < pos.count[c]; i++) mine[pos.board[pos.list[c * 32 + i]] & 7]++;
  let d = 0;
  for (let t = 1; t < 6; t++) d += (mine[t] - left[t]) * VAL[t];
  const got: string[] = [];
  for (let t = 1; t < 6; t++) for (let k = left[t]; k < full[t]; k++) got.push((c ? 'w' : 'b') + '.pnbrq'[t]);
  if (!got.length && d <= 0) return null;
  return <span class="caps" aria-label={d > 0 ? `ventaja de ${d}` : 'piezas capturadas'}>{got.map((g, i) => <i key={i} class={'pc-' + g} />)}{d > 0 && <b>+{d}</b>}</span>;
}

function Clock({ s, c }: { s: Session; c: Color }): JSX.Element | null {
  s.clockTick.value; s.tick.value;
  if (!s.cfg.clock) return null;
  const t = s.clock[c], m = Math.floor(t / 60000), sec = Math.floor(t / 1000) % 60;
  const txt = t < 10000 ? (t / 1000).toFixed(1).replace('.', ',') : `${m}:${String(sec).padStart(2, '0')}`;
  return <span class={cls('clk', s.pos.turn === c && !s.over && 'on', t < 20000 && 'low')} role="timer" aria-label={`Reloj: ${m} minutos ${sec} segundos`}>{txt}</span>;
}

export function MoveList({ start, moves, view, set }: { start: string; moves: Move[]; view: number; set: (n: number) => void }): JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const e = ref.current?.querySelector<HTMLElement>('.on'); if (e && ref.current) ref.current.scrollTo({ left: e.offsetLeft - ref.current.clientWidth / 2, behavior: 'smooth' }); }, [view, moves.length]);
  const p = new Position(start), out: JSX.Element[] = [], b0 = p.turn;
  moves.forEach((m, i) => {
    if ((i + b0) % 2 === 0) out.push(<em key={'n' + i}>{p.full}.</em>);
    const san = toSan(p, m), w = moveWords(p, m);
    out.push(<button key={i} class={view === i + 1 ? 'on' : ''} aria-label={w} aria-current={view === i + 1} onClick={() => set(i + 1)}>{san}</button>);
    p.make(m);
  });
  return <div class="moves" ref={ref} aria-label="Jugadas">{out}</div>;
}

export const say = (p: Position, m: Move): string => (state.value.settings.notation ? `${cap(moveWords(p, m))} (${toSan(p, m)})` : cap(moveWords(p, m)));

function CoachPanel({ s }: { s: Session }): JSX.Element {
  const c = s.coach.value;
  s.tick.value;
  if (s.thinking.value || (c.k === 'nada' && !s.over)) return <div class="coach"><div class="txt mute">{s.thinking.value ? (s.say.value ? <p>«{s.say.value}»</p> : <p>Turno de tu rival. Piensa qué te gustaría jugar después.</p>) : <p>Revisando tu jugada…</p>}</div></div>;
  if (c.k === 'piensa') return <div class="coach"><div class="txt mute"><p>Leyendo la posición <span class="dots"><i /><i /><i /></span></p></div></div>;
  if (c.k === 'error') {
    const p = s.posAt(c.j.ply);
    return (
      <div class="coach" role="status">
        <div class="txt">
          <p><span class="key bad" /><b>{c.j.verdict === 'grave' ? 'Cuidado' : 'Espera'}: {moveWords(p, c.j.move)}.</b></p>
          <p>{c.j.text} {c.j.loss < 5000 && <span class="mute">Cuesta {costWords(c.j.loss)}.</span>}</p>
        </div>
        <button class="btn" onClick={() => s.rethink()}>Repensar la jugada</button>
        <div class="btns">
          <button class="btn alt sm" disabled={c.showing} onClick={() => void s.showPunishment()}><Icon n="eye" s={20} />Ver qué pasa</button>
          <button class="btn alt sm" onClick={() => s.accept()}>Seguir así</button>
        </div>
      </div>
    );
  }
  if (c.k === 'causa') {
    const p = s.posAt(c.j.ply);
    return (
      <div class="coach" role="status">
        <div class="txt"><p><span class="key warn" /><b>El problema no es de ahora.</b></p><p>Viene de tu {moveWords(p, c.j.move)}, en la jugada {p.full}. {c.j.text}</p></div>
        <div class="btns"><button class="btn sm" onClick={() => { s.rewind(c.j.ply); notify(`De vuelta en la jugada ${p.full}`, 'history'); }}>Volver a ese momento</button><button class="btn alt sm" onClick={() => s.resumeAdvice()}>Seguir aquí</button></div>
      </div>
    );
  }
  if (c.k !== 'consejo') return <div class="coach" />;
  const { a } = c;
  if (!s.arrows && !c.shown) {
    const h = c.hint ? a.hints[c.hint - 1] : null;
    return (
      <div class="coach" role="status">
        <div class="txt">{h ? <p class="lead">{h.text}</p> : <><p>{!s.moves.length && s.cfg.endId ? endgameById(s.cfg.endId)?.idea ?? 'Tómate tu tiempo: mira jaques, capturas y amenazas.' : a.threat ? 'Antes de mover, mira qué ha cambiado con la última jugada.' : a.intent}</p><p class="mute">Decide tu jugada o pide una pista.</p></>}</div>
        <div class="btns"><button class="btn sm" onClick={() => s.nextHint()}><Icon n="bulb" s={20} />{c.hint ? 'Otra pista' : 'Pista'}</button><button class="btn alt sm" onClick={() => s.reveal()}>Ver la jugada</button></div>
      </div>
    );
  }
  return (
    <div class="coach" role="status">
      <div class="txt">
        <p>{a.threat && <span class="key warn" />}{a.intent}</p>
        <p><span class="key ok" /><b>{say(s.pos, a.best.move)}.</b> {a.why}</p>
        <p><b>Plan.</b> {a.plan}</p>
        {a.tempting && <p><span class="key bad" />{a.tempting.text}</p>}
        <p class="mute">{balanceWords(a.score)}{isMate(a.score) ? '' : '.'}</p>
      </div>
    </div>
  );
}

function EndCard({ s }: { s: Session }): JSX.Element {
  const r = s.result.value!, o = outro.value, n = useRef<HTMLElement>(null);
  useEffect(() => { if (o && n.current && o.rec.rated) countUp(n.current, o.rec.eloAfter! - o.delta, o.rec.eloAfter!); }, [o]);
  const local = s.cfg.mode === 'local';
  if (s.cfg.mode === 'final' || s.cfg.mode === 'posicion') return <GoalEnd s={s} />;
  const head = local ? (r.winner === null ? 'Tablas' : r.winner ? 'Ganan las negras' : 'Ganan las blancas') : r.score === 1 ? '¡Has ganado!' : r.score ? 'Tablas' : s.rival ? `Gana ${s.rival.name}` : 'No ha podido ser';
  const again = () => { if (s.rival) playRival(s.rival.id, { coach: s.cfg.coach, clock: s.cfg.clock, color: (s.cfg.color ^ 1) as Color, mind: s.cfg.mode === 'rival' && s.rival.id === 'eco' ? undefined : s.cfg.mind }); else startGame({ ...s.cfg, moves: [], left: undefined }); };
  return (
    <div class="endcard" role="status">
      <div>
        <h2>{head}</h2>
        <p class="mute">{cap(r.why)}.{s.say.value && ` «${s.say.value}»`}</p>
      </div>
      {o?.rec.rated && <p class="lead">Tu Elo: <b ref={n as any} class="num">{o.rec.eloAfter}</b> <span class={o.delta >= 0 ? 'tag ok' : 'tag'}>{o.delta >= 0 ? '+' : ''}{o.delta}</span></p>}
      {o?.levelUp && <p class="note ok"><b>Subes de nivel: {o.levelUp}.</b></p>}
      {o?.firstWin && <p class="note ok"><b>{s.rival!.name}, vencid{['Carmen', 'Lucía', 'Inés', 'Valeria', 'Sombra'].includes(s.rival!.name) ? 'a' : 'o'}.</b> Ya puedes pasar al siguiente rival.</p>}
      {!!o?.badges.length && <p class="line small"><Icon n="award" s={20} />Logro: {o.badges.map(b => b.name).join(', ')}</p>}
      <div class="stack g8" style={{ marginTop: 'auto' }}>
        {o && s.moves.length > 7 ? <button class="btn" onClick={() => go('revision-' + o.rec.id)}>Revisar la partida</button> : null}
        <div class="btns"><button class="btn alt sm" onClick={again}><Icon n="repeat" s={20} />Revancha</button><button class="btn alt sm" onClick={() => go('jugar')}>Otro rival</button></div>
      </div>
    </div>
  );
}

/** Cierre de un final o de una posición del editor. */
function GoalEnd({ s }: { s: Session }): JSX.Element {
  const r = s.result.value!, won = s.cfg.rule === 'tablas' ? r.score >= 0.5 : r.score === 1, fin = s.cfg.mode === 'final';
  const step = fin ? nextStep(state.value) : null;
  return (
    <div class="endcard" role="status">
      <div><h2>{won ? '¡Conseguido!' : r.score ? 'Se escapó: tablas' : 'Todavía no'}</h2><p class="mute">{cap(r.why)}.</p></div>
      {!won && <p>{s.cfg.rule !== 'tablas' && r.why.includes('ahogado') ? 'El rey rival se quedó sin jugadas y sin estar en jaque. Antes de cada jugada, comprueba que le dejas una casilla.' : 'Inténtalo otra vez y pide una pista cuando dudes.'}</p>}
      <div class="stack g8" style={{ marginTop: 'auto' }}>
        {won && step ? <button class="btn" onClick={() => go(step.to)}>Siguiente: {step.title}</button> : <button class="btn" onClick={() => startGame({ ...s.cfg, moves: [], left: undefined })}>{won ? 'Repetir' : 'Intentarlo otra vez'}</button>}
        <button class="btn bare" onClick={() => go(fin ? 'entrenar' : 'editor')}>{fin ? 'Volver a entrenar' : 'Volver al editor'}</button>
      </div>
    </div>
  );
}

function Menu({ s, flip, setFlip }: { s: Session; flip: boolean; setFlip: (v: boolean) => void }): JSX.Element {
  const [sure, ask] = useState(false);
  const pgn = () => { const p = new Position(s.start), o: string[] = []; s.moves.forEach((m, i) => { if (i % 2 === 0) o.push(`${p.full}.`); o.push(toSan(p, m, 'en')); p.make(m); }); return o.join(' '); };
  return (
    <div class="stack">
      <Item icon="rotate" title="Girar el tablero" right={<span />} onClick={() => { setFlip(!flip); closeSheet(); }} />
      {!s.over && s.cfg.mode !== 'final' && s.cfg.mode !== 'posicion' && <Item icon="heart-handshake" title={s.cfg.mode === 'local' ? 'Acordar tablas' : 'Ofrecer tablas'} right={<span />} onClick={() => { closeSheet(); if (!s.offerDraw()) notify(`${s.rival?.name} prefiere seguir`); }} />}
      {!s.over && <Item icon="flag" title={sure ? 'Toca otra vez para rendirte' : 'Rendirse'} right={<span />} onClick={() => { if (sure) { closeSheet(); s.resign(); } else ask(true); }} />}
      <Item icon="copy" title="Copiar la partida (PGN)" right={<span />} onClick={async () => { notify((await copyText(pgn())) ? 'Partida copiada' : 'No se pudo copiar', 'copy'); closeSheet(); }} />
      <Item icon={state.value.settings.sound ? 'volume' : 'volume-off'} title={state.value.settings.sound ? 'Silenciar' : 'Activar el sonido'} right={<span />} onClick={() => { setting('sound', !state.value.settings.sound); closeSheet(); }} />
      {s.coached && <div class="mt12"><p class="small mute" style={{ marginBottom: '8px' }}>Cómo te ayuda el entrenador</p><Seg label="Estilo del entrenador" value={state.value.settings.coach} opts={[['flechas', 'Con flechas'], ['preguntas', 'Con preguntas']]} on={v => { setting('coach', v); s.resumeAdvice(); closeSheet(); }} /></div>}
    </div>
  );
}

export function PromoPick({ color, pick, cancel }: { color: Color; pick: (t: number) => void; cancel: () => void }): JSX.Element {
  return (
    <div class="promo" role="dialog" aria-label="Elige la pieza" onClick={e => { if (e.target === e.currentTarget) cancel(); }}>
      <div>{[5, 4, 3, 2].map(t => <button key={t} aria-label={['', '', 'caballo', 'alfil', 'torre', 'dama'][t]} onClick={() => pick(t)}><i class={`pc pc-${color ? 'b' : 'w'}${'.pnbrq'[t]}`} /></button>)}</div>
    </div>
  );
}

export default function Partida(): JSX.Element | null {
  const s = live.value, [flipped, setFlipped] = useState(false), board = useRef<Board | null>(null), box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!live.value && !resumeGame()) go('jugar', true); return () => hush(); }, []);
  const over = !!s?.result.value;
  useEffect(() => {
    if (!s || !over || !box.current) return;
    const r = s.result.value!, o = outro.value, flip = (s.cfg.mode === 'local' ? false : s.cfg.color === 1) !== flipped;
    if (r.why.includes('mate')) mateFx(box.current, s.pos.kings[s.pos.turn], flip, r.score === 1 || s.cfg.mode === 'local');
    const t = setTimeout(() => {
      if (!box.current) return;
      if (o?.levelUp) { levelFx(box.current); play('nivel'); } else if (o?.firstWin) { winFx(box.current); play('vencido'); }
    }, r.why.includes('mate') ? 850 : 150);
    return () => clearTimeout(t);
  }, [s, over]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!s || (e.target as HTMLElement).closest('.board,input,[role=dialog]')) return;
      if (e.key === 'ArrowLeft') s.view.value = Math.max(0, s.view.value - 1);
      if (e.key === 'ArrowRight') s.view.value = Math.min(s.moves.length, s.view.value + 1);
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [s]);
  if (!s) return null;
  s.tick.value;
  const st = state.value.settings, local = s.cfg.mode === 'local', me = s.cfg.color, flip = (local ? false : me === 1) !== flipped;
  const n = s.moves.length, view = Math.min(s.view.value, n), latest = view === n, demo = s.demo.value;
  const pos = demo?.pos ?? (latest ? s.pos : s.posAt(view)), last = demo?.last ?? (view ? s.moves[view - 1] : 0);
  const c = s.coach.value, arrows: Arrow[] = [], marks: Mark[] = [];
  if (latest && !demo && c.k === 'consejo') {
    if (c.shown) {
      if (c.a.threat) arrows.push({ from: from(c.a.threat.move), to: to(c.a.threat.move), kind: 'amenaza' });
      if (c.a.tempting) arrows.push({ from: from(c.a.tempting.move), to: to(c.a.tempting.move), kind: 'mala' });
      arrows.push({ from: from(c.a.best.move), to: to(c.a.best.move), kind: 'buena' });
    } else if (c.hint) for (const q of c.a.hints[c.hint - 1].squares) marks.push({ sq: q, kind: 'foco' });
  }
  if (latest && !demo && c.k === 'error') { if (c.j.reply[0]) arrows.push({ from: from(c.j.reply[0]), to: to(c.j.reply[0]), kind: 'mala' }); for (const q of c.j.squares) marks.push({ sq: q, kind: 'mala' }); }
  const free = over || !latest || demo || c.k === 'error' || c.k === 'causa' ? null : local ? 'both' : me;
  const topC = (flip ? 0 : 1) as Color, botC = (topC ^ 1) as Color;
  const who = (col: Color): JSX.Element => {
    const mine = local || col === me, r = s.rival, name = local ? (col ? 'Negras' : 'Blancas') : mine ? 'Tú' : r?.name ?? 'Motor';
    return (
      <div class="who">
        {!mine && r && <Avatar r={r} s={36} />}
        <div class="b">
          <div class="who-n">{name} {!local && <span class="mute num" style={{ fontWeight: 450 }}>{mine ? state.value.elo : r ? s.cfg.rivalElo ?? r.elo : ''}</span>}</div>
          {!mine && s.thinking.value ? <div class="who-s">Pensando <span class="dots"><i /><i /><i /></span></div> : s.start === START_FEN ? <Captured pos={pos} c={col} /> : null}
        </div>
        {mine && !local && !over && (s.cfg.coach || !r) && <>
          <button class="ib" aria-label="Deshacer jugada" disabled={!s.canUndo} style={{ opacity: s.canUndo ? 1 : 0.3 }} onClick={() => s.undo()}><Icon n="arrow-back-up" /></button>
        </>}
        {local && col === botC && !over && <button class="ib" aria-label="Deshacer jugada" onClick={() => s.undo()}><Icon n="arrow-back-up" /></button>}
        <Clock s={s} c={col} />
      </div>
    );
  };
  const title = local ? 'Dos jugadores' : s.cfg.mode === 'rival' ? (s.cfg.coach ? 'Con entrenador' : 'Puntuada') : s.cfg.mode === 'final' ? endgameById(s.cfg.endId!)?.title ?? 'Final' : 'Posición';
  return (
    <div class="game">
      <Top title={title} onBack={() => go(s.cfg.mode === 'final' ? 'entrenar' : s.cfg.mode === 'posicion' ? 'editor' : over ? 'jugar' : 'hoy')} right={<button class="ib" aria-label="Opciones de la partida" onClick={() => openSheet('Partida', () => <Menu s={s} flip={flipped} setFlip={setFlipped} />)}><Icon n="dots" /></button>} />
      {who(topC)}
      <div ref={box} style={{ position: 'relative' }}>
        <BoardBox key={s.id} pos={pos} flip={flip} last={last} free={free as Color | 'both' | null} coords={st.coords} canPremove={!local && !s.coached && !over} premove={s.premove.value} arrows={arrows} marks={marks}
          board={b => { board.current = b; }} label={`Tablero. Juegan ${pos.turn ? 'negras' : 'blancas'}`}
          onMove={(a, b) => { s.tryMove(a, b); }} onPremove={p => { s.premove.value = p; if (p) play('toque'); }} onIllegal={() => { play('ilegal'); board.current?.shake(); }} />
        {s.promo.value && <PromoPick color={s.pos.turn} pick={t => s.tryMove(s.promo.value!.from, s.promo.value!.to, t)} cancel={() => { s.promo.value = null; s.bump(); }} />}
      </div>
      {who(botC)}
      {over && latest ? <EndCard s={s} /> : !latest ? (
        <div class="coach"><MoveList start={s.start} moves={s.moves} view={view} set={v => { s.view.value = v; }} /><button class="btn alt" onClick={() => { s.view.value = n; }}>Volver a la partida</button></div>
      ) : s.coached ? <CoachPanel s={s} /> : (
        <div class="coach">
          {n > 0 && <MoveList start={s.start} moves={s.moves} view={view} set={v => { s.view.value = v; }} />}
          <p class="txt mute">{s.say.value ? `«${s.say.value}»` : local ? `Juegan ${s.pos.turn ? 'negras' : 'blancas'}.` : s.cfg.mode === 'rival' ? '' : 'Juega contra el motor.'}</p>
          <div class="btns">
            <button class="btn alt sm" onClick={() => openSheet('Partida', () => <Menu s={s} flip={flipped} setFlip={setFlipped} />)}><Icon n="flag" s={20} />Tablas o rendirse</button>
          </div>
        </div>
      )}
      <p class="sr" aria-live="polite">{last && latest && !demo ? `${s.pos.turn === me ? 'Tu rival' : 'Tú'}: ${moveWords(s.posAt(n - 1), last)}` : ''}</p>
    </div>
  );
}
export { sqName };
