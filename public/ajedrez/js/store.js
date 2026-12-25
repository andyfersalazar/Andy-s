// Estado del jugador: se guarda en el dispositivo y, si la página vive en claude.ai, también en su base privada.
const KEY = 'tempo.v1'
const base = () => ({ v: 1, ts: 0, on: false, rating: 800, rated: 0, rh: [], games: [], xp: 0, days: {}, best: 0, puz: { r: 800, n: 0, ok: 0, combo: 0, rush: 0, seen: [], h: [] }, srs: {}, les: {}, op: {}, eg: {}, mas: {}, beat: {}, ach: {}, daily: '', set: { theme: 'light', board: 'pizarra', veta: false, pieces: 'moderna', accent: 'bermellon', sound: true, haptic: true, fx: true, coords: true, speed: 1, evalbar: true }, live: null })
const merge = (a, b) => { for (const k in b) a[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' ? merge(a[k], b[k]) : b[k]; return a }
export let S = base()
try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j?.v === 1) S = merge(S, j) } catch {}
let t = 0, remote = null, rt = 0
const flush = () => { t = 0; try { localStorage.setItem(KEY, JSON.stringify(S)) } catch {} }
export function save(now) { S.ts = Date.now(); if (now) { clearTimeout(t); flush() } else if (!t) t = setTimeout(flush, 250); if (remote && !rt) rt = setTimeout(push, 5000) }
addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => document.hidden && flush())
async function push() { rt = 0; try { await remote.set({ json: JSON.stringify({ ...S, live: null }), xp: S.xp, ts: S.ts }) } catch {} }
export async function sync(onLoad) {
  try {
    if (!window.claude?.use) return; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return
    const id = await user.id(); if (!id) return; const ref = db.doc('data/users/' + id + '/estado'), s = await ref.get(); if (!s.exists && s.metadata?.fromCache) return
    remote = ref; const d = s.exists && s.data()
    if (d && d.ts > S.ts && d.xp >= S.xp) { const live = S.live; S = merge(base(), JSON.parse(d.json)); S.live = live; flush(); onLoad() } else if (S.xp) push()
  } catch {}
}
export const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return day(d) }
export const today = () => (S.days[day()] ||= { xp: 0, g: 0, t: 0, l: 0 })
export function streak() { let n = 0, i = S.days[day()]?.xp ? 0 : 1; while (S.days[daysAgo(i)]?.xp) { n++; i++ } return n }

const RANKS = [['P', 'Peón'], ['N', 'Caballo'], ['B', 'Alfil'], ['R', 'Torre'], ['Q', 'Dama'], ['K', 'Rey']]
const need = n => 40 * n * (n + 1) // XP acumulada para alcanzar el nivel n
export function level(xp = S.xp) { let n = 0; while (need(n + 1) <= xp) n++; const r = Math.min(5, Math.floor(n / 4)); return { n: n + 1, piece: RANKS[r][0], name: RANKS[r][1] + ' ' + (n >= 24 ? '★' : ['I', 'II', 'III', 'IV'][n % 4]), at: xp - need(n), of: need(n + 1) - need(n) } }

export const ACH = [
  ['primera', 'Primera victoria', 'Gana una partida puntuada', s => Object.keys(s.beat).length > 0], ['limpia', 'Mano firme', 'Partida con 90 % de precisión', s => s.games.some(g => g.acc >= 90 && g.ply > 30)], ['gigante', 'Matagigantes', 'Gana a un rival 200 puntos mejor', s => s.games.some(g => g.mode === 'rated' && g.res === 1 && g.elo - g.mine >= 200)],
  ['combo10', 'En racha', '10 ejercicios seguidos', s => s.puz.combo >= 10], ['rush20', 'Relámpago', '20 aciertos en contrarreloj', s => s.puz.rush >= 20], ['cien', 'Centenario', 'Resuelve 100 ejercicios', s => s.puz.ok >= 100],
  ['semana', 'Constancia', '7 días seguidos', s => s.best >= 7], ['mes', 'Hábito', '30 días seguidos', s => s.best >= 30], ['alumno', 'Buen alumno', '10 lecciones completas', s => Object.keys(s.les).length >= 10], ['aula', 'Matrícula', '20 lecciones con tres estrellas', s => Object.values(s.les).filter(x => x === 3).length >= 20],
  ['teoria', 'Teórico', 'Domina 5 aperturas', s => Object.values(s.op).filter(x => x >= 2).length >= 5], ['finales', 'Técnica', 'Gana 6 finales al motor', s => Object.keys(s.eg).length >= 6], ['maestro', 'Ojo de maestro', '80 % en una partida inmortal', s => Object.values(s.mas).some(x => x >= 80)], ['cima', 'La cima', 'Vence a los 10 rivales', s => Object.keys(s.beat).filter(k => k !== 'medida').length >= 10],
]
const listeners = []; export const onReward = f => listeners.push(f)
export function reward(xp, kind) {
  const a = level(), t = today(), first = !t.xp; S.xp += xp; t.xp += xp; if (kind) t[kind] = (t[kind] || 0) + 1; S.best = Math.max(S.best, streak())
  const b = level(), won = ACH.filter(x => !S.ach[x[0]] && x[3](S)); won.forEach(x => S.ach[x[0]] = day()); save()
  listeners.forEach(f => f({ xp, up: b.n > a.n ? b : null, won, first }))
}
export const GOALS = [['g', 1, 'Juega una partida'], ['t', 5, 'Resuelve 5 ejercicios'], ['l', 1, 'Completa una lección']]
export const expected = (a, b) => 1 / (1 + 10 ** ((b - a) / 400))
export function setLevel(r) { S.rating = r; S.puz.r = r; S.rh = [r]; S.on = true; save(true) }
// Repaso espaciado: 1, 3, 7, 16 y 35 días
const GAP = [1, 3, 7, 16, 35]
export function srsAdd(p) { if (!S.srs[p.f]) { S.srs[p.f] = { s: p.s, r: p.r, t: p.t, b: 0, d: day() }; const k = Object.keys(S.srs); if (k.length > 150) delete S.srs[k[0]]; save() } }
export function srsHit(f, ok) { const c = S.srs[f]; if (!c) return; if (ok) { if (c.b >= GAP.length) delete S.srs[f]; else c.d = daysAgo(-GAP[c.b++]) } else { c.b = 0; c.d = day() } save() }
export const due = () => Object.entries(S.srs).filter(([, c]) => c.d <= day()).map(([f, c]) => ({ f, s: c.s, r: c.r, t: c.t || [], srs: true }))
export function reset() { S = base(); flush(); if (remote) push() }
export function restore(txt) { const j = JSON.parse(decodeURIComponent(escape(atob(txt.trim())))); if (j?.v !== 1 || typeof j.xp !== 'number') throw Error('formato'); S = merge(base(), j); save(true) }
export const backup = () => btoa(unescape(encodeURIComponent(JSON.stringify({ ...S, live: null }))))
