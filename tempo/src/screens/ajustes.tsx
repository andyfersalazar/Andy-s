import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren, JSX } from 'preact';
import { Icon, Item, Seg, Toggle, Top, cls, closeSheet, copyText, notify, openSheet } from '../ui/kit';
import { ACCENTS, BOARDS, SETS, isDark } from '../ui/theme';
import { pieceSvg, type PieceSet } from '../ui/pieces';
import { play } from '../audio/wood';
import { hasVoice, speak } from '../audio/voice';
import { exportAll, importAll, snapshots, wipe } from '../store/archive';
import { hydrate, setting, state, update, save, type State } from '../store/state';
import { dayKey, parseDay } from '../store/days';
import { go } from '../ui/router';

const Group = ({ t, children }: { t: string; children: ComponentChildren }): JSX.Element => <section class="sec"><h2>{t}</h2>{children}</section>;
const replace = (s: State): void => { state.value = s; save(true); };

/** Dentro de un visor (página incrustada) no hay descargas: solo copiar como texto. */
const SITIO = !document.querySelector('meta[name="tempo-sin-sw"]');

export default function Ajustes(): JSX.Element {
  const st = state.value.settings, file = useRef<HTMLInputElement>(null), dark = isDark();
  const [clasico, setC] = useState<Record<string, string> | null>(null);
  useEffect(() => { void import('../data/clasico').then(m => setC(m.CLASICO)); }, []);
  const icon = (set: PieceSet): string => (set === 'clasico' ? (clasico ? `<img src="${clasico.wn}" width="44" height="44" alt="">` : '') : pieceSvg(set, 'n', false));

  const save_ = async () => {
    const text = await exportAll(state.value), name = `tempo-${dayKey()}.json`, f = new File([text], name, { type: 'application/json' });
    update(s => { s.backupAt = dayKey(); });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Copia de Tempo' }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    notify('Copia guardada en tus descargas', 'download');
  };
  const load = async (text: string) => {
    try { const r = await importAll(text); closeSheet(); openSheet('Recuperar esta copia', () => <Confirm t={`Tiene ${r.state.elo} de Elo y ${r.games} partidas. Sustituye tu progreso actual.`} yes="Recuperar" on={() => { replace(r.state); closeSheet(); notify('Progreso recuperado', 'check'); }} />); }
    catch (e) { notify((e as Error).message, 'alert-triangle'); }
  };
  const Paste = (): JSX.Element => { const [t, setT] = useState(''); return <div class="stack g12"><p class="mute">Pega aquí el texto de una copia.</p><textarea class="inp" rows={5} aria-label="Texto de la copia" value={t} onInput={e => setT(e.currentTarget.value)} /><button class="btn" disabled={!t.trim()} onClick={() => void load(t)}>Continuar</button></div>; };
  const Auto = (): JSX.Element => {
    const [l, setL] = useState<Awaited<ReturnType<typeof snapshots>> | null>(null);
    useEffect(() => { void snapshots().then(setL); }, []);
    if (!l) return <p class="mute">Buscando…</p>;
    if (!l.length) return <p class="mute" style={{ paddingBottom: '12px' }}>Todavía no hay copias. Se guarda una por día y se conservan siete.</p>;
    return <div>{l.map(x => <Item key={x.day} icon="history" title={parseDay(x.day).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })} sub={`${x.state.elo} de Elo`} onClick={() => { const h = hydrate(x.state); if (h) { replace(h); closeSheet(); notify('Progreso recuperado', 'check'); } }} />)}</div>;
  };

  return (
    <div>
      <Top title="Ajustes" />
      <Group t="Aspecto">
        <Seg label="Tema" value={st.theme} opts={[['claro', 'Claro'], ['oscuro', 'Oscuro'], ['auto', 'Automático']]} on={v => setting('theme', v)} />
        <h3 class="mt24">Piezas</h3>
        <div class="swatches mt8" role="radiogroup" aria-label="Piezas">{(Object.keys(SETS) as PieceSet[]).map(k => <button key={k} role="radio" aria-checked={st.pieces === k} aria-label={SETS[k]} class={st.pieces === k ? 'on' : ''} style={{ background: 'var(--sq-d)' }} onClick={() => { setting('pieces', k); play('mover'); }}><span class="pv" dangerouslySetInnerHTML={{ __html: icon(k) }} /></button>)}</div>
        <h3 class="mt24">Tablero</h3>
        <div class="swatches mt8" role="radiogroup" aria-label="Tablero">{Object.entries(BOARDS).map(([k, b]) => <button key={k} role="radio" aria-checked={st.board === k} aria-label={b.name} class={st.board === k ? 'on' : ''} onClick={() => setting('board', k)}><span class="two"><i style={{ background: b.l }} /><i style={{ background: b.d }} /></span></button>)}</div>
        <h3 class="mt24">Color</h3>
        <div class="swatches mt8" role="radiogroup" aria-label="Color de acento">{Object.entries(ACCENTS).map(([k, a]) => <button key={k} role="radio" aria-checked={st.accent === k} aria-label={a.name} class={st.accent === k ? 'on' : ''} style={{ background: a.c[dark ? 1 : 0] }} onClick={() => setting('accent', k)} />)}</div>
        <div class="mt12"><Toggle label="Coordenadas" sub="Letras y números en el tablero" on={st.coords} set={v => setting('coords', v)} /></div>
      </Group>
      <Group t="Partida">
        <p class="mute small" style={{ marginBottom: '8px' }}>El entrenador te ayuda</p>
        <Seg label="Estilo del entrenador" value={st.coach} opts={[['flechas', 'Con flechas'], ['preguntas', 'Con preguntas']]} on={v => setting('coach', v)} />
        <div class="mt12">
          <Toggle label="Notación" sub="Añade «Cf7» junto a «caballo a f7»" on={st.notation} set={v => setting('notation', v)} />
          <Toggle label="Coronar siempre dama" sub="Sin preguntar la pieza" on={st.autoQueen} set={v => setting('autoQueen', v)} />
        </div>
      </Group>
      <Group t="Sonido y tacto">
        <Toggle label="Sonido" on={st.sound} set={v => { setting('sound', v); if (v) play('mover'); }} />
        <Toggle label="Vibración" sub="Solo en teléfonos compatibles" on={st.haptics} set={v => { setting('haptics', v); if (v) play('mover'); }} />
        {hasVoice() && <Toggle label="Voz del entrenador" on={st.voice} set={v => { setting('voice', v); if (v) speak('Hola. Te acompaño en la partida.'); }} />}
      </Group>
      <Group t="Tu progreso">
        <p class="mute" style={{ marginBottom: '4px' }}>Todo se guarda en este dispositivo. No hay cuentas, publicidad ni rastreo.</p>
        {SITIO && <Item icon="download" title="Guardar una copia" sub={state.value.backupAt ? `Última: ${parseDay(state.value.backupAt).toLocaleDateString('es', { day: 'numeric', month: 'long' })}` : 'Para cambiar de teléfono o no perder nada'} onClick={() => void save_()} />}
        <Item icon="copy" title="Copiar como texto" sub={SITIO ? 'Si no puedes descargar archivos' : 'Para cambiar de teléfono o no perder nada'} onClick={async () => notify((await copyText(await exportAll(state.value))) ? 'Copia lista para pegar' : 'No se pudo copiar', 'copy')} />
        <Item icon="upload" title="Recuperar una copia" sub="Desde un archivo o un texto" onClick={() => openSheet('Recuperar una copia', () => <div><Item icon="upload" title="Elegir un archivo" onClick={() => file.current?.click()} /><Item icon="copy" title="Pegar un texto" onClick={() => openSheet('Pegar una copia', () => <Paste />)} /></div>)} />
        <Item icon="history" title="Copias automáticas" sub="Una por día, las últimas siete" onClick={() => openSheet('Copias automáticas', () => <Auto />)} />
        <Item icon="trash" title="Borrar todo" sub="Empieza de cero" onClick={() => openSheet('Borrar todo', () => <Confirm t="Se borran tu Elo, tus partidas y las copias automáticas. No se puede deshacer." yes="Borrar todo" bad on={async () => { const f = await wipe(); replace({ ...f, settings: state.value.settings }); closeSheet(); go('hoy'); }} />)} />
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={async e => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (f) void load(await f.text()); }} />
      </Group>
      <Group t="Acerca de Tempo">
        <p class="mute">Versión {__VERSION__}. El Elo de los rivales es aproximado.</p>
        <Item icon="book" title="Licencias" sub="Motores, piezas, iconos y tipografía" onClick={() => openSheet('Licencias', () => <Licencias />)} />
      </Group>
    </div>
  );
}

