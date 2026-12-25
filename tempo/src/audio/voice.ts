/** Voz opcional del entrenador (la del propio dispositivo). */
export function speak(t: string): void {
  try {
    const s = window.speechSynthesis;
    if (!s) return;
    s.cancel();
    const u = new SpeechSynthesisUtterance(t.replace(/([a-h])([1-8])/g, '$1 $2'));
    const v = s.getVoices().filter(x => x.lang.toLowerCase().startsWith('es'));
    u.lang = v[0]?.lang ?? 'es-ES';
    if (v.length) u.voice = v.find(x => x.localService) ?? v[0];
    u.rate = 1.02;
    s.speak(u);
  } catch { /* sin voz */ }
}
export const hush = (): void => { try { window.speechSynthesis?.cancel(); } catch { /* nada */ } };
export const hasVoice = (): boolean => typeof window !== 'undefined' && 'speechSynthesis' in window;
