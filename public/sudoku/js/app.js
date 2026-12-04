// App shell: screen stack with history integration, tab bar, theming, boot.

import { h, UI } from './ui/dom.js';
import { store } from './game/store.js';
import { sfx, haptic } from './ui/audio.js';
import { academyScreen } from './ui/academy.js';
import { mapScreen, dailyScreen, freeScreen, trophiesScreen, profileScreen, welcome } from './ui/screens.js';
import { dateKey } from './game/levels.js';
import { checkAchievements } from './game/achievements.js';
import { toast } from './ui/fx.js';

// history can throw inside sandboxed frames; navigation must keep working anyway
const hist = (fn) => { try { fn(); return true; } catch (e) { return false; } };

const TABS = [
  { id: 'map', label: 'Mapa', icon: 'map', screen: mapScreen },
  { id: 'daily', label: 'Diario', icon: 'calendar', screen: dailyScreen },
  { id: 'academy', label: 'Academia', icon: 'cap', screen: academyScreen },
  { id: 'free', label: 'Libre', icon: 'dice', screen: freeScreen },
  { id: 'trophies', label: 'Logros', icon: 'trophy', screen: trophiesScreen },
  { id: 'profile', label: 'Perfil', icon: 'user', screen: profileScreen },
];

const root = document.getElementById('app');
const stage = h('div', { class: 'stage' });
const tabbar = h('nav', { class: 'tabbar' });
root.append(stage, tabbar);

const app = {
  stack: [], // {factory, screen, scroll}
  currentTab: 'map',

  mount(entry, dir) {
    const scr = entry.screen = entry.factory();
    scr.el.classList.add('enter-' + dir);
    stage.appendChild(scr.el);
    requestAnimationFrame(() => requestAnimationFrame(() => scr.el.classList.remove('enter-' + dir)));
    if (entry.scroll && scr.scrollEl) scr.scrollEl.scrollTop = entry.scroll;
    tabbar.classList.toggle('hidden', !!scr.noTabs);
    root.classList.toggle('no-tabs', !!scr.noTabs);
  },
  unmount(entry, dir) {
    const scr = entry.screen;
    if (!scr) return;
    if (scr.scrollEl) entry.scroll = scr.scrollEl.scrollTop;
    scr.destroy && scr.destroy();
    scr.el.classList.add('leave-' + dir);
    setTimeout(() => scr.el.remove(), 320);
    entry.screen = null;
  },
  tab(id) {
    const t = TABS.find((x) => x.id === id) || TABS[0];
    while (this.stack.length) this.unmount(this.stack.pop(), 'fade');
    hist(() => { if (history.state && history.state.depth > 0) history.replaceState({ depth: 0 }, ''); });
    this.currentTab = t.id;
    this.stack.push({ factory: () => t.screen(this) });
    this.mount(this.stack[0], 'fade');
    renderTabs();
  },
  push(factory) {
    const top = this.stack[this.stack.length - 1];
    if (top) this.unmount(top, 'left');
    const entry = { factory };
    this.stack.push(entry);
    this.usesHistory = hist(() => history.pushState({ depth: this.stack.length - 1 }, ''));
    this.mount(entry, 'right');
  },
  replace(factory) {
    const top = this.stack.pop();
    if (top) this.unmount(top, 'fade');
    const entry = { factory };
    this.stack.push(entry);
    this.mount(entry, 'fade');
  },
  back() {
    if (this.stack.length > 1) { if (!this.usesHistory || !hist(() => history.back())) this.popScreen(); }
    else this.tab('map');
  },
  popScreen() {
    if (this.stack.length <= 1) return;
    this.unmount(this.stack.pop(), 'right');
    this.mount(this.stack[this.stack.length - 1], 'left');
    renderTabs();
  },
  applyTheme() {
    document.documentElement.dataset.theme = store.s.settings.theme || 'noche';
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#0f1530';
  },
};

addEventListener('popstate', () => {
  // dismiss an open sheet first
  const open = document.querySelector('.sheet.in .sheet-backdrop');
  if (open) { open.click(); hist(() => history.pushState({ depth: app.stack.length - 1 }, '')); return; }
  app.popScreen();
});

function renderTabs() {
  tabbar.textContent = '';
  const today = dateKey();
  for (const t of TABS) {
    const b = h('button', { class: 'tab' + (app.currentTab === t.id ? ' on' : ''), 'aria-label': t.label },
      h('span', { class: 'tab-ico', html: UI[t.icon] }), h('span', { class: 'tab-lbl' }, t.label));
    if (t.id === 'daily' && !store.s.daily[today]) b.appendChild(h('i', { class: 'tab-dot' }));
    b.addEventListener('click', () => {
      if (app.currentTab === t.id && app.stack.length === 1) return;
      sfx.unlock(); sfx.tap(); haptic(5);
      app.tab(t.id);
    });
    tabbar.appendChild(b);
  }
}

// ---- boot ----
app.applyTheme();
hist(() => history.replaceState({ depth: 0 }, ''));
app.tab('map');
document.getElementById('splash')?.classList.add('out');
setTimeout(() => document.getElementById('splash')?.remove(), 700);
if (!store.s.tutorialDone && !store.s.stats.solved) setTimeout(() => welcome(app), 650);
else {
  // catch up on achievements earned while offline / by older versions
  const fresh = [];
  store.update((s) => fresh.push(...checkAchievements(s, null)));
  fresh.forEach((a, k) => setTimeout(() => toast('Logro: ' + a.name, `+${a.reward} monedas`, a.icon, 'gold'), 900 + k * 700));
}
document.addEventListener('pointerdown', () => sfx.unlock(), { once: true });
// prevent double-tap zoom / pinch on iOS
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

window.__app = app;
