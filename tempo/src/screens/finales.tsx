import type { JSX } from 'preact';
import { BoardBox, Top } from '../ui/kit';
import { Position } from '../core/chess';
import { ENDGAMES, endgameById } from '../data/endgames';
import { startGame } from '../game/live';
import { state } from '../store/state';
import { go } from '../ui/router';

export default function Final({ arg }: { arg: string }): JSX.Element {
  const e = endgameById(arg) ?? ENDGAMES[0];
  const start = () => { startGame({ mode: 'final', start: e.fen, color: e.me, coach: true, clock: null, endId: e.id, rule: e.rule }); go('partida', true); };
  return (
    <div class="game">
      <Top title={e.title} onBack={() => go('entrenar')} />
      <BoardBox pos={new Position(e.fen)} flip={e.me === 1} still coords={state.value.settings.coords} label={`Posición inicial: ${e.title}`} />
      <div class="coach" style={{ paddingTop: '14px' }}>
        <div class="txt">
          <p class="lead"><b>{e.goal}.</b> Juegas con {e.me ? 'negras' : 'blancas'}. {e.idea}</p>
          <ul class="tips mt8">{e.tips.map(t => <li key={t}>{t}</li>)}</ul>
        </div>
        <button class="btn" onClick={start}>Jugar contra el motor</button>
      </div>
    </div>
  );
}
