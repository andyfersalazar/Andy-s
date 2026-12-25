import { useState } from 'preact/hooks'
import { Icon, IconBtn, Row, Seg, Sheet } from './kit.tsx'
import { go } from './router.ts'
import { Face } from './faces.tsx'
import { RIVALS, ECO, rivalById, type Rival } from '../content/rivals.ts'
import { newGame } from './match.ts'
import { S, set, useS } from '../state/store.ts'
import { warm, preloadNet } from '../engine/client.ts'

/** El rival recomendado: el primero sin vencer que no quede lejos por debajo. */
export const suggested = (s = S): Rival => RIVALS.find(r => !s.beaten[r.id] && r.elo > s.elo - 260) ?? RIVALS[9]
const TIMES: [string, string, number, number][] = [['0', 'Sin reloj', 0, 0], ['5', '5 min', 5, 3], ['10', '10 min', 10, 0], ['15', '15 min', 15, 10]]
export function Play({ arg }: { arg: string }) {
  const s = useS(), [open, setOpen] = useState<Rival | null>(arg ? rivalById(arg) ?? null : null), sug = suggested(s), n = RIVALS.filter(r => s.beaten[r.id]).length
  const pick = (r: Rival) => { warm(true); preloadNet(r.net); setOpen(r) }
  return <div class="scr"><div class="wrap">
    <header class="top"><h1>Jugar</h1></header>
    {s.live && <Row icon="player-play" ac title="Seguir la partida" sub={s.live.mode === 'dos' ? 'Dos jugadores' : `Contra ${rivalById(s.live.rival)?.name}, jugada ${Math.floor(s.live.moves.length / 2) + 1}`} onClick={() => go('partida')} />}
    <section style="display:grid;justify-items:center;text-align:center;gap:6px;padding:12px 0 4px"><Face r={sug} s={104} /><h2 style="margin-top:8px">{sug.name} <span class="mute" style="font-weight:450">{sug.elo}</span></h2><p>{sug.style}</p><p class="mute sm">Punto débil: {sug.weak.charAt(0).toLowerCase() + sug.weak.slice(1)}.</p></section>
    <button class="btn" style="margin-top:12px" onClick={() => pick(sug)}>Jugar contra {sug.name}</button>
    <h3 class="sec-t">Rivales <span class="mute" style="font-weight:450">{n} de 10 vencidos</span></h3>
    {[...RIVALS, ECO].map(r => <Row key={r.id} lead={<Face r={r} />} title={<>{r.name} <span style="display:inline" class="mute">{r.elo || 'a tu nivel'}</span></>} sub={r.style} onClick={() => pick(r)} end={s.beaten[r.id] ? <Icon n="check" c="ac" /> : undefined} />)}
    <h3 class="sec-t">Con otra persona</h3>
    <Row icon="users" title="Dos jugadores" sub="En este mismo móvil, por turnos" onClick={() => { newGame({ rival: 'eco', color: 0, mode: 'dos' }); go('partida') }} />
    <Row icon="message" title="Partida por mensaje" sub="Envía cada jugada por WhatsApp o donde quieras" onClick={() => go('amigo')} />
    {open && <Setup r={open} close={() => setOpen(null)} />}
  </div></div>
}
function Setup({ r, close }: { r: Rival; close: () => void }) {
  const p = S.tips, [mode, setMode] = useState<'coach' | 'rated'>(p.mode ? 'rated' : 'coach'), [col, setCol] = useState<'-1' | '0' | '1'>('-1'), [t, setT] = useState(String(p.t ?? 0))
  const start = () => { const x = TIMES.find(a => a[0] === t)!; set(s => { s.tips = { ...s.tips, mode: mode === 'rated' ? 1 : 0, t: +t } }); newGame({ rival: r.id, color: +col as 0 | 1 | -1, mode, mins: mode === 'rated' ? x[2] : 0, inc: x[3] }); go('partida') }
  return <Sheet label={`Jugar contra ${r.name}`} onClose={close}><div class="gap">
    <div style="display:flex;gap:14px;align-items:center"><Face r={r} s={64} /><div style="flex:1"><h2>{r.name} <span class="mute" style="font-weight:450">{r.elo || ''}</span></h2><p class="mute sm">Punto débil: {r.weak.charAt(0).toLowerCase() + r.weak.slice(1)}.</p></div><IconBtn n="x" label="Cerrar" c="r" onClick={close} /></div>
    <p class="sm">{r.tip}</p>
    <div class="stack"><Seg label="Modo" value={mode} onChange={setMode} items={[['coach', 'Con entrenador'], ['rated', 'Puntuada']]} /><p class="mute sm">{mode === 'coach' ? 'Con ayudas y explicaciones. No cambia tu Elo.' : 'Sin ayudas. El resultado cambia tu Elo.'}</p></div>
    <Seg label="Color" value={col} onChange={setCol} items={[['0', 'Blancas'], ['-1', 'Al azar'], ['1', 'Negras']]} />
    {mode === 'rated' && <Seg label="Reloj" value={t} onChange={setT} items={TIMES.map(x => [x[0], x[1]] as [string, string])} />}
    {S.live && <p class="mute sm">Tienes otra partida a medias; al empezar esta se descarta.</p>}
    <button class="btn" onClick={start}>Jugar</button>
  </div></Sheet>
}
