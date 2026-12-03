// Juice: particles, confetti, floating text, toasts, modal sheets.

import { h, UI } from './dom.js';

let canvas, ctx2d, parts = [], raf = 0;
function ensureCanvas() {
  if (canvas) return;
  canvas = h('canvas', { class: 'fx-canvas' });
  document.body.appendChild(canvas);
  ctx2d = canvas.getContext('2d');
  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize(); addEventListener('resize', resize);
}
function loop() {
  ctx2d.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter((p) => p.life > 0);
  for (const p of parts) {
    p.life -= 1; p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag;
    p.x += p.vx; p.y += p.vy; p.rot += p.vr;
    const a = Math.min(1, p.life / 25);
    ctx2d.save(); ctx2d.globalAlpha = a; ctx2d.translate(p.x, p.y); ctx2d.rotate(p.rot);
    ctx2d.fillStyle = p.color;
    if (p.shape === 'rect') ctx2d.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
    else if (p.shape === 'star') { star(ctx2d, p.s); ctx2d.fill(); }
    else { ctx2d.beginPath(); ctx2d.arc(0, 0, p.s / 2, 0, Math.PI * 2); ctx2d.fill(); }
    ctx2d.restore();
  }
  if (parts.length) raf = requestAnimationFrame(loop); else { raf = 0; ctx2d.clearRect(0, 0, innerWidth, innerHeight); }
}
function star(c, s) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? s * 0.22 : s * 0.55, a = (i * Math.PI) / 5 - Math.PI / 2;
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath();
}
function kick() { if (!raf) raf = requestAnimationFrame(loop); }

const PALETTE = ['#ffc83d', '#ff6b9a', '#5b8cff', '#22c3a6', '#a77bff', '#ff7a45', '#ffffff'];

export function burst(x, y, { count = 14, colors = PALETTE, speed = 4, size = 7, shape = 'circle', gravity = 0.12, life = 45 } = {}) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  ensureCanvas();
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random());
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.4, g: gravity, drag: 0.97, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, s: size * (0.6 + Math.random() * 0.8), color: colors[(Math.random() * colors.length) | 0], life: life + Math.random() * 20, shape });
  }
  kick();
}

export function confetti(duration = 1600) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  ensureCanvas();
  const end = Date.now() + duration;
  const spawn = () => {
    for (let i = 0; i < 7; i++) {
      const left = Math.random() < 0.5;
      parts.push({ x: left ? -10 : innerWidth + 10, y: innerHeight * (0.3 + Math.random() * 0.4), vx: (left ? 1 : -1) * (5 + Math.random() * 7), vy: -(6 + Math.random() * 8), g: 0.22, drag: 0.985, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.5, s: 10 + Math.random() * 6, color: PALETTE[(Math.random() * PALETTE.length) | 0], life: 110 + Math.random() * 40, shape: Math.random() < 0.2 ? 'star' : 'rect' });
    }
    kick();
    if (Date.now() < end) setTimeout(spawn, 60);
  };
  spawn();
}

export function floatText(x, y, text, cls = '') {
  const el = h('div', { class: 'float-text ' + cls, style: { left: x + 'px', top: y + 'px' } }, text);
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

let toastHost;
export function toast(title, sub = '', icon = 'star', tone = '') {
  if (!toastHost) { toastHost = h('div', { class: 'toast-host' }); document.body.appendChild(toastHost); }
  const el = h('div', { class: 'toast ' + tone },
    h('div', { class: 'toast-ico', html: UI[icon] || UI.star }),
    h('div', { class: 'toast-body' }, h('b', {}, title), sub ? h('span', {}, sub) : null));
  toastHost.appendChild(el);
  requestAnimationFrame(() => el.classList.add('in'));
  setTimeout(() => { el.classList.remove('in'); el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 3200);
}

// Modal sheet. Returns {el, close}. content: Node.
export function sheet(content, { dismissable = true, cls = '', onClose } = {}) {
  const panel = h('div', { class: 'sheet-panel ' + cls }, content);
  const wrap = h('div', { class: 'sheet' }, h('div', { class: 'sheet-backdrop' }), panel);
  let closed = false;
  const close = () => {
    if (closed) return; closed = true;
    wrap.classList.remove('in'); wrap.classList.add('out');
    setTimeout(() => wrap.remove(), 320);
    onClose && onClose();
  };
  if (dismissable) wrap.firstChild.addEventListener('click', close);
  (document.querySelector('.app') || document.body).appendChild(wrap);
  requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add('in')));
  return { el: wrap, panel, close };
}

export function countUp(el, to, dur = 900, fmt = (v) => Math.round(v).toLocaleString('es')) {
  const start = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - start) / dur), e = 1 - Math.pow(1 - k, 3);
    el.textContent = fmt(to * e);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
