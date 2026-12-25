// Lo mínimo del navegador para probar el estado en Node.
const m = new Map<string, string>(), g = globalThis as any
g.localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, String(v)) }, removeItem: (k: string) => { m.delete(k) } }
g.addEventListener = () => {}; g.window = g; g.document = { hidden: false }
