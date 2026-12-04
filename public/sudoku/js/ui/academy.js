// Academy: hub (belts + courses), course screen and the interactive lesson
// runner (annotated real boards, tap / digit / quiz exercises, practice).

import { h, UI } from './dom.js';
import { Board } from './board.js';
import { sheet, toast, confetti, burst } from './fx.js';
import { sfx, haptic } from './audio.js';
import { gameScreen } from './game.js';
import { VARIANTS, icon } from '../core/variants.js';
import { store } from '../game/store.js';
import { freeConfig } from '../game/levels.js';
import { checkAchievements } from '../game/achievements.js';
import { COURSES, ALL_LESSONS, lessonById, courseById } from '../academy/lessons.js';
import { makeExample } from '../academy/examples.js';

const LESSON_COINS = 30, LESSON_XP = 60, COURSE_COINS = 100;

export const BELTS = [
  { name: 'Cinturón blanco', color: '#f2f4ff', at: 0 },
  { name: 'Cinturón amarillo', color: '#ffd84d', at: 3 },
  { name: 'Cinturón naranja', color: '#ff9a3d', at: 7 },
  { name: 'Cinturón verde', color: '#4ade80', at: 12 },
  { name: 'Cinturón azul', color: '#4f8cff', at: 18 },
  { name: 'Cinturón marrón', color: '#a8693a', at: 24 },
  { name: 'Cinturón negro', color: '#16161d', at: ALL_LESSONS.length },
];

const acad = () => store.s.academy || {};
const doneCount = () => ALL_LESSONS.filter((l) => acad()[l.id]).length;
export function beltOf(n = doneCount()) {
  let k = 0; BELTS.forEach((b, i) => { if (n >= b.at) k = i; });
  return { belt: BELTS[k], idx: k, next: BELTS[k + 1] || null };
}
const courseDone = (c) => c.lessons.filter((l) => acad()[l.id]).length;
const nextLesson = () => ALL_LESSONS.find((l) => !acad()[l.id]) || null;
const courseIcon = (c, size) => icon(c.variant || 'classic', size);

const GLOSSARY = [
  ['Grupo (unidad)', 'Conjunto de casillas que no puede repetir dígitos: fila, columna, caja y, según la variante, diagonales, ventanas o regiones.'],
  ['Vecinas (peers)', 'Las casillas que comparten algún grupo con una dada. En el clásico, cada casilla tiene 20.'],
  ['Candidato', 'Dígito que todavía puede ir en una casilla. Se anota en pequeño.'],
  ['Único lugar (hidden single)', 'Un dígito que solo cabe en una casilla de un grupo.'],
  ['Única candidata (naked single)', 'Una casilla en la que solo cabe un dígito.'],
  ['Par / trío desnudo', '2 (o 3) casillas de un grupo cuyos candidatos son solo 2 (o 3) dígitos: esos dígitos salen del resto del grupo.'],
  ['Par oculto', '2 dígitos que solo caben en las mismas 2 casillas de un grupo: el resto de candidatos de esas casillas sobra.'],
  ['Apuntadora', 'Un dígito confinado en una línea dentro de una caja: se elimina del resto de la línea.'],
  ['Caja-línea', 'Un dígito confinado en una caja dentro de una línea: se elimina del resto de la caja.'],
  ['X-Wing', 'Rectángulo de un dígito en dos líneas con solo dos posiciones cada una: elimina en las líneas cruzadas.'],
  ['XY-Wing', 'Pivote {A,B} y alas {A,C} y {B,C}: C sale de las casillas que ven a ambas alas.'],
  ['Regla del 45', 'Cada grupo de 9 suma 45. Clave en Killer para calcular casillas interiores y exteriores.'],
  ['Regla negativa', 'En Kropki y Consecutivo, la ausencia de marca también es información.'],
];

