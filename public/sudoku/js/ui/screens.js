// Meta screens: sudoku-board world map, world view, daily, free play,
// trophies and profile/shop/settings.

import { h, UI, fmtTime, fmtNum } from './dom.js';
import { sheet, toast, burst, confetti } from './fx.js';
import { sfx, haptic } from './audio.js';
import { showRules } from './rules.js';
import { gameScreen } from './game.js';
import { VARIANTS, BOARDS, WORLD_ORDER, DIFFICULTIES, DAILY_POOL, icon } from '../core/variants.js';
import { store, worldStars, worldCompleted, totalStars, worldUnlocked, levelUnlocked, levelRecord, nextLevelIdx, playerLevel, playerTitle, THEMES } from '../game/store.js';
import { levelConfig, starsRequired, metaDigit, parTime, dailyConfig, dateKey, freeConfig } from '../game/levels.js';
import { ACHIEVEMENTS } from '../game/achievements.js';
import { courseScreen } from './academy.js';
import { courseForVariant } from '../academy/lessons.js';

// ---------------- shared bits ----------------
export function hud(app) {
  const s = store.s;
  const pl = playerLevel();
  return h('div', { class: 'hud' },
    h('button', { class: 'hud-avatar', onclick: () => app.tab('profile') },
      h('div', { class: 'ring', style: { '--p': pl.into / pl.need } }, h('span', {}, pl.lvl)),
      h('div', { class: 'hud-who' }, h('b', {}, playerTitle(pl.lvl)), h('div', { class: 'mini-xp' }, h('i', { style: { width: (pl.into / pl.need) * 100 + '%' } })))),
    h('div', { class: 'hud-res' },
      h('div', { class: 'res' }, h('span', { class: 'ico', html: UI.star }), totalStars()),
      h('div', { class: 'res' }, h('span', { class: 'ico', html: UI.bulb }), s.hints),
      h('div', { class: 'res coin' }, h('span', { class: 'ico', html: UI.coin }), fmtNum(s.coins))));
}

function startGame(app, cfg) {
  const cur = store.s.current;
  const same = cur && cur.cfg && cur.cfg.seed === cfg.seed;
  sfx.whoosh();
  app.push(() => gameScreen(app, same ? cur.cfg : cfg, same ? cur : null));
}

function continueCard(app) {
  const cur = store.s.current;
  if (!cur || !cur.cfg) return null;
  const v = VARIANTS[cur.cfg.variant];
  const label = cur.cfg.kind === 'level' ? `${v.name} · Nivel ${cur.cfg.idx + 1}` : cur.cfg.kind === 'daily' ? `Reto diario · ${v.name}` : `${v.name} · Libre`;
  return h('button', { class: 'continue', style: { '--wc': v.color }, onclick: () => { sfx.whoosh(); app.push(() => gameScreen(app, cur.cfg, cur)); } },
    h('div', { class: 'continue-ico', html: icon(cur.cfg.variant, 26) }),
    h('div', { class: 'continue-txt' }, h('small', {}, 'Continuar partida'), h('b', {}, label),
      h('div', { class: 'progress' }, h('i', { style: { width: Math.round((cur.progress || 0) * 100) + '%' } }))),
    h('span', { class: 'continue-time' }, fmtTime(cur.time)),
    h('span', { class: 'play-dot', html: UI.play }));
}

function starRow(n, total = 3, cls = '') {
  return h('div', { class: 'stars ' + cls }, [...Array(total)].map((_, k) => h('span', { class: k < n ? 'on' : '', html: UI.star })));
}

