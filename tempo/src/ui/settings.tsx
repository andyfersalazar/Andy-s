import { useEffect, useRef, useState } from 'preact/hooks'
import { Icon, Mini, Row, Seg, Sheet, Switch, Top, ago, applySettings, copyText, toast, framed } from './kit.tsx'
import { back, go } from './router.ts'
import { S, set, useS, replace, defaults, type Settings, type State } from '../state/store.ts'
import { copies, exportText, importText, wipe } from '../state/backup.ts'
import { pieceSet, SETS } from '../board/pieces.ts'
import { play } from '../board/sound.ts'
import { LICENSES } from '../content/licenses.ts'
import { START } from '../core/chess.ts'

const BOARDS: [string, string, string, string][] = [['niebla', 'Niebla', '#eceee6', '#9db5ad'], ['nogal', 'Nogal', '#f0dcb9', '#b98a5e'], ['pizarra', 'Pizarra', '#e4e8ef', '#8d9db8'], ['arena', 'Arena', '#f7f1e2', '#cfb98d'], ['contraste', 'Contraste', '#fafaf7', '#74857f']]
const ACC: [string, string, string][] = [['tinta', 'Tinta', '#12655e'], ['cobalto', 'Cobalto', '#2c50c8'], ['ciruela', 'Ciruela', '#7b3a8f'], ['terracota', 'Terracota', '#ab4123'], ['grafito', 'Grafito', '#2f3a38']]
function Sets({ value, on }: { value: string; on: (v: Settings['pieces']) => void }) {
  const [im, setIm] = useState<Record<string, string>>({})
  useEffect(() => { for (const [k] of SETS) void pieceSet(k).then(p => setIm(o => ({ ...o, [k]: p.wn }))) }, [])
  return <div class="opts" role="group" aria-label="Piezas">{SETS.map(([k, t]) => <button key={k} aria-pressed={k === value} onClick={() => on(k)}><i style={{ background: `${im[k] ?? ''} center/86% no-repeat, var(--sqd)` }} />{t}</button>)}</div>
}
export function SettingsScreen({ arg }: { arg: string }) {
  const s = useS(), c = s.settings, [sheet, setSheet] = useState<'' | 'copias' | 'borrar' | 'pegar'>(''), [days, setDays] = useState<{ day: string; state: State }[] | null>(null), [text, setText] = useState(''), file = useRef<HTMLInputElement>(null), [off, setOff] = useState('')
  const put = (o: Partial<Settings>) => { set(x => { x.settings = { ...x.settings, ...o } }); void applySettings(S.settings) }
  useEffect(() => { void (async () => { if (!('serviceWorker' in navigator)) { setOff('Este navegador no permite usarla sin conexión.'); return } const r = await navigator.serviceWorker.getRegistration().catch(() => null); if (!r) { setOff('Para usarla sin conexión, ábrela desde su propia dirección web.'); return } const k = (await caches.keys()).find(x => x.startsWith('tempo-')), n = k ? (await (await caches.open(k)).keys()).length : 0; setOff(n > 20 ? 'Lista: puedes jugar y entrenar sin conexión.' : 'Guardando los archivos…') })() }, [])
  const read = async (t: string) => { try { const r = await importText(t); void applySettings(S.settings); setSheet(''); toast(`Copia recuperada: ${r.games} partidas`, 'check') } catch (e) { toast(e instanceof SyntaxError ? 'El archivo está dañado o incompleto.' : (e as Error).message, 'alert-triangle') } }
  const save = async () => { if (framed) { setSheet('pegar'); return } const t = await exportText(); try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'application/json' })); a.download = `tempo-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Copia guardada', 'check') } catch { void copyText(t) } }
  if (arg === 'licencias') return <div class="scr"><div class="wrap"><Top title="Licencias" back={() => back('ajustes')} /><p class="mute" style="padding-bottom:8px">Tempo es software libre y se apoya en el trabajo de estas personas.</p>{LICENSES.map(([n, d, l, u]) => <a key={n} class="row" href={u} target="_blank" rel="noopener"><div class="t"><b>{n} <span style="display:inline">· {l}</span></b><span>{d}</span></div></a>)}<p class="mute sm" style="padding-top:12px">El texto completo de cada licencia está en la carpeta «licenses» del código.</p></div></div>
  return <div class="scr"><div class="wrap"><Top title="Ajustes" back={() => back('hoy')} />
    <h3 style="margin:4px 0 8px">Aspecto</h3>
    <Seg label="Tema" value={c.theme} onChange={v => put({ theme: v })} items={[['claro', 'Claro'], ['oscuro', 'Oscuro'], ['auto', 'Automático']]} />
    <div style="width:min(60%,220px);margin:16px auto"><Mini fen={START} label="Vista previa del tablero" /></div>
    <Sets value={c.pieces} on={v => put({ pieces: v })} />
    <div class="opts" role="group" aria-label="Tablero" style="margin-top:14px">{BOARDS.map(([k, t, a, b]) => <button key={k} aria-pressed={k === c.board} onClick={() => put({ board: k })}><i style={{ background: `conic-gradient(${b} 25%, ${a} 0 50%, ${b} 0 75%, ${a} 0)` }} />{t}</button>)}</div>
    <div class="opts" role="group" aria-label="Color de acento" style="margin-top:14px">{ACC.map(([k, t, a]) => <button key={k} aria-pressed={k === c.accent} onClick={() => put({ accent: k })}><i style={{ background: a }} />{t}</button>)}</div>
    <h3 class="sec-t">Partida</h3>
    <Switch title="Sonido" sub="Golpes de madera" on={c.sound} onChange={v => { put({ sound: v }); if (v) play('move') }} />
    <Switch title="Vibración" sub={'vibrate' in navigator ? 'Un toque breve en cada jugada' : 'Este dispositivo no la permite en la web'} on={c.haptic} onChange={v => { put({ haptic: v }); if (v) play('capture') }} />
    <Switch title="Coordenadas" on={c.coords} onChange={v => put({ coords: v })} />
    <Switch title="Coronar siempre dama" on={c.autoQueen} onChange={v => put({ autoQueen: v })} />
    <Switch title="Reducir movimiento" sub="También se respeta el ajuste del sistema" on={c.reduce} onChange={v => put({ reduce: v })} />
    <h3 class="sec-t" style="margin-bottom:8px">Entrenador</h3>
    <Seg label="Estilo" value={c.coach} onChange={v => put({ coach: v })} items={[['flechas', 'Con flechas'], ['preguntas', 'Con preguntas']]} />
    <p class="mute sm" style="margin:8px 0 16px">{c.coach === 'flechas' ? 'Te enseña la jugada y el porqué.' : 'Te hace pensar y da pistas poco a poco.'}</p>
    <Seg label="Notación" value={c.notation} onChange={v => put({ notation: v })} items={[['palabras', 'Palabras'], ['notacion', 'Cxf7'], ['ambas', 'Ambas']]} />
    <Switch title="Voz" sub="Lee los consejos en voz alta" on={c.voice} onChange={v => put({ voice: v })} />
    <h3 class="sec-t">Tus datos</h3><p class="mute sm">Todo se guarda solo en este dispositivo. {off}</p>
    <Row icon="download" title="Guardar una copia" sub="Un archivo con tu progreso y tus partidas" onClick={() => void save()} />
    <Row icon="upload" title="Recuperar desde un archivo" onClick={() => file.current!.click()} />
    <Row icon="copy" title="Copiar o pegar como texto" sub="Para pasar tu progreso a otro móvil" onClick={() => setSheet('pegar')} />
    <Row icon="history" title="Copias automáticas" sub="Una por día, las siete últimas" onClick={() => { setSheet('copias'); void copies().then(setDays) }} />
    <Row icon="trash" title="Borrar todo" onClick={() => setSheet('borrar')} />
    <input ref={file} type="file" accept=".json,application/json" class="vh" tabIndex={-1} aria-hidden="true" onChange={e => { const f = e.currentTarget.files?.[0]; if (f) void f.text().then(read); e.currentTarget.value = '' }} />
    <h3 class="sec-t">Acerca de</h3><Row icon="info-circle" title="Licencias y agradecimientos" onClick={() => go('ajustes-licencias')} /><p class="mute sm" style="padding-top:8px">Tempo 1.0. Sin cuentas, sin publicidad y sin rastreo.</p>
    {sheet === 'copias' && <Sheet label="Copias automáticas" onClose={() => setSheet('')}><h2>Copias automáticas</h2>{days && !days.length && <p class="mute" style="padding:12px 0">Aún no hay copias.</p>}{days?.map(d => <Row key={d.day} title={ago(+new Date(d.day + 'T12:00')).replace(/^./, x => x.toUpperCase())} sub={`Elo ${d.state.elo} · ${d.state.games} partidas · ${d.state.pzN} ejercicios`} end={<span class="b sm" style="color:var(--accent)">Recuperar</span>} onClick={() => { replace(d.state); void applySettings(S.settings); setSheet(''); toast('Progreso recuperado', 'check') }} />)}</Sheet>}
    {sheet === 'pegar' && <Sheet label="Copiar o pegar" onClose={() => setSheet('')}><div class="gap"><h2>Pasar tu progreso</h2><button class="btn sec" onClick={() => void exportText().then(copyText).then(ok => ok || toast('No se pudo copiar', 'alert-triangle'))}><Icon n="copy" />Copiar mi progreso</button><textarea rows={3} aria-label="Texto de la copia" placeholder="Pega aquí el texto de otro dispositivo" value={text} onInput={e => setText(e.currentTarget.value)} /><button class="btn" disabled={!text.trim()} onClick={() => void read(text)}>Recuperar este texto</button></div></Sheet>}
    {sheet === 'borrar' && <Sheet label="Borrar todo" onClose={() => setSheet('')}><div class="gap cen"><h2>¿Borrar todo tu progreso?</h2><p class="mute">Elo, partidas, repasos y copias automáticas. No se puede deshacer.</p><button class="btn" onClick={() => setSheet('')}>Conservarlo</button><button class="btn red" onClick={() => { void wipe().then(() => { replace(defaults()); void applySettings(S.settings); go('hoy', true) }) }}>Borrar todo</button></div></Sheet>}
  </div></div>
}
