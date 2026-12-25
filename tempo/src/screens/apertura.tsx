import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { BoardBox, Icon, Top, notify } from '../ui/kit';
import type { Arrow, Board } from '../ui/board';
import { Position, from, isCapture, isCastle, parseSan, to, type Move, type Square } from '../core/chess';
import { moveWords } from '../coach/words';
import { OPENINGS, lineOf, openingById } from '../data/openings';
import { play } from '../audio/wood';
import { judge } from '../engine/client';
import { playRival } from '../game/live';
import { grant } from '../game/badges';
import { logDay, passStep, planDone, state, update } from '../store/state';
import { RIVALS } from '../rivals/rivals';
import { go } from '../ui/router';
import { say } from './partida';

/** Primero se aprende con flechas y porqués; después se repite de memoria. */
export default function Apertura({ arg }: { arg: string }): JSX.Element {
  const o = openingById(arg) ?? OPENINGS[0], book = useMemo(() => lineOf(o), [o]);
  const line = useMemo(() => { const p = new Position(); return book.map(b => { const m = parseSan(p, b.san); p.make(m); return m; }); }, [book]);
  const [stage, setStage] = useState<'idea' | 'aprende' | 'memoria' | 'fin'>('idea'), [n, setN] = useState(0), [msg, setMsg] = useState(''), [slips, setSlips] = useState(0), [help, setHelp] = useState(false);
  const board = useRef<Board | null>(null), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const pos = useMemo(() => { const p = new Position(); for (let i = 0; i < n; i++) p.make(line[i]); return p; }, [n, line]);
  const mine = (n & 1) === o.side, over = n >= line.length;
  const sound = (_p: Position, m: Move) => play(isCastle(m) ? 'enrocar' : isCapture(m) ? 'capturar' : 'mover');

  useEffect(() => {
    if (stage !== 'aprende' && stage !== 'memoria') return;
    if (over) { const t = setTimeout(() => { if (alive.current) finish(); }, 700); return () => clearTimeout(t); }
    if (mine) return;
    const t = setTimeout(() => { sound(pos, line[n]); setN(n + 1); }, n ? 520 : 350);
    return () => clearTimeout(t);
  }, [n, stage]);

  const finish = () => {
    if (stage === 'aprende') { setStage('memoria'); setN(0); setMsg(''); setSlips(0); play('bien'); return; }
    passStep('apertura-' + o.id); planDone('apertura-' + o.id); logDay({ lessons: 1 });
    update(s => { s.openings = { ...s.openings, [o.id]: (s.openings[o.id] ?? 0) + 1 }; });
    const b = grant(); if (b.length) notify('Logro: ' + b.map(x => x.name).join(', '), 'award');
    play('bien'); setStage('fin');
  };
  const move = async (a: Square, b: Square) => {
    const m = pos.moves().find(x => from(x) === a && to(x) === b);
    if (!m || !mine || over) return;
    if (m === line[n]) { sound(pos, m); setMsg(''); setHelp(false); setN(n + 1); return; }
    play('toque'); setSlips(slips + 1); setMsg('Mirando tu jugada…');
    const j = await judge(new Position().fen(), line.slice(0, n), m).catch(() => null), good = j && j.lossW < 0.05;
    if (!alive.current) return;
    setMsg(good ? `${say(pos, m)} también se juega. En esta línea buscamos otra idea.` : j?.text ? `${say(pos, m)} tiene un problema. ${j.text}` : 'Esa no es la jugada de esta línea.');
    if (stage === 'memoria') setHelp(true);
  };

  if (stage === 'idea' || stage === 'fin') {
    const end = new Position(); for (const m of line) end.make(m);
    const r = RIVALS.find(x => x.elo >= state.value.elo - 100 && x.elo <= state.value.elo + 250) ?? RIVALS[0];
    return (
      <div class="game">
        <Top title={o.name} onBack={() => go('entrenar')} />
        <BoardBox pos={stage === 'fin' ? end : pos.ply || n ? pos : end} flip={o.side === 1} still coords={state.value.settings.coords} label={`Posición de la apertura ${o.name}`} />
        <div class="coach" style={{ paddingTop: '14px' }}>
          <div class="txt">
            {stage === 'idea' ? <><p class="lead">{o.idea}</p><p class="mute">Juegas con {o.side ? 'negras' : 'blancas'}. Primero te guío y luego la repites de memoria.</p></>
              : <><p class="lead"><b>{slips ? 'Aprendida.' : 'Aprendida, sin un solo fallo.'}</b> Y ahora, ¿qué?</p><ul class="tips mt8">{o.plan.map(t => <li key={t}>{t}</li>)}</ul><p class="mute mt8"><b>Cuidado.</b> {o.care}</p></>}
          </div>
          {stage === 'idea' ? <button class="btn" onClick={() => { setN(0); setStage('aprende'); }}>Aprender la línea</button>
            : <><button class="btn" onClick={() => { playRival(r.id, { start: undefined, moves: line.slice(), color: o.side, coach: true }); go('partida', true); }}>Seguir contra {r.name}</button><button class="btn bare" onClick={() => { setStage('memoria'); setN(0); setSlips(0); setMsg(''); }}>Repetir de memoria</button></>}
        </div>
      </div>
    );
  }
  const guide = stage === 'aprende' || help, arrows: Arrow[] = mine && !over && guide ? [{ from: from(line[n]), to: to(line[n]), kind: 'buena' }] : [];
  const prev = n && !mine ? book[n - 1] : null;
  return (
    <div class="game">
      <Top title={stage === 'aprende' ? o.name : 'De memoria'} onBack={() => go('entrenar')} right={<span class="small mute num" style={{ paddingRight: '8px' }}>{Math.min(Math.ceil((n + 1 - o.side) / 2), Math.ceil(line.length / 2))} de {Math.ceil((line.length - o.side) / 2)}</span>} />
      <BoardBox pos={pos} last={n ? line[n - 1] : 0} flip={o.side === 1} free={mine && !over ? o.side : null} arrows={arrows} coords={state.value.settings.coords} board={b => { board.current = b; }} onMove={(a, b) => void move(a, b)} onIllegal={() => { play('ilegal'); board.current?.shake(); }} label={`Apertura ${o.name}`} />
      <div class="coach" role="status" style={{ paddingTop: '14px' }}>
        <div class="txt">
          {msg ? <p class="lead">{msg}</p> : mine && !over ? (guide ? <><p class="lead"><b>{say(pos, line[n])}.</b></p><p>{book[n].note}</p></> : <><p class="lead">¿Cuál es tu jugada?</p>{n > 0 && <p class="mute">Tu rival jugó {moveWords(((): Position => { const p = new Position(); for (let i = 0; i < n - 1; i++) p.make(line[i]); return p; })(), line[n - 1])}.</p>}</>) : <p class="mute">{prev?.note ?? 'Mueve tu rival…'}</p>}
        </div>
        {stage === 'memoria' && !guide && mine && !over && <button class="btn alt" onClick={() => { setHelp(true); setSlips(slips + 1); }}><Icon n="bulb" s={20} />Recuérdamela</button>}
      </div>
    </div>
  );
}