// ---------------- MAP ----------------
export function mapScreen(app) {
  let focus = app.mapFocus || WORLD_ORDER.filter((w) => worldUnlocked(w)).slice(-1)[0] || 'classic';
  const dock = h('div', { class: 'dock' });
  const boxes = {};

  const boardEls = BOARDS.map((b) => {
    const starsHere = b.worlds.reduce((s, w) => s + worldStars(w), 0);
    const grid = h('div', { class: 'meta-board' });
    b.worlds.forEach((w) => {
      const v = VARIANTS[w];
      const unlocked = worldUnlocked(w);
      const done = worldCompleted(w);
      const next = nextLevelIdx(w);
      const box = h('button', { class: 'meta-box' + (unlocked ? '' : ' locked') + (done >= 9 ? ' complete' : ''), style: { '--wc': v.color }, 'aria-label': v.name },
        h('div', { class: 'meta-wm', html: icon(w, 64) }));
      for (let k = 0; k < 9; k++) {
        const rec = levelRecord(w, k);
        const cell = h('div', { class: 'meta-cell' + (rec ? ' done' : '') + (unlocked && k === next ? ' next' : '') + (k === 8 ? ' boss' : '') });
        if (rec) { cell.appendChild(h('span', { class: 'md' }, metaDigit(w, k))); cell.appendChild(h('i', { class: 's' + rec.stars })); }
        else if (k === 8 && unlocked) cell.innerHTML = `<span class="crown">${UI.crown}</span>`;
        box.appendChild(cell);
      }
      if (!unlocked) box.appendChild(h('div', { class: 'meta-lock' }, h('span', { class: 'ico', html: UI.lock }), h('small', {}, h('span', { class: 'ico', html: UI.star }), starsRequired(w))));
      box.addEventListener('click', () => {
        haptic(6);
        if (focus === w && unlocked) { openWorld(w); return; }
        focus = w; app.mapFocus = w; sfx.select();
        Object.values(boxes).forEach((x) => x.classList.remove('focus'));
        box.classList.add('focus');
        renderDock();
      });
      boxes[w] = box;
      grid.appendChild(box);
    });
    const max = b.worlds.length * 27;
    return h('section', { class: 'board-sec' },
      h('div', { class: 'sec-head' }, h('h3', {}, b.name), h('span', { class: 'sec-stars' }, h('span', { class: 'ico', html: UI.star }), `${starsHere}/${max}`)),
      grid);
  });
  if (boxes[focus]) boxes[focus].classList.add('focus');

  function openWorld(w) {
    sfx.whoosh();
    app.push(() => worldScreen(app, w));
  }

  function renderDock() {
    const w = focus, v = VARIANTS[w];
    const unlocked = worldUnlocked(w);
    const next = nextLevelIdx(w);
    dock.style.setProperty('--wc', v.color);
    dock.textContent = '';
    dock.append(
      h('div', { class: 'dock-ico', html: icon(w, 30) }),
      h('div', { class: 'dock-txt' },
        h('small', {}, `Mundo ${WORLD_ORDER.indexOf(w) + 1} · ${v.tag}`),
        h('b', {}, v.name),
        unlocked ? starRow(Math.round(worldStars(w) / 9), 3, 'tiny') : h('span', { class: 'need' }, `Necesitas ${starsRequired(w)} ★ (tienes ${totalStars()})`)),
      unlocked
        ? h('button', { class: 'btn primary', onclick: () => openWorld(w) }, next < 0 ? 'Ver' : next === 0 && !worldCompleted(w) ? 'Empezar' : 'Entrar')
        : h('button', { class: 'btn disabled' }, h('span', { class: 'ico', html: UI.lock })));
  }
  renderDock();

  const daily = dailyConfig();
  const dDone = store.s.daily[daily.key];
  const dv = VARIANTS[daily.variant];
  const dailyCard = h('button', { class: 'daily-mini', style: { '--wc': dv.color }, onclick: () => app.tab('daily') },
    h('div', { class: 'dm-ico', html: icon(daily.variant, 24) }),
    h('div', { class: 'dm-txt' }, h('small', {}, 'Reto diario'), h('b', {}, dv.name + ' · ' + DIFFICULTIES[daily.difficulty].name)),
    h('div', { class: 'dm-streak' + (store.s.streak ? ' lit' : '') }, h('span', { class: 'ico', html: UI.flame }), store.s.streak),
    dDone ? h('span', { class: 'dm-done', html: UI.check }) : h('span', { class: 'dm-go' }, '¡Jugar!'));

  const el = h('div', { class: 'screen map-screen' },
    hud(app),
    h('div', { class: 'scroll' },
      h('div', { class: 'logo-row' }, h('div', { class: 'logo' }, h('span', {}, 'SUDOKU'), h('b', {}, 'ODISEA')), h('div', { class: 'logo-sub' }, '18 mundos · 162 niveles · 1 reto al día')),
      continueCard(app),
      dailyCard,
      boardEls,
      h('p', { class: 'map-hint' }, 'Cada mundo es una caja; cada nivel, una casilla. Resuelve niveles para revelar los dígitos del gran sudoku.')),
    dock);
  return { el, scrollEl: el.querySelector('.scroll') };
}

