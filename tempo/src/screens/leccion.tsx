import { useMemo, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { BoardBox, Icon, Top, notify } from '../ui/kit';
import type { Arrow, Board, Mark } from '../ui/board';
import { Position, from, moveToUci, parseSq, promo, to, type Color, type Move, type Square } from '../core/chess';
import { LESSONS, lessonById, type LessonStep } from '../data/lessons';
import { play } from '../audio/wood';
import { judge } from '../engine/client';
import { grant } from '../game/badges';
import { logDay, passStep, planDone, state } from '../store/state';
import { STAGES } from '../train/path';
import { go } from '../ui/router';
import { PromoPick } from './partida';

export const parseArrows = (s?: string): Arrow[] => (s ? s.split(' ').map(x => { const [m, k] = x.split(':'); return { from: parseSq(m.slice(0, 2)), to: parseSq(m.slice(2, 4)), kind: (k ?? 'buena') as Arrow['kind'] }; }) : []);
export const parseMarks = (s?: string, kind: Mark['kind'] = 'foco'): Mark[] => (s ? s.split(' ').map(x => ({ sq: parseSq(x), kind })) : []);

export default function Leccion({ arg }: { arg: string }): JSX.Element {
  const l = lessonById(arg) ?? LESSONS[0];
  const [i, setI] = useState(0), [done, setDone] = useState(false);
  const next = () => {
    if (i + 1 < l.steps.length) { setI(i + 1); return; }
    passStep('leccion-' + l.id); planDone('leccion-' + l.id); logDay({ lessons: 1 });
    const b = grant();
    if (b.length) notify('Logro: ' + b.map(x => x.name).join(', '), 'award');
    play('bien'); setDone(true);
  };
  const follow = useMemo(() => { const all = STAGES.flatMap(s => s.steps), k = all.findIndex(s => s.id === 'leccion-' + l.id); return k >= 0 ? all[k + 1] : null; }, [l]);
  if (done) return (
    <div>
      <Top title={l.title} onBack={() => go('entrenar')} />
      <div class="stack g16" style={{ minHeight: '62dvh', justifyContent: 'center', textAlign: 'center', alignItems: 'center' }}>
        <span class="ava" style={{ width: '84px', height: '84px', '--h': 160 }}><Icon n="check" s={44} /></span>
        <h2 style={{ fontSize: '26px' }}>Lección completada</h2>
        <p class="lead mute" style={{ maxWidth: '30ch' }}>{l.idea}</p>
      </div>
      {follow ? <button class="btn" onClick={() => go(follow.to, true)}>Siguiente: {follow.title}</button> : <button class="btn" onClick={() => go('entrenar')}>Volver al camino</button>}
      <button class="btn bare" onClick={() => go('hoy')}>Terminar por hoy</button>
    </div>
  );
  return (
    <div class="game">
      <Top title={l.title} onBack={() => go('entrenar')} right={<span class="small mute num" style={{ paddingRight: '8px' }}>{i + 1} de {l.steps.length}</span>} />
      <StepView key={l.id + i} st={l.steps[i]} next={next} />
    </div>
  );
}

function StepView({ st, next }: { st: LessonStep; next: () => void }): JSX.Element {
  const [p, setP] = useState(() => new Position(st.fen)), [last, setLast] = useState<Move>(0);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null), [n, setN] = useState(0), [pick, setPick] = useState<{ a: Square; b: Square } | null>(null);
  const [stars, setStars] = useState<Square[]>(st.t === 's' ? st.stars.split(' ').map(parseSq) : []);
  const [show, setShow] = useState(false), board = useRef<Board | null>(null), side = useRef<Color>(p.turn).current;
  const ok = msg?.ok ?? st.t === 'i';
  const reset = () => { setP(new Position(st.fen)); setLast(0); setMsg(null); setN(0); if (st.t === 's') setStars(st.stars.split(' ').map(parseSq)); };
  const move = async (a: Square, b: Square, pr = 0) => {
    const c = p.moves().filter(m => from(m) === a && to(m) === b);
    if (!c.length) return;
    if (c.length > 1 && !pr) { setPick({ a, b }); return; }
    setPick(null);
    const m = c.length > 1 ? c.find(x => promo(x) === pr)! : c[0], q = p.clone();
    q.make(m);
    play(q.outcome()?.kind === 'mate' ? 'mate' : q.inCheck() ? 'jaque' : p.board[b] ? 'capturar' : 'mover');
    setLast(m);
    if (st.t === 's') {
      q.makeNull();
      const left = stars.filter(s => s !== b), k = n + 1;
      setP(q); setStars(left); setN(k);
      if (!left.length) { play('bien'); setMsg({ ok: true, t: k <= st.max ? '¡Perfecto! Con las jugadas justas.' : `Hecho en ${k} jugadas. Se puede en ${st.max}.` }); }
      return;
    }
    setP(q);
    if (st.t !== 'm') return;
    if (st.ok.split(' ').includes(moveToUci(m))) { setTimeout(() => play('bien'), 160); setMsg({ ok: true, t: st.yes }); return; }
    setMsg({ ok: false, t: st.no });
    if (p.kings[0] >= 0 && p.kings[1] >= 0) {
      // Si es una buena jugada, se reconoce, aunque la lección busque otra.
      const j = await judge(st.fen, [], m).catch(() => null);
      if (j && (j.verdict === 'mejor' || j.verdict === 'buena')) { setMsg({ ok: false, t: 'También es una buena jugada, pero aquí buscamos otra. ' + st.no }); return; }
    }
    play('mal');
  };
  const free = st.t === 's' ? (stars.length ? side : null) : st.t === 'm' && !msg ? side : null;
  const marks = msg ? [] : parseMarks('mk' in st ? st.mk : undefined);
  if (st.t === 'm' && show && !msg) marks.push({ sq: parseSq(st.ok.slice(0, 2)), kind: 'buena' });
  return (
    <>
      <div style={{ position: 'relative' }}>
        <BoardBox pos={p} last={last} flip={side === 1 && st.t !== 'i'} free={free} coords arrows={msg ? [] : parseArrows('ar' in st ? st.ar : undefined)} marks={[...marks, ...stars.map(s => ({ sq: s, kind: 'buena' as const }))]} board={b => { board.current = b; }}
          onMove={(a, b) => void move(a, b)} onIllegal={() => { play('ilegal'); board.current?.shake(); }} label="Tablero de la lección" />
        {pick && <PromoPick color={side} pick={t => void move(pick.a, pick.b, t)} cancel={() => { setPick(null); setP(p.clone()); }} />}
      </div>
      <div class="coach" role="status" style={{ paddingTop: '16px' }}>
        <div class="txt"><p class="lead">{msg ? msg.t : st.text}</p>{st.t === 's' && !msg && <p class="mute">{n ? `Jugadas: ${n}` : `Quedan ${stars.length} casillas verdes`}</p>}</div>
        {st.t === 'q' && !msg ? <div class="stack g8">{st.opts.map((o, k) => <button key={o} class="btn alt" onClick={() => { const r = k === st.a; play(r ? 'bien' : 'mal'); setMsg({ ok: r, t: r ? st.yes : st.no }); }}>{o}</button>)}</div>
          : ok ? <button class="btn" onClick={next}>Continuar</button>
          : msg ? <button class="btn" onClick={reset}>Probar otra vez</button>
          : st.t === 's' ? (n > 0 ? <button class="btn alt" onClick={reset}>Empezar de nuevo</button> : null)
          : <button class="btn alt" onClick={() => setShow(true)} disabled={show}><Icon n="bulb" s={20} />{show ? 'Mueve la pieza marcada' : 'Dame una pista'}</button>}
      </div>
    </>
  );
}
export { state };
