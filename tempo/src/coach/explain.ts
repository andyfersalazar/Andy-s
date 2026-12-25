// Convierte jugadas y variantes del motor en motivos con palabras: qué consigue una jugada, qué amenaza y por qué falla.
import { Position, type Move, type Color, from, to, promo, isCapture, isCastle, typeOf, fileOf, rankOf, sqName, VALUE, DIAG, ORTHO, ALL8, SQUARES, P, N, B, R, Q, K } from '../core/chess.ts'
import { NAMES, FEM, words, say, cap, un, el } from '../core/notation.ts'
import { hanging, mateInOne } from '../engine/human.ts'

export type Voice = (m: Move, p: Position) => string
export interface Motif { key: string; text: string; sq?: string[]; w: number }
export interface L { m: Move; score: number; mate: number | null; pv: Move[] }

const poss = (c: Color, me: Color, t: number) => (c === me ? 'tu ' : 'su ') + NAMES[t]
const alp = (c: Color, me: Color, t: number) => 'a ' + poss(c, me, t)
const list = (a: string[]) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]
const opp = (c: Color) => (c ^ 1) as Color

/** Piezas rivales que la pieza en `s` amenaza con ganancia (el rey cuenta si está en jaque). `p` con turno de quien ataca. */
function targets(p: Position, s: number): number[] {
  const out: number[] = [], us = p.b[s] >> 3 as Color, k = p.kings[us ^ 1]
  if (p.attackers(k, us).includes(s)) out.push(k)
  for (const m of p.pseudo(true)) if (from(m) === s && isCapture(m) && !promo(m) && typeOf(p.b[to(m)]) !== K && p.see(m) >= 100) out.push(to(m))
  return [...new Set(out)]
}
/** Rayos de una pieza de línea: primera y segunda pieza rival en la misma línea. */
function rays(p: Position, s: number): [number, number][] {
  const t = typeOf(p.b[s]), c = p.b[s] >> 3, D = t === B ? DIAG : t === R ? ORTHO : t === Q ? ALL8 : [], out: [number, number][] = []
  for (const d of D) { let a = -1; for (let x = s + d; !(x & 0x88); x += d) { const q = p.b[x]; if (!q) continue; if (q >> 3 === c) break; if (a < 0) a = x; else { out.push([a, x]); break } } }
  return out
}
function trapped(p: Position, s: number): boolean { // `p`: mueve el dueño de la pieza en `s`
  if (typeOf(p.b[s]) < N || typeOf(p.b[s]) > Q || p.inCheck()) return false
  const v = VALUE[typeOf(p.b[s])]; let any = false
  for (const m of p.pseudo()) {
    if (from(m) !== s || !p.make(m)) continue
    any = true
    const gain = isCapture(m) ? 1 : 0, lost = p.pseudo(true).some(x => to(x) === to(m) && p.see(x) >= v - 230); p.unmake(m)
    if (!lost || gain) return false
  }
  return any || v >= 300
}

