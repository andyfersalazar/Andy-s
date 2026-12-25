/** Navegación por fragmento (#jugar, #leccion-horquilla). Las pantallas se cargan antes de mostrarse. */
import { signal } from '@preact/signals';
import type { ComponentType } from 'preact';
import { reduced } from './theme';

export interface Route { name: string; arg: string }
export const TABS = ['hoy', 'jugar', 'entrenar', 'progreso'] as const;
type Loader = () => Promise<{ default: ComponentType<{ arg: string }> }>;
const loaders: Record<string, Loader> = {}, ready: Record<string, ComponentType<{ arg: string }>> = {};
export const route = signal<Route>({ name: 'hoy', arg: '' });
export const screen = signal<ComponentType<{ arg: string }> | null>(null);
let depth = 0, seq = 0;

export const parse = (h: string): Route => { const s = h.replace(/^#\/?/, ''), i = s.indexOf('-'); return i < 0 ? { name: s || 'hoy', arg: '' } : { name: s.slice(0, i), arg: decodeURIComponent(s.slice(i + 1)) }; };
export function define(m: Record<string, Loader>, now: Record<string, ComponentType<{ arg: string }>>): void { Object.assign(loaders, m); Object.assign(ready, now); }

async function show(r: Route): Promise<void> {
  const n = ++seq;
  if (!ready[r.name]) {
    const l = loaders[r.name];
    if (!l) { location.hash = '#hoy'; return; }
    try { ready[r.name] = (await l()).default; } catch { if (n === seq) document.dispatchEvent(new CustomEvent('tempo:sin-pantalla')); return; }
  }
  if (n !== seq) return;
  const same = route.value.name === r.name;
  route.value = r;
  screen.value = ready[r.name];
  if (!same) {
    scrollTo(0, 0);
    requestAnimationFrame(() => {
      const m = document.getElementById('main');
      if (m && !reduced()) m.animate([{ opacity: 0.35, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.2,.7,.2,1)' });
      m?.focus({ preventScroll: true });
    });
  }
}
export function go(to: string, replace = false): void {
  const h = '#' + to;
  if (location.hash === h || (to === 'hoy' && !location.hash)) { void show(parse(h)); return; }
  if (replace) { history.replaceState(null, '', h); void show(parse(h)); } else { depth++; location.hash = h; }
}
export function back(): void {
  if (depth > 0) { depth--; history.back(); return; }
  const parent: Record<string, string> = { partida: 'jugar', amigo: 'jugar', revision: 'progreso', ajustes: 'hoy' };
  go(parent[route.value.name] ?? 'entrenar', true);
}
export function startRouter(): void { addEventListener('hashchange', () => void show(parse(location.hash))); void show(parse(location.hash)); }
/** Descarga el resto de pantallas en ratos libres. */
export function preload(names: string[]): void {
  const next = () => { const n = names.shift(); if (!n) return; if (ready[n]) { next(); return; } loaders[n]?.().then(m => { ready[n] = m.default; idle(next); }, () => {}); };
  idle(next);
}
export const idle = (f: () => void): void => { if ('requestIdleCallback' in window) requestIdleCallback(() => f(), { timeout: 4000 }); else setTimeout(f, 400); };
