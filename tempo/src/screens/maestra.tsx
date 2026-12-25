import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { BoardBox, Icon, Top, notify } from '../ui/kit';
import type { Arrow, Board } from '../ui/board';
import { Position, from, isCapture, isCastle, parseSan, promo, to, type Move, type Square } from '../core/chess';
import { MASTERS, masterById } from '../data/masters';
import { play } from '../audio/wood';
import { judge, loadStockfish } from '../engine/client';
import { grant } from '../game/badges';
import { logDay, passStep, planDone, state, update } from '../store/state';
import { nextStep } from '../train/path';
import { go } from '../ui/router';
import { say } from './partida';

/** Adivina la jugada: 2 puntos por la del maestro, 1 por otra buena. */
export default function Maestra({ arg }: { arg: string }): JSX.Element {
  const g = masterById(arg) ?? MASTERS[0];
  const line = useMemo(() => { const p = new Position(); return g.moves.split(' ').map(x => { const m = parseSan(p, x); p.make(m); return m; }); }, [g]);
  const [on, setOn] = useState(false), [n, setN] = useState(0), [pts, setPts] = useState<number[]>([]), [after, setAfter] = useState<{ t: string; p: number; tried: Move } | null>(null), [busy, setBusy] = useState(false), [end, setEnd] = useState(false);
  const board = useRef<Board | null>(null), alive = useRef(true);
  useEffect(() => { alive.current = true; void loadStockfish(); return () => { alive.current = false; }; }, []);
  const pos = useMemo(() => { const p = new Position(); for (let i = 0; i < n; i++) p.make(line[i]); return p; }, [n, line]);
  const guess = on && !after && !end && n + 1 >= g.from && (n & 1) === g.side;
  const sound = (m: Move) => play(n + 1 === line.length ? 'mate' : isCastle(m) ? 'enrocar' : isCapture(m) ? 'capturar' : 'mover');
  const pct = pts.length ? Math.round((pts.reduce((a, b) => a + b, 0) / (pts.length * 2)) * 100) : 0;

  useEffect(() => {
    if (!on || after || end) return;
    if (n >= line.length) { const t = setTimeout(done, 900); return () => clearTimeout(t); }
    if (guess) return;
    const t = setTimeout(() => { sound(line[n]); setN(n + 1); }, n + 1 < g.from - 1 ? 330 : 620);
    return () => clearTimeout(t);
  }, [on, n, after, end]);
  const done = () => {
    if (!alive.current) return;
    setEnd(true); play('bien');
    update(s => { s.masters = { ...s.masters, [g.id]: Math.max(s.masters[g.id] ?? 0, pct) }; });
    passStep('maestra-' + g.id); planDone('maestra-' + g.id); logDay({ lessons: 1 });
    const b = grant(); if (b.length) notify('Logro: ' + b.map(x => x.name).join(', '), 'award');
  };
  const move = async (a: Square, b: Square) => {
    const c = pos.moves().filter(m => from(m) === a && to(m) === b), m = c.find(x => promo(x) === 5 || !promo(x));
    if (!m || !guess || busy) return;
    const real = line[n];
    if (m === real) { sound(m); setPts([...pts, 2]); setAfter({ t: g.notes[n + 1] ?? '', p: 2, tried: m }); setN(n + 1); return; }
    setBusy(true); play('mover');
    const j = await judge(new Position().fen(), line.slice(0, n), m).catch(() => null);
    if (!alive.current) return;
    const good = !!j && j.lossW < 0.06;
    setBusy(false); setPts([...pts, good ? 1 : 0]);
    setAfter({ t: `${good ? `${say(pos, m)} también es buena.` : j?.text ? `${say(pos, m)} no convence. ${j.text}` : ''} Se jugó ${say(pos, real).toLowerCase()}. ${g.notes[n + 1] ?? ''}`.trim(), p: good ? 1 : 0, tried: m });
    setN(n + 1); setTimeout(() => sound(real), 60);
  };
  const last = n ? line[n - 1] : 0, arrows: Arrow[] = after && after.p < 2 ? [{ from: from(last), to: to(last), kind: 'buena' }] : [];
  const step = end ? nextStep(state.value) : null, total = line.filter((_, i) => i + 1 >= g.from && (i & 1) === g.side).length;
  return (
    <div class="game">
      <Top title={g.title} onBack={() => go('entrenar')} right={on && !end ? <span class="small mute num" style={{ paddingRight: '8px' }}>{Math.min(pts.length + (after ? 0 : 1), total)} de {total}</span> : null} />
      <BoardBox pos={pos} last={last} flip={g.side === 1} free={guess && !busy ? g.side : null} arrows={arrows} coords={state.value.settings.coords} board={b => { board.current = b; }} onMove={(a, b) => void move(a, b)} onIllegal={() => { play('ilegal'); board.current?.shake(); }} label={g.title} />
      <div class="coach" role="status" style={{ paddingTop: '14px' }}>
        {!on ? <>
          <div class="txt"><p class="lead">{g.intro}</p><p class="mute">{g.white} contra {g.black}. {g.where}. Ponte en el lugar de {g.side ? g.black : g.white}: dos puntos si aciertas su jugada, uno si encuentras otra buena.</p></div>
          <button class="btn" onClick={() => setOn(true)}>Empezar</button>
        </> : end ? <>
          <div class="txt"><h2 style={{ fontSize: '26px' }}>{pct} % de acierto</h2><p class="lead mt8">{g.end}</p></div>
          <button class="btn" onClick={() => go(step?.to ?? 'jugar')}>{step ? `Siguiente: ${step.title}` : 'Jugar una partida'}</button>
          <button class="btn bare" onClick={() => { setN(0); setPts([]); setEnd(false); setAfter(null); }}>Repetir la partida</button>
        </> : after ? <>
          <div class="txt"><p class="lead"><b>{after.p === 2 ? '¡La misma jugada!' : after.p ? 'Buena idea.' : 'No era esa.'}</b></p><p>{after.t}</p></div>
          <button class="btn" onClick={() => setAfter(null)}>{n >= line.length ? 'Ver el resultado' : 'Seguir'}</button>
        </> : <div class="txt">{busy ? <p class="mute">Mirando tu jugada…</p> : guess ? <><p class="lead">¿Qué jugarías aquí?</p><p class="mute">{g.side ? 'Juegan negras.' : 'Juegan blancas.'}</p></> : <p class="mute">Mueve el rival…</p>}</div>}
        {on && !end && guess && !busy && <button class="btn alt" onClick={() => { setPts([...pts, 0]); sound(line[n]); setAfter({ t: `${say(pos, line[n])}. ${g.notes[n + 1] ?? ''}`, p: 0, tried: 0 }); setN(n + 1); }}><Icon n="eye" s={20} />Ver la jugada</button>}
      </div>
    </div>
  );
}