/** Lo que consigue la jugada `m` para quien la hace. Ordenado de más a menos importante. */
export function motifs(p0: Position, m: Move, me: Color, o: { mate?: number | null; pv?: Move[]; prev?: Move; score?: number } = {}): Motif[] {
  const p = p0.clone(), us = p.turn, th = opp(us), out: Motif[] = [], t = typeOf(p.b[from(m)]), capT = m & (1 << 18) ? P : typeOf(p.b[to(m)]), s = to(m)
  const mine = us === me, see = isCapture(m) ? p.see(m) : 0, wasAtt = !p.inCheck() && threatOn(p, from(m))
  p.make(m)
  const chk = p.inCheck(), mated = chk && !p.hasLegal()
  if (mated) {
    const k = p.kings[th], home = th ? 7 : 0
    if (t === N && ALL8.every(d => (k + d) & 0x88 || (p.b[k + d] && p.b[k + d] >> 3 === th))) out.push({ key: 'smotheredMate', text: 'es jaque mate: el caballo remata a un rey ahogado por sus propias piezas', w: 100 })
    else if ((t === R || t === Q) && rankOf(k) === home && rankOf(s) === home) out.push({ key: 'backRankMate', text: 'es jaque mate en la última fila: los peones encierran a su propio rey', w: 100 })
    else out.push({ key: 'mateIn1', text: 'es jaque mate', w: 100 })
    return out
  }
  if (o.mate && o.mate > 0) out.push({ key: o.mate <= 3 ? 'mateIn' + o.mate : 'exposedKing', text: `lleva a mate en ${o.mate}`, w: 95 })
  // Doble ataque
  p.makeNull()
  const tg = targets(p, s).sort((a, b) => VALUE[typeOf(p.b[b])] - VALUE[typeOf(p.b[a])]), safe = !p.attackers(s, th).length || (() => { p.unmakeNull(); const v = !p.pseudo(true).some(x => to(x) === s && p.see(x) > 0); p.makeNull(); return v })()
  const big = tg.filter(x => VALUE[typeOf(p.b[x])] >= 300)
  if (safe && big.length >= 2) out.push({ key: 'fork', text: `ataca a la vez ${list(big.slice(0, 3).map(x => alp(th, me, typeOf(p.b[x]))))}`, sq: big.map(sqName), w: 80 })
  if (safe) for (const [a, b] of rays(p, s)) {
    const va = VALUE[typeOf(p.b[a])], vb = VALUE[typeOf(p.b[b])]
    if (typeOf(p.b[b]) === K && va >= 300 && t !== typeOf(p.b[a])) out.push({ key: 'pin', text: `clava ${poss(th, me, typeOf(p.b[a]))} contra ${th === me ? 'tu' : 'su'} rey`, sq: [sqName(a), sqName(b)], w: 45 })
    else if (typeOf(p.b[b]) === Q && va >= 300 && va < 500 && t === B) out.push({ key: 'pin', text: `clava ${poss(th, me, typeOf(p.b[a]))} contra ${th === me ? 'tu' : 'su'} dama`, sq: [sqName(a), sqName(b)], w: 38 })
    else if (va > vb && va > VALUE[t] && vb >= 300) { const w = p.b[a]; p.b[a] = 0; const wins = p.pseudo(true).some(x => from(x) === s && to(x) === b && p.see(x) >= 200); p.b[a] = w; if (wins) out.push({ key: 'skewer', text: `enfila ${alp(th, me, typeOf(p.b[a])).slice(2)}: si se aparta, cae ${poss(th, me, typeOf(p.b[b]))}`, sq: [sqName(a), sqName(b)], w: 70 }) }
  }
  // Descubiertas: otra pieza propia ataca ahora por la línea que se ha abierto
  for (const x of SQUARES) {
    const q = p.b[x]; if (!q || q >> 3 !== us || x === s || typeOf(q) < B || typeOf(q) > Q) continue
    for (const y of targets(p, x)) { const dx = Math.sign(fileOf(y) - fileOf(x)), dy = Math.sign(rankOf(y) - rankOf(x)); let z = x + dy * 16 + dx, hit = false; for (; z !== y && !(z & 0x88); z += dy * 16 + dx) if (z === from(m)) hit = true; if (hit) out.push({ key: 'discoveredAttack', text: `descubre el ataque de ${poss(us, me, typeOf(q))} ${alp(th, me, typeOf(p.b[y]))}`, sq: [sqName(x), sqName(y)], w: 72 }) }
  }
  p.unmakeNull()
  if (!chk) for (const x of big) if (typeOf(p.b[x]) !== K && trapped(p, x)) { out.push({ key: 'trappedPiece', text: `atrapa ${poss(th, me, typeOf(p.b[x]))}: no tiene casillas seguras`, sq: [sqName(x)], w: 66 }); break }
  if (promo(m)) out.push({ key: promo(m) === Q ? 'promotion' : 'underPromotion', text: `corona ${NAMES[promo(m)]}`, w: 85 })
  if (capT && see >= 100) out.push(see >= VALUE[capT] - 30 ? { key: 'hangingPiece', text: `captura ${poss(th, me, capT)}, que ${capT === P ? 'nadie defendía' : 'estaba sin defensa'}`, w: capT === P ? 40 : 75 } : { key: 'hangingPiece', text: Math.abs(VALUE[capT] - VALUE[t]) < 60 ? `toma ${poss(th, me, capT)} y sale ganando en los cambios` : `gana material: ${un(capT)} por ${un(t)}`, w: 68 })
  else if (capT && o.prev !== undefined && isCapture(o.prev) && to(o.prev) === s) out.push({ key: 'recapture', text: 'recupera lo capturado', w: 50 })
  else if (capT && Math.abs(VALUE[capT] - VALUE[t]) < 60) {
    const d = p.material(us) - p.material(th)
    out.push({ key: 'trade', text: d >= 2 && (o.score ?? 0) > 100 ? `cambia piezas, justo lo que conviene cuando ${mine ? 'vas' : 'va'} por delante` : `cambia ${un(t)} por ${un(capT)}`, w: 22 })
  }
  if (isCapture(m) && see < -150 && (o.mate ?? 0) <= 0) out.push({ key: 'sacrifice', text: wasAtt && t >= N ? `se lleva ${un(capT || P)} antes de perder ${poss(us, me, t)}, que ya estaba en apuros` : `sacrifica ${poss(us, me, t)} para abrir la posición`, w: 48 })
  if (big.length === 1 && safe && !out.some(x => x.w > 60) && typeOf(p.b[big[0]]) !== K) out.push({ key: 'attack', text: `ataca ${alp(th, me, typeOf(p.b[big[0]]))}`, sq: [sqName(big[0])], w: 42 })
  else if (chk && !out.some(x => x.w > 60)) out.push({ key: 'check', text: `da jaque`, w: capT ? 21 : 26 })
  // Posicionales
  const open = p.phase > 16, fr = us ? 7 - rankOf(from(m)) : rankOf(from(m)), tr = us ? 7 - rankOf(s) : rankOf(s)
  if (wasAtt && t >= N && t <= Q && safe && !capT) out.push({ key: 'save', text: `pone a salvo ${poss(us, me, t)}, que estaba bajo ataque`, w: 44 })
  if (p0.inCheck()) out.push({ key: 'evade', text: t === K ? 'sale del jaque' : capT ? 'elimina la pieza que daba jaque' : 'tapa el jaque', w: 47 })
  if (isCastle(m)) out.push({ key: 'castle', text: `pone ${mine ? 'tu' : 'su'} rey a salvo y activa la torre`, w: 46 })
  if (open && (t === N || t === B) && fr === 0) out.push({ key: 'develop', text: `desarrolla ${poss(us, me, t)}${ctrl(p, s) ? ' y vigila el centro' : ''}`, w: 32 })
  if (open && t === P && (fileOf(s) === 3 || fileOf(s) === 4) && tr >= 3) out.push({ key: 'center', text: 'gana espacio en el centro', w: 30 })
  if (t === R && !capT) { const f = fileOf(s); let own = false, foe = false; for (let r = 0; r < 8; r++) { const q = p.b[r * 16 + f]; if (typeOf(q) === P) q >> 3 === us ? own = true : foe = true } if (tr === 6) out.push({ key: 'seventh', text: 'lleva la torre a la séptima fila, donde ataca peones y encierra al rey', w: 34 }); else if (!own && f !== fileOf(from(m))) out.push({ key: 'openfile', text: `ocupa una columna ${foe ? 'semiabierta' : 'abierta'} con la torre`, w: 31 }) }
  if (t === P && isPassed(p, s, us) && tr >= 3) out.push({ key: 'advancedPawn', text: tr >= 5 ? 'deja el peón pasado a un paso de coronar' : 'avanza un peón pasado', w: 33 })
  if (t === K && !isCastle(m) && p.phase < 9) out.push({ key: 'king', text: `activa ${mine ? 'tu' : 'su'} rey, que en el final es una pieza más`, w: 28 })
  if (t === N && tr >= 3 && tr <= 5 && p.attackers(s, us).some(x => typeOf(p.b[x]) === P) && ![-1, 1].some(d => { for (let r = tr + 1; r < 8; r++) { const x = (us ? 7 - r : r) * 16 + fileOf(s) + d; if (!(x & 0x88) && p.b[x] === (P | th << 3)) return true } return false })) out.push({ key: 'outpost', text: 'instala el caballo en una casilla de la que ningún peón lo puede echar', w: 36 })
  if (!out.some(x => x.w > 28)) {
    if (t === P && open && fr === 1 && (fileOf(s) === 3 || fileOf(s) === 4)) { const bq = p.b[(us ? 7 : 0) * 16 + (fileOf(s) === 3 ? 2 : 5)]; if (bq === (B | us << 3)) out.push({ key: 'openbishop', text: `abre paso ${alp(us, me, B)}`, w: 24 }) }
    if (t === P && fr === 1 && Math.abs(fileOf(p.kings[us]) - fileOf(s)) <= 1 && [1, 2, 6].includes(fileOf(p.kings[us])) && rankOf(p.kings[us]) === (us ? 7 : 0) && [0, 7].includes(fileOf(s))) out.push({ key: 'luft', text: `da una salida ${mine ? 'a tu' : 'a su'} rey y evita sustos en la última fila`, w: 18 })
    if (t === P && tr === 3 && open && [0, 1, 2, 5, 6, 7].includes(fileOf(s))) out.push({ key: 'wing', text: `gana espacio en el flanco de ${fileOf(s) < 3 ? 'dama' : 'rey'}`, w: 16 })
    if (t >= N && t <= Q && !capT) { const a = reach(p0, from(m)), b = reach(p, s); if (b - a >= 3) out.push({ key: 'active', text: `lleva ${poss(us, me, t)} a una casilla más activa`, w: 20 }) }
  }
  if (!out.some(x => x.w > 40)) { p.makeNull(); const h0 = p0.clone(); if (!h0.inCheck()) { h0.makeNull(); const a = hanging(h0); p.unmakeNull(); const b = hanging(p); p.makeNull(); if (Math.max(a.near, a.far) >= 100 && Math.max(b.near, b.far) < 100 && a.sq !== from(m)) out.push({ key: 'defend', text: `defiende ${poss(us, me, typeOf(p.b[a.sq]) || P)} de ${sqName(a.sq)}`, w: 41 }) } p.unmakeNull() }
  return out.sort((a, b) => b.w - a.w)
}
/** Casillas a las que llega una pieza. */
function reach(p: Position, s: number) { const q = p.clone(); if (q.turn !== (q.b[s] >> 3)) q.makeNull(); return q.pseudo().filter(m => from(m) === s).length }
function threatOn(p: Position, s: number) { p.makeNull(); const r = p.pseudo(true).some(m => to(m) === s && p.see(m) >= 100); p.unmakeNull(); return r }
function ctrl(p: Position, s: number) { return [0x33, 0x34, 0x43, 0x44].some(c => p.attackers(c, p.b[s] >> 3 as Color).includes(s)) }
export function isPassed(p: Position, s: number, c: Color) { const e = P | (c ^ 1) << 3; for (let r = rankOf(s) + (c ? -1 : 1); r >= 0 && r < 8; r += c ? -1 : 1) for (let f = fileOf(s) - 1; f <= fileOf(s) + 1; f++) if (f >= 0 && f < 8 && p.b[r * 16 + f] === e) return false; return true }

