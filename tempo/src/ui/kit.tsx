/** Piezas de interfaz compartidas. */
import type { ComponentChildren, JSX } from 'preact';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { signal } from '@preact/signals';
import { FILL, LINE } from './icons-data';
import { Board, type BoardProps } from './board';
import { pieceSvg } from './pieces';
import type { Rival } from '../rivals/rivals';
import { back } from './router';

export type IconName = keyof typeof LINE;
export function Icon({ n, s = 24, fill }: { n: IconName; s?: number; fill?: boolean }): JSX.Element {
  const f = fill && FILL[n];
  return <svg class="ico" width={s} height={s} viewBox="0 0 24 24" aria-hidden="true" fill={f ? 'currentColor' : 'none'} stroke={f ? 'none' : 'currentColor'} stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" dangerouslySetInnerHTML={{ __html: f || LINE[n] }} />;
}

export function BoardBox(p: BoardProps & { cls?: string; board?: (b: Board) => void }): JSX.Element {
  const ref = useRef<HTMLDivElement>(null), b = useRef<Board | null>(null);
  useLayoutEffect(() => {
    if (!b.current) { b.current = new Board(); ref.current!.append(b.current.el); p.board?.(b.current); }
    b.current.set(p);
  });
  return <div ref={ref} class={'boardbox ' + (p.cls ?? '')} />;
}

export function Top({ title, right, onBack }: { title?: ComponentChildren; right?: ComponentChildren; onBack?: () => void }): JSX.Element {
  return (
    <header class="top">
      <button class="ib" aria-label="Volver" onClick={onBack ?? back}><Icon n="arrow-left" /></button>
      <h1 class="top-t">{title}</h1>
      <div class="top-r">{right}</div>
    </header>
  );
}

export function Avatar({ r, s = 44 }: { r: Pick<Rival, 'piece' | 'hue'>; s?: number }): JSX.Element {
  return <span class="ava" style={{ width: s + 'px', height: s + 'px', '--h': r.hue }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: pieceSvg('bloque', r.piece, false).replace(/<g fill="none"[\s\S]*?<\/g>/, '') }} />;
}

export function Item({ icon, title, sub, right, onClick, lead, cls }: { icon?: IconName; lead?: ComponentChildren; title: ComponentChildren; sub?: ComponentChildren; right?: ComponentChildren; onClick?: () => void; cls?: string }): JSX.Element {
  return (
    <button class={'item ' + (cls ?? '')} onClick={onClick}>
      {lead ?? (icon && <span class="item-i"><Icon n={icon} /></span>)}
      <span class="item-b"><span class="item-t">{title}</span>{sub && <span class="item-s">{sub}</span>}</span>
      {right ?? <Icon n="chevron-right" s={20} />}
    </button>
  );
}

export function Seg<T extends string>({ value, opts, on, label }: { value: T; opts: [T, string][]; on: (v: T) => void; label: string }): JSX.Element {
  return (
    <div class="seg" role="radiogroup" aria-label={label}>
      {opts.map(([v, t]) => <button key={v} role="radio" aria-checked={v === value} class={v === value ? 'on' : ''} onClick={() => on(v)}>{t}</button>)}
    </div>
  );
}

export function Toggle({ on, set, label, sub }: { on: boolean; set: (v: boolean) => void; label: string; sub?: string }): JSX.Element {
  return (
    <button class="item toggle" role="switch" aria-checked={on} onClick={() => set(!on)}>
      <span class="item-b"><span class="item-t">{label}</span>{sub && <span class="item-s">{sub}</span>}</span>
      <span class="sw" aria-hidden="true"><i /></span>
    </button>
  );
}

// ---------- Hojas y avisos ----------
interface SheetSpec { title: string; body: () => ComponentChildren; close?: () => void }
export const sheet = signal<SheetSpec | null>(null);
export const closeSheet = (): void => { const s = sheet.value; sheet.value = null; s?.close?.(); };
export function openSheet(title: string, body: () => ComponentChildren, close?: () => void): void { sheet.value = { title, body, close }; }

export function SheetHost(): JSX.Element | null {
  const s = sheet.value, ref = useRef<HTMLDivElement>(null), prev = useRef<Element | null>(null);
  useEffect(() => {
    if (!s) return;
    prev.current = document.activeElement;
    ref.current?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSheet();
      if (e.key === 'Tab' && ref.current) {
        const f = [...ref.current.querySelectorAll<HTMLElement>('button,input,textarea,a[href],[tabindex="0"]')].filter(x => !x.hasAttribute('disabled'));
        if (!f.length) return;
        if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === ref.current)) { e.preventDefault(); f.at(-1)!.focus(); }
        else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
      }
    };
    addEventListener('keydown', k);
    return () => { removeEventListener('keydown', k); (prev.current as HTMLElement | null)?.focus?.(); };
  }, [s]);
  if (!s) return null;
  return (
    <div class="veil" onClick={e => { if (e.target === e.currentTarget) closeSheet(); }}>
      <div class="sheet" role="dialog" aria-modal="true" aria-label={s.title} tabIndex={-1} ref={ref}>
        <div class="sheet-h"><h2>{s.title}</h2><button class="ib" aria-label="Cerrar" onClick={closeSheet}><Icon n="x" /></button></div>
        {s.body()}
      </div>
    </div>
  );
}

export const toast = signal<{ t: string; icon?: IconName } | null>(null);
let tt = 0;
export function notify(t: string, icon?: IconName): void { clearTimeout(tt); toast.value = { t, icon }; tt = window.setTimeout(() => { toast.value = null; }, 3200); }
export const ToastHost = (): JSX.Element => <div class="toasts" role="status" aria-live="polite">{toast.value && <div class="toast" key={toast.value.t}>{toast.value.icon && <Icon n={toast.value.icon} s={20} />}{toast.value.t}</div>}</div>;

export async function copyText(t: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(t); return true; } catch {
    const a = document.createElement('textarea');
    a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.append(a); a.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { /* sin permiso */ }
    a.remove();
    return ok;
  }
}
/** Escapa a texto seguro y resalta casillas. */
export const cls = (...a: (string | false | null | undefined)[]): string => a.filter(Boolean).join(' ');

/** Centra el elemento elegido dentro de su fila desplazable, esté donde esté la fila en la página. */
export function centerIn(row: HTMLElement | null, smooth = false): void {
  const e = row?.querySelector<HTMLElement>('.on');
  if (!row || !e) return;
  const a = row.getBoundingClientRect(), b = e.getBoundingClientRect();
  row.scrollTo({ left: row.scrollLeft + b.left - a.left - (a.width - b.width) / 2, behavior: smooth ? 'smooth' : 'auto' });
}
