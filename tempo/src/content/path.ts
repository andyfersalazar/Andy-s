// Camino: diez etapas, cada una con lecciones, un tema de ejercicios y un rival al final.
import { lessonById } from './lessons.ts'
import { THEMES } from './themes.ts'
import { NAMES_R } from './names.ts'
import type { State } from '../state/store.ts'
export interface Stage { id: string; title: string; lessons: string[]; themes: string[]; extra?: string[]; boss: string; belo: number }
export const PATH: Stage[] = [
  { id: 'piezas', title: 'Las piezas', lessons: ['peon', 'torre', 'alfil', 'dama', 'caballo', 'jaque', 'mate'], themes: [], boss: 'nilo', belo: 350 },
  { id: 'reglas', title: 'Reglas y primeros pasos', lessons: ['enroque', 'especiales', 'valor', 'principios', 'damapronto'], themes: ['mateIn1'], boss: 'lola', belo: 600 },
  { id: 'amenazas', title: 'Ver amenazas', lessons: ['pasillo'], themes: ['hangingPiece', 'backRankMate'], extra: ['final.dostorres', 'final.damarey'], boss: 'bruno', belo: 850 },
  { id: 'tactica1', title: 'Primeros golpes', lessons: ['horquilla', 'clavada'], themes: ['fork', 'pin'], extra: ['apertura.italiana'], boss: 'carmen', belo: 1100 },
  { id: 'tactica2', title: 'Combinar', lessons: ['enfilada', 'descubierta', 'defensor'], themes: ['skewer', 'discoveredAttack', 'mateIn2'], extra: ['maestra.opera'], boss: 'mateo', belo: 1350 },
  { id: 'estructura', title: 'Peones y piezas', lessons: ['estructura', 'torres', 'casillas'], themes: ['trappedPiece'], extra: ['apertura.londres', 'apertura.carokann'], boss: 'ines', belo: 1600 },
  { id: 'finales', title: 'Finales que deciden', lessons: ['oposicion', 'cuadrado', 'philidor'], themes: ['pawnEndgame', 'rookEndgame'], extra: ['final.torrerey', 'final.lucena'], boss: 'tomas', belo: 1850 },
  { id: 'ataque', title: 'Atacar al rey', lessons: ['enroqueataque'], themes: ['kingsideAttack', 'sacrifice', 'mateIn3'], extra: ['maestra.siempreviva'], boss: 'valeria', belo: 2150 },
  { id: 'tecnica', title: 'Técnica', lessons: [], themes: ['quietMove', 'zugzwang', 'defensiveMove'], extra: ['maestra.siglo', 'final.dosalfiles'], boss: 'akira', belo: 2500 },
  { id: 'cima', title: 'La cima', lessons: [], themes: ['deflection', 'intermezzo'], extra: ['maestra.inmortal'], boss: 'vera', belo: 3000 },
]
export const NEED = 8 // ejercicios resueltos por tema
export interface Todo { key: string; title: string; sub: string; go: string; done: boolean; icon: string; fen?: string; cta: string }
import { ENDGAMES } from './endgames.ts'
import { openingById } from './openings.ts'
import { masterById } from './masters.ts'
export function todos(st: Stage, s: State): Todo[] {
  const out: Todo[] = st.lessons.map(id => { const l = lessonById(id)!, f = l.steps.find(x => 'fen' in x) as { fen: string } | undefined; return { key: 'l.' + id, title: l.title, sub: l.sub, go: 'leccion-' + id, done: !!s.done['l.' + id], icon: 'book', fen: f?.fen, cta: 'Empezar la lección' } })
  for (const t of st.themes) { const n = Math.min(NEED, s.done['t.' + t] ?? 0); out.push({ key: 't.' + t, title: THEMES[t].name, sub: n >= NEED ? 'Tema superado' : `${n} de ${NEED} ejercicios resueltos`, go: 'ejercicio-tema.' + t, done: n >= NEED, icon: 'puzzle', cta: 'Practicar' }) }
  for (const e of st.extra ?? []) {
    const [k, id] = e.split('.'), x = k === 'final' ? ENDGAMES.find(a => a.id === id)! : k === 'apertura' ? { ...openingById(id)!, title: openingById(id)!.name, fen: undefined } : { ...masterById(id)!, fen: undefined }
    out.push({ key: k[0] + '.' + id, title: k === 'apertura' ? 'Apertura: ' + x.title : x.title, sub: x.sub, go: k === 'final' ? 'entrenar-final.' + id : `${k}-${id}`, done: !!s.done[k[0] + '.' + id], icon: k === 'final' ? 'target' : k === 'apertura' ? 'chess' : 'crown', fen: x.fen, cta: k === 'maestra' ? 'Ver la partida' : 'Empezar' })
  }
  out.push({ key: 'b.' + st.boss, title: `Vence a ${NAMES_R[st.boss]}`, sub: 'Partida puntuada. Cierra la etapa', go: 'jugar-' + st.boss, done: !!s.beaten[st.boss], icon: 'trophy', cta: 'Jugar' })
  return out
}
const START_AT = [0, 1, 4]
/** Etapa actual: la primera sin cerrar desde donde empezaste; quien ya supera al rival en 200 puntos puede saltarla. */
export function stageIndex(s: State): number { for (let i = START_AT[s.level ?? 1] ?? 0; i < PATH.length; i++) if (!s.beaten[PATH[i].boss] && !(s.games >= 5 && s.elo > PATH[i].belo + 260)) return i; return PATH.length - 1 }
export function nextStage(s: State): Todo { const t = todos(PATH[stageIndex(s)], s); return t.find(x => !x.done) ?? t[t.length - 1] }