export interface Threat { m: Move; text: string; key: string; w: number }
/** ¿Qué haría el rival si le tocara mover ahora? (`p`: mueve el jugador) */
export function threat(p0: Position, me: Color, say: Voice = words1): Threat | null {
  const p = p0.clone(); if (p.inCheck()) return null
  p.makeNull()
  const mt = mateInOne(p)
  if (mt) return { m: mt, text: `Amenaza mate: ${say(mt, p)}.`, key: 'mateIn1', w: 100 }
  let best: Threat | null = null
  for (const m of p.legal()) {
    if (!isCapture(m) && typeOf(p.b[from(m)]) > Q) continue
    const see = isCapture(m) ? p.see(m) : 0
    if (isCapture(m) && see >= 100) { const t = m & (1 << 18) ? P : typeOf(p.b[to(m)]), w = see / 10, a = typeOf(p.b[from(m)]); if (!best || w > best.w) best = { m, text: VALUE[a] < VALUE[t] - 100 ? `${cap(poss(p.turn, me, a))} ataca ${poss(me, me, t)} de ${sqName(to(m))}.` : see >= VALUE[t] - 30 ? `Amenaza ${poss(me, me, t)} de ${sqName(to(m))}: no está defendid${FEM[t] ? 'a' : 'o'}.` : `Amenaza capturar ${poss(me, me, t)} de ${sqName(to(m))} con ventaja.`, key: 'hangingPiece', w } }
    else if (!best || best.w < 45) {
      const k = typeOf(p.b[from(m)]); if (k !== N && k !== P && k !== Q && k !== B && k !== R) continue
      const x = motifs(p, m, me).find(x => (x.key === 'fork' || x.key === 'skewer') && x.w >= 70)
      if (x) best = { m, text: `Prepara ${say(m, p)}, que ${x.text}.`, key: x.key, w: 45 }
    }
  }
  return best && best.w >= 10 ? best : null
}
const words1: Voice = (m, p) => words(p, m)

