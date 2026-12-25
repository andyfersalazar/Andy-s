import { useEffect, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { BoardBox, Icon, Item } from '../ui/kit';
import { go } from '../ui/router';
import { Position, uciToMove } from '../core/chess';
import { dayKey, dayNumber } from '../store/days';
import { PUZZLE_TO_ELO, liveStreak, state, update } from '../store/state';
import { nextStep } from '../train/path';
import { rivalName } from '../rivals/names';
import type { Puzzle } from '../train/puzzles';

export const START_ELO: Record<string, number> = { cero: 350, basico: 600, casual: 950, club: 1450 };

function Welcome(): JSX.Element {
  const pick = (k: string) => { update(s => { s.intro = true; s.elo = START_ELO[k]; s.peak = START_ELO[k]; s.pElo = Math.round(START_ELO[k] / PUZZLE_TO_ELO / 10) * 10; }); go(k === 'cero' ? 'leccion-peon' : 'hoy'); };
  return (
    <div class="stack" style={{ minHeight: 'calc(100dvh - 150px)', justifyContent: 'center' }}>
      <h1 style={{ fontSize: '34px', lineHeight: 1.08, letterSpacing: '-.03em', fontWeight: 660 }}>¿Cuánto ajedrez sabes?</h1>
      <p class="mute lead mt8">Así empezamos en tu nivel. Después se ajusta solo.</p>
      <div class="stack mt24">
        <Item lead={<i class="pc pc-wp w44" />} title="Empiezo de cero" sub="Aprendo cómo se mueven las piezas" onClick={() => pick('cero')} />
        <Item lead={<i class="pc pc-wn w44" />} title="Sé mover las piezas" sub="Me falta práctica" onClick={() => pick('basico')} />
        <Item lead={<i class="pc pc-wr w44" />} title="Juego de vez en cuando" sub="Conozco algunas tácticas" onClick={() => pick('casual')} />
        <Item lead={<i class="pc pc-wq w44" />} title="Juego en un club" sub="Busco afinar mi juego" onClick={() => pick('club')} />
      </div>
    </div>
  );
}

export default function Hoy(): JSX.Element {
  const s = state.value, [p, setP] = useState<Puzzle | null>(null), k = dayKey();
  useEffect(() => { let on = true; void import('../data/daily').then(d => { if (on) setP(d.dailyFor(dayNumber(k), state.value.pElo)); }); return () => { on = false; }; }, [k]);
  const st = liveStreak(s.streak);
  const head = (
    <header class="head">
      <h1>{s.intro ? 'Hoy' : 'Tempo'}</h1>
      {s.intro && <button class={'streak' + (st.doneToday ? ' on' : '')} aria-label={`Racha de ${st.count} días${st.doneToday ? ', hecho hoy' : ''}`} onClick={() => go('progreso')}><Icon n="flame" s={22} fill={st.doneToday} /><span class="num">{st.count}</span></button>}
      <button class="ib" aria-label="Ajustes" onClick={() => go('ajustes')}><Icon n="settings" /></button>
    </header>
  );
  if (!s.intro) return <div class="hoy">{head}<Welcome /></div>;
  let pos: Position | null = null, last = 0;
  if (p) { pos = new Position(p.fen); last = uciToMove(pos, p.moves[0]); pos.make(last); }
  const done = s.daily.day === k && s.daily.done, step = nextStep(s), cur = s.current;
  return (
    <div class="hoy">
      {head}
      <div class="hoy-b">
        <div class="hoy-t"><h2>Reto del día</h2><p>{done ? (s.daily.ok ? 'Resuelto' : 'Hecho por hoy') : pos ? (pos.turn ? 'Juegan negras' : 'Juegan blancas') : ''}</p></div>
        {pos ? <BoardBox pos={pos} last={last} flip={pos.turn === 1} still coords={false} label="Posición del reto del día" /> : <div class="boardbox skel" />}
      </div>
      {done && step ? <button class="btn" onClick={() => go(step.to)}>Seguir: {step.title}</button> : <button class="btn" onClick={() => go('ejercicios-reto')}>{done ? 'Repetir el reto' : 'Resolver el reto'}</button>}
      <div class="list">
        {cur && <Item icon="player-play" title={cur.mode === 'rival' ? `Partida con ${rivalName(cur.rival!)}` : 'Partida a medias'} sub={`Jugada ${Math.floor(cur.moves.length / 2) + 1}. Te toca seguir`} onClick={() => go('partida')} />}
        {step && !done && <Item icon="route" title={step.title} sub={step.why} onClick={() => go(step.to)} />}
        {done && <Item icon="refresh" title="Repetir el reto" sub="Vuelve a jugar la posición de hoy" onClick={() => go('ejercicios-reto')} />}
      </div>
    </div>
  );
}
