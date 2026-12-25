// Estado de ejemplo para capturas: una persona que lleva unas semanas usando Tempo. Se ejecuta dentro del navegador.
export function seed({ theme = 'claro', fresh = false, extra = {} }: { theme?: string; fresh?: boolean; extra?: Record<string, unknown> }) {
  if (localStorage.getItem('sembrado')) return
  localStorage.setItem('sembrado', '1')
  const day = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }, D = 864e5, now = Date.now()
  const days: Record<string, number> = {}; for (const i of [1, 2, 3, 4, 6, 7, 8, 9, 12, 13, 15, 16, 17, 20]) days[day(i)] = 5; days[day(5)] = -1
  const log = [800, 842, 879, 851, 893, 930, 968, 941, 975, 1004, 1022, 1001, 1019, 1036, 1052].map((e, i) => [now - (22 - i * 1.5) * D, e])
  const s = fresh ? { settings: { theme } } : { intro: true, elo: 1052, peak: 1052, eloLog: log, games: 23, pz: 1140, pzN: 148, rush: 17, level: 1, beaten: { nilo: 2, lola: 3, bruno: 1 }, settings: { theme }, themes: { fork: [6.1, 8], pin: [3, 7.5], hangingPiece: [9, 10], mateIn1: [9, 9.5] }, weak: { hangingPiece: 1.4, fork: .6 }, days, streak: 9, best: 9, lastDay: day(1), shield: 1, done: { 'l.enroque': now, 'l.pasillo': now, 'l.horquilla': now, 't.fork': 5, corrige: now }, ach: { primera: now - 20 * D, reto: now - 19 * D, racha3: now - 15 * D, vence1: now - 12 * D, racha7: now - 2 * D, ej50: now - 9 * D, corrige: now - 3 * D }, daily: { [day(1)]: 'ok' } }
  localStorage.setItem('tempo1', JSON.stringify({ v: 1, made: now - 22 * D, srs: [], seen: [], live: null, saved: [], friends: [], week: '', tips: {}, themes: {}, weak: {}, done: {}, days: {}, daily: {}, ach: {}, beaten: {}, eloLog: [], elo: 800, peak: 800, games: 0, pz: 900, pzN: 0, rush: 0, shield: 1, streak: 0, best: 0, lastDay: '', intro: false, ...s, ...extra }))
}
