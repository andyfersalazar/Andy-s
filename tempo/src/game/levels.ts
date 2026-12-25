export const LEVELS: [number, string][] = [[0, 'Aprendiz'], [500, 'Principiante'], [800, 'Aficionado'], [1100, 'Intermedio'], [1400, 'Jugador de club'], [1700, 'Avanzado'], [2000, 'Experto'], [2300, 'Maestro']];
export const levelOf = (elo: number): { name: string; from: number; next: number | null; i: number } => {
  let i = 0;
  while (i < LEVELS.length - 1 && elo >= LEVELS[i + 1][0]) i++;
  return { name: LEVELS[i][1], from: LEVELS[i][0], next: LEVELS[i + 1]?.[0] ?? null, i };
};