// ======================================================================
export function academyScreen(app) {
  const n = doneCount(), total = ALL_LESSONS.length;
  const { belt, next } = beltOf(n);
  const nl = nextLesson();
  const prog = next ? (n - belt.at) / (next.at - belt.at) : 1;

  const hero = h('div', { class: 'ac-hero' },
    h('div', { class: 'ac-belt', style: { '--belt': belt.color } }, h('i'), h('i'), h('i')),
    h('div', { class: 'ac-hero-txt' },
      h('div', { class: 'kicker' }, 'Academia Odisea'),
      h('b', {}, belt.name),
      h('div', { class: 'progress' }, h('i', { style: { width: Math.round(prog * 100) + '%' } })),
      h('small', {}, next ? `${n}/${total} lecciones · ${next.at - n} para el ${next.name.toLowerCase()}` : '¡Has completado toda la academia!')));

  const cont = nl ? h('button', { class: 'continue ac-next', style: { '--wc': nl.course.color }, onclick: () => openLesson(app, nl.id) },
    h('div', { class: 'continue-ico', html: courseIcon(nl.course, 26) }),
    h('div', { class: 'continue-txt' }, h('small', {}, n ? 'Siguiente lección' : 'Empieza aquí'), h('b', {}, nl.title), h('small', { class: 'ac-sub' }, `${nl.course.name} · ${nl.min} min`)),
    h('span', { class: 'play-dot', html: UI.play })) : null;

  const section = (title, group) => h('section', { class: 'ac-sec' },
    h('div', { class: 'sec-head' }, h('h3', {}, title)),
    h('div', { class: 'ac-courses' }, COURSES.filter((c) => c.group === group).map((c) => {
      const d = courseDone(c), t = c.lessons.length;
      return h('button', { class: 'ac-course' + (d === t ? ' done' : ''), style: { '--wc': c.color }, onclick: () => { sfx.tap(); app.push(() => courseScreen(app, c.id)); } },
        h('div', { class: 'ac-c-ico', html: courseIcon(c, 30) }),
        h('div', { class: 'ac-c-txt' }, h('b', {}, c.name), h('small', {}, c.desc)),
        h('div', { class: 'ac-c-prog' }, d === t ? h('span', { class: 'ico', html: UI.check }) : h('span', {}, `${d}/${t}`)));
    })));

  const gloss = h('section', { class: 'ac-sec' },
    h('div', { class: 'sec-head' }, h('h3', {}, 'Glosario')),
    h('div', { class: 'ac-gloss' }, GLOSSARY.map(([t, d]) => h('details', {}, h('summary', {}, t), h('p', {}, d)))));

  const el = h('div', { class: 'screen academy-screen' },
    h('div', { class: 'scroll' },
      h('div', { class: 'ac-title' }, h('span', { class: 'ico', html: UI.cap }), h('h1', {}, 'Academia')),
      hero, cont,
      section('Sudoku clásico', 'clasico'),
      section('Variantes', 'variantes'),
      gloss,
      h('p', { class: 'map-hint' }, 'Cada ejercicio sale de un sudoku real generado al momento: pulsa «Otro ejemplo» para practicar sin fin.')));
  return { el, scrollEl: el.querySelector('.scroll') };
}

// ======================================================================
export function courseScreen(app, id) {
  const c = courseById(id);
  const firstOpen = c.lessons.find((l) => !acad()[l.id]);
  const el = h('div', { class: 'screen course-screen', style: { '--wc': c.color } },
    h('div', { class: 'topbar' },
      h('button', { class: 'icon-btn', html: UI.back, 'aria-label': 'Volver', onclick: () => app.back() }),
      h('div', { class: 'tb-title' }, 'Academia'),
      h('div', { class: 'tb-right' }, `${courseDone(c)}/${c.lessons.length}`)),
    h('div', { class: 'scroll' },
      h('div', { class: 'world-hero' },
        h('div', { class: 'wh-ico', html: courseIcon(c, 56) }),
        h('div', { class: 'kicker' }, c.group === 'clasico' ? 'Sudoku clásico' : 'Variante'),
        h('h1', {}, c.name),
        h('p', { class: 'ac-desc' }, c.desc)),
      h('div', { class: 'ac-lessons' }, c.lessons.map((l, k) => {
        const done = acad()[l.id];
        return h('button', { class: 'ac-lesson' + (done ? ' done' : '') + (l === firstOpen ? ' next' : ''), onclick: () => openLesson(app, l.id) },
          h('span', { class: 'ac-l-num' }, done ? h('span', { class: 'ico', html: UI.check }) : k + 1),
          h('span', { class: 'ac-l-txt' }, h('b', {}, l.title), h('small', {}, `${l.steps.length} pasos · ${l.min} min`)),
          h('span', { class: 'ac-l-go', html: UI.play }));
      })),
      c.variant && c.variant !== 'chaos' ? h('button', { class: 'btn wide', onclick: () => playFree(app, c.variant, 0) }, h('span', { class: 'ico', html: UI.dice }), `Partida libre de ${VARIANTS[c.variant].name}`) : null));
  return { el, scrollEl: el.querySelector('.scroll'), noTabs: true };
}

