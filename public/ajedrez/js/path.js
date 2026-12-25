// El camino: une lecciones, práctica, finales y rivales en una sola ruta, y prepara el plan de cada día
import { S, save, weak, today, day, due, reward } from './store.js'
import { UNITS, LESSONS } from './data-lecciones.js'
import { BOTS, STAGES, OPENINGS, ENDGAMES, MASTERS } from './data-juego.js'
import { LABEL, LESSON } from './ideas.js'
export const PRAC = { horquilla: ['Practica dobles ataques', 'wN'], mate2: ['Mates en dos', 'wQ'], sacrificio: ['Practica sacrificios', 'wB'] }
const PC = { torre: 'R', alfil: 'B', dama: 'Q', peon: 'P', rey: 'K', valor: 'Q', enroque: 'R', especial: 'P', escalera: 'R', tyr: 'R', pasillo: 'R', coz: 'N', horquilla: 'N', clavada: 'B', enfilada: 'R', descubierta: 'R', centro: 'P', desarrollo: 'N', castigo: 'Q', puesto: 'N', peones: 'P', alfiles: 'B', cuadrado: 'P', lucena: 'R', philidor: 'R', griego: 'B' }, FP = { dama: 'Q', torre: 'R', peon: 'P', lucena: 'R', philidor: 'R', dp: 'Q', calidad: 'R', alfiles: 'B' }
const make = (k, id) => {
  if (k === 'les') { const l = LESSONS.find(x => x.id === id); return { k, id, name: l.name, kind: 'Lección', pc: 'w' + (PC[id] || l.unit.pc), done: () => !!S.les[id], stars: () => S.les[id] } }
  if (k === 'op') { const o = OPENINGS.find(x => x.id === id); return { k, id, name: o.name, kind: 'Apertura', pc: o.side + 'P', done: () => !!S.op[id], stars: () => S.op[id] } }
  if (k === 'fin') return { k, id, name: ENDGAMES.find(x => x.id === id).name, kind: 'Final', pc: 'w' + (FP[id] || 'K'), done: () => !!S.eg[id] }
  if (k === 'mas') return { k, id, name: MASTERS.find(x => x.id === id).name, kind: 'Partida maestra', pc: 'wK', done: () => S.mas[id] != null }
  if (k === 'prac') return { k, id, name: PRAC[id][0], kind: 'Práctica', pc: PRAC[id][1], done: () => !!S.set['prac_' + id] }
  const b = BOTS.find(x => x.id === id); return { k: 'boss', id, name: b.name, kind: id === 'tempo' ? 'Aguanta 40 jugadas' : 'Rival de la etapa', pc: 'w' + b.pc, bot: b, done: () => !!S.beat[id] }
}
export const PATH = STAGES.map(([id, extra, boss], i) => { const u = UNITS.find(x => x.id === id), nodes = [...(u ? u.L.map(l => make('les', l.id)) : []), ...extra.map(e => make(...e)), make('boss', boss)]; return { id, i, name: u?.name || { cima: 'La cima', cumbre: 'La cumbre' }[id], d: u?.d || { cima: 'Partidas inmortales y juego de maestro', cumbre: 'Contra el mejor del mundo' }[id], nodes, boss: BOTS.find(b => b.id === boss) } })
// Una etapa se da por sabida si su rival queda muy por debajo del nivel de partida
export const skipped = s => s.boss.elo <= (S.set.from || 0) - 200
export const passed = s => skipped(s) || s.nodes.every(n => n.done())
export const current = () => PATH.find(s => !passed(s))
export const nextNode = () => current()?.nodes.find(n => !n.done())
export const open = n => ({ les: ['leccion', { id: n.id }], op: ['linea', { id: n.id }], fin: ['final', { id: n.id }], mas: ['maestra', { id: n.id }], prac: ['tactica', { mode: 'prac', theme: n.id, title: PRAC[n.id]?.[0] }] })[n.k]
// Etapas recién completadas: se celebran una vez
export function fresh() { const s = PATH.find(s => !S.stg[s.id] && !skipped(s) && passed(s)); if (!s) return null; S.stg[s.id] = day(); S.xp += 60; today().xp += 60; save(); return { s, next: current() } }

// ---- plan del día: reto, ejercicios según tus fallos, un paso del camino y una partida ----
export const HAS = { mate: 1, horquilla: 1, clavada: 1, enfilada: 1, descubierta: 1, colgada: 1, pasillo: 1, sacrificio: 1, final: 1, promocion: 1 }
export function plan() {
  if (S.plan?.d !== day()) S.plan = { d: day() }
  const P = S.plan, t = today(), W = weak(2), w = P.th ? W.find(x => x.t === P.th) || { t: P.th } : W.find(x => HAS[x.t]), rep = due().length
  const wl = W.find(x => LESSON[x.t] && (S.les[LESSON[x.t]] || 0) < 3 && (S.rating >= 1200 || x.t !== 'sacrificio')), les = wl && LESSONS.find(l => l.id === LESSON[wl.t]), nx = nextNode(), boss = current()?.boss
  const step = les ? { a: 'leccion', p: { id: les.id }, h: les.name, why: `Tus partidas y ejercicios muestran fallos de ${LABEL[wl.t]}.` } : nx && nx.k !== 'boss' ? { a: open(nx)[0], p: open(nx)[1], h: nx.name, why: `Sigue tu camino: ${current().name}.` } : { a: 'entrenar', h: 'Sigue tu camino', why: nx ? `${nx.name} te espera al final de la etapa.` : 'Repasa lo que quieras.' }
  return [
    { k: 'reto', h: 'Reto del día', why: 'Resuélvelo en el tablero de arriba.', done: S.daily === day() },
    { k: 'ej', a: 'tactica', p: { mode: 'plan', title: 'Tus ejercicios' }, h: w ? `Refuerza ${LABEL[w.t]}` : 'Cinco ejercicios a tu nivel', why: w?.n ? `Fallaste ${w.miss} de los últimos ${w.n}.` : rep ? `Incluye ${rep === 1 ? 'uno' : Math.min(rep, 2)} de tu repaso.` : 'Cuando detecte un punto débil, saldrá aquí.', done: !!P.ej, th: w?.t },
    { k: 'paso', ...step, done: t.l > 0 },
    { k: 'par', a: 'jugar', p: S.on && boss && S.rating >= boss.elo - 250 ? { rival: boss.id } : {}, h: 'Juega una partida', why: S.live ? 'Tienes una a medias.' : boss && S.rating >= boss.elo - 250 ? `${boss.name}, rival de tu etapa, está a tu alcance.` : 'Contra un rival a tu medida.', done: t.g > 0 },
  ]
}
export function closePlan() { if (S.plan?.d === day() && !S.plan.fin && plan().every(x => x.done)) { S.plan.fin = 1; reward(30); return true } }
// Adónde ir para trabajar un tema: ejercicios si los hay; si no, su lección
export const practice = t => HAS[t] ? ['tactica', { mode: 'prac', theme: t, free: true, title: LABEL[t][0].toUpperCase() + LABEL[t].slice(1) }] : LESSON[t] ? ['leccion', { id: LESSON[t] }] : null