// ---------------- WORLD ----------------
export function worldScreen(app, w) {
  const v = VARIANTS[w];
  const next = nextLevelIdx(w);
  const order = [0, 1, 2, 5, 4, 3, 6, 7, 8]; // snake path in grid positions
  const cells = [];
  const grid = h('div', { class: 'world-grid' });
  // snake path svg behind
  const pos = (k) => { const r = Math.floor(k / 3), c = k % 3; return [c * 100 + 50, r * 100 + 50]; };
  const path = order.map((k) => pos(k).join(',')).join(' ');
  grid.innerHTML = `<svg class="world-path" viewBox="0 0 300 300" preserveAspectRatio="none"><polyline points="${path}"/></svg>`;
  for (let p = 0; p < 9; p++) {
    const idx = order.indexOf(p); // level index at this grid position
    const rec = levelRecord(w, idx);
    const unlocked = levelUnlocked(w, idx);
    const cfg = levelConfig(w, idx);
    const isNext = idx === next && unlocked;
    const cell = h('button', { class: 'lvl' + (rec ? ' done' : '') + (unlocked ? '' : ' locked') + (isNext ? ' next' : '') + (cfg.boss ? ' boss' : ''), style: { '--d': DIFFICULTIES[cfg.difficulty].color } },
      cfg.boss ? h('span', { class: 'lvl-crown', html: UI.crown }) : null,
      rec ? h('span', { class: 'lvl-digit' }, metaDigit(w, idx)) : unlocked ? h('span', { class: 'lvl-num' }, idx + 1) : h('span', { class: 'ico', html: UI.lock }),
      rec ? starRow(rec.stars, 3, 'tiny') : unlocked ? h('span', { class: 'lvl-size' }, `${cfg.size}×${cfg.size}`) : null);
    cell.style.animationDelay = p * 40 + 'ms';
    cell.addEventListener('click', () => {
      if (!unlocked) { sfx.error(); haptic(20); toast('Nivel bloqueado', 'Supera el nivel anterior para desbloquearlo.', 'lock'); return; }
      sfx.tap(); levelSheet(app, cfg);
    });
    cells.push(cell); grid.appendChild(cell);
  }
  const ws = worldStars(w);
  const el = h('div', { class: 'screen world-screen', style: { '--wc': v.color } },
    h('div', { class: 'topbar' },
      h('button', { class: 'icon-btn', html: UI.back, 'aria-label': 'Volver', onclick: () => app.back() }),
      h('div', { class: 'tb-title' }, `Mundo ${WORLD_ORDER.indexOf(w) + 1}`),
      h('div', { class: 'tb-right' }, h('span', { class: 'ico', html: UI.star }), `${ws}/27`)),
    h('div', { class: 'scroll' },
      h('div', { class: 'world-hero' },
        h('div', { class: 'wh-ico', html: icon(w, 56) }),
        h('div', { class: 'kicker' }, v.tag),
        h('h1', {}, v.name),
        h('div', { class: 'wh-btns' },
          h('button', { class: 'btn small', onclick: () => showRules(w) }, h('span', { class: 'ico', html: UI.info }), 'Reglas'),
          h('button', { class: 'btn small', onclick: () => { sfx.whoosh(); app.push(() => courseScreen(app, courseForVariant(w))); } }, h('span', { class: 'ico', html: UI.cap }), 'Aprender'))),
      grid,
      h('div', { class: 'tip' }, h('span', { class: 'tip-ico', html: UI.bulb }), h('span', {}, v.tip)),
      h('div', { class: 'legend' },
        DIFFICULTIES.map((d) => h('span', {}, h('i', { style: { background: d.color } }), d.name)))));
  return { el, scrollEl: el.querySelector('.scroll'), noTabs: true };
}