function playFree(app, variant, difficulty, size) {
  const v = VARIANTS[variant];
  const sz = size === 6 && !v.small ? 9 : size || (v.small ? 6 : 9);
  sfx.whoosh();
  app.push(() => gameScreen(app, freeConfig(variant, difficulty, sz), null));
}

export function openLesson(app, id) {
  sfx.whoosh();
  const run = { step: 0, ex: null, exKey: null, seed: Math.floor(Math.random() * 100000), solved: {}, misses: 0, sel: [] };
  app.push(() => lessonScreen(app, id, run));
}

// ======================================================================
// Lesson runner. `run` lives outside the factory so the lesson survives
// being remounted (e.g. after a practice game).
function lessonScreen(app, id, run) {
  const L = lessonById(id);
  const steps = L.steps;
  let board = null, boardSpec = null;

  const segs = h('div', { class: 'ls-segs' }, steps.map(() => h('i')));
  const boardWrap = h('div', { class: 'ls-board' });
  const titleEl = h('h2', { class: 'ls-title' });
  const textEl = h('div', { class: 'ls-text' });
  const interact = h('div', { class: 'ls-interact' });
  const feedback = h('div', { class: 'ls-feedback' });
  const footer = h('div', { class: 'ls-footer' });
  const scroll = h('div', { class: 'scroll ls-scroll' }, titleEl, boardWrap, textEl, interact, feedback);

  const el = h('div', { class: 'screen lesson-screen', style: { '--wc': L.course.color } },
    h('div', { class: 'topbar' },
      h('button', { class: 'icon-btn', html: UI.close, 'aria-label': 'Salir', onclick: () => app.back() }),
      segs,
      h('div', { class: 'tb-right ls-count' })),
    scroll, footer);

  const val = (x) => (typeof x === 'function' ? x(run.ex) : x);

  function ensureExample(step, fresh = false) {
    if (!step.ex && !fresh) return;
    const [key, arg] = fresh ? [run.exKey, run.exArg] : Array.isArray(step.ex) ? step.ex : [step.ex];
    run.seed += 1;
    try { run.ex = makeExample(key, run.seed, arg); run.exKey = key; run.exArg = arg; }
    catch (e) { console.warn(e); }
  }

  // which ex-step introduced the current example (for "Otro ejemplo")
  function needsBoard(step) {
    return run.ex && (step.ex || step.anno || ['tap', 'digit'].includes(step.t) || (step.t === 'quiz' && step.q && typeof step.q === 'function') || (step.t === 'read' && hasBoardContext()));
  }
  function hasBoardContext() {
    // keep the board for read steps that follow a board step and use the example in their text
    const s = steps[run.step];
    return typeof s.text === 'function';
  }

  function drawBoard(anno) {
    const ex = run.ex;
    if (!ex) return;
    if (boardSpec !== ex.spec) {
      board = new Board(ex.spec, { onCell: (i) => onCell(i) });
      boardSpec = ex.spec;
      boardWrap.textContent = '';
      boardWrap.appendChild(board.svg);
    }
    const N = ex.spec.n * ex.spec.n;
    board.update({
      values: ex.values, givens: ex.givens,
      notes: ex.showNotes ? ex.notes : new Array(N).fill(0),
      wrong: new Uint8Array(N), selected: -1, highlight: false,
    });
    board.annotate(anno || {});
  }

  function stepAnno(step, extra) {
    const base = step.anno ? val(step.anno) : {};
    if (!extra) return base;
    return { ...base, ...extra, rings: [...(base.rings || []), ...(extra.rings || [])] };
  }

  function render(fresh = false) {
    const step = steps[run.step];
    if (fresh || !run.solved[run.step + ':' + run.seed]) { /* keep */ }
    if (step.ex && !run.made?.[run.step]) { ensureExample(step); run.made = { ...(run.made || {}), [run.step]: run.seed }; }
    run.misses = 0; run.sel = []; run.done = step.t === 'read' || step.t === 'practice';
    [...segs.children].forEach((s, k) => s.className = k < run.step ? 'on' : k === run.step ? 'cur' : '');
    el.querySelector('.ls-count').textContent = `${run.step + 1}/${steps.length}`;
    titleEl.textContent = step.title || '';
    textEl.innerHTML = '';
    interact.textContent = ''; feedback.textContent = ''; feedback.className = 'ls-feedback';

    const showBoard = needsBoard(step);
    boardWrap.style.display = showBoard ? '' : 'none';
    if (showBoard) drawBoard(stepAnno(step)); else { boardSpec = null; board = null; boardWrap.textContent = ''; }

    if (step.t === 'read') textEl.innerHTML = val(step.text) || '';
    else if (step.t === 'tap' || step.t === 'digit') textEl.innerHTML = val(step.prompt);
    else if (step.t === 'quiz') { textEl.innerHTML = val(step.q); renderQuiz(step); }
    else if (step.t === 'practice') renderPractice(step);

    if (step.t === 'digit') renderPad(step);
    if (step.t === 'tap' && step.multi) interact.appendChild(h('button', { class: 'btn wide primary ls-check', onclick: () => checkMulti(step) }, 'Comprobar'));
    if (step.t === 'tap' && !step.multi) interact.appendChild(h('p', { class: 'ls-hint-line' }, 'Toca la casilla en el tablero.'));
    renderFooter();
    scroll.scrollTop = 0;
  }

  function renderFooter() {
    const step = steps[run.step];
    footer.textContent = '';
    const canOther = run.exKey && !['anatomy', 'variantBoard', 'notesBoard'].includes(run.exKey) && ['tap', 'digit', 'quiz', 'read'].includes(step.t) && run.ex && boardWrap.style.display !== 'none';
    if (canOther) footer.appendChild(h('button', { class: 'btn ls-other', onclick: () => { sfx.tap(); ensureExample(step, true); render(); } }, h('span', { class: 'ico', html: UI.dice }), 'Otro ejemplo'));
    const last = run.step === steps.length - 1;
    const label = !run.done ? (step.t === 'practice' ? 'Saltar' : 'Responde para seguir') : last ? 'Terminar lección' : 'Continuar';
    footer.appendChild(h('button', { class: 'btn primary big ls-continue' + (run.done ? '' : ' disabled'), onclick: () => advance() }, label));
  }

  function advance() {
    const step = steps[run.step];
    if (!run.done && step.t !== 'practice') { sfx.error(); haptic(15); return; }
    sfx.tap(); haptic(5);
    if (run.step === steps.length - 1) { complete(); return; }
    run.step++;
    render();
  }

  function success(step, msg, anno) {
    run.done = true;
    sfx.group(); haptic([8, 30, 12]);
    feedback.className = 'ls-feedback ok';
    feedback.innerHTML = `<span class="ico">${UI.check}</span><div><b>${['¡Correcto!', '¡Muy bien!', '¡Exacto!', '¡Perfecto!'][run.seed % 4]}</b><p>${msg || ''}</p></div>`;
    if (board && anno) board.annotate(anno);
    interact.querySelectorAll('button').forEach((b) => (b.disabled = true));
    const r = feedback.getBoundingClientRect();
    burst(r.left + 30, r.top + 20, { count: 12, colors: ['#4ade80', '#ffc83d', '#fff'] });
    renderFooter();
    requestAnimationFrame(() => feedback.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
  }

  function failure(step) {
    run.misses++;
    sfx.error(); haptic([20, 40, 20]);
    boardWrap.classList.remove('shake'); void boardWrap.offsetWidth; boardWrap.classList.add('shake');
    feedback.className = 'ls-feedback bad';
    const hintTxt = run.misses === 1 ? 'No es correcto. Fíjate en las marcas que acabo de añadir.' : 'Sigue intentándolo, o mira la solución.';
    feedback.innerHTML = `<span class="ico">${UI.close}</span><div><b>Casi</b><p>${step.t === 'quiz' ? 'Esa no es. Piénsalo otra vez.' : hintTxt}</p></div>`;
    if (step.hint && board) board.annotate(stepAnno(step, val(step.hint)));
    if (run.misses >= 2 && !feedback.querySelector('.ls-sol')) {
      feedback.appendChild(h('button', { class: 'btn small ls-sol', onclick: () => reveal(step) }, 'Ver solución'));
    }
  }

  function reveal(step) {
    const ans = step.t === 'quiz' ? null : val(step.answer);
    if (step.t === 'tap') {
      const anno = step.after ? val(step.after) : stepAnno(step, { rings: [{ cells: ans, tone: 'good' }] });
      success(step, 'Esta era la respuesta. ' + (val(step.ok) || ''), anno);
    } else if (step.t === 'digit') {
      success(step, `La respuesta es ${ans}. ` + (val(step.ok) || ''), stepAnno(step, { labels: [{ cell: run.ex.cell, text: ans, tone: 'good' }] }));
    }
  }

  // ---- tap ----
  function onCell(i) {
    const step = steps[run.step];
    if (step.t !== 'tap' || run.done) return;
    const ans = val(step.answer);
    if (!step.multi) {
      if (ans.includes(i)) {
        const anno = step.after ? val(step.after) : stepAnno(step, { rings: [{ cells: step.any ? [i] : ans, tone: 'good' }], labels: run.ex.d && !step.any ? [{ cell: i, text: run.ex.d, tone: 'good' }] : [] });
        success(step, val(step.ok), anno);
        if (board) board.pop?.(i);
      } else {
        failure(step);
        board.annotate(stepAnno(step, { ...(step.hint && run.misses >= 1 ? val(step.hint) : {}), rings: [{ cells: [i], tone: 'bad' }] }));
      }
      return;
    }
    sfx.select(); haptic(4);
    run.sel = run.sel.includes(i) ? run.sel.filter((x) => x !== i) : [...run.sel, i];
    board.annotate(stepAnno(step, { ...(run.misses && step.hint ? val(step.hint) : {}), rings: [{ cells: run.sel, tone: 'focus' }] }));
    const chk = interact.querySelector('.ls-check');
    if (chk) chk.textContent = run.sel.length ? `Comprobar (${run.sel.length})` : 'Comprobar';
  }

  function checkMulti(step) {
    if (run.done) return;
    const ans = val(step.answer);
    const ok = run.sel.length === ans.length && ans.every((c) => run.sel.includes(c));
    if (ok) success(step, val(step.ok), step.after ? val(step.after) : stepAnno(step, { rings: [{ cells: ans, tone: 'good' }] }));
    else {
      failure(step);
      const extra = run.sel.length > ans.length ? ' Has marcado de más.' : run.sel.length < ans.length ? ` Faltan casillas: son ${ans.length}.` : '';
      if (extra) feedback.querySelector('p').textContent += extra;
      board.annotate(stepAnno(step, { ...(step.hint ? val(step.hint) : {}), rings: [{ cells: run.sel, tone: 'focus' }] }));
    }
  }

  // ---- digit ----
  function renderPad(step) {
    const n = run.ex.spec.n;
    const pad = h('div', { class: 'ls-pad' });
    for (let d = 1; d <= n; d++) {
      const b = h('button', { class: 'ls-pad-btn' }, d);
      b.addEventListener('click', () => {
        if (run.done) return;
        if (d === val(step.answer)) {
          b.classList.add('ok');
          success(step, val(step.ok), stepAnno(step, { labels: [{ cell: run.ex.cell, text: d, tone: 'good' }], rings: [{ cells: [run.ex.cell], tone: 'good' }] }));
        } else { b.classList.add('no'); b.disabled = true; failure(step); }
      });
      pad.appendChild(b);
    }
    interact.appendChild(pad);
  }

  // ---- quiz ----
  function renderQuiz(step) {
    const options = step.options || run.ex?.options || [];
    const answer = step.answer ?? run.ex?.answerIdx ?? 0;
    const box = h('div', { class: 'ls-quiz' });
    options.forEach((o, k) => {
      const b = h('button', { class: 'ls-opt' }, h('span', { class: 'ls-opt-l' }, 'ABCD'[k]), h('span', { html: String(o) }));
      b.addEventListener('click', () => {
        if (run.done) return;
        if (k === answer) { b.classList.add('ok'); success(step, val(step.explain)); }
        else {
          b.classList.add('no'); b.disabled = true; failure(step);
          if (run.misses >= 2) { box.children[answer].classList.add('ok'); success(step, 'La correcta era la marcada en verde. ' + (val(step.explain) || '')); }
        }
      });
      box.appendChild(b);
    });
    interact.appendChild(box);
  }

  // ---- practice ----
  function renderPractice(step) {
    const v = VARIANTS[step.variant];
    textEl.innerHTML = step.text || '';
    interact.appendChild(h('div', { class: 'ls-practice', style: { '--wc': v.color } },
      h('div', { class: 'ls-pr-ico', html: icon(step.variant, 40) }),
      h('div', {}, h('small', {}, 'Práctica opcional'), h('b', {}, v.name)),
      h('button', { class: 'btn primary', onclick: () => { run.done = true; renderFooter(); playFree(app, step.variant, step.difficulty, step.size); } }, h('span', { class: 'ico', html: UI.play }), 'Jugar')));
  }

  // ---- completion ----
  function complete() {
    const first = !acad()[L.id];
    const beltBefore = beltOf().idx;
    let courseBonus = false;
    const fresh = [];
    store.update((s) => {
      s.academy = s.academy || {};
      if (first) {
        s.academy[L.id] = Date.now();
        s.coins += LESSON_COINS; s.xp += LESSON_XP;
        if (L.course.lessons.every((l) => s.academy[l.id])) { courseBonus = true; s.coins += COURSE_COINS; }
      }
      fresh.push(...checkAchievements(s, null));
    });
    const after = beltOf();
    const newBelt = after.idx > beltBefore;
    confetti(newBelt ? 2200 : 1200);
    sfx.win();
    const idx = L.course.lessons.findIndex((l) => l.id === L.id);
    const nextL = L.course.lessons[idx + 1] || nextLesson();
    let s;
    s = sheet(h('div', { class: 'ac-done', style: { '--wc': L.course.color } },
      h('div', { class: 'ac-done-ico', html: UI.cap }),
      h('div', { class: 'kicker' }, L.course.name),
      h('h2', {}, '¡Lección completada!'),
      h('p', { class: 'ac-done-t' }, L.title),
      first ? h('div', { class: 'ac-rewards' },
        h('span', { class: 'chip gold' }, h('span', { class: 'ico', html: UI.coin }), `+${LESSON_COINS + (courseBonus ? COURSE_COINS : 0)}`),
        h('span', { class: 'chip' }, `+${LESSON_XP} XP`)) : h('p', { class: 'ac-sub' }, 'Repaso completado. ¡La práctica hace al maestro!'),
      courseBonus ? h('div', { class: 'ac-banner' }, `Curso «${L.course.name}» terminado: +${COURSE_COINS} monedas extra`) : null,
      newBelt ? h('div', { class: 'ac-banner belt', style: { '--belt': after.belt.color } }, h('div', { class: 'ac-belt mini' }, h('i'), h('i'), h('i')), `¡Nuevo ${after.belt.name.toLowerCase()}!`) : null,
      nextL ? h('button', { class: 'btn primary wide big', onclick: () => { s.close(); app.replace(() => lessonScreen(app, nextL.id, { step: 0, ex: null, exKey: null, seed: Math.floor(Math.random() * 100000), solved: {}, misses: 0, sel: [] })); } }, h('span', { class: 'ico', html: UI.play }), 'Siguiente: ' + nextL.title) : null,
      h('button', { class: 'btn ghost wide', onclick: () => { s.close(); app.back(); } }, 'Volver al curso')), { dismissable: false });
    fresh.forEach((a, k) => setTimeout(() => toast('Logro: ' + a.name, `+${a.reward} monedas`, a.icon, 'gold'), 700 + k * 700));
  }

  render();
  el.__lesson = { run, L, get board() { return board; } }; // inspection hook (tests)
  return { el, scrollEl: scroll, noTabs: true };
}