export function Confirm({ t, yes, on, bad }: { t: string; yes: string; on: () => void; bad?: boolean }): JSX.Element {
  return <div class="stack g12"><p class="lead">{t}</p><button class={cls('btn', bad && 'danger')} onClick={on}>{yes}</button><button class="btn bare" onClick={closeSheet}>Cancelar</button></div>;
}

const LIC: [string, string, string, string][] = [
  ['Tempo', 'GPL-3.0', 'El código de esta aplicación, sus piezas «Tempo», «Línea» y «Bloque» y sus sonidos.', ''],
  ['Stockfish 19', 'GPL-3.0', 'Motor de análisis. © The Stockfish developers. Versión web de Nathan Rugg (stockfish.js).', 'https://github.com/nmrugg/stockfish.js'],
  ['Piezas «Clásico»', 'GPL-2.0 o posterior', 'Dibujadas por Colin M. L. Burnett. Tomadas de chessground (Lichess).', 'https://github.com/lichess-org/chessground'],
  ['Tabler Icons', 'MIT', 'Iconos de la interfaz. © Paweł Kuna.', 'https://github.com/tabler/tabler-icons'],
  ['Instrument Sans', 'SIL OFL 1.1', 'Tipografía. © The Instrument Sans Project Authors.', 'https://github.com/Instrument/instrument-sans'],
  ['Preact y Signals', 'MIT', 'Biblioteca de interfaz. © Jason Miller y colaboradores.', 'https://github.com/preactjs/preact'],
  ['Ejercicios de Lichess', 'CC0', 'Selección de la base abierta de ejercicios, sacados de partidas reales. Cada uno se ha vuelto a comprobar con Stockfish.', 'https://database.lichess.org/#puzzles'],
  ['Maia 3', 'MIT', 'Modelo de juego humano (CSSLab, Universidad de Toronto). Se usó para ajustar y medir a los rivales; no va incluido.', 'https://github.com/CSSLab'],
];
function Licencias(): JSX.Element {
  return <div class="stack g16" style={{ paddingBottom: '8px' }}>{LIC.map(([n, l, d, u]) => <div key={n}><p><b>{n}</b> <span class="tag">{l}</span></p><p class="mute small mt8">{d}{u && <> <a href={u} target="_blank" rel="noreferrer">{l === 'CC0' ? 'Base original' : 'Código fuente'}</a></>}</p></div>)}<a class="small" href="./licencias.txt" target="_blank" rel="noreferrer">Textos completos de las licencias</a></div>;
}
export { Icon };