function levelSheet(app, cfg) {
  const v = VARIANTS[cfg.variant];
  const rec = levelRecord(cfg.world, cfg.idx);
  const par = parTime(cfg);
  const cur = store.s.current;
  const resumable = cur && cur.cfg && cur.cfg.seed === cfg.seed;
  const d = DIFFICULTIES[cfg.difficulty];
  let s;
  s = sheet(h('div', { class: 'level-sheet', style: { '--wc': v.color } },
    h('div', { class: 'ls-head' },
      h('div', { class: 'ls-ico', html: icon(cfg.variant, 30) }),
      h('div', {}, h('small', {}, v.name + (cfg.boss ? ' · NIVEL JEFE' : '')), h('h2', {}, `Nivel ${cfg.idx + 1}`))),
    h('div', { class: 'ls-chips' },
      h('span', { class: 'chip', style: { color: d.color } }, d.name),
      h('span', { class: 'chip' }, `${cfg.size}×${cfg.size}`),
      cfg.boss ? h('span', { class: 'chip gold' }, 'x1.5 puntos') : null),
    h('div', { class: 'ls-obj' },
      h('div', {}, h('span', { class: 'ico', html: UI.star }), 'Completar el sudoku'),
      h('div', {}, h('span', { class: 'ico', html: UI.star }), 'Sin errores'),
      h('div', {}, h('span', { class: 'ico', html: UI.star }), `Terminar en menos de ${fmtTime(par)}`)),
    rec ? h('div', { class: 'ls-best' }, starRow(rec.stars), h('span', {}, `Mejor: ${fmtTime(rec.time)} · ${fmtNum(rec.score)} pts`)) : null,
    h('button', { class: 'btn primary wide big', onclick: () => { s.close(); startGame(app, cfg); } },
      h('span', { class: 'ico', html: UI.play }), resumable ? 'Continuar' : rec ? 'Rejugar' : 'Jugar'),
    resumable ? h('button', { class: 'btn ghost wide', onclick: () => { store.s.current = null; s.close(); startGame(app, cfg); } }, 'Empezar de nuevo') : null));
}

