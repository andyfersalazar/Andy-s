import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks'
import { Icon, IconBtn, Live, Mini, Row, Top, ago, copyText, framed, toast, usePromo } from './kit.tsx'
import { back, go } from './router.ts'
import { Stage } from './stage.ts'
import { set, useS } from '../state/store.ts'
import { decode, encode, newId } from '../state/friend.ts'
import { finishGame } from '../state/progress.ts'
import { saveGame } from '../state/backup.ts'
import { START, sqName, from, to } from '../core/chess.ts'
import { Game } from '../core/game.ts'
import { cap, words } from '../core/notation.ts'

const link = (code: string) => framed ? `en Tempo, «Partida por mensaje», pega este mensaje. #p-${code}` : location.href.split('#')[0] + '#p-' + code
export function Friend({ arg }: { arg: string }) { return arg ? <Board1 code={arg} key={arg} /> : <List /> }
function List() {
  const s = useS(), [t, setT] = useState('')
  const open = () => { const d = decode(t); if (d) go('p-' + encode(d.id, d.g)); else toast('No reconozco ese enlace', 'alert-triangle') }
  return <div class="scr"><div class="wrap"><Top title="Partida por mensaje" back={() => back('jugar')} />
    <div class="gap"><div style="width:min(100%,34dvh);margin:0 auto"><Mini fen={START} label="Posición inicial" /></div><p>Haz tu jugada y envía el enlace a tu amigo. Al abrirlo verá el tablero y podrá responderte. Sin cuentas ni esperas.</p><button class="btn" onClick={() => go('p-' + newId())}>Empezar una partida</button></div>
    <h3 class="sec-t">¿Te han enviado una jugada?</h3><div class="duo" style="margin-top:8px"><input type="text" aria-label="Mensaje recibido" placeholder="Pega aquí el mensaje" value={t} onInput={e => setT(e.currentTarget.value)} /><button class="btn mini" style="width:auto;min-height:48px" disabled={!t.trim()} onClick={open}>Abrir</button></div>
    {s.friends.length > 0 && <><h3 class="sec-t">Tus partidas</h3>{s.friends.map(f => { const d = decode(f.code); if (!d) return null; const o = d.g.outcome(), mine = d.g.pos.turn === f.me; return <Row key={f.code.slice(0, 4)} icon={o ? 'check' : mine ? 'chess-knight' : 'clock'} ac={!o && mine} title={o ? (o.winner === null ? 'Tablas' : o.winner === f.me ? 'Ganaste' : 'Perdiste') : mine ? 'Te toca' : 'Esperando su jugada'} sub={`Jugada ${Math.ceil(d.g.ply / 2) || 1} · ${ago(f.at)}`} onClick={() => go('p-' + f.code)} /> })}</>}
  </div></div>
}
function Board1({ code }: { code: string }) {
  const d = useMemo(() => decode(code), []), [, up] = useReducer((n: number) => n + 1, 0), [promo, ask] = usePromo(), st = useMemo(() => new Stage(), []), known = useS().friends.find(f => f.code.slice(0, 4) === d?.id)
  const v = useRef({ g: d?.g ?? new Game(), sent: false, moved: false, me: (known?.me ?? d?.g.pos.turn ?? 0) as 0 | 1 }).current, me = v.me // el color se fija al abrir; no cambia al mover
  st.askPromo = ask
  const keep = (c: string) => set(s => { s.friends = [{ code: c, at: Date.now(), me }, ...s.friends.filter(f => f.code.slice(0, 4) !== d!.id)].slice(0, 30) })
  const end = () => { const o = v.g.outcome(); if (!o || !d) return; void saveOnce(d.id, v.g, me, o.winner, o.why) }
  useEffect(() => { if (!d) return; const m = v.g.moves[v.g.ply - 1]; if (v.g.ply) { st.load(v.g.fens[v.g.ply - 1]); setTimeout(() => { st.play(m, 320); st.locked = !!v.g.outcome() || v.g.pos.turn !== me; up(0) }, 420); if (v.g.pos.turn === me) keep(code) } else st.load(START); st.locked = !!v.g.ply || v.g.pos.turn !== me; end() }, [])
  st.onMove = m => { v.g.push(m); v.moved = true; st.locked = true; up(0) }
  if (!d) return <div class="scr"><div class="wrap gap cen" style="padding-top:26vh"><h2>Este enlace está incompleto</h2><p class="mute">Pide a tu amigo que lo envíe otra vez, entero.</p><button class="btn" onClick={() => go('amigo', true)}>Ver mis partidas</button></div></div>
  const o = v.g.outcome(), last = v.g.moves[v.g.ply - 1], out = encode(d.id, v.g), said = last !== undefined && v.g.ply ? words(st.p && v.g.ply > 0 ? new Game(v.g.start, v.g.ucis().slice(0, -1)).pos : v.g.pos, last) : ''
  const send = async (how: 'wa' | 'copia' | 'comparte') => {
    keep(out); v.sent = true; end(); const text = `${o?.why === 'mate' ? 'Jaque mate' : cap(said)}. ${o ? 'Mira cómo acabó:' : 'Te toca:'} ${link(out)}`
    if (how === 'comparte') { try { await navigator.share({ text }); } catch { /* cancelado */ } } else if (how === 'wa') window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener'); else await copyText(text) || toast('No se pudo copiar', 'alert-triangle')
    history.replaceState(null, '', '#p-' + out); up(0)
  }
  const undo = () => { v.g.pop(); v.moved = false; v.sent = false; st.back(v.g.pos.fen()); const m = v.g.moves[v.g.ply - 1]; if (v.g.ply) { st.last = [sqName(from(m)), sqName(to(m))]; st.mark() } st.locked = false; up(0) }
  const canShare = !framed && typeof navigator.share === 'function'
  return <div class="play">
    <div class="who"><IconBtn n="chevron-left" label="Volver" c="l" onClick={() => back('amigo')} /><div class="n"><b>Partida por mensaje</b><span>Juegas con {me ? 'negras' : 'blancas'}</span></div></div>
    <Live ready={b => st.attach(b)} cb={st.callbacks()} flip={me === 1} />
    <div />
    <div class="panel" aria-live="polite"><div class="in" key={String(v.moved) + v.sent}>{o && !v.moved ? <><h3>{o.winner === null ? 'Tablas' : o.winner === me ? 'Has ganado' : 'Ha ganado tu amigo'}</h3><p class="mute">{o.why === 'mate' ? 'Jaque mate.' : 'Fin de la partida.'}</p></> : v.moved ? <><h3><Icon n={v.sent ? 'check' : 'message'} />{v.sent ? 'Jugada lista' : cap(said)}</h3><p class="mute">{v.sent ? 'Cuando te responda, abre su enlace.' : 'Envíasela a tu amigo para que pueda responder.'}</p></> : v.g.pos.turn === me ? <><h3>Te toca</h3><p class="mute">{said ? `Tu amigo jugó ${said}.` : 'Tú empiezas. Haz la primera jugada.'}</p></> : <><h3>Esperando su jugada</h3><p class="mute">Puedes volver a enviar el enlace si se perdió.</p></>}</div></div>
    <div class="acts" style="gap:8px;padding:4px 0;min-height:60px">{v.moved && !v.sent && <button class="btn mini sec" onClick={undo}>Cambiar</button>}{(v.moved || (v.g.ply > 0 && v.g.pos.turn !== me && !o)) && <>{canShare ? <button class="btn mini sec" onClick={() => void send('copia')}>Copiar</button> : !framed && <button class="btn mini sec" onClick={() => void send('wa')}>WhatsApp</button>}<button class="btn mini" onClick={() => void send(canShare ? 'comparte' : 'copia')}>{canShare ? 'Enviar' : framed ? 'Copiar mensaje' : 'Copiar enlace'}</button></>}{o && !v.moved && <button class="btn" onClick={() => go('revision-a' + d.id, true)}>Revisar la partida</button>}</div>
    {promo}
  </div>
}
async function saveOnce(id: string, g: Game, me: 0 | 1, winner: 0 | 1 | null, why: string) {
  const { game } = await import('../state/backup.ts'), rec = { id: 'a' + id, at: Date.now(), rival: 'amigo', relo: 0, color: me, mode: 'amigo' as const, moves: g.ucis(), res: (winner === null ? .5 : winner === me ? 1 : 0) as 0 | 1 | .5, why }
  if (await game(rec.id)) return
  await saveGame(rec); finishGame(rec)
}
