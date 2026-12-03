// Gameplay screen: input, notes, combos, smart hints, lives, scoring, victory.

import { h, UI, fmtTime, fmtNum } from './dom.js';
import { Board } from './board.js';
import { sfx, haptic } from './audio.js';
import { burst, confetti, floatText, toast, sheet, countUp } from './fx.js';
import { showRules } from './rules.js';
import { generate } from '../core/generator.js';
import { compile, fullGroups, popcount } from '../core/solver.js';
import { VARIANTS, DIFFICULTIES, icon, featureList } from '../core/variants.js';
import { store, save, playerLevel } from '../game/store.js';
import { levelConfig, parTime, metaDigit, dateKey } from '../game/levels.js';
import { checkAchievements } from '../game/achievements.js';

const MAX_MISTAKES = 3;
const COMBO_WINDOW = 12000;
const HINT_PRICE = 30;
const REVIVE_PRICE = 60;

export function gameScreen(app, cfg, resume = null) {
  const spec = generate(cfg);
  const model = compile(spec);
  const n = spec.n, N = n * n;
  const vdef = VARIANTS[cfg.variant];
  const groups = fullGroups(spec);
  const groupsOf = Array.from({ length: N }, () => []);
  groups.forEach((g, k) => g.forEach((i) => groupsOf[i].push(k)));
  const par = parTime(cfg);
  const settings = store.s.settings;

  // ---------- state ----------
  const st = {
    values: Int8Array.from(spec.givens),
    notes: new Uint16Array(N),
    wrong: new Uint8Array(N),
    hinted: new Uint8Array(N),
    selected: -1,
    notesMode: false,
    lockDigit: 0,
    mistakes: 0, hintsUsed: 0, time: 0, score: 0,
    combo: 0, maxCombo: 0, lastCorrect: 0,
    history: [],
    doneGroups: new Set(),
    finished: false, paused: false,
    flash: null,
  };
  if (resume) {
    st.values = Int8Array.from(resume.values);
    st.notes = Uint16Array.from(resume.notes);
    st.wrong = Uint8Array.from(resume.wrong);
    st.hinted = Uint8Array.from(resume.hinted || []);
    Object.assign(st, { mistakes: resume.mistakes, hintsUsed: resume.hintsUsed, time: resume.time, score: resume.score, maxCombo: resume.maxCombo || 0 });
  }
  groups.forEach((g, k) => { if (g.every((i) => st.values[i] === spec.solution[i])) st.doneGroups.add(k); });
  // pick a sensible first selection
  st.selected = -1;

  // ---------- DOM ----------
  const titleText = cfg.kind === 'level' ? `${vdef.name}` : cfg.kind === 'daily' ? 'Reto diario' : `${vdef.name} · Libre`;
  const subText = cfg.kind === 'level' ? `Nivel ${cfg.idx + 1}${cfg.boss ? ' · JEFE' : ''}` : cfg.kind === 'daily' ? vdef.name : `${n}×${n}`;
  const diff = DIFFICULTIES[cfg.difficulty];

  const timerEl = h('span', { class: 'timer-val' }, fmtTime(st.time));
  const hearts = h('div', { class: 'hearts' });
  const scoreEl = h('span', { class: 'score-val' }, fmtNum(st.score));
  const comboEl = h('div', { class: 'combo' }, h('span', { class: 'combo-x' }, 'x1'), h('div', { class: 'combo-bar' }, h('i')));
  const coachEl = h('div', { class: 'coach hidden' });
  const feats = vdef.features.chaos ? featureList(spec.features) : [cfg.variant];

  const board = new Board(spec, { onCell: (i) => onCell(i) });
  const boardWrap = h('div', { class: 'g-board' + (cfg.boss ? ' boss' : '') }, board.svg);

  const tool = (name, label, fn, extra = '') => h('button', { class: 'tool ' + extra, onclick: fn, 'aria-label': label },
    h('span', { class: 'tool-ico', html: UI[name] }), h('span', { class: 'tool-lbl' }, label));
  const notesBtn = tool('pencil', 'Notas', () => toggleNotes());
  notesBtn.appendChild(h('span', { class: 'badge-off' }, 'OFF'));
  const hintBtn = tool('bulb', 'Pista', () => useHint());
  const hintBadge = h('span', { class: 'badge' }, '');
  hintBtn.appendChild(hintBadge);
  const tools = h('div', { class: 'g-tools' },
    tool('undo', 'Deshacer', () => undo()),
    tool('erase', 'Borrar', () => erase()),
    notesBtn,
    tool('magic', 'Auto', () => autoNotes()),
    hintBtn);

  const padBtns = [];
  const pad = h('div', { class: `g-pad n${n}` });
  for (let d = 1; d <= n; d++) {
    let pressTimer = 0, longPressed = false;
    const b = h('button', { class: 'pad-btn', 'aria-label': 'Número ' + d },
      h('span', { class: 'pad-d' }, d), h('span', { class: 'pad-c' }, ''));
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      longPressed = false;
      pressTimer = setTimeout(() => { longPressed = true; toggleLock(d); }, 420);
    });
    const release = () => { clearTimeout(pressTimer); };
    b.addEventListener('pointerup', () => { release(); if (!longPressed) inputDigit(d); });
    b.addEventListener('pointerleave', release);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    padBtns.push(b); pad.appendChild(b);
  }

  const el = h('div', { class: 'screen game', style: { '--wc': vdef.color } },
    h('div', { class: 'g-top' },
      h('button', { class: 'icon-btn', 'aria-label': 'Volver', html: UI.back, onclick: () => leave() }),
      h('div', { class: 'g-title' },
        h('div', { class: 'g-name' }, h('span', { class: 'g-ico', html: icon(cfg.variant, 18) }), titleText),
        h('div', { class: 'g-sub' }, subText, ' · ', h('b', { style: { color: diff.color } }, diff.name))),
      h('div', { class: 'g-timer' + (settings.timer ? '' : ' hidden') }, h('span', { class: 'ico', html: UI.clock }), timerEl),
      h('button', { class: 'icon-btn', 'aria-label': 'Pausa', html: UI.pause, onclick: () => pause() })),
    h('div', { class: 'g-status' },
      hearts,
      h('div', { class: 'g-score' }, scoreEl, comboEl),
      h('button', { class: 'feat-btn', onclick: () => openRules() },
        feats.map((f) => h('span', { class: 'feat', html: icon(f, 16) })), h('span', { class: 'ico', html: UI.info }))),
    coachEl,
    boardWrap,
    tools,
    pad);

  // ---------- render ----------
  function renderHearts() {
    hearts.textContent = '';
    if (settings.relax) { hearts.appendChild(h('span', { class: 'relax-chip' }, 'Relax')); return; }
    for (let k = 0; k < MAX_MISTAKES; k++) hearts.appendChild(h('span', { class: 'heart' + (k < MAX_MISTAKES - st.mistakes ? '' : ' lost'), html: UI.heart }));
  }
  function counts() {
    const c = new Array(n + 1).fill(0);
    for (let i = 0; i < N; i++) if (st.values[i] && !st.wrong[i]) c[st.values[i]]++;
    return c;
  }
  function render() {
    board.update({
      values: st.values, givens: spec.givens, notes: st.notes, wrong: st.wrong,
      selected: st.selected, focusDigit: st.lockDigit, highlight: settings.highlight, flash: st.flash,
    });
    const c = counts();
    padBtns.forEach((b, k) => {
      const d = k + 1, left = n - c[d];
      b.querySelector('.pad-c').textContent = left > 0 ? left : '';
      b.classList.toggle('done', left <= 0 && settings.hideDone);
      b.classList.toggle('locked', st.lockDigit === d);
    });
    notesBtn.classList.toggle('on', st.notesMode);
    notesBtn.querySelector('.badge-off').textContent = st.notesMode ? 'ON' : 'OFF';
    pad.classList.toggle('notes', st.notesMode);
    const s = store.s;
    hintBadge.textContent = s.hints > 0 ? s.hints : HINT_PRICE;
    hintBadge.classList.toggle('coin', s.hints <= 0);
  }
  function mult() { return Math.min(5, 1 + Math.floor(st.combo / 3)); }
  function renderCombo(reset) {
    comboEl.querySelector('.combo-x').textContent = 'x' + mult();
    comboEl.classList.toggle('hot', mult() >= 3);
    const bar = comboEl.querySelector('i');
    if (reset) {
      bar.style.transition = 'none'; bar.style.width = st.combo ? '100%' : '0%';
      void bar.offsetWidth;
      if (st.combo) { bar.style.transition = `width ${COMBO_WINDOW}ms linear`; bar.style.width = '0%'; }
    }
  }

  // ---------- coach (first game tutorial) ----------
  let coachStep = !store.s.tutorialDone && cfg.kind === 'level' && cfg.world === 'classic' && cfg.idx === 0 ? 1 : 0;
  function coach() {
    const msgs = {
      1: '👆 Toca una casilla vacía del tablero.',
      2: '🔢 Ahora toca el número que falta. Cada fila, columna y caja usa 1-4 una sola vez.',
      3: '✨ ¡Así se hace! Consejo: mantén pulsado un número para fijarlo y rellenar varias casillas seguidas.',
    };
    coachEl.classList.toggle('hidden', !coachStep);
    if (coachStep) coachEl.textContent = msgs[coachStep];
  }

  // ---------- input ----------
  function onCell(i) {
    if (st.finished || st.paused) return;
    sfx.unlock();
    if (st.lockDigit && !spec.givens[i]) {
      st.selected = i;
      if (st.notesMode) toggleNote(i, st.lockDigit); else place(i, st.lockDigit);
      return;
    }
    st.selected = i;
    sfx.select(); haptic(5);
    if (coachStep === 1 && !spec.givens[i]) { coachStep = 2; coach(); }
    render();
  }

  function inputDigit(d) {
    if (st.finished || st.paused) return;
    sfx.unlock();
    const i = st.selected;
    if (st.lockDigit) { toggleLock(d === st.lockDigit ? 0 : d); return; }
    if (i < 0 || spec.givens[i] || (st.values[i] && !st.wrong[i])) {
      // no editable selection: just focus digit for highlighting
      st.lockDigit = 0;
      board.update({ values: st.values, givens: spec.givens, notes: st.notes, wrong: st.wrong, selected: st.selected, focusDigit: d, highlight: settings.highlight });
      sfx.tap();
      return;
    }
    if (st.notesMode) toggleNote(i, d); else place(i, d);
  }

  function toggleLock(d) {
    st.lockDigit = st.lockDigit === d ? 0 : d;
    haptic(15); sfx.tap();
    if (st.lockDigit) toast(`Número ${d} fijado`, 'Toca casillas para colocarlo. Mantén pulsado otra vez para soltarlo.', 'target');
    render();
  }

  function toggleNotes() { st.notesMode = !st.notesMode; sfx.tap(); haptic(6); render(); }

  function snapshot(i, extra = []) {
    const cells = [i, ...extra];
    return { cells: cells.map((c) => [c, st.values[c], st.notes[c], st.wrong[c]]) };
  }

  function toggleNote(i, d) {
    if (spec.givens[i] || (st.values[i] && !st.wrong[i])) return;
    st.history.push(snapshot(i));
    if (st.values[i]) { st.values[i] = 0; st.wrong[i] = 0; }
    st.notes[i] ^= 1 << d;
    sfx.note(); haptic(4);
    render(); persist();
  }

  function place(i, d) {
    if (spec.givens[i]) return;
    if (st.values[i] === d && !st.wrong[i]) return;
    if (st.values[i] && !st.wrong[i]) return; // correct digits are final
    const peers = model.peers[i];
    st.history.push(snapshot(i, Array.from(peers)));
    const pos = board.cellClientCenter(i);
    if (d === spec.solution[i]) {
      st.values[i] = d; st.wrong[i] = 0; st.notes[i] = 0;
      if (settings.autoClean) for (const p of peers) st.notes[p] &= ~(1 << d);
      const now = Date.now();
      st.combo = now - st.lastCorrect < COMBO_WINDOW ? st.combo + 1 : 1;
      st.lastCorrect = now;
      st.maxCombo = Math.max(st.maxCombo, mult());
      const pts = (10 + cfg.difficulty * 5) * mult();
      st.score += pts;
      sfx.place(d, st.combo); haptic(10);
      board.pop(i);
      floatText(pos.x, pos.y - 10, '+' + pts, mult() >= 3 ? 'hot' : '');
      if (st.combo > 1 && st.combo % 3 === 0) {
        sfx.combo(mult()); comboEl.classList.remove('bump'); void comboEl.offsetWidth; comboEl.classList.add('bump');
      }
      renderCombo(true);
      // groups completed
      let k = 0;
      for (const gi of groupsOf[i]) {
        if (st.doneGroups.has(gi)) continue;
        if (groups[gi].every((c) => st.values[c] === spec.solution[c])) {
          st.doneGroups.add(gi);
          const cells = groups[gi].slice().sort((a, b) => dist(a, i) - dist(b, i));
          setTimeout(() => board.sweep(cells, 'sweep', 28), k * 120);
          const bonus = 40 * mult();
          st.score += bonus;
          setTimeout(() => { sfx.group(k); floatText(pos.x, pos.y - 40, '¡Línea! +' + bonus, 'bonus'); }, 140 + k * 120);
          k++;
        }
      }
      if (k) burst(pos.x, pos.y, { count: 10 + k * 8, speed: 3 + k });
      const c = counts();
      if (c[d] === n) setTimeout(() => { sfx.digitDone(); const r = padBtns[d - 1].getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, { count: 12, speed: 3, size: 6 }); }, 200);
      if (coachStep === 2) { coachStep = 3; coach(); setTimeout(() => { if (coachStep === 3) { coachStep = 0; coach(); } }, 6000); }
      scoreEl.textContent = fmtNum(st.score);
      render(); persist();
      if (st.values.every((v, idx) => v === spec.solution[idx])) win();
    } else {
      st.values[i] = d; st.wrong[i] = 1; st.notes[i] = 0;
      st.combo = 0; renderCombo(true);
      sfx.error(); haptic([30, 40, 30]);
      if (!settings.relax) st.mistakes++;
      render();
      board.shake(i);
      el.classList.remove('hurt'); void el.offsetWidth; el.classList.add('hurt');
      renderHearts();
      persist();
      if (!settings.relax && st.mistakes >= MAX_MISTAKES) setTimeout(gameOver, 450);
    }
  }
  const dist = (a, b) => Math.abs(Math.floor(a / n) - Math.floor(b / n)) + Math.abs((a % n) - (b % n));

  function erase() {
    const i = st.selected;
    if (i < 0 || spec.givens[i] || st.finished) return;
    if ((st.values[i] && !st.wrong[i])) return;
    if (!st.values[i] && !st.notes[i]) return;
    st.history.push(snapshot(i));
    st.values[i] = 0; st.wrong[i] = 0; st.notes[i] = 0;
    sfx.erase(); haptic(6); render(); persist();
  }

  function undo() {
    const h0 = st.history.pop();
    if (!h0 || st.finished) return;
    for (const [c, v, nt, w] of h0.cells) { st.values[c] = v; st.notes[c] = nt; st.wrong[c] = w; }
    groups.forEach((g, k) => { if (!g.every((c) => st.values[c] === spec.solution[c])) st.doneGroups.delete(k); });
    st.selected = h0.cells[0][0];
    sfx.erase(); render(); persist();
  }

  // candidates using only "basic" visible constraints
  function basicCands(i) {
    let m = model.init[i];
    for (const p of model.peers[i]) if (st.values[p] && !st.wrong[p]) m &= ~(1 << st.values[p]);
    return m;
  }

  function autoNotes() {
    if (st.finished) return;
    const snapCells = [];
    for (let i = 0; i < N; i++) if (!st.values[i]) snapCells.push(i);
    if (!snapCells.length) return;
    st.history.push({ cells: snapCells.map((c) => [c, st.values[c], st.notes[c], st.wrong[c]]) });
    for (const i of snapCells) st.notes[i] = basicCands(i);
    sfx.whoosh(); haptic(12);
    board.sweep(snapCells, 'sweep-soft', 6);
    render(); persist();
  }

  function explainHint(i) {
    const d = spec.solution[i];
    const m = basicCands(i);
    if (popcount(m) === 1) return `Única candidata: en esta casilla sólo cabe el ${d}.`;
    const names = ['fila', 'columna', 'caja'];
    for (const gi of groupsOf[i]) {
      const g = groups[gi];
      const spots = g.filter((c) => !st.values[c] && (basicCands(c) >> d) & 1);
      if (spots.length === 1) {
        const r = Math.floor(i / n);
        const kind = g.every((c) => Math.floor(c / n) === r) ? names[0] : g.every((c) => c % n === i % n) ? names[1] : names[2];
        return `Único lugar: el ${d} sólo puede ir aquí en su ${kind}.`;
      }
    }
    return `Por las reglas de ${vdef.name}, aquí va un ${d}.`;
  }

  function hintTarget() {
    const i = st.selected;
    if (i >= 0 && !spec.givens[i] && (!st.values[i] || st.wrong[i])) return i;
    // prefer naked singles, then hidden singles, then most-constrained
    let best = -1, bestScore = 99;
    for (let c = 0; c < N; c++) {
      if (st.values[c] && !st.wrong[c]) continue;
      const pc = popcount(basicCands(c));
      if (pc < bestScore) { bestScore = pc; best = c; }
    }
    return best;
  }

  function useHint() {
    if (st.finished) return;
    const s = store.s;
    if (s.hints <= 0 && s.coins < HINT_PRICE) { toast('Sin pistas', `Necesitas ${HINT_PRICE} monedas. ¡Completa niveles para ganar más!`, 'coin', 'warn'); sfx.error(); return; }
    const i = hintTarget();
    if (i < 0) return;
    store.update((s2) => { if (s2.hints > 0) s2.hints--; else s2.coins -= HINT_PRICE; s2.stats.hintsUsed++; });
    st.hintsUsed++;
    const msg = explainHint(i);
    st.history.push(snapshot(i));
    st.selected = i;
    const d = spec.solution[i];
    st.values[i] = d; st.wrong[i] = 0; st.notes[i] = 0; st.hinted[i] = 1;
    if (settings.autoClean) for (const p of model.peers[i]) st.notes[p] &= ~(1 << d);
    const pos = board.cellClientCenter(i);
    burst(pos.x, pos.y, { count: 16, colors: ['#ffe27a', '#fff', '#ffc83d'], shape: 'star', size: 10 });
    sfx.place(d); board.pop(i);
    toast('Pista', msg, 'bulb');
    groups.forEach((g, k) => { if (!st.doneGroups.has(k) && g.every((c) => st.values[c] === spec.solution[c])) { st.doneGroups.add(k); board.sweep(g, 'sweep', 25); } });
    render(); persist();
    if (st.values.every((v, idx) => v === spec.solution[idx])) win();
  }

  // ---------- timer / persistence ----------
  let tick = setInterval(() => {
    if (st.paused || st.finished || document.hidden) return;
    st.time++;
    timerEl.textContent = fmtTime(st.time);
    if (st.time % 5 === 0) persist();
  }, 1000);

  function persist() {
    if (st.finished) return;
    store.s.current = {
      cfg, values: Array.from(st.values), notes: Array.from(st.notes), wrong: Array.from(st.wrong), hinted: Array.from(st.hinted),
      mistakes: st.mistakes, hintsUsed: st.hintsUsed, time: st.time, score: st.score, maxCombo: st.maxCombo, updated: Date.now(),
      progress: progressFrac(),
    };
    save();
  }
  function progressFrac() {
    let filled = 0, empty = 0;
    for (let i = 0; i < N; i++) { if (!spec.givens[i]) { empty++; if (st.values[i] === spec.solution[i]) filled++; } }
    return empty ? filled / empty : 1;
  }
  const onVis = () => { if (document.hidden) { persist(); save(true); } };
  document.addEventListener('visibilitychange', onVis);

  // ---------- keyboard (bonus for tablets with keyboards) ----------
  const onKey = (e) => {
    if (st.paused || st.finished) return;
    if (/^[1-9]$/.test(e.key) && +e.key <= n) inputDigit(+e.key);
    else if (e.key === 'Backspace' || e.key === 'Delete') erase();
    else if (e.key.startsWith('Arrow')) {
      let i = st.selected < 0 ? 0 : st.selected;
      const r = Math.floor(i / n), c = i % n;
      if (e.key === 'ArrowUp' && r > 0) i -= n; if (e.key === 'ArrowDown' && r < n - 1) i += n;
      if (e.key === 'ArrowLeft' && c > 0) i--; if (e.key === 'ArrowRight' && c < n - 1) i++;
      st.selected = i; render(); e.preventDefault();
    } else if (e.key === 'n') toggleNotes();
    else if (e.key === 'z' && (e.ctrlKey || e.metaKey)) undo();
  };
  document.addEventListener('keydown', onKey);

  // ---------- flows ----------
  function openRules() {
    st.paused = true;
    showRules(cfg.variant, { spec, onClose: () => { st.paused = false; } });
  }

  function pause() {
    if (st.finished) return;
    st.paused = true; el.classList.add('paused');
    sfx.tap();
    const filled = Math.round(progressFrac() * 100);
    const s = sheet(h('div', { class: 'pause-sheet' },
      h('h2', {}, 'Pausa'),
      h('div', { class: 'pause-stats' },
        stat('Tiempo', fmtTime(st.time)), stat('Progreso', filled + '%'), stat('Errores', `${st.mistakes}/${MAX_MISTAKES}`)),
      h('button', { class: 'btn primary wide', onclick: () => s.close() }, h('span', { class: 'ico', html: UI.play }), 'Continuar'),
      h('button', { class: 'btn wide', onclick: () => { s.close(); openRules(); } }, 'Reglas de ' + vdef.name),
      h('button', { class: 'btn wide', onclick: () => { s.close(); restart(); } }, 'Reiniciar'),
      h('button', { class: 'btn ghost wide', onclick: () => { s.close(); leave(); } }, 'Guardar y salir')),
    { onClose: () => { st.paused = false; el.classList.remove('paused'); } });
  }

  function restart() {
    store.s.current = null; save(true);
    app.replace(() => gameScreen(app, cfg));
  }

  function leave() {
    if (!st.finished) { persist(); save(true); }
    app.back();
  }

  function gameOver() {
    st.paused = true;
    sfx.lose(); haptic([60, 60, 120]);
    const canRevive = store.s.coins >= REVIVE_PRICE;
    const s = sheet(h('div', { class: 'over-sheet' },
      h('div', { class: 'over-hearts', html: UI.heart }),
      h('h2', {}, '¡Sin vidas!'),
      h('p', { class: 'muted' }, 'Has cometido 3 errores. Tu progreso sigue intacto.'),
      h('button', { class: 'btn primary wide' + (canRevive ? '' : ' disabled'), onclick: () => {
        if (!canRevive) return;
        store.update((s2) => { s2.coins -= REVIVE_PRICE; });
        st.mistakes = MAX_MISTAKES - 1; renderHearts(); sfx.coin(); st.paused = false; s.close(); persist();
      } }, 'Segunda oportunidad ', h('span', { class: 'price' }, h('span', { class: 'ico', html: UI.coin }), REVIVE_PRICE)),
      h('button', { class: 'btn wide', onclick: () => { s.close(); restart(); } }, 'Reintentar desde cero'),
      h('button', { class: 'btn ghost wide', onclick: () => { s.close(); store.s.current = null; save(true); st.finished = true; app.back(); } }, 'Abandonar')),
    { dismissable: false });
  }

  function win() {
    st.finished = true;
    clearInterval(tick);
    st.selected = -1; render();
    const order = [...Array(N).keys()].sort((a, b) => (Math.floor(a / n) + (a % n)) - (Math.floor(b / n) + (b % n)));
    board.sweep(order, 'sweep-win', 12);
    sfx.win(); haptic([20, 40, 20, 40, 80]);
    setTimeout(() => confetti(1400), 300);

    const perfect = st.mistakes === 0;
    const fast = st.time <= par;
    const stars = 1 + (perfect ? 1 : 0) + (fast ? 1 : 0);
    const timeBonus = Math.max(0, par - st.time) * 2;
    const perfectBonus = perfect ? 300 + cfg.difficulty * 100 : 0;
    const bossMul = cfg.boss ? 1.5 : 1;
    const finalScore = Math.round((st.score + timeBonus + perfectBonus) * bossMul);
    const coins = 10 + stars * 5 + cfg.difficulty * 5 + (cfg.boss ? 40 : 0) + (cfg.kind === 'daily' ? 40 : 0) + (cfg.kind === 'free' ? -5 : 0);
    const xp = 20 + Math.round(finalScore / 12);
    const before = playerLevel();
    let record = false, streakInfo = null, firstClear = false;

    store.update((s) => {
      s.current = null;
      s.coins += coins; s.xp += xp;
      const S = s.stats;
      S.solved++; S.timePlayed += st.time; S.totalScore += finalScore;
      if (stars === 3) S.perfect++;
      S.mistakes += st.mistakes;
      S.maxCombo = Math.max(S.maxCombo, st.maxCombo);
      S.byVariant[cfg.variant] = (S.byVariant[cfg.variant] || 0) + 1;
      if (perfect) { S.flawlessRun++; S.bestFlawlessRun = Math.max(S.bestFlawlessRun, S.flawlessRun); } else S.flawlessRun = 0;
      const tk = `${cfg.variant}:${n}:${cfg.difficulty}`;
      if (!S.bestTimes[tk] || st.time < S.bestTimes[tk]) { if (S.bestTimes[tk]) record = true; S.bestTimes[tk] = st.time; }
      if (cfg.boss) S.bossWins++;
      if (cfg.kind === 'level') {
        const w = (s.progress[cfg.world] = s.progress[cfg.world] || {});
        const prev = w[cfg.idx];
        firstClear = !prev;
        w[cfg.idx] = { stars: Math.max(stars, prev?.stars || 0), time: Math.min(st.time, prev?.time || 1e9), score: Math.max(finalScore, prev?.score || 0) };
      }
      if (cfg.kind === 'daily') {
        const prev = s.daily[cfg.key];
        if (!prev && cfg.key === dateKey()) {
          const y = new Date(); y.setDate(y.getDate() - 1);
          const yk = dateKey(y);
          s.streak = s.lastDaily === yk ? s.streak + 1 : 1;
          s.lastDaily = cfg.key;
          s.bestStreak = Math.max(s.bestStreak, s.streak);
          streakInfo = s.streak;
        }
        s.daily[cfg.key] = { stars: Math.max(stars, prev?.stars || 0), time: Math.min(st.time, prev?.time || 1e9), score: Math.max(finalScore, prev?.score || 0) };
      }
    });
    const newAch = [];
    store.update((s) => { newAch.push(...checkAchievements(s, { size: n, time: st.time, difficulty: cfg.difficulty, hints: st.hintsUsed, mistakes: st.mistakes })); });
    const after = playerLevel();

    setTimeout(() => victorySheet({ stars, perfect, fast, finalScore, coins, xp, before, after, record, streakInfo, firstClear, newAch, timeBonus, perfectBonus }), 1500);
  }

  function victorySheet(r) {
    const title = cfg.boss ? '¡Jefe derrotado!' : cfg.kind === 'daily' ? '¡Reto diario superado!' : '¡Resuelto!';
    const starEls = [0, 1, 2].map((k) => h('div', { class: 'v-star' + (k < r.stars ? ' earn' : ''), html: UI.star }));
    const scoreV = h('b', {}, '0');
    const objectives = h('div', { class: 'v-obj' },
      obj(true, 'Completar el sudoku'),
      obj(r.perfect, 'Sin errores'),
      obj(r.fast, `Tiempo objetivo ${fmtTime(par)}`));
    const xpFill = h('i', { style: { width: (r.before.into / r.before.need) * 100 + '%' } });
    const nextBtn = [];
    if (cfg.kind === 'level' && cfg.idx < 8) nextBtn.push(h('button', { class: 'btn primary wide', onclick: () => { s.close(); app.replace(() => gameScreen(app, levelConfig(cfg.world, cfg.idx + 1))); } }, 'Siguiente nivel ', h('span', { class: 'ico', html: UI.play })));
    if (cfg.kind === 'free') nextBtn.push(h('button', { class: 'btn primary wide', onclick: () => { s.close(); app.replace(() => gameScreen(app, { ...cfg, seed: 'free:' + Date.now() })); } }, 'Otro igual'));
    const meta = cfg.kind === 'level' ? h('div', { class: 'v-meta' }, h('span', {}, 'Dígito revelado en el mapa'), h('b', { style: { color: vdef.color } }, metaDigit(cfg.world, cfg.idx))) : null;
    const s = sheet(h('div', { class: 'victory', style: { '--wc': vdef.color } },
      h('div', { class: 'v-rays' }),
      h('div', { class: 'v-stars' }, starEls),
      h('h2', {}, title),
      r.record ? h('div', { class: 'chip gold' }, '¡Nuevo récord personal!') : null,
      objectives,
      h('div', { class: 'v-grid' },
        stat('Tiempo', fmtTime(st.time)), stat('Errores', String(st.mistakes)), h('div', { class: 'stat' }, scoreV, h('span', {}, 'Puntos'))),
      meta,
      h('div', { class: 'v-rewards' },
        h('div', { class: 'reward' }, h('span', { class: 'ico', html: UI.coin }), '+' + r.coins),
        h('div', { class: 'reward xp' }, h('span', { class: 'xp-tag' }, 'XP'), '+' + r.xp),
        r.streakInfo ? h('div', { class: 'reward fire' }, h('span', { class: 'ico', html: UI.flame }), r.streakInfo + ' días') : null),
      h('div', { class: 'v-xp' }, h('span', {}, 'Nivel ', h('b', { class: 'lvl-n' }, r.before.lvl)), h('div', { class: 'xpbar' }, xpFill)),
      nextBtn,
      h('button', { class: 'btn wide', onclick: () => { s.close(); app.back(); } }, 'Volver')),
    { dismissable: false, cls: 'victory-panel' });
    starEls.forEach((e, k) => setTimeout(() => {
      e.classList.add('in');
      if (k < r.stars) { sfx.star(k); const b = e.getBoundingClientRect(); burst(b.left + b.width / 2, b.top + b.height / 2, { count: 14, colors: ['#ffd84d', '#fff3b0', '#ffb000'], shape: 'star', size: 9 }); haptic(15); }
    }, 350 + k * 380));
    setTimeout(() => countUp(scoreV, r.finalScore, 1000), 600);
    setTimeout(() => {
      if (r.after.lvl > r.before.lvl) {
        xpFill.style.width = '100%';
        setTimeout(() => {
          s.panel.querySelector('.lvl-n').textContent = r.after.lvl;
          xpFill.style.transition = 'none'; xpFill.style.width = '0%'; void xpFill.offsetWidth;
          xpFill.style.transition = ''; xpFill.style.width = (r.after.into / r.after.need) * 100 + '%';
          sfx.levelUp(); toast(`¡Nivel ${r.after.lvl}!`, 'Has subido de nivel. +1 pista de regalo', 'trophy', 'gold');
          store.update((s2) => { s2.hints++; });
        }, 700);
      } else xpFill.style.width = (r.after.into / r.after.need) * 100 + '%';
      sfx.coin();
    }, 1500);
    r.newAch.forEach((a, k) => setTimeout(() => { toast('Logro: ' + a.name, `${a.desc} +${a.reward} monedas`, a.icon, 'gold'); sfx.coin(); }, 2300 + k * 900));
  }

  function stat(label, value) { return h('div', { class: 'stat' }, h('b', {}, value), h('span', {}, label)); }
  function obj(ok, text) { return h('div', { class: 'obj' + (ok ? ' ok' : '') }, h('span', { class: 'ico', html: ok ? UI.check : UI.close }), text); }

  // ---------- init ----------
  renderHearts(); render(); renderCombo(false); coach();
  if (!store.s.seenRules[cfg.variant] && !(coachStep && cfg.world === 'classic')) {
    store.update((s) => { s.seenRules[cfg.variant] = true; });
    setTimeout(() => { st.paused = true; showRules(cfg.variant, { spec, cta: '¡A jugar!', onClose: () => { st.paused = false; } }); }, 350);
  } else if (coachStep) store.update((s) => { s.seenRules.classic = true; s.tutorialDone = true; });
  if (!resume) persist();
  else toast('Partida reanudada', `${fmtTime(st.time)} jugados`, 'play');

  return {
    el,
    noTabs: true,
    onBack: () => { leave(); return true; },
    destroy() {
      clearInterval(tick);
      document.removeEventListener('visibilitychange', onVis);
      document.removeEventListener('keydown', onKey);
      if (!st.finished) { persist(); save(true); }
    },
  };
}