// ---------------- DAILY ----------------
export function dailyScreen(app) {
  const today = dateKey();
  const cfg = dailyConfig(today);
  const v = VARIANTS[cfg.variant];
  const s = store.s;
  const done = s.daily[today];
  const d = DIFFICULTIES[cfg.difficulty];
  const countdown = h('b', {}, '');
  const tickCd = () => {
    const now = new Date(), mid = new Date(now); mid.setHours(24, 0, 0, 0);
    countdown.textContent = fmtTime((mid - now) / 1000);
  };
  tickCd();
  const timer = setInterval(tickCd, 1000);
  // streak validity: if last daily isn't today or yesterday, streak is broken
  const y = new Date(); y.setDate(y.getDate() - 1);
  const alive = s.lastDaily === today || s.lastDaily === dateKey(y);
  const streak = alive ? s.streak : 0;

  const milestones = [3, 7, 14, 30];
  const chestRow = h('div', { class: 'chests' }, milestones.map((m) => {
    const claimed = s.streakRewards[m];
    const ready = !claimed && s.bestStreak >= m;
    const reward = m * 25;
    const c = h('button', { class: 'chest' + (claimed ? ' claimed' : '') + (ready ? ' ready' : '') },
      h('span', { class: 'chest-ico', html: claimed ? UI.check : UI.chest }), h('b', {}, m + ' días'), h('small', {}, h('span', { class: 'ico', html: UI.coin }), reward));
    c.addEventListener('click', () => {
      if (!ready) { toast('Cofre de racha', `Alcanza una racha de ${m} días para abrirlo.`, 'flame'); return; }
      store.update((st) => { st.streakRewards[m] = Date.now(); st.coins += reward; st.hints += 1; });
      const r = c.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, { count: 30, colors: ['#ffc83d', '#fff1b8', '#ffb000'], speed: 6 });
      sfx.coin(); haptic([20, 30, 20]);
      toast('¡Cofre abierto!', `+${reward} monedas y +1 pista`, 'chest', 'gold');
      c.classList.remove('ready'); c.classList.add('claimed'); c.querySelector('.chest-ico').innerHTML = UI.check;
    });
    return c;
  }));

  // calendar
  let viewMonth = new Date(); viewMonth.setDate(1);
  const cal = h('div', { class: 'calendar' });
  const renderCal = () => {
    cal.textContent = '';
    const yv = viewMonth.getFullYear(), mv = viewMonth.getMonth();
    const name = viewMonth.toLocaleDateString('es', { month: 'long', year: 'numeric' });
    const now = new Date();
    const canNext = yv < now.getFullYear() || (yv === now.getFullYear() && mv < now.getMonth());
    const start = (new Date(yv, mv, 1).getDay() + 6) % 7;
    const days = new Date(yv, mv + 1, 0).getDate();
    let doneCount = 0;
    const cells = [];
    ['L', 'M', 'X', 'J', 'V', 'S', 'D'].forEach((x) => cells.push(h('span', { class: 'cal-h' }, x)));
    for (let k = 0; k < start; k++) cells.push(h('span'));
    for (let dd = 1; dd <= days; dd++) {
      const key = dateKey(new Date(yv, mv, dd));
      const rec = store.s.daily[key];
      if (rec) doneCount++;
      const future = key > today;
      const b = h('button', { class: 'cal-d' + (rec ? ' done' : '') + (key === today ? ' today' : '') + (future ? ' future' : '') },
        rec ? h('span', { class: 'cal-star', html: UI.star }) : null, h('span', { class: 'cal-n' }, dd));
      if (!future) b.addEventListener('click', () => { sfx.tap(); dailySheet(app, dailyConfig(key)); });
      cells.push(b);
    }
    cal.append(
      h('div', { class: 'cal-top' },
        h('button', { class: 'icon-btn small', html: UI.back, onclick: () => { viewMonth.setMonth(mv - 1); renderCal(); } }),
        h('b', {}, name[0].toUpperCase() + name.slice(1)),
        h('span', { class: 'cal-count' }, `${doneCount}/${days}`),
        h('button', { class: 'icon-btn small flip' + (canNext ? '' : ' disabled'), html: UI.back, onclick: () => { if (canNext) { viewMonth.setMonth(mv + 1); renderCal(); } } })),
      h('div', { class: 'cal-grid' }, cells));
  };
  renderCal();

  const el = h('div', { class: 'screen daily-screen' },
    hud(app),
    h('div', { class: 'scroll' },
      h('h1', { class: 'page-title' }, 'Reto diario'),
      h('div', { class: 'daily-hero', style: { '--wc': v.color } },
        h('div', { class: 'dh-date' }, new Date().toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })),
        h('div', { class: 'dh-ico', html: icon(cfg.variant, 64) }),
        h('h2', {}, v.name),
        h('div', { class: 'ls-chips' }, h('span', { class: 'chip', style: { color: d.color } }, d.name), h('span', { class: 'chip' }, '9×9'), h('span', { class: 'chip gold' }, h('span', { class: 'ico', html: UI.coin }), '+40 extra')),
        done
          ? h('div', { class: 'dh-done' }, starRow(done.stars), h('span', {}, `Completado en ${fmtTime(done.time)}`))
          : null,
        h('button', { class: 'btn primary wide big', onclick: () => startGame(app, cfg) }, h('span', { class: 'ico', html: UI.play }), done ? 'Jugar de nuevo' : store.s.current?.cfg?.seed === cfg.seed ? 'Continuar' : '¡Jugar reto!'),
        h('div', { class: 'dh-next' }, 'Nuevo reto en ', countdown)),
      h('div', { class: 'streak-card' + (streak ? ' lit' : '') },
        h('div', { class: 'sc-flame', html: UI.flame }),
        h('div', { class: 'sc-txt' }, h('b', {}, streak + (streak === 1 ? ' día' : ' días')), h('span', {}, streak ? (done ? '¡Racha asegurada hoy!' : '¡Juega hoy para no perderla!') : 'Completa el reto para empezar una racha')),
        h('div', { class: 'sc-best' }, h('small', {}, 'Mejor'), h('b', {}, s.bestStreak))),
      chestRow,
      h('div', { class: 'sec-head' }, h('h3', {}, 'Calendario'), h('small', { class: 'muted' }, 'Los días pasados se pueden jugar (sin racha)')),
      cal,
      h('div', { class: 'week-plan' }, h('small', {}, 'Dificultad semanal'),
        h('div', { class: 'wp-row' }, ['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((x, k) => {
          const dd = DIFFICULTIES[[0, 0, 1, 1, 2, 2, 3][k]];
          return h('span', { style: { '--c': dd.color }, class: (new Date().getDay() + 6) % 7 === k ? 'cur' : '' }, x);
        })))));
  return { el, scrollEl: el.querySelector('.scroll'), destroy: () => clearInterval(timer) };
}

function dailySheet(app, cfg) {
  const v = VARIANTS[cfg.variant];
  const rec = store.s.daily[cfg.key];
  const d = DIFFICULTIES[cfg.difficulty];
  const [y, m, dd] = cfg.key.split('-').map(Number);
  let s;
  s = sheet(h('div', { class: 'level-sheet', style: { '--wc': v.color } },
    h('div', { class: 'ls-head' }, h('div', { class: 'ls-ico', html: icon(cfg.variant, 30) }),
      h('div', {}, h('small', {}, new Date(y, m - 1, dd).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })), h('h2', {}, v.name))),
    h('div', { class: 'ls-chips' }, h('span', { class: 'chip', style: { color: d.color } }, d.name)),
    rec ? h('div', { class: 'ls-best' }, starRow(rec.stars), h('span', {}, `Mejor: ${fmtTime(rec.time)}`)) : null,
    h('button', { class: 'btn primary wide big', onclick: () => { s.close(); startGame(app, cfg); } }, h('span', { class: 'ico', html: UI.play }), rec ? 'Rejugar' : 'Jugar')));
}

