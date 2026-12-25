import { signal } from '@preact/signals';
import type { JSX } from 'preact';
import { Icon, Item, Seg, cls, type IconName } from '../ui/kit';
import { go } from '../ui/router';
import { CATALOG, KINDS, search, type Entry, type Kind } from '../train/catalog';
import { STAGES, dueCount, stageFor, themeShort, type Step } from '../train/path';
import { state, weakThemes, type State } from '../store/state';

const tab = signal<'camino' | 'explorar'>('camino'), q = signal(''), kind = signal<Kind>('ejercicios'), look = signal<number | null>(null);
const ICON: Record<Step['kind'], IconName> = { leccion: 'school', tema: 'puzzle', final: 'flag', apertura: 'book', maestra: 'crown', rival: 'chess-knight' };
const SUB: Record<Step['kind'], string> = { leccion: 'Lección', tema: 'Ejercicios', final: 'Final contra el motor', apertura: 'Apertura', maestra: 'Adivina la jugada', rival: 'Partida para cerrar la etapa' };

export default function Entrenar(): JSX.Element {
  const s = state.value;
  return (
    <div>
      <header class="head"><h1>Entrenar</h1><button class="ib" aria-label="Ajustes" onClick={() => go('ajustes')}><Icon n="settings" /></button></header>
      <div class="mt8"><Seg label="Vista" value={tab.value} opts={[['camino', 'Camino'], ['explorar', 'Explorar']]} on={v => { tab.value = v; }} /></div>
      {tab.value === 'camino' ? <Camino s={s} /> : <Explorar s={s} />}
    </div>
  );
}

function Camino({ s }: { s: State }): JSX.Element {
  const mine = stageFor(s), i = look.value ?? mine, st = STAGES[i], done = st.steps.filter(x => s.path[x.id]).length, next = st.steps.find(x => !s.path[x.id]);
  return (
    <section aria-label={`Etapa ${i + 1}`} class="camino">
      <div class="line" style={{ marginTop: '16px' }}>
        <div class="grow"><p class="mute small">Etapa {i + 1} de {STAGES.length}{i === mine ? '' : i < mine ? ' · anterior' : ' · más adelante'}</p><h2>{st.name}</h2></div>
        <button class="ib" aria-label="Etapa anterior" disabled={!i} style={{ opacity: i ? 1 : 0.3 }} onClick={() => { look.value = i - 1; }}><Icon n="chevron-left" /></button>
        <button class="ib" aria-label="Etapa siguiente" disabled={i === STAGES.length - 1} style={{ opacity: i < STAGES.length - 1 ? 1 : 0.3, marginRight: '-8px' }} onClick={() => { look.value = i + 1; }}><Icon n="chevron-right" /></button>
      </div>
      <p class="mute">{st.goal}. {done === st.steps.length ? 'Etapa completa.' : `${done} de ${st.steps.length} pasos.`}</p>
      <div class="bar mt12" role="progressbar" aria-valuemin={0} aria-valuemax={st.steps.length} aria-valuenow={done} aria-label="Progreso de la etapa"><i style={{ transform: `scaleX(${done / st.steps.length})` }} /></div>
      {next && <button class="btn mt16" onClick={() => go(next.to)}>{done || i !== mine ? 'Continuar' : 'Empezar'}: {next.title}</button>}
      <div class="path mt12">
        {st.steps.map(x => {
          const ok = !!s.path[x.id], now = x === next;
          return (
            <button key={x.id} class={cls('step', ok && 'done', now && 'now')} onClick={() => go(x.to)}>
              <span class="n"><Icon n={ok ? 'check' : ICON[x.kind]} s={20} /></span>
              <span class="item-b"><span class="item-t">{x.title}</span><span class="item-s">{ok ? 'Hecho' : SUB[x.kind]}</span></span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function Explorar({ s }: { s: State }): JSX.Element {
  const text = q.value.trim(), found = text ? search(text) : [], w = weakThemes(s)[0], due = dueCount(s);
  const note = (e: Entry): string => {
    if (e.id === 'repaso') return due ? `${due} ${due === 1 ? 'pendiente' : 'pendientes'} hoy` : 'Nada pendiente hoy';
    if (e.id === 'rapido' && s.rush) return `Tu mejor marca: ${s.rush}`;
    if (e.id === 'mezcla' && s.pCount) return `Tu nivel táctico: ${s.pElo}`;
    return e.sub;
  };
  const row = (e: Entry): JSX.Element => <Item key={e.id} icon={s.path[e.id] ? 'check' : e.icon} title={e.title} sub={note(e)} onClick={() => go(e.to)} />;
  return (
    <section aria-label="Explorar">
      <div class="search mt16"><Icon n="search" /><input class="inp" type="search" placeholder="Busca «clavadas», «italiana»…" aria-label="Buscar" value={q.value} enterkeyhint="search" autocomplete="off" onInput={e => { q.value = e.currentTarget.value; }} /></div>
      {text ? (
        <div class="mt12" role="status">
          {found.length ? found.slice(0, 30).map(row) : <p class="mute lead mt16">No hay nada con «{text}». Prueba con «mate», «torre» o «defensa».</p>}
        </div>
      ) : <>
        <div class="chips mt12" role="radiogroup" aria-label="Categoría">{KINDS.filter(k => k[0] !== 'rivales').map(([k, n]) => <button key={k} role="radio" aria-checked={kind.value === k} class={cls('chip', kind.value === k && 'on')} onClick={() => { kind.value = k; }}>{n}</button>)}</div>
        <div class="mt8">
          {kind.value === 'ejercicios' && w && <Item icon="target-arrow" title={`Tu punto débil: ${themeShort(w)}`} sub="Practica lo que más se te escapa" onClick={() => go('ejercicios-tema-' + w)} />}
          {CATALOG.filter(e => e.kind === kind.value).map(row)}
        </div>
      </>}
    </section>
  );
}