/** Qué pretende la última jugada del rival. */
export function intent(before: Position, m: Move, me: Color): string {
  const ms = motifs(before, m, me), x = ms[0]
  if (!x) { const t = typeOf(before.b[from(m)]), c = before.turn, back = (rankOf(to(m)) - rankOf(from(m))) * (c ? -1 : 1) < 0, q = sqName(to(m)); return t === P ? `Avanza el peón a ${q}.` : back ? `Retrocede con ${el(t)} a ${q}.` : `Lleva ${el(t)} a ${q}.` }
  return cap(x.text) + '.'
}

/** Plan general que acompaña a la mejor jugada, sin contradecirla. */
export function plan(p: Position, best: L, me: Color): string {
  const ms = motifs(p, best.m, me, { mate: best.mate, pv: best.pv }), c = p.turn, d = p.material(c) - p.material(opp(c)), k = ms[0]?.key, t = typeOf(p.b[from(best.m)])
  if (best.mate && best.mate > 0) return 'Busca jugadas forzadas: el rey rival no tiene defensa.'
  if (['fork', 'pin', 'skewer', 'discoveredAttack', 'hangingPiece', 'trappedPiece'].includes(k ?? '')) return 'Hay material en juego: calcula antes de seguir con tu plan.'
  if (best.score < -250) return ['Vas por detrás: complica la partida y evita cambios.', 'Con menos material, busca jaques y amenazas.', 'Protege lo que te queda y espera un descuido.'][p.full % 3]
  if (p.phase > 18) {
    if (k === 'castle') return 'Rey a salvo y luego torres al centro.'
    const home = [1, 2, 5, 6].filter(f => { const q = p.b[(c ? 7 : 0) * 16 + f]; return q && q >> 3 === c && (typeOf(q) === N || typeOf(q) === B) }).length
    if (home >= 2) return home === 4 ? 'Saca pronto caballos y alfiles.' : 'Termina de sacar caballos y alfiles antes de atacar.'
    if (p.castling & (c ? 12 : 3)) return 'Enroca pronto: con el rey en el centro todo es más difícil.'
  }
  if (d >= 3) return 'Tienes ventaja: cambia piezas, no peones, y simplifica.'
  if (p.phase <= 8) { const pass = SQUARES.some(s => p.b[s] === (P | c << 3) && isPassed(p, s, c)); return pass ? 'Empuja el peón pasado con apoyo del rey.' : 'Activa el rey y crea un peón pasado.' }
  if (t === P && [5, 6, 7].includes(fileOf(from(best.m)))) return 'Gana espacio en el flanco de rey para abrir líneas.'
  if (t === R) return 'Tus torres quieren columnas abiertas.'
  return 'Mejora la pieza peor colocada antes de romper el centro.'
}

