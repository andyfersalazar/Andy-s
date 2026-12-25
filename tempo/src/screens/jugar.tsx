import { signal } from '@preact/signals';
import { useEffect, useRef } from 'preact/hooks';
import type { JSX } from 'preact';
import { Avatar, Icon, Item, Seg, openSheet, closeSheet } from '../ui/kit';
import { go, route } from '../ui/router';
import { ECO, RIVALS, rivalById } from '../rivals/rivals';
import { live, playRival, startGame } from '../game/live';
import { state } from '../store/state';
import type { Color } from '../core/chess';

const CLOCKS: [string, string, { base: number; inc: number } | null][] = [['no', 'Sin reloj', null], ['3', '3 + 2', { base: 180, inc: 2 }], ['5', '5 min', { base: 300, inc: 0 }], ['10', '10 min', { base: 600, inc: 0 }], ['15', '15 + 10', { base: 900, inc: 10 }]];
const opt = signal<{ rival: string; coach: 'si' | 'no'; color: 'b' | 'azar' | 'n'; clock: string } | null>(null);

function suggested(): string {
  const s = state.value;
  const next = RIVALS.find(r => !s.rivals[r.id]?.[0] && r.elo >= s.elo - 180);
  return (next ?? RIVALS.find(r => r.elo >= s.elo) ?? RIVALS[0]).id;
}

export default function Jugar(): JSX.Element {
  const r0 = route.value, rail = useRef<HTMLDivElement>(null);
  if (!opt.value) opt.value = { rival: suggested(), coach: 'si', color: 'azar', clock: 'no' };
  useEffect(() => { if (r0.name === 'rival' && r0.arg) opt.value = { ...opt.value!, rival: r0.arg }; }, [r0.arg]);
  const o = opt.value, r = rivalById(o.rival), s = state.value, set = (x: Partial<typeof o>) => { opt.value = { ...opt.value!, ...x }; };
  useEffect(() => { const e = rail.current?.querySelector<HTMLElement>('.on'); if (e) rail.current!.scrollTo({ left: e.offsetLeft - rail.current!.clientWidth / 2 + 33 }); }, [o.rival]);
  const clock = CLOCKS.find(c => c[0] === o.clock)!, rec = s.rivals[r.id];
  const color = { b: 'Blancas', azar: 'Color al azar', n: 'Negras' }[o.color];
  const start = () => {
    playRival(r.id, { coach: o.coach === 'si', clock: clock[2], ...(o.color === 'azar' ? {} : { color: (o.color === 'n' ? 1 : 0) as Color }) });
    go('partida');
  };
  return (
    <div>
      <header class="head"><h1>Jugar</h1><button class="ib" aria-label="Ajustes" onClick={() => go('ajustes')}><Icon n="settings" /></button></header>
      <div class="riv" ref={rail} role="radiogroup" aria-label="Rival">
        {[ECO, ...RIVALS].map(x => (
          <button key={x.id} role="radio" aria-checked={x.id === r.id} class={x.id === r.id ? 'on' : ''} onClick={() => set({ rival: x.id })} aria-label={`${x.name}, ${x.elo || 'tu nivel'}${s.rivals[x.id]?.[0] ? ', vencido' : ''}`}>
            <Avatar r={x} s={52} /><span>{x.name}</span><small class="num">{x.elo || 'tu nivel'}{s.rivals[x.id]?.[0] ? ' ✓' : ''}</small>
          </button>
        ))}
      </div>
      <div style={{ minHeight: '142px', paddingTop: '4px' }}>
        <h2>{r.name}, {r.style.toLowerCase()}</h2>
        <p class="mt8">{r.about}</p>
        <p class="mt8 small"><b>Punto débil.</b> <span class="mute">{r.weakText} {r.tip}</span></p>
        {rec && <p class="small mute mt8">Contra {r.name}: {rec[0]} {rec[0] === 1 ? 'victoria' : 'victorias'}, {rec[1]} tablas, {rec[2]} {rec[2] === 1 ? 'derrota' : 'derrotas'}</p>}
      </div>
      <div class="mt12"><Seg label="Modo" value={o.coach} opts={[['si', 'Con entrenador'], ['no', 'Puntuada']]} on={v => set({ coach: v })} /></div>
      <p class="small mute mt8">{o.coach === 'si' ? 'Te explica cada jugada. No cuenta para el Elo.' : 'Sin ayudas. Cuenta para tu Elo.'}</p>
      <div class="btns mt8">
        <button class="chip grow" style={{ justifyContent: 'center' }} onClick={() => openSheet('Con qué color juegas', () => <div class="stack">{(['b', 'azar', 'n'] as const).map(c => <Item key={c} lead={c === 'azar' ? <span class="item-i"><Icon n="arrows-exchange" /></span> : <i class={`pc pc-${c === 'b' ? 'w' : 'b'}k w44`} />} title={{ b: 'Blancas', azar: 'Al azar', n: 'Negras' }[c]} right={o.color === c ? <Icon n="check" /> : <span />} onClick={() => { set({ color: c }); closeSheet(); }} />)}</div>)}>{color}<Icon n="chevron-down" s={18} /></button>
        <button class="chip grow" style={{ justifyContent: 'center' }} onClick={() => openSheet('Reloj', () => <div class="stack">{CLOCKS.map(c => <Item key={c[0]} icon="clock" title={c[1]} sub={{ no: 'Piensa lo que necesites', 3: 'Rápida, con 2 segundos por jugada', 5: 'Rápida', 10: 'Tranquila', 15: 'Larga, con 10 segundos por jugada' }[c[0]]} right={o.clock === c[0] ? <Icon n="check" /> : <span />} onClick={() => { set({ clock: c[0] }); closeSheet(); }} />)}</div>)}><Icon n="clock" s={18} />{clock[1]}<Icon n="chevron-down" s={18} /></button>
      </div>
      <button class="btn mt12" onClick={start}>Jugar con {r.name}</button>
      <div class="sec">
        <h2>Con alguien más</h2>
        <Item icon="users" title="Dos jugadores" sub="En este mismo teléfono, por turnos" onClick={() => { startGame({ mode: 'local', color: 0, coach: false, clock: clock[2] }); go('partida'); }} />
        <Item icon="message-circle" title="Partida por mensaje" sub={s.friends.some(f => !f.done) ? `${s.friends.filter(f => !f.done).length} en marcha` : 'Envía cada jugada por el chat que uses'} onClick={() => go('amigo')} />
        {live.value && !live.value.over && live.value.moves.length > 0 && <Item icon="player-play" title="Volver a la partida abierta" onClick={() => go('partida')} />}
      </div>
    </div>
  );
}