// ---------------- FREE PLAY ----------------
export function freeScreen(app) {
  let sel = app.freeSel || 'classic';
  let diff = app.freeDiff ?? 1;
  let size = app.freeSize || 9;
  const grid = h('div', { class: 'free-grid' });
  const sizeRow = h('div', { class: 'seg size-seg' });
  const diffRow = h('div', { class: 'seg' });
  const playBtn = h('button', { class: 'btn primary wide big' });

  const render = () => {
    grid.textContent = '';
    WORLD_ORDER.forEach((w) => {
      const v = VARIANTS[w];
      const unlocked = worldUnlocked(w);
      const played = store.s.stats.byVariant[w] || 0;
      const card = h('button', { class: 'vcard' + (sel === w ? ' sel' : '') + (unlocked ? '' : ' locked'), style: { '--wc': v.color } },
        h('div', { class: 'vc-ico', html: icon(w, 28) }),
        h('b', {}, v.name),
        h('small', {}, unlocked ? (played ? `${played} resueltos` : v.tag) : `Mundo ${WORLD_ORDER.indexOf(w) + 1}`),
        unlocked ? null : h('span', { class: 'vc-lock', html: UI.lock }));
      card.addEventListener('click', () => {
        if (!unlocked) { toast('Variante bloqueada', `Desbloquea el mundo ${v.name} en el mapa (${starsRequired(w)} ★).`, 'lock'); sfx.error(); return; }
        sel = w; app.freeSel = w; sfx.select(); haptic(5);
        if (!VARIANTS[w].small || VARIANTS[w].features.hyper) size = 9;
        render();
      });
      grid.appendChild(card);
    });
    diffRow.textContent = '';
    DIFFICULTIES.forEach((d) => diffRow.appendChild(h('button', { class: diff === d.id ? 'on' : '', style: { '--c': d.color }, onclick: () => { diff = d.id; app.freeDiff = diff; sfx.tap(); render(); } }, d.name)));
    sizeRow.textContent = '';
    const sizes = VARIANTS[sel].small ? (sel === 'classic' ? [4, 6, 9] : [6, 9]) : [9];
    if (!sizes.includes(size)) size = 9;
    sizes.forEach((z) => sizeRow.appendChild(h('button', { class: size === z ? 'on' : '', onclick: () => { size = z; app.freeSize = z; sfx.tap(); render(); } }, `${z}×${z}`)));
    playBtn.textContent = '';
    playBtn.append(h('span', { class: 'ico', html: UI.play }), `Jugar ${VARIANTS[sel].name}`);
    playBtn.style.setProperty('--wc', VARIANTS[sel].color);
  };
  playBtn.addEventListener('click', () => startGame(app, freeConfig(sel, diff, size)));
  render();
  const el = h('div', { class: 'screen free-screen' },
    hud(app),
    h('div', { class: 'scroll' },
      h('h1', { class: 'page-title' }, 'Partida libre'),
      h('p', { class: 'muted lead' }, 'Sudokus infinitos de cualquier variante desbloqueada. Ideal para practicar.'),
      h('div', { class: 'free-opts' }, h('small', {}, 'Dificultad'), diffRow, h('small', {}, 'Tamaño'), sizeRow),
      grid),
    h('div', { class: 'dock plain' }, playBtn));
  return { el, scrollEl: el.querySelector('.scroll') };
}