export interface Fault { text: string; theme: string; reply?: Move; sq?: string[]; soft?: boolean }
/** Por qué falla `m`: qué permite (línea de castigo) o qué deja pasar. `after` son las líneas tras la jugada, vistas por el rival. */
export function fault(p0: Position, m: Move, best: L, after: L, me: Color, say: Voice = words1): Fault {
  const p = p0.clone(), mover = p.turn, foe = mover === me ? 'el rival' : 'tú', juega = mover === me ? 'juegue' : 'juegues'
  const bm = motifs(p, best.m, me, { mate: best.mate, pv: best.pv })
  p.make(m)
  const r = after.m, rm = r ? motifs(p, r, me, { mate: after.mate, prev: m }) : [], x = rm[0]
  const phaseTheme = endTheme(p)
  if (after.mate && after.mate > 0) return { text: after.mate === 1 ? `Permite mate en una: ${say(r, p)}.` : `Permite mate en ${after.mate}, empezando por ${say(r, p)}.`, theme: x?.key === 'backRankMate' || x?.key === 'smotheredMate' ? x.key : 'mateIn' + Math.min(3, after.mate), reply: r, sq: x?.sq }
  if (best.mate && best.mate > 0) return { text: `Deja escapar un mate en ${best.mate}: ${say(best.m, p0)}.`, theme: 'mateIn' + Math.min(3, best.mate) }
  if (x && x.w >= 60) return { text: `Permite que ${foe} ${juega} ${say(r, p)}, que ${x.text}.`, theme: trainable(x.key) ?? phaseTheme ?? 'defensiveMove', reply: r, sq: x.sq }
  // La respuesta gana algo dentro de la variante
  const won = pvGain(p, after.pv)
  if (won >= 1) {
    // Un motivo que solo defiende («tapa el jaque») no explica la pérdida: entonces se dice qué pieza cae.
    const v = victim(p, after.pv), why = x && x.w > 40 && !QUIET.has(x.key) ? x.text : v && v.t > 1 ? `cae ${poss(mover, me, v.t)} de ${sqName(v.s)}` : ''
    return { text: `Tras ${say(r, p)} ${mover === me ? 'pierdes' : 'pierde'} ${won >= 8 ? 'la dama' : won >= 5 ? 'una torre' : won >= 3 ? 'una pieza' : won >= 2 ? 'dos peones' : 'un peón'}${why ? ': ' + why : ''}.`, theme: trainable(x?.key) ?? phaseTheme ?? 'defensiveMove', reply: r, sq: x && !QUIET.has(x.key) ? x.sq : v ? [sqName(v.s)] : undefined }
  }
  const b = bm[0]
  if (b && b.w >= 60) return { text: `Deja pasar ${say(best.m, p0)}, que ${b.text}.`, theme: trainable(b.key) ?? 'quietMove' }
  if (x && x.w >= 38 && !QUIET.has(x.key)) return { text: `Tras ${say(r, p)}, ${foe === 'tú' ? 'tomas' : 'el rival toma'} la iniciativa: ${x.text}.`, theme: trainable(x.key) ?? phaseTheme ?? 'defensiveMove', reply: r, sq: x.sq }
  const s = strategic(p0, m, after.pv, best.pv, mover === me)
  return { text: `${s ? s + ' ' : ''}Era mejor ${say(best.m, p0)}${b ? `: ${b.text}` : ''}.`, theme: phaseTheme ?? 'quietMove', reply: r, soft: true }
}
const QUIET = new Set(['castle', 'save', 'defend', 'evade', 'recapture'])
/** La pieza más valiosa que se captura en la variante sin haberse movido de su casilla. */
function victim(p0: Position, pv: Move[]): { t: number; s: number } | null {
  const p = p0.clone(), moved = new Set<number>(); let b: { t: number; s: number } | null = null
  for (let i = 0; i < Math.min(pv.length, 7); i++) {
    const m = pv[i], s = to(m), t = typeOf(p.b[s]); if (!p.pseudo().includes(m)) break
    if (i % 2 === 0 && isCapture(m) && p.b[s] && !moved.has(s) && (!b || t > b.t)) b = { t, s }
    if (!p.make(m)) break; moved.add(s)
  }
  return b
}
/** Qué empeora sin perder material: compara las dos variantes unas jugadas después. */
function strategic(p0: Position, m: Move, afterPv: Move[], bestPv: Move[], mine: boolean): string {
  const c = p0.turn, run = (pv: Move[]) => { const p = p0.clone(); for (const x of pv.slice(0, 5)) if (!p.pseudo().includes(x) || !p.make(x)) break; return p }, A = run([m, ...afterPv]), Z = run(bestPv.length ? bestPv : [m])
  const d = (f: (p: Position, c: Color) => number) => (f(Z, c) - f(Z, opp(c))) - (f(A, c) - f(A, opp(c))), tu = mine ? 'tu' : 'su', te = mine ? 'Te retrasas' : 'Se retrasa'
  const opt: [number, string][] = [
    [d((p, k) => p.phase > 14 ? [1, 2, 5, 6].filter(f => { const q = p.b[(k ? 7 : 0) * 16 + f]; return !(q && q >> 3 === k && (typeOf(q) === N || typeOf(q) === B)) }).length : 0) / 1.4, `${te} en el desarrollo: ${mine ? 'el rival saca' : 'tú sacas'} las piezas antes.`],
    [d((p, k) => [0x33, 0x34, 0x43, 0x44].reduce((a, s) => a + Math.min(2, p.attackers(s, k).length) + (p.b[s] === (P | k << 3) ? 1.5 : 0), 0)) / 2.6, `${mine ? 'Cedes' : 'Cede'} el control del centro.`],
    [p0.phase > 9 ? d((p, k) => { const s = p.kings[k]; let n = 0; for (const x of ALL8) { const y = s + x; if (y & 0x88) continue; n -= Math.min(2, p.attackers(y, opp(k)).length); if (p.b[y] === (P | k << 3)) n += 1.2 } return n }) / 2.4 : 0, `Debilita ${tu} rey: ${mine ? 'el rival tiene' : 'tienes'} más piezas cerca de él.`],
    [d((p, k) => { const q = p.clone(); if (q.turn !== k) q.makeNull(); return q.pseudo().length }) / 9, `Deja ${mine ? 'tus' : 'sus'} piezas pasivas, con pocas casillas.`],
  ]
  const b = opt.sort((a, z) => z[0] - a[0])[0]; return b[0] >= .9 ? b[1] : ''
}
const TR = new Set(['mateIn1', 'mateIn2', 'mateIn3', 'fork', 'pin', 'skewer', 'discoveredAttack', 'hangingPiece', 'backRankMate', 'smotheredMate', 'trappedPiece', 'promotion', 'advancedPawn', 'sacrifice', 'exposedKing'])
const trainable = (k?: string) => k && TR.has(k) ? k : undefined
export function endTheme(p: Position): string | undefined {
  if (p.phase > 8) return undefined
  const has = (t: number) => SQUARES.some(s => typeOf(p.b[s]) === t)
  if (has(Q)) return 'queenEndgame'; if (has(R)) return 'rookEndgame'; if (has(N) && !has(B)) return 'knightEndgame'; if (has(B) && !has(N)) return 'bishopEndgame'; if (!has(N) && !has(B)) return 'pawnEndgame'
  return undefined
}
/** Material (en peones) que gana quien empieza la variante, hasta que se calma. */
export function pvGain(p0: Position, pv: Move[]): number {
  const p = p0.clone(), c = p.turn, d0 = p.material(c) - p.material(opp(c)); let best = 0
  for (let i = 0; i < Math.min(pv.length, 7); i++) { if (!p.pseudo().includes(pv[i]) || !p.make(pv[i])) break; if (i % 2 === 1 || !p.pseudo(true).some(m => p.see(m) > 0)) best = p.material(c) - p.material(opp(c)) - d0 }
  return best
}
export { say, words1 }
