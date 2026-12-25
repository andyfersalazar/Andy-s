/** Celebraciones breves: una para el mate, otra al vencer a un rival y otra al subir de nivel. */
import { fileOf, rankOf, type Square } from '../core/chess';
import { reduced } from './theme';

function layer(host: HTMLElement): HTMLElement { const e = document.createElement('div'); e.className = 'fx'; e.setAttribute('aria-hidden', 'true'); host.append(e); setTimeout(() => e.remove(), 1600); return e; }

/** Mate: ondas desde la casilla del rey vencido. */
export function mateFx(host: HTMLElement, king: Square, flip: boolean, won: boolean): void {
  if (reduced()) return;
  const l = layer(host), x = (flip ? 7 - fileOf(king) : fileOf(king)) * 12.5 + 6.25, y = (flip ? rankOf(king) : 7 - rankOf(king)) * 12.5 + 6.25;
  for (let i = 0; i < 3; i++) {
    const r = document.createElement('div');
    r.style.cssText = `position:absolute;left:${x}%;top:${y}%;width:25%;height:25%;margin:-12.5%;border-radius:50%;border:3px solid var(${won ? '--ar-ok' : '--ar-bad'});opacity:0`;
    l.append(r);
    r.animate([{ transform: 'scale(.2)', opacity: 0.9 }, { transform: `scale(${2 + i * 0.7})`, opacity: 0 }], { duration: 760, delay: i * 130, easing: 'cubic-bezier(.1,.6,.3,1)' });
  }
}
/** Rival vencido: escaques que saltan. */
export function winFx(host: HTMLElement): void {
  if (reduced()) return;
  const l = layer(host);
  for (let i = 0; i < 22; i++) {
    const c = document.createElement('div'), a = (i / 22) * Math.PI * 2, d = 90 + (i * 53) % 90, s = 8 + (i * 7) % 9;
    c.style.cssText = `position:absolute;left:50%;top:50%;width:${s}px;height:${s}px;border-radius:2px;background:var(${i % 3 ? (i % 2 ? '--accent' : '--sq-d') : '--ink'})`;
    l.append(c);
    c.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 34}px) rotate(${120 + i * 31}deg)`, opacity: 1, offset: 0.6, easing: 'ease-in' }, { transform: `translate(${Math.cos(a) * d * 1.12}px,${Math.sin(a) * d + 46}px) rotate(${220 + i * 40}deg)`, opacity: 0 }], { duration: 1050, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'forwards' });
  }
}
/** Subida de nivel: una fila de casillas que se enciende de izquierda a derecha. */
export function levelFx(host: HTMLElement): void {
  if (reduced()) return;
  const l = layer(host);
  for (let i = 0; i < 8; i++) {
    const c = document.createElement('div');
    c.style.cssText = `position:absolute;left:${i * 12.5}%;bottom:0;width:12.5%;height:100%;background:var(--accent);transform-origin:bottom;opacity:0`;
    l.append(c);
    c.animate([{ transform: 'scaleY(0)', opacity: 0.34 }, { transform: `scaleY(${0.2 + i * 0.11})`, opacity: 0.34, offset: 0.55 }, { transform: `scaleY(${0.2 + i * 0.11})`, opacity: 0 }], { duration: 900, delay: i * 55, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
}
/** Cuenta de un número a otro. */
export function countUp(el: HTMLElement, a: number, b: number): void {
  if (reduced() || a === b) { el.textContent = String(b); return; }
  const t0 = performance.now(), d = 700;
  const f = (t: number) => { const k = Math.min(1, (t - t0) / d), e = 1 - (1 - k) ** 3; el.textContent = String(Math.round(a + (b - a) * e)); if (k < 1 && el.isConnected) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