// ---------------- TROPHIES ----------------
export function trophiesScreen(app) {
  const s = store.s;
  const got = ACHIEVEMENTS.filter((a) => s.achievements[a.id]).length;
  const list = ACHIEVEMENTS.map((a) => {
    const done = !!s.achievements[a.id];
    const p = Math.min(a.goal, a.p(s, null));
    return h('div', { class: 'ach' + (done ? ' done' : '') },
      h('div', { class: 'ach-ico', html: UI[a.icon] || UI.star }),
      h('div', { class: 'ach-body' }, h('b', {}, a.name), h('small', {}, a.desc),
        done ? null : h('div', { class: 'progress' }, h('i', { style: { width: (p / a.goal) * 100 + '%' } }))),
      h('div', { class: 'ach-r' }, done ? h('span', { class: 'ico ok', html: UI.check }) : h('span', { class: 'ach-p' }, `${fmtNum(p)}/${fmtNum(a.goal)}`),
        h('small', {}, h('span', { class: 'ico', html: UI.coin }), a.reward)));
  });
  list.sort((a, b) => (a.classList.contains('done') ? 1 : 0) - (b.classList.contains('done') ? 1 : 0));
  const el = h('div', { class: 'screen trophies-screen' },
    hud(app),
    h('div', { class: 'scroll' },
      h('h1', { class: 'page-title' }, 'Logros'),
      h('div', { class: 'ach-summary' }, h('div', { class: 'ring big', style: { '--p': got / ACHIEVEMENTS.length } }, h('span', {}, got)), h('div', {}, h('b', {}, `${got} de ${ACHIEVEMENTS.length} logros`), h('small', { class: 'muted' }, 'Cada logro da monedas de recompensa.'))),
      list));
  return { el, scrollEl: el.querySelector('.scroll') };
}

// ---------------- PROFILE ----------------
export function profileScreen(app) {
  const s = store.s;
  const pl = playerLevel();
  const S = s.stats;
  const stat = (label, val, ic) => h('div', { class: 'pstat' }, h('span', { class: 'ico', html: UI[ic] }), h('b', {}, val), h('small', {}, label));
  const variantBars = DAILY_POOL.concat(['killerx', 'kropkijig', 'thermoarrow', 'chaos']).map((w) => {
    const c = S.byVariant[w] || 0;
    return { w, c };
  }).filter((x) => x.c > 0);
  const maxC = Math.max(1, ...variantBars.map((x) => x.c));

  const themeGrid = h('div', { class: 'themes' });
  const renderThemes = () => {
    themeGrid.textContent = '';
    THEMES.forEach((t) => {
      const owned = store.s.themesOwned.includes(t.id);
      const active = store.s.settings.theme === t.id;
      const card = h('button', { class: 'theme' + (active ? ' active' : '') },
        h('div', { class: 'sw' }, t.sw.map((c) => h('i', { style: { background: c } }))),
        h('b', {}, t.name),
        active ? h('small', {}, 'En uso') : owned ? h('small', {}, 'Usar') : h('small', { class: 'price' }, h('span', { class: 'ico', html: UI.coin }), t.price));
      card.addEventListener('click', () => {
        if (!owned) {
          if (store.s.coins < t.price) { toast('Monedas insuficientes', `Necesitas ${t.price} monedas.`, 'coin', 'warn'); sfx.error(); return; }
          store.update((st) => { st.coins -= t.price; st.themesOwned.push(t.id); });
          sfx.coin(); toast('¡Tema desbloqueado!', t.name, 'palette', 'gold');
          import('../game/achievements.js').then(({ checkAchievements }) => store.update((st) => checkAchievements(st, null).forEach((a) => toast('Logro: ' + a.name, `+${a.reward} monedas`, a.icon, 'gold'))));
        }
        store.update((st) => { st.settings.theme = t.id; });
        app.applyTheme(); sfx.tap(); renderThemes();
      });
      themeGrid.appendChild(card);
    });
  };
  renderThemes();

  const toggle = (key, label, desc) => {
    const input = h('input', { type: 'checkbox' });
    input.checked = !!store.s.settings[key];
    input.addEventListener('change', () => { store.update((st) => { st.settings[key] = input.checked; }); sfx.tap(); haptic(5); });
    return h('label', { class: 'toggle' }, h('div', {}, h('b', {}, label), desc ? h('small', {}, desc) : null), input, h('span', { class: 'sw-ui' }));
  };

  const el = h('div', { class: 'screen profile-screen' },
    hud(app),
    h('div', { class: 'scroll' },
      h('div', { class: 'profile-card' },
        h('div', { class: 'ring big', style: { '--p': pl.into / pl.need } }, h('span', {}, pl.lvl)),
        h('div', {}, h('small', { class: 'muted' }, 'Jugador'), h('h2', {}, playerTitle(pl.lvl)),
          h('div', { class: 'xpbar' }, h('i', { style: { width: (pl.into / pl.need) * 100 + '%' } })),
          h('small', { class: 'muted' }, `${fmtNum(pl.into)} / ${fmtNum(pl.need)} XP para nivel ${pl.lvl + 1}`))),
      h('div', { class: 'pstats' },
        stat('Resueltos', fmtNum(S.solved), 'check'),
        stat('Perfectos', fmtNum(S.perfect), 'star'),
        stat('Tiempo total', fmtTime(S.timePlayed), 'clock'),
        stat('Mejor racha', s.bestStreak, 'flame'),
        stat('Combo máx.', 'x' + S.maxCombo, 'bolt'),
        stat('Puntos', fmtNum(S.totalScore), 'trophy')),
      variantBars.length ? h('div', { class: 'card' }, h('h3', {}, 'Variantes favoritas'),
        variantBars.sort((a, b) => b.c - a.c).slice(0, 6).map((x) => h('div', { class: 'vbar', style: { '--wc': VARIANTS[x.w].color } },
          h('span', { class: 'vb-ico', html: icon(x.w, 16) }), h('span', { class: 'vb-n' }, VARIANTS[x.w].name),
          h('div', { class: 'vb-track' }, h('i', { style: { width: (x.c / maxC) * 100 + '%' } })), h('b', {}, x.c)))) : null,
      h('div', { class: 'sec-head' }, h('h3', {}, 'Temas'), h('small', { class: 'muted' }, 'Personaliza el tablero')),
      themeGrid,
      h('div', { class: 'sec-head' }, h('h3', {}, 'Ajustes')),
      h('div', { class: 'card settings' },
        toggle('sound', 'Sonido', 'Efectos musicales procedurales'),
        toggle('haptics', 'Vibración', 'Respuesta háptica al tocar'),
        toggle('highlight', 'Resaltados', 'Fila, columna, caja y dígitos iguales'),
        toggle('autoClean', 'Limpiar notas', 'Al colocar un número, borra esa nota en sus vecinas'),
        toggle('hideDone', 'Ocultar números completos', 'Atenúa los dígitos ya colocados 9 veces'),
        toggle('timer', 'Mostrar cronómetro'),
        toggle('relax', 'Modo relax', 'Sin límite de errores (los errores siguen restando estrellas)')),
      h('button', { class: 'btn ghost wide', onclick: () => welcome(app, true) }, 'Ver introducción'),
      h('button', { class: 'btn danger wide', onclick: () => confirmReset(app) }, 'Borrar progreso'),
      h('p', { class: 'credits' }, 'Sudoku Odisea · Todos los puzzles se generan proceduralmente con solución única garantizada.')));
  return { el, scrollEl: el.querySelector('.scroll') };
}

