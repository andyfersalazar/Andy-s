// localStorage seguro: nunca lanza (modo privado, cuotas, sandbox).
export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem('holo:' + key)
    return raw == null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}
export function save(key: string, value: unknown) {
  try {
    localStorage.setItem('holo:' + key, JSON.stringify(value))
  } catch {
    /* sin espacio o bloqueado: la app sigue funcionando en memoria */
  }
}
