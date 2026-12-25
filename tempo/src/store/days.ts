/** Fechas locales como «2026-12-25», sin sorpresas de zona horaria. */
export const dayKey = (d = new Date()): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parseDay = (k: string): Date => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (k: string, n: number): string => { const d = parseDay(k); d.setDate(d.getDate() + n); return dayKey(d); };
export const dayDiff = (a: string, b: string): number => Math.round((parseDay(b).getTime() - parseDay(a).getTime()) / 864e5);
export const dayNumber = (k: string): number => Math.floor(Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)) / 864e5);
export const weekStart = (k: string): string => { const d = parseDay(k); return addDays(k, -((d.getDay() + 6) % 7)); };