function confirmReset(app) {
  let s;
  s = sheet(h('div', { class: 'level-sheet' },
    h('h2', {}, '¿Borrar todo?'),
    h('p', { class: 'muted' }, 'Perderás estrellas, monedas, logros y rachas. No se puede deshacer.'),
    h('button', { class: 'btn danger wide', onclick: () => { store.reset(); s.close(); app.applyTheme(); app.tab('map'); toast('Progreso borrado', 'Empieza tu nueva odisea', 'map'); } }, 'Sí, borrar'),
    h('button', { class: 'btn wide', onclick: () => s.close() }, 'Cancelar')));
}

// ---------------- WELCOME ----------------
export function welcome(app, again = false) {
  let s;
  const slides = [
    { ico: 'map', t: 'Un mapa que es un sudoku', d: 'Cada mundo es una caja de 3×3 y cada nivel una casilla. Gana estrellas para desbloquear 18 variantes, de Clásico a Caos.' },
    { ico: 'calendar', t: 'Un reto cada día', d: 'Un sudoku nuevo cada día, más difícil a medida que avanza la semana. Mantén tu racha y abre cofres.' },
    { ico: 'bolt', t: 'Combos y estrellas', d: 'Coloca números rápido para encadenar combos. 3 estrellas: sin errores y por debajo del tiempo objetivo.' },
  ];
  s = sheet(h('div', { class: 'welcome' },
    h('div', { class: 'logo big' }, h('span', {}, 'SUDOKU'), h('b', {}, 'ODISEA')),
    slides.map((x, k) => h('div', { class: 'w-row', style: { animationDelay: 150 + k * 120 + 'ms' } }, h('div', { class: 'w-ico', html: UI[x.ico] }), h('div', {}, h('b', {}, x.t), h('small', {}, x.d)))),
    h('button', { class: 'btn primary wide big', onclick: () => {
      s.close();
      if (!again) { confetti(800); startGame(app, levelConfig('classic', 0)); }
    } }, again ? 'Cerrar' : '¡Empezar la odisea!')), { dismissable: again });
}
