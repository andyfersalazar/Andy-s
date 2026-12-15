{
/* ============================================================
   Gambito — juego y aprendizaje de ajedrez
   ============================================================ */
const E = createEngine();
const D = DATA;
const PZ = PUZZLES;
const GL = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟︎' };
const glyph = c => GL[c.toLowerCase()];
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const wait = ms => new Promise(r => setTimeout(r, ms));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const dayStr = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
function seeded(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; }; }
const pick = a => a[Math.random() * a.length | 0];

/* ---------- Iconos (trazos estilo sistema) ---------- */
const I = {
  home: '<path d="M3.5 10.2 12 3.5l8.5 6.7V19a1.5 1.5 0 0 1-1.5 1.5h-4.2v-5.8H9.2v5.8H5A1.5 1.5 0 0 1 3.5 19z"/>',
  play: '<path d="M7.5 5.2v13.6a1 1 0 0 0 1.5.86l10.6-6.8a1 1 0 0 0 0-1.72L9 4.34a1 1 0 0 0-1.5.86z"/>',
  learn: '<path d="M12 6.5C10 5 7.5 4.5 4 4.5v13c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2v-13c-3.5 0-6 .5-8 2z"/><path d="M12 6.5v13"/>',
  bolt: '<path d="M13.5 2.5 4.5 13.5h6.5l-1 8 9-11h-6.5z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1.4-3.8 4.2-5.6 7.5-5.6s6.1 1.8 7.5 5.6"/>',
  fire: '<path d="M12 22c4.3 0 7.5-2.9 7.5-7.2 0-3.9-2.6-6.4-4.3-9.9-.4 1.9-1.3 3.4-2.7 4.3-.2-3-1.8-5.6-4-7.2.2 3.4-1.4 5.6-2.9 7.6C4.4 11.2 4.5 12.8 4.5 14.8 4.5 19.1 7.7 22 12 22z"/>',
  gem: '<path d="M6.5 3.5h11l4 5.5L12 21 2.5 9z"/>',
  star: '<path d="M12 2.8l2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3l-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  flip: '<path d="M7 4v16M7 4 4 7M7 4l3 3M17 20V4M17 20l-3-3M17 20l3-3"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  check: '<path d="M5 12.5 10 17.5 19 7"/>',
  heart: '<path d="M12 21s-7.5-4.6-9.5-9.3C1 8.2 3.2 4.5 6.8 4.5c2.2 0 3.6 1.2 5.2 3 1.6-1.8 3-3 5.2-3 3.6 0 5.8 3.7 4.3 7.2C19.5 16.4 12 21 12 21z"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12h.01"/>',
  chev: '<path d="M9 5l7 7-7 7"/>',
  sound: '<path d="M4 9.5v5h4l5 4v-13l-5 4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  vib: '<rect x="7.5" y="3.5" width="9" height="17" rx="2"/><path d="M3.5 8v8M20.5 8v8"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  grid: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 12h16M12 4v16"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  shield: '<path d="M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6z"/>',
  snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/>',
  crown: '<path d="M3 8.5l4.5 3.8L12 5l4.5 7.3L21 8.5 19.2 19H4.8z"/>',
  chest: '<rect x="3" y="9.5" width="18" height="11" rx="2"/><path d="M3 13.5h18M4.5 9.5C5 6.5 8 4.5 12 4.5s7 2 7.5 5M10.5 13.5v3h3v-3"/>',
  users: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c1-3.3 3.4-5 6.5-5s5.5 1.7 6.5 5"/><path d="M15.5 5.2a3.5 3.5 0 0 1 0 6.6M18 15.4c1.7.7 2.9 2.2 3.5 4.6"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>'
};
const FILLED = new Set(['fire', 'gem', 'star', 'heart', 'crown']);
const ic = (n, cls = '') => `<svg class="i ${FILLED.has(n) ? 'f ' : ''}${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;

/* ---------- Estado persistente ---------- */
const KEY = 'gambito-ajedrez-v1';
function fresh() {
  return {
    v: 1, onboard: false, name: '', avatar: 'n', xp: 0, level: 1, gems: 120,
    elo: 600, peak: 600, eloHist: [600], prov: 5, shield: 0,
    games: 0, wins: 0, draws: 0, losses: 0, wstreak: 0, bestW: 0,
    streak: 0, bestStreak: 0, lastDay: null, days: [], freezes: 0,
    pz: { elo: 800, solved: 0, failed: 0, run: 0, best: 0, seen: [], rush: 0, daily: null, hist: [800] },
    lessons: {}, bots: {}, ach: {},
    q: { day: null, ids: [], p: {}, done: {}, chest: false },
    theme: 'clasico', owned: ['clasico'],
    set: { sound: true, haptics: true, legal: true, coords: true },
    firstWin: null
  };
}
function merge(a, b) {
  for (const k in b) {
    if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) merge(a[k], b[k]);
    else a[k] = b[k];
  }
  return a;
}
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return merge(fresh(), s); } catch (e) { } return fresh(); }
let S = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }

/* ---------- Progresión ---------- */
const need = l => Math.round(60 + 40 * Math.pow(l, 1.45));
const titleOf = l => { let t = D.titles[0][1]; for (const [lv, n] of D.titles) if (l >= lv) t = n; return t; };
const leagueIdx = e => { let i = 0; D.leagues.forEach((L, k) => { if (e >= L.min) i = k; }); return i; };
const league = e => D.leagues[leagueIdx(e)];
const nextLeague = e => D.leagues[leagueIdx(e) + 1];
const theme = id => D.themes.find(t => t.id === id) || D.themes[0];
const TIER = [['Común', '#7ee2a8', '#1e9e5a'], ['Raro', '#7cd3ff', '#0a84ff'], ['Épico', '#d1b3ff', '#7b4be8'], ['Legendario', '#ffe27a', '#e09b00']];
const AVATARS = [['p', 1], ['n', 1], ['b', 3], ['r', 5], ['q', 8], ['k', 12]];
const kFactor = () => S.prov > 0 ? 50 : S.elo < 1200 ? 36 : S.elo < 1800 ? 28 : 20;
const eloDelta = (opp, score) => { const ex = 1 / (1 + Math.pow(10, (opp - S.elo) / 400)); let d = Math.round(kFactor() * (score - ex)); if (score === 1 && d < 2) d = 2; return d; };

let hold = false;
const queue = [];
let running = false;
function enqueue(fn) { queue.push(fn); runQueue(); }
async function runQueue() {
  if (running || hold) return;
  running = true;
  while (queue.length && !hold) { const fn = queue.shift(); await fn(); }
  running = false;
  refresh();
}

function touchDay() {
  const t = dayStr();
  if (S.lastDay === t) return;
  if (S.lastDay) {
    const gap = dayDiff(S.lastDay, t);
    if (gap === 1) S.streak++;
    else if (gap > 1) {
      const miss = gap - 1;
      if (S.freezes >= miss && S.streak > 0) { S.freezes -= miss; S.streak++; toast(`Protector de racha usado (${miss})`, 'snow', '#9ff3ff', '#0f8fb3'); }
      else S.streak = 1;
    }
  } else S.streak = 1;
  S.lastDay = t;
  S.days.push(t); S.days = S.days.slice(-60);
  S.bestStreak = Math.max(S.bestStreak, S.streak);
  if (S.streak > 1) setTimeout(() => toast(`¡Racha de ${S.streak} días!`, 'fire', '#ffb340', '#ff6a00'), 500);
  checkAch();
}
function streakShown() {
  if (!S.lastDay) return 0;
  const gap = dayDiff(S.lastDay, dayStr());
  if (gap <= 1) return S.streak;
  return S.freezes >= gap - 1 ? S.streak : 0;
}

function addXP(n) {
  n = Math.round(n);
  if (n <= 0) return;
  touchDay();
  S.xp += n;
  floaty(`+${n} XP`);
  while (S.xp >= need(S.level)) {
    S.xp -= need(S.level);
    S.level++;
    const lv = S.level, gems = 20 + lv * 5;
    S.gems += gems;
    const th = D.themes.filter(t => t.lvl === lv && !S.owned.includes(t.id));
    th.forEach(t => S.owned.push(t.id));
    const av = AVATARS.filter(a => a[1] === lv);
    enqueue(() => levelModal(lv, gems, th, av));
  }
  checkAch();
  save();
}
function addGems(n) { S.gems += n; save(); }

function quests() {
  const t = dayStr();
  if (S.q.day !== t) {
    const r = seeded('q' + t), pool = D.quests.slice(), ids = [];
    while (ids.length < 3) ids.push(pool.splice(Math.floor(r() * pool.length), 1)[0].id);
    S.q = { day: t, ids, p: {}, done: {}, chest: false };
    save();
  }
  return S.q.ids.map(id => D.quests.find(q => q.id === id));
}
function qev(ev, n = 1) {
  for (const q of quests()) {
    if (q.ev !== ev || S.q.done[q.id]) continue;
    S.q.p[q.id] = q.max ? Math.max(S.q.p[q.id] || 0, n) : (S.q.p[q.id] || 0) + n;
    if (S.q.p[q.id] >= q.goal) {
      S.q.done[q.id] = 1;
      S.gems += q.gems;
      toast(`Misión: ${q.txt}`, 'check', '#4be37a', '#20b24c');
      sfx('coin');
      addXP(q.xp);
    }
  }
  save();
}
const chestReady = () => quests().every(q => S.q.done[q.id]) && !S.q.chest;

function unlock(id) {
  if (S.ach[id]) return;
  const a = D.achievements.find(x => x.id === id);
  if (!a) return;
  S.ach[id] = dayStr();
  S.gems += [10, 25, 50, 100][a.tier];
  const t = TIER[a.tier];
  toast(`Logro ${t[0].toLowerCase()}: ${a.name}`, 'trophy', t[1], t[2]);
  sfx('ach');
  save();
}
function checkAch() {
  const c = (ok, id) => { if (ok) unlock(id); };
  c(S.games >= 1, 'first_game'); c(S.wins >= 1, 'first_win'); c(S.wins >= 10, 'wins10'); c(S.wins >= 50, 'wins50');
  c(S.bestW >= 3, 'wstreak3'); c(S.bestW >= 5, 'wstreak5'); c(S.draws >= 1, 'draw');
  c(S.bestStreak >= 3, 'streak3'); c(S.bestStreak >= 7, 'streak7'); c(S.bestStreak >= 30, 'streak30');
  c(S.pz.solved >= 10, 'puz10'); c(S.pz.solved >= 50, 'puz50'); c(S.pz.solved >= 200, 'puz200');
  c(S.pz.rush >= 10, 'rush10'); c(S.pz.rush >= 20, 'rush20');
  c(S.level >= 5, 'lvl5'); c(S.level >= 10, 'lvl10'); c(S.level >= 25, 'lvl25');
  c(S.peak >= 1000, 'elo1000'); c(S.peak >= 1400, 'elo1400'); c(S.peak >= 1900, 'elo1900');
  c(D.units[0].lessons.every(l => S.lessons[l.id]), 'unit1');
  c(allLessons().every(l => S.lessons[l.id]), 'course');
  c(allLessons().every(l => S.lessons[l.id] >= 3), 'stars');
  c(D.bots.every(b => S.bots[b.id] && S.bots[b.id].w), 'all_bots');
}
const allLessons = () => D.units.flatMap(u => u.lessons.map(l => Object.assign(l, { unit: u })));
const botUnlocked = i => i === 0 || !!(S.bots[D.bots[i - 1].id] && S.bots[D.bots[i - 1].id].w) || S.elo >= D.bots[i].elo - 100;
function recommendedBot() {
  let best = D.bots[0];
  D.bots.forEach((b, i) => { if (botUnlocked(i) && b.elo <= S.elo + 150) best = b; });
  return best;
}
function nextLesson() { return allLessons().find(l => !S.lessons[l.id]) || null; }
function lessonUnlocked(l) { const all = allLessons(), i = all.indexOf(l); return i === 0 || !!S.lessons[all[i - 1].id]; }

/* ---------- Sonido y hápticos ---------- */
let AC = null, NOISE = null;
function ac() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (AC.state === 'suspended') AC.resume().catch(() => { });
  return AC;
}
function tone(f, d = .12, type = 'sine', v = .12, delay = 0, slide) {
  const a = ac(); if (!a || !S.set.sound) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + .03);
}
function knock(v = .3, f = 1200, delay = 0) {
  const a = ac(); if (!a || !S.set.sound) return;
  if (!NOISE) { NOISE = a.createBuffer(1, a.sampleRate * .15, a.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 6); }
  const t = a.currentTime + delay, s = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain();
  s.buffer = NOISE; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 1.4; g.gain.value = v;
  s.connect(bp).connect(g).connect(a.destination); s.start(t);
  tone(f / 6, .06, 'sine', v * .5, delay);
}
const SFX = {
  move: () => knock(.5, 1500), cap: () => { knock(.7, 800); tone(150, .1, 'triangle', .1); },
  check: () => { knock(.4, 1400); tone(880, .08, 'square', .035, .02); tone(1320, .14, 'square', .03, .1); },
  ok: () => { tone(660, .1, 'sine', .13); tone(990, .2, 'sine', .13, .08); },
  bad: () => tone(240, .25, 'sawtooth', .05, 0, 120),
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .35, 'triangle', .11, i * .1)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, .35, 'triangle', .09, i * .14)),
  lvl: () => [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .28, 'triangle', .1, i * .075)),
  coin: () => { tone(1318, .07, 'square', .045); tone(1760, .2, 'square', .045, .07); },
  ach: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, .22, 'sine', .1, i * .06)),
  star: () => tone(1100 + Math.random() * 500, .18, 'sine', .11, 0, 2200),
  tap: () => tone(700, .035, 'sine', .05),
  tick: () => tone(1800, .03, 'square', .03)
};
const sfx = n => { try { SFX[n] && SFX[n](); } catch (e) { } };
const haptic = (p = 10) => { if (S.set.haptics && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { } };

/* ---------- Efectos: toasts, flotantes, confeti ---------- */
function toast(txt, icon = 'star', c1 = '#ffd60a', c2 = '#ff9f0a') {
  const host = $('.toasts');
  while (host.children.length > 2) host.firstChild.remove();
  const el = document.createElement('div');
  el.className = 'toast glass thick';
  el.innerHTML = `<span class="ti" style="--c1:${c1};--c2:${c2}">${ic(icon)}</span><span>${esc(txt)}</span>`;
  host.append(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 2800);
}
function floaty(txt, x = innerWidth / 2, y = innerHeight * .42) {
  const el = document.createElement('div');
  el.className = 'floaty'; el.textContent = txt;
  el.style.left = x + 'px'; el.style.top = y + 'px';
  document.body.append(el);
  setTimeout(() => el.remove(), 1400);
}
function confetti(n = 150) {
  if (reduced) return;
  const c = document.createElement('canvas'); c.className = 'confetti'; document.body.append(c);
  const dpr = Math.min(2, devicePixelRatio || 1), W = c.width = innerWidth * dpr, H = c.height = innerHeight * dpr, x = c.getContext('2d');
  const cols = ['#0a84ff', '#30d158', '#ffd60a', '#ff9f0a', '#ff375f', '#bf5af2', '#64d2ff', '#ffffff'];
  const P = Array.from({ length: n }, () => ({ x: W / 2 + (Math.random() - .5) * W * .2, y: H * .4, vx: (Math.random() - .5) * 22 * dpr, vy: (-Math.random() * 20 - 6) * dpr, r: Math.random() * 6, vr: (Math.random() - .5) * .35, w: (6 + Math.random() * 6) * dpr, h: (9 + Math.random() * 9) * dpr, c: pick(cols) }));
  let f = 0;
  (function tick() {
    x.clearRect(0, 0, W, H);
    for (const p of P) {
      p.vy += .5 * dpr; p.vx *= .985; p.vy *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)) + 1); x.restore();
    }
    if (++f < 220) requestAnimationFrame(tick); else c.remove();
  })();
}

/* ---------- Hojas y modales ---------- */
function sheet(html, { center = false, onClose, lock = false } = {}) {
  const s = document.createElement('div');
  s.className = 'scrim' + (center ? ' c' : '');
  s.innerHTML = `<div class="${center ? 'modal' : 'sheet'} glass thick" role="dialog" aria-modal="true">${center ? '' : '<div class="grab"></div>'}${html}</div>`;
  document.body.append(s);
  let closed = false;
  s.close = () => new Promise(r => {
    if (closed) return r(); closed = true;
    s.classList.add('out');
    setTimeout(() => { s.remove(); onClose && onClose(); r(); }, 280);
  });
  s.addEventListener('click', e => { if (e.target === s && !lock) s.close(); });
  return s;
}
const modal = (html, setup) => new Promise(res => { const s = sheet(html, { center: true, onClose: res, lock: true }); setup && setup(s); });

function levelModal(lv, gems, th, av) {
  sfx('lvl'); haptic([20, 40, 20, 40, 60]); confetti();
  return modal(`<div class="burst"><div class="bignum num">${lv}</div></div>
    <h2>¡Subes de nivel!</h2><p>Ahora eres <b>${titleOf(lv)}</b>. Sigue así.</p>
    <div class="rewards"><span class="rw">${ic('gem', 'c-gem')}+${gems}</span>
    ${th.map(t => `<span class="rw">${ic('grid')}Tablero ${esc(t.name)}</span>`).join('')}
    ${av.map(a => `<span class="rw"><span style="font-family:var(--chess);font-size:18px">${glyph(a[0])}</span>Nuevo avatar</span>`).join('')}</div>
    <button class="btn pri tint wide" data-close>Continuar</button>`, s => $('[data-close]', s).onclick = () => s.close());
}
function promoModal(L) {
  sfx('win'); haptic([30, 50, 30]); confetti(200);
  return modal(`<div class="burst">${emblem(L, 'lg')}</div><h2>¡Ascenso a ${L.name}!</h2>
    <p>Tienes un escudo de liga: tus próximas 3 derrotas no te harán bajar de división.</p>
    <div class="rewards"><span class="rw">${ic('shield')}Escudo ×3</span><span class="rw">${ic('gem', 'c-gem')}+50</span></div>
    <button class="btn pri tint wide" data-close>¡Vamos!</button>`, s => $('[data-close]', s).onclick = () => s.close());
}
function unlockBotModal(b) {
  sfx('ach');
  return modal(`<div class="burst">${avatar(b, 'xl')}</div><h2>Nuevo rival</h2><p><b>${b.name}</b>, ${b.title.toLowerCase()} (${b.elo}). «${esc(b.hi)}»</p>
    <button class="btn pri tint wide" data-close style="--c1:${b.c1};--c2:${b.c2}">Aceptar el reto</button>`, s => $('[data-close]', s).onclick = () => s.close());
}

/* ---------- Piezas visuales ---------- */
function emblem(L, cls = '') {
  const id = 'e' + Math.random().toString(36).slice(2, 8);
  return `<svg class="emb ${cls}" viewBox="0 0 56 62" aria-label="Liga ${L.name}"><defs><linearGradient id="${id}" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${L.c1}"/><stop offset="1" stop-color="${L.c2}"/></linearGradient><linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
  <path d="M28 2 52 11v20c0 14-10 24-24 29C14 55 4 45 4 31V11z" fill="url(#${id})" stroke="rgba(255,255,255,.75)" stroke-width="1.5"/>
  <path d="M28 6.5 47.5 14v16.5c0 6-2.5 11-6.5 14.5C34 40 22 40 8.5 30.5V14z" fill="url(#${id}h)" opacity=".7"/>
  <text x="28" y="41" text-anchor="middle" font-size="27" fill="#fff" style="font-family:var(--chess)" stroke="rgba(0,0,0,.25)" stroke-width="1.2" paint-order="stroke">${glyph(L.g)}</text></svg>`;
}
const avatar = (b, cls = '') => `<span class="ava ${cls}" style="--c1:${b.c1};--c2:${b.c2}">${glyph(b.glyph)}${b.boss ? `<span class="crown" style="color:#ffcc00">${ic('crown')}</span>` : ''}</span>`;
const meAvatar = (cls = 'sm') => `<span class="ava ${cls}" style="--c1:#5ac8fa;--c2:#0a84ff">${glyph(S.avatar)}</span>`;
function ring(size = 86) {
  const r = 38, C = 2 * Math.PI * r, p = S.xp / need(S.level);
  return `<div class="ring" style="width:${size}px;height:${size}px"><svg viewBox="0 0 86 86"><circle class="tr" cx="43" cy="43" r="${r}"/><circle class="pg" cx="43" cy="43" r="${r}" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p)}"/></svg><div class="av" style="font-family:var(--chess)">${glyph(S.avatar)}</div><span class="lv">${S.level}</span></div>`;
}
function mini(fen, flip = false, tid = S.theme) {
  const t = theme(tid), b = new E.Pos(fen).b;
  let h = '';
  for (let v = 0; v < 64; v++) {
    const s = flip ? 63 - v : v, p = b[s], dk = ((s >> 3) + (s & 7)) % 2;
    const st = p ? (E.isW(p) ? 'color:#fffdf7;-webkit-text-stroke:.5px #1f1a14' : 'color:#16161a') : '';
    h += `<span style="background:${dk ? t.d : t.l};${st}">${p ? glyph(p) : ''}</span>`;
  }
  return `<div class="mini" aria-hidden="true">${h}</div>`;
}

/* ---------- Motor en segundo plano ---------- */
let W = null, wid = 0;
const pend = {};
function workerSrc() {
  return `const E=(${createEngine.toString()})();
onmessage=e=>{const d=e.data;try{
 if(d.type==='best'){const p=new E.Pos(d.fen);if(d.hist)p.hist=d.hist;const r=E.search(p,d.opt);postMessage({id:d.id,move:r.move?E.uci(r.move):null,score:r.score,depth:r.depth});}
 else if(d.type==='eval'){const out=[];d.fens.forEach((f,i)=>{const p=new E.Pos(f);const st=p.status();let s;if(st==='mate')s=-E.MATE;else if(st)s=0;else s=E.search(p,{depth:d.depth||3,time:d.time||80}).score;if(p.turn==='b')s=-s;out.push(s);postMessage({id:d.id,progress:(i+1)/d.fens.length});});postMessage({id:d.id,evals:out});}
}catch(err){postMessage({id:d.id,error:String(err)})}};`;
}
try {
  W = new Worker(URL.createObjectURL(new Blob([workerSrc()], { type: 'text/javascript' })));
  W.onmessage = e => { const d = e.data, p = pend[d.id]; if (!p) return; if ('progress' in d) { p.onp && p.onp(d.progress); return; } delete pend[d.id]; p.res(d); };
  W.onerror = () => { W = null; for (const k in pend) { const p = pend[k]; delete pend[k]; p.res(local(p.msg)); } };
} catch (e) { W = null; }
function local(d) {
  if (d.type === 'best') { const p = new E.Pos(d.fen); if (d.hist) p.hist = d.hist; const r = E.search(p, d.opt); return { move: r.move ? E.uci(r.move) : null, score: r.score }; }
  const evals = d.fens.map(f => { const p = new E.Pos(f), st = p.status(); let s = st === 'mate' ? -E.MATE : st ? 0 : E.search(p, { depth: 2, time: 40 }).score; return p.turn === 'b' ? -s : s; });
  return { evals };
}
function ask(msg, onp) {
  return new Promise(res => {
    if (!W) { setTimeout(() => res(local(msg)), 20); return; }
    const id = ++wid; pend[id] = { res, onp, msg }; W.postMessage(Object.assign({ id }, msg));
  });
}

/* ---------- Tablero interactivo ---------- */
class Board {
  constructor(host, o = {}) {
    this.o = o; this.flip = !!o.flip; this.sel = null; this.map = {}; this.n = 0;
    host.innerHTML = `<div class="bd"><div class="sqs"></div><div class="pcs"></div><div class="fx"></div></div>`;
    this.el = $('.bd', host); this.pcs = $('.pcs', this.el); this.fx = $('.fx', this.el);
    this.applyTheme(); this.squares();
    this.ro = new ResizeObserver(() => this.el.style.setProperty('--sq', this.el.clientWidth / 8 + 'px'));
    this.ro.observe(this.el);
    if (o.interactive !== false) this.bind();
  }
  applyTheme() {
    const t = theme(S.theme);
    this.el.style.setProperty('--l', t.l); this.el.style.setProperty('--d', t.d);
    this.el.classList.toggle('glassy', !!t.glass); this.el.classList.toggle('neon', !!t.neon);
  }
  squares() {
    let h = '';
    const co = S.set.coords && this.o.coords !== false;
    for (let v = 0; v < 64; v++) {
      const s = this.flip ? 63 - v : v, r = s >> 3, c = s & 7;
      let l = '';
      if (co) { if (v >> 3 === 7) l += `<span class="co f">${'abcdefgh'[c]}</span>`; if ((v & 7) === 0) l += `<span class="co r">${8 - r}</span>`; }
      h += `<div class="sq${(r + c) % 2 ? ' dk' : ''}" data-s="${s}">${l}</div>`;
    }
    $('.sqs', this.el).innerHTML = h;
    this.sq = [];
    $$('.sq', this.el).forEach(e => this.sq[+e.dataset.s] = e);
  }
  xy(s) { const v = this.flip ? 63 - s : s; return [v & 7, v >> 3]; }
  tf(s) { const [x, y] = this.xy(s); return `translate(${x * 100}%,${y * 100}%)`; }
  setFlip(f) {
    this.flip = f; this.squares();
    for (const s in this.map) this.map[s].style.transform = this.tf(+s);
    $$('.star', this.el).forEach(e => e.style.transform = this.tf(+e.dataset.s));
  }
  mk(p, s) {
    const el = document.createElement('div');
    el.className = 'pc ' + (E.isW(p) ? 'w' : 'b');
    el.dataset.p = p;
    el.innerHTML = `<span>${glyph(p)}</span>`;
    el.style.transform = this.tf(s);
    this.pcs.append(el);
    return el;
  }
  set(b) {
    const next = {}, used = new Set();
    for (let s = 0; s < 64; s++) {
      const p = b[s], el = this.map[s];
      if (p && el && el.dataset.p === p) { next[s] = el; used.add(el); }
    }
    for (const s in this.map) if (!used.has(this.map[s])) this.map[s].remove();
    for (let s = 0; s < 64; s++) if (b[s] && !next[s]) next[s] = this.mk(b[s], s);
    this.map = next;
  }
  animate(m, after) {
    const el = this.map[m.f];
    const cs = m.fl === 'e' ? m.t + (E.isW(m.p) ? 8 : -8) : m.t;
    const v = this.map[cs];
    if (v && v !== el) { v.style.setProperty('--t', v.style.transform); v.classList.add('gone'); setTimeout(() => v.remove(), 280); delete this.map[cs]; }
    if (el) { delete this.map[m.f]; el.style.transform = this.tf(m.t); this.map[m.t] = el; }
    if (m.fl === 'k' || m.fl === 'q') {
      const w = m.p === 'K', rf = m.fl === 'k' ? (w ? 63 : 7) : (w ? 56 : 0), rt = m.fl === 'k' ? (w ? 61 : 5) : (w ? 59 : 3);
      const r = this.map[rf];
      if (r) { delete this.map[rf]; r.style.transform = this.tf(rt); this.map[rt] = r; }
    }
    if (m.pr) setTimeout(() => this.set(after), 230); else this.set(after);
  }
  clear(cls) { for (const e of this.sq) e.classList.remove(cls); }
  mark(cls, list) { this.clear(cls); for (const s of list) if (s >= 0) this.sq[s].classList.add(cls); }
  last(m) { this.mark('last', m ? [m.f, m.t] : []); }
  check(pos) {
    if (pos.inCheck()) this.mark('chk', [pos.b.indexOf(pos.turn === 'w' ? 'K' : 'k')]);
    else this.clear('chk');
  }
  flash(s, good) { const c = good ? 'good' : 'bad'; this.mark(c, [s]); setTimeout(() => this.clear(c), 900); }
  shake() { this.el.classList.remove('shake'); void this.el.offsetWidth; this.el.classList.add('shake'); }
  arrow(f, t, color = 'rgba(48,209,88,.9)') {
    const [x1, y1] = this.xy(f), [x2, y2] = this.xy(t);
    const ax = x1 + .5, ay = y1 + .5, bx = x2 + .5, by = y2 + .5, L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L;
    const id = 'ah' + (++this.n) + Math.random().toString(36).slice(2, 5);
    this.fx.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 8 8"><defs><marker id="${id}" markerWidth="2.6" markerHeight="2.6" refX="1.1" refY="1.3" orient="auto"><path d="M0,0 L2.6,1.3 L0,2.6z" fill="${color}"/></marker></defs><line x1="${ax + ux * .15}" y1="${ay + uy * .15}" x2="${bx - ux * .42}" y2="${by - uy * .42}" stroke="${color}" stroke-width=".2" stroke-linecap="round" marker-end="url(#${id})"/></svg>`);
  }
  clearFx() { this.fx.innerHTML = ''; }
  stars(list) {
    $$('.star', this.el).forEach(e => e.remove());
    for (const s of list) {
      const e = document.createElement('div');
      e.className = 'star'; e.dataset.s = s; e.style.transform = this.tf(s);
      e.innerHTML = ic('star');
      this.el.insertBefore(e, this.pcs);
    }
  }
  grabStar(s) { const e = $(`.star[data-s="${s}"]`, this.el); if (e) { e.classList.add('got'); setTimeout(() => e.remove(), 520); } }
  at(e) {
    const r = this.el.getBoundingClientRect(), q = r.width / 8;
    const x = Math.floor((e.clientX - r.left) / q), y = Math.floor((e.clientY - r.top) / q);
    if (x < 0 || x > 7 || y < 0 || y > 7) return -1;
    const v = y * 8 + x;
    return this.flip ? 63 - v : v;
  }
  targets(f) { return this.o.legal(f).map(m => m.t); }
  select(s) {
    this.sel = s;
    this.mark('sel', [s]);
    const ms = this.o.legal(s);
    if (S.set.legal) {
      const b = this.o.board();
      this.mark('dot', ms.filter(m => !b[m.t] && m.fl !== 'e').map(m => m.t));
      this.mark('cap', ms.filter(m => b[m.t] || m.fl === 'e').map(m => m.t));
    }
    haptic(5);
  }
  deselect() { this.sel = null; this.clear('sel'); this.clear('dot'); this.clear('cap'); }
  bind() {
    const el = this.el;
    let drag = null;
    el.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      ac();
      if (!this.o.canMove()) return;
      const s = this.at(e); if (s < 0) return;
      const p = this.o.board()[s];
      if (this.sel != null && this.sel !== s && this.targets(this.sel).includes(s)) { this.tryMove(this.sel, s); return; }
      if (p && this.o.mine(p)) {
        const was = this.sel === s;
        this.select(s);
        const pc = this.map[s];
        if (pc) { drag = { s, pc, x: e.clientX, y: e.clientY, moved: false, id: e.pointerId, was }; try { el.setPointerCapture(e.pointerId); } catch (_) { } pc.classList.add('lift'); }
      } else this.deselect();
    });
    el.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 6) return;
      drag.moved = true;
      const r = el.getBoundingClientRect(), q = r.width / 8;
      drag.pc.classList.add('drag');
      drag.pc.style.transform = `translate(${e.clientX - r.left - q / 2}px,${e.clientY - r.top - q / 2}px)`;
      const s = this.at(e);
      this.mark('over', s >= 0 && this.targets(drag.s).includes(s) ? [s] : []);
    });
    const end = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null;
      d.pc.classList.remove('lift'); this.clear('over');
      if (!d.moved) { if (d.was) this.deselect(); return; }
      d.pc.classList.remove('drag');
      const s = this.at(e);
      if (s >= 0 && s !== d.s && this.targets(d.s).includes(s)) this.tryMove(d.s, s);
      else d.pc.style.transform = this.tf(d.s);
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }
  async tryMove(f, t) {
    let ms = this.o.legal(f).filter(m => m.t === t);
    this.deselect();
    if (!ms.length) return;
    let m = ms[0];
    if (ms.length > 1) {
      m = await this.promo(ms);
      if (!m) { const pc = this.map[f]; if (pc) pc.style.transform = this.tf(f); return; }
    }
    this.o.onMove(m);
  }
  promo(ms) {
    return new Promise(res => {
      const w = E.isW(ms[0].p), box = document.createElement('div');
      box.className = 'promo glass thick';
      box.innerHTML = 'qrbn'.split('').map(t => `<button data-p="${t}" aria-label="Coronar ${t}"><span class="pc ${w ? 'w' : 'b'}" style="position:static;width:auto;height:auto;--sq:56px"><span>${glyph(t)}</span></span></button>`).join('');
      this.el.append(box);
      box.addEventListener('pointerdown', e => e.stopPropagation());
      box.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        box.remove(); res(ms.find(m => m.pr === b.dataset.p));
      });
    });
  }
  destroy() { this.ro.disconnect(); }
}

/* ---------- Navegación ---------- */
const TABS = [['home', 'Inicio', 'home'], ['play', 'Jugar', 'play'], ['learn', 'Aprender', 'learn'], ['puzzles', 'Retos', 'bolt'], ['me', 'Perfil', 'user']];
let tab = 'home';
const view = $('#view'), tabbar = $('#tabbar');
function renderTabs() {
  tabbar.innerHTML = `<div class="lens"></div>` + TABS.map(([id, l, i]) => `<button class="tab${id === tab ? ' on' : ''}" data-tab="${id}" aria-label="${l}"${id === tab ? ' aria-current="page"' : ''}>${ic(i)}<span>${l}</span>${(id === 'home' && chestReady()) || (id === 'puzzles' && S.pz.daily !== dayStr()) ? '<i class="dot"></i>' : ''}</button>`).join('');
  $('.lens', tabbar).style.transform = `translateX(${TABS.findIndex(t => t[0] === tab) * 100}%)`;
}
tabbar.addEventListener('click', e => {
  const b = e.target.closest('[data-tab]'); if (!b || b.dataset.tab === tab) return;
  tab = b.dataset.tab; sfx('tap'); haptic(6);
  $$('.tab', tabbar).forEach(t => { t.classList.toggle('on', t.dataset.tab === tab); t.toggleAttribute('aria-current', t.dataset.tab === tab); });
  const lens = $('.lens', tabbar);
  lens.style.transform = `translateX(${TABS.findIndex(t => t[0] === tab) * 100}%)`;
  lens.classList.remove('squish'); void lens.offsetWidth; lens.classList.add('squish');
  render(true);
});
function render(enter) {
  const html = SCREENS[tab]();
  const sc = document.createElement('div');
  sc.className = 'screen' + (enter ? ' enter' : '');
  sc.innerHTML = html;
  const old = $('.screen', view), top = old && !enter ? old.scrollTop : 0;
  view.replaceChildren(sc);
  sc.scrollTop = top;
  if (AFTER[tab]) AFTER[tab](sc);
}
function refresh() { if (!stageEl) { render(false); renderTabs(); } }

/* ---------- Pantalla: Inicio ---------- */
function greeting() { const h = new Date().getHours(); return h < 6 ? 'Buenas noches' : h < 13 ? 'Buenos días' : h < 20 ? 'Buenas tardes' : 'Buenas noches'; }
function homeHTML() {
  const L = league(S.elo), N = nextLeague(S.elo), lp = N ? (S.elo - L.min) / (N.min - L.min) : 1;
  const st = streakShown(), qs = quests(), nl = nextLesson(), bot = recommendedBot(), dz = dailyPuzzle();
  const done = S.pz.daily === dayStr();
  const days = ['L', 'M', 'X', 'J', 'V', 'S', 'D'], now = new Date(), dow = (now.getDay() + 6) % 7;
  const week = days.map((d, i) => { const dt = new Date(now); dt.setDate(now.getDate() - dow + i); const k = dayStr(dt); return `<div class="${S.days.includes(k) ? 'on' : ''} ${i === dow ? 'today' : ''}"><i>${S.days.includes(k) ? ic('fire') : ''}</i>${d}</div>`; }).join('');
  const allDone = qs.every(q => S.q.done[q.id]);
  return `<div class="wrap">
  <div class="hdr"><div><p class="sub">${greeting()}</p><h1 class="lt">${esc(S.name || 'Jugador')}</h1></div>
    <div class="chips"><button class="chip glass press${st ? '' : ' dead'}" data-act="streak" aria-label="Racha de ${st} días">${ic('fire', 'c-fire')}<span class="num">${st}</span></button>
    <button class="chip glass press" data-act="shop" aria-label="${S.gems} gemas, abrir tienda">${ic('gem', 'c-gem')}<span class="num">${S.gems}</span></button></div></div>
  <section class="hero glass">
    <div class="top">${ring()}<div class="grow"><div class="elo-lbl">${S.prov > 0 ? `Calibrando ${5 - S.prov}/5` : `Liga ${L.name}`}</div><div class="elo-big num" id="eloBig">${S.elo}</div><div class="tiny">Nivel ${S.level} · ${titleOf(S.level)}${S.shield ? ` · ${S.shield} escudos` : ''}</div></div>${emblem(L)}</div>
    <div class="league-row"><div class="bar" style="--c1:${L.c1};--c2:${L.c2}"><i style="width:${lp * 100}%"></i></div><span class="tiny num">${N ? `${N.min - S.elo} para ${N.name}` : 'Cima'}</span></div>
    <div class="kv"><div><b class="num">${S.xp}<small class="tiny">/${need(S.level)}</small></b><span>XP del nivel</span></div><div><b class="num">${S.wins}</b><span>Victorias</span></div><div><b class="num">${S.pz.elo}</b><span>Problemas</span></div></div>
  </section>
  <button class="cta glass tint press" style="--c1:${bot.c1};--c2:${bot.c2}" data-act="prep" data-arg="${bot.id}">${avatar(bot)}<div><div class="t">Jugar contra ${bot.name}</div><div class="s">${bot.title} · ${bot.elo} ELO</div></div><span class="go">${ic('play')}</span></button>
  <section class="glass card">
    <div class="row" style="margin-bottom:4px"><h2 class="h3 grow">Misiones de hoy</h2><span class="tiny">${qs.filter(q => S.q.done[q.id]).length}/3</span></div>
    ${qs.map(q => { const p = Math.min(q.goal, S.q.p[q.id] || 0), ok = S.q.done[q.id]; return `<div class="quest${ok ? ' ok' : ''}"><span class="qi">${ic(ok ? 'check' : questIcon(q.ev))}</span><div class="grow"><div style="font-weight:650">${q.txt}</div><div class="bar" style="--c1:${ok ? '#4be37a' : '#ffd60a'};--c2:${ok ? '#20b24c' : '#ff9f0a'}"><i style="width:${p / q.goal * 100}%"></i></div></div><span class="rw">${ok ? 'Hecho' : `${p}/${q.goal}`}</span></div>`; }).join('')}
    <div class="chest${allDone && !S.q.chest ? ' ready' : ''}"><span class="box">${ic('chest')}</span><div class="grow"><div style="font-weight:700">${S.q.chest ? 'Cofre abierto' : 'Cofre diario'}</div><div class="tiny">${S.q.chest ? 'Vuelve mañana para más misiones' : allDone ? '¡Listo para abrir!' : 'Completa las 3 misiones'}</div></div>
    ${allDone && !S.q.chest ? `<button class="btn pri orange tint sm" data-act="chest">Abrir</button>` : ''}</div>
  </section>
  <div class="two">
    ${nl ? `<button class="tile glass press" data-act="lesson" data-arg="${nl.id}"><span class="tiny">Sigue aprendiendo</span><span class="ava" style="--c1:${nl.unit.c1};--c2:${nl.unit.c2}">${glyph(nl.g)}</span><span class="t">${nl.name}</span><span class="tiny">${nl.unit.name}</span></button>` : `<button class="tile glass press" data-act="tab" data-arg="learn"><span class="tiny">Curso completado</span><span class="ava" style="--c1:#ffe27a;--c2:#e09b00">${ic('trophy')}</span><span class="t">Repasa y consigue ★★★</span></button>`}
    <button class="tile glass press" data-act="daily"><span class="tiny">${done ? 'Resuelto hoy' : 'Problema del día · +30'}</span>${mini(dz.fen, dz.turn === 'b')}<span class="t">${dz.turn === 'w' ? 'Juegan blancas' : 'Juegan negras'}</span></button>
  </div>
  <section class="glass card"><div class="row"><span class="ava sm" style="--c1:#ffb340;--c2:#ff6a00">${ic('fire')}</span><div class="grow"><div class="h3">${st ? `${st} ${st === 1 ? 'día' : 'días'} de racha` : 'Empieza tu racha'}</div><div class="tiny">${S.lastDay === dayStr() ? '¡Hoy ya cuenta! Vuelve mañana.' : 'Gana XP hoy para mantenerla.'} ${S.freezes ? `· ${S.freezes} protector${S.freezes > 1 ? 'es' : ''}` : ''}</div></div></div><div class="week">${week}</div></section>
  <p class="note">Tu progreso se guarda en este dispositivo.</p>
  </div>`;
}
const questIcon = ev => ({ win: 'trophy', game: 'play', puzzle: 'bolt', pstreak: 'bolt', lesson: 'learn', lesson3: 'star', check: 'target', capture: 'target', castle: 'shield', acc75: 'eye', rush: 'clock' }[ev] || 'star');

/* ---------- Pantalla: Jugar ---------- */
function playHTML() {
  const L = league(S.elo);
  return `<div class="wrap">
  <div class="hdr"><div><h1 class="lt">Jugar</h1><p class="sub">Escala la torre de rivales</p></div><button class="chip glass press" data-act="shop">${ic('gem', 'c-gem')}<span class="num">${S.gems}</span></button></div>
  <section class="glass card row">${emblem(L)}<div class="grow"><div class="tiny">${S.prov > 0 ? 'Partidas de calibración: ganas y pierdes más puntos' : 'Liga ' + L.name}</div><div class="elo-big num" style="font-size:34px">${S.elo}</div><div class="tiny">${S.wins} V · ${S.draws} T · ${S.losses} D${S.wstreak > 1 ? ` · racha de ${S.wstreak} victorias` : ''}</div></div></section>
  <div class="sec"><h2>Rivales</h2><span>${D.bots.filter((b, i) => S.bots[b.id] && S.bots[b.id].w).length}/${D.bots.length} vencidos</span></div>
  <section class="glass ladder">${D.bots.map((b, i) => { const ok = botUnlocked(i), r = S.bots[b.id] || { w: 0, d: 0, l: 0 }; return `<button class="bot press${ok ? '' : ' locked'}" data-act="${ok ? 'prep' : 'lockedBot'}" data-arg="${b.id}">${avatar(b)}<div class="grow"><div class="nm">${b.name}${b.boss ? ' <span class="tiny" style="color:#e09b00;font-weight:800">Jefe</span>' : ''}</div><div class="ti">${b.title}</div>${r.w + r.d + r.l ? `<div class="rec"><span class="w">${r.w} V</span><span>${r.d} T</span><span class="l">${r.l} D</span></div>` : ''}</div><div class="el">${ok ? `<b class="num">${b.elo}</b><span>${r.w ? 'Vencido' : 'ELO'}</span>` : ic('lock')}</div></button>`; }).join('')}</section>
  <div class="sec"><h2>Más modos</h2></div>
  <button class="mode glass press" data-act="pvp" style="--c1:#64d2ff;--c2:#30b0c7"><span class="mi">${ic('users')}</span><div class="grow"><div class="t">Dos jugadores</div><div class="s">En el mismo dispositivo, sin ELO</div></div>${ic('chev')}</button>
  </div>`;
}

function prepSheet(id) {
  const b = D.bots.find(x => x.id === id), r = S.bots[b.id] || { w: 0, d: 0, l: 0 };
  const o = { color: 'r', time: 0, rated: true };
  const s = sheet(`<div style="display:grid;justify-items:center;text-align:center;gap:6px">${avatar(b, 'xl')}
    <h2 class="lt" style="font-size:28px;margin-top:6px">${b.name}</h2><div class="muted">${b.title} · <b class="num">${b.elo}</b> ELO</div>
    <div class="glass" style="padding:10px 14px;border-radius:18px;margin-top:6px;font-size:15px">«${esc(b.hi)}»</div></div>
    <div class="lbl">Juegas con</div><div class="seg" data-k="color"><button data-v="w">Blancas</button><button data-v="r" class="on">Al azar</button><button data-v="b">Negras</button></div>
    <div class="lbl">Reloj</div><div class="seg" data-k="time"><button data-v="0" class="on">Sin reloj</button><button data-v="600">10 min</button><button data-v="300">5 min</button></div>
    <div class="lbl">Modo</div><div class="seg" data-k="rated"><button data-v="1" class="on">Clasificatoria</button><button data-v="0">Amistosa</button></div>
    <div class="stake" id="stake"></div>
    <button class="btn pri tint wide" style="margin-top:16px;--c1:${b.c1};--c2:${b.c2}" id="go">${ic('play')}Empezar partida</button>`);
  const stake = () => {
    $('#stake', s).innerHTML = o.rated
      ? `<div><b class="up num">+${eloDelta(b.elo, 1)}</b><span>Victoria</span></div><div><b class="num">${fmtD(eloDelta(b.elo, .5))}</b><span>Tablas</span></div><div><b class="down num">${eloDelta(b.elo, 0)}</b><span>Derrota</span></div>`
      : `<div style="grid-column:1/-1"><b style="font-size:16px">Sin ELO en juego</b><span>Puedes deshacer jugadas y pedir pistas gratis. XP a la mitad.</span></div>`;
  };
  stake();
  $$('.seg', s).forEach(g => g.addEventListener('click', e => {
    const bt = e.target.closest('button'); if (!bt) return;
    $$('button', g).forEach(x => x.classList.toggle('on', x === bt));
    const k = g.dataset.k; o[k] = k === 'color' ? bt.dataset.v : k === 'rated' ? bt.dataset.v === '1' : +bt.dataset.v;
    sfx('tap'); stake();
  }));
  $('#go', s).onclick = () => { s.close(); startGame(b, o); };
}
const fmtD = d => d > 0 ? '+' + d : d < 0 ? '−' + Math.abs(d) : '±0';

/* ---------- Pantalla: Aprender ---------- */
function learnHTML() {
  const all = allLessons(), done = all.filter(l => S.lessons[l.id]).length, stars = all.reduce((a, l) => a + (S.lessons[l.id] || 0), 0);
  const cur = nextLesson();
  return `<div class="wrap">
  <div class="hdr"><div><h1 class="lt">Aprender</h1><p class="sub">${done}/${all.length} lecciones · ${stars}/${all.length * 3} estrellas</p></div><button class="chip glass press" data-act="shop">${ic('gem', 'c-gem')}<span class="num">${S.gems}</span></button></div>
  ${D.units.map((u, ui) => {
    const ud = u.lessons.filter(l => S.lessons[l.id]).length;
    return `<section class="unit glass tint" style="--c1:${u.c1};--c2:${u.c2}"><div class="un">Unidad ${ui + 1}</div><h3>${u.name}</h3><div style="opacity:.9;font-size:15px">${u.sub}</div><div class="bar"><i style="width:${ud / u.lessons.length * 100}%"></i></div></section>
    <div class="path">${u.lessons.map((l, i) => {
      const ok = lessonUnlocked(l), st = S.lessons[l.id] || 0, isCur = cur === l;
      const x = Math.round(Math.sin((i + ui) * 1.3) * 70);
      return `<div class="node${ok ? '' : ' lock'}${isCur ? ' cur' : ''}" style="--x:${x}px;--c1:${u.c1};--c2:${u.c2}">
        ${isCur ? `<span class="go">${S.lessons[all[0].id] ? 'Siguiente' : 'Empieza aquí'}</span>` : ''}
        <button class="nb" data-act="${ok ? 'lesson' : 'lockedLesson'}" data-arg="${l.id}" aria-label="${l.name}${ok ? '' : ', bloqueada'}">${ok ? (st ? glyph(l.g) : glyph(l.g)) : ic('lock')}</button>
        <div class="st">${[1, 2, 3].map(k => ic('star', k <= st ? 'on' : '')).join('')}</div>
        <div class="nl">${l.name}</div></div>`;
    }).join('')}</div>`;
  }).join('')}
  </div>`;
}

/* ---------- Pantalla: Retos ---------- */
function dailyPuzzle() {
  const r = seeded('d' + dayStr()), pool = PZ.filter(z => z.r >= 900 && z.r <= 1600);
  const z = pool[Math.floor(r() * pool.length)];
  const p = new E.Pos(z.pre); p.make(p.find(z.last));
  return { z, fen: p.fen(), turn: p.turn };
}
function puzzlesHTML() {
  const done = S.pz.daily === dayStr(), h = S.pz.hist.slice(-20);
  return `<div class="wrap">
  <div class="hdr"><div><h1 class="lt">Retos</h1><p class="sub">Tácticas para entrenar la vista</p></div><button class="chip glass press" data-act="shop">${ic('gem', 'c-gem')}<span class="num">${S.gems}</span></button></div>
  <section class="pz-hero glass tint" style="--c1:#5e5ce6;--c2:#2b2a9e">
    <span style="font-weight:700;opacity:.85">ELO de problemas</span><div class="big num">${S.pz.elo}</div>
    <div style="opacity:.9;font-size:15px">${S.pz.solved} resueltos · racha ${S.pz.run} · mejor ${S.pz.best}</div>
    ${spark(h, '#fff')}
  </section>
  <button class="mode glass press" data-act="daily" style="--c1:#ffd60a;--c2:#ff9f0a"><span class="mi">${ic('cal')}</span><div class="grow"><div class="t">Problema del día</div><div class="s">Uno nuevo cada día, para todos</div></div><span class="tag">${done ? 'Hecho' : '+30 gemas'}</span></button>
  <button class="mode glass press" data-act="rated" style="--c1:#5ac8fa;--c2:#0a84ff"><span class="mi">${ic('target')}</span><div class="grow"><div class="t">Clasificatorio</div><div class="s">Problemas a tu medida que mueven tu ELO</div></div><span class="tag num">${S.pz.elo}</span></button>
  <button class="mode glass press" data-act="rush" style="--c1:#ff6482;--c2:#ff2d55"><span class="mi">${ic('clock')}</span><div class="grow"><div class="t">Contrarreloj</div><div class="s">3 minutos, 3 vidas, cada vez más difícil</div></div><span class="tag">Récord ${S.pz.rush}</span></button>
  </div>`;
}
function spark(h, color) {
  if (h.length < 2) return '';
  const mn = Math.min(...h), mx = Math.max(...h), rg = Math.max(20, mx - mn);
  const pts = h.map((v, i) => `${(i / (h.length - 1) * 100).toFixed(2)},${(38 - (v - mn) / rg * 34).toFixed(2)}`).join(' ');
  return `<svg viewBox="0 0 100 40" preserveAspectRatio="none" style="width:100%;height:44px;margin-top:6px"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/></svg>`;
}

/* ---------- Pantalla: Perfil ---------- */
function meHTML() {
  const L = league(S.elo), got = Object.keys(S.ach).length, tot = S.games || 1;
  const h = S.eloHist.slice(-40);
  return `<div class="wrap">
  <section class="prof glass">${ring(110)}<h2>${esc(S.name || 'Jugador')}<button class="icon-btn" data-act="rename" aria-label="Cambiar nombre">${ic('pen')}</button></h2>
    <div class="muted">${titleOf(S.level)} · Nivel ${S.level} · ${S.xp}/${need(S.level)} XP</div>
    <div class="row" style="margin-top:6px">${emblem(L, 'sm')}<b>Liga ${L.name}</b><span class="muted num">${S.elo} (máx. ${S.peak})</span></div></section>
  <div class="stats">
    <div class="stat glass"><b class="num">${S.games}</b><span>Partidas</span></div>
    <div class="stat glass"><b class="num">${Math.round(S.wins / tot * 100)}%</b><span>Victorias</span></div>
    <div class="stat glass"><b class="num">${S.bestStreak}</b><span>Mejor racha de días</span></div>
    <div class="stat glass"><b class="num">${S.bestW}</b><span>Mejor racha de victorias</span></div>
  </div>
  <section class="chart glass"><div class="row"><h2 class="h3 grow">Evolución del ELO</h2><span class="tiny">${h.length - 1} partidas</span></div>${eloChart(h)}</section>
  <div class="sec"><h2>Ligas</h2><span>${S.shield ? `${S.shield} escudos activos` : ''}</span></div>
  <section class="glass leagues">${D.leagues.slice().reverse().map(l => `<div class="lg${l === L ? ' cur' : ''}${l.min > S.peak ? ' lock' : ''}">${emblem(l, 'sm')}<span class="n">${l.name}</span>${l === L ? '<span class="tiny" style="color:var(--blue);font-weight:750">Estás aquí</span>' : ''}<span class="m num">${l.min}+</span></div>`).join('')}</section>
  <div class="sec"><h2>Logros</h2><span>${got}/${D.achievements.length}</span></div>
  <div class="achs">${D.achievements.map(a => { const on = S.ach[a.id], t = TIER[a.tier], hide = a.secret && !on; return `<div class="ach glass${on ? '' : ' off'}" style="--c1:${t[1]};--c2:${t[2]}"><span class="bdg">${hide ? '?' : glyph(a.g)}</span><span class="an">${hide ? 'Secreto' : a.name}</span><span class="ad">${hide ? 'Sigue jugando…' : a.d}</span></div>`; }).join('')}</div>
  <div class="sec"><h2>Avatar</h2></div>
  <section class="glass card row" style="flex-wrap:wrap;justify-content:space-between">${AVATARS.map(([g, lv]) => { const ok = S.level >= lv; return `<button class="ava press${S.avatar === g ? '' : ''}" data-act="${ok ? 'avatar' : 'lockedAvatar'}" data-arg="${g}" aria-label="Avatar ${g}${ok ? '' : ', nivel ' + lv}" style="--c1:${ok ? '#5ac8fa' : '#8e8e93'};--c2:${ok ? '#0a84ff' : '#636366'};${S.avatar === g ? 'outline:3px solid var(--blue);outline-offset:3px' : ''};${ok ? '' : 'opacity:.45'}">${ok ? glyph(g) : `<span style="font:800 13px var(--font)">Nv ${lv}</span>`}</button>`; }).join('')}</section>
  <div class="sec"><h2>Tableros</h2><span>${S.owned.length}/${D.themes.length}</span></div>
  <div class="themes">${D.themes.map(t => { const own = S.owned.includes(t.id); return `<button class="theme glass press${S.theme === t.id ? ' on' : ''}" data-act="theme" data-arg="${t.id}">${mini('r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', false, t.id)}<span>${t.name}</span><span class="tl">${own ? (S.theme === t.id ? 'En uso' : 'Tuyo') : `${ic('lock')}Nv ${t.lvl} o ${ic('gem', 'c-gem')}${t.cost}`}</span></button>`; }).join('')}</div>
  <div class="sec"><h2>Ajustes</h2></div>
  <section class="glass card" style="padding:4px 16px">
    ${[['sound', 'Sonido', 'sound', '#ff375f'], ['haptics', 'Vibración', 'vib', '#5e5ce6'], ['legal', 'Mostrar jugadas legales', 'eye', '#30d158'], ['coords', 'Coordenadas del tablero', 'grid', '#ff9f0a']].map(([k, l, i, c]) => `<button class="set" style="width:100%;text-align:left" data-act="toggle" data-arg="${k}" role="switch" aria-checked="${S.set[k]}"><span class="si" style="background:${c}">${ic(i)}</span><span class="grow">${l}</span><span class="sw${S.set[k] ? ' on' : ''}"></span></button>`).join('')}
    <button class="set" style="width:100%;text-align:left" data-act="reset"><span class="si" style="background:#8e8e93">${ic('trash')}</span><span class="grow" style="color:var(--red)">Reiniciar progreso</span></button>
  </section>
  <p class="note">Gambito · Hecho para aprender jugando</p>
  </div>`;
}
function eloChart(h) {
  if (h.length < 2) return `<p class="tiny" style="padding:30px 0;text-align:center">Juega partidas clasificatorias para ver tu evolución.</p>`;
  const mn = Math.min(...h) - 20, mx = Math.max(...h) + 20, X = i => i / (h.length - 1) * 100, Y = v => 95 - (v - mn) / (mx - mn) * 88;
  const pts = h.map((v, i) => `${X(i).toFixed(2)},${Y(v).toFixed(2)}`);
  const last = h[h.length - 1];
  return `<div style="position:relative;margin-top:8px"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a84ff" stop-opacity=".45"/><stop offset="1" stop-color="#0a84ff" stop-opacity="0"/></linearGradient></defs>
  <polygon points="0,100 ${pts.join(' ')} 100,100" fill="url(#ga)"/><polyline points="${pts.join(' ')}" fill="none" stroke="#0a84ff" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/></svg>
  <div class="row tiny" style="justify-content:space-between;margin-top:6px"><span>Mín. ${Math.min(...h)}</span><b style="color:var(--ink)" class="num">Ahora ${last}</b><span>Máx. ${Math.max(...h)}</span></div></div>`;
}

const SCREENS = { home: homeHTML, play: playHTML, learn: learnHTML, puzzles: puzzlesHTML, me: meHTML };
const AFTER = {
  learn: sc => { const c = $('.node.cur', sc); if (c) setTimeout(() => sc.scrollTo({ top: c.offsetTop - innerHeight / 2.4, behavior: 'smooth' }), 250); }
};

/* ---------- Acciones globales ---------- */
const ACT = {
  tab: a => { tab = a; renderTabs(); render(true); },
  prep: id => prepSheet(id),
  lockedBot: id => { const i = D.bots.findIndex(b => b.id === id); toast(`Vence a ${D.bots[i - 1].name} para desbloquear`, 'lock', '#8e8e93', '#636366'); haptic(20); },
  lockedLesson: () => { toast('Completa la lección anterior primero', 'lock', '#8e8e93', '#636366'); haptic(20); },
  lockedAvatar: g => toast(`Se desbloquea en el nivel ${AVATARS.find(a => a[0] === g)[1]}`, 'lock', '#8e8e93', '#636366'),
  avatar: g => { S.avatar = g; save(); sfx('tap'); refresh(); },
  lesson: id => startLesson(id),
  daily: () => startPuzzle('daily'),
  rated: () => startPuzzle('rated'),
  rush: () => startRushIntro(),
  pvp: () => startGame(null, { color: 'w', time: 0, rated: false }),
  shop: () => shopSheet(),
  chest: () => openChest(),
  streak: () => streakSheet(),
  rename: () => renameSheet(),
  toggle: k => { S.set[k] = !S.set[k]; save(); sfx('tap'); haptic(8); refresh(); },
  theme: id => {
    const t = theme(id);
    if (S.owned.includes(id)) { S.theme = id; save(); sfx('tap'); refresh(); return; }
    const s = sheet(`<div style="text-align:center;display:grid;gap:10px;justify-items:center"><div style="width:180px">${mini('r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', false, id)}</div><h2 class="lt" style="font-size:26px">${t.name}</h2><p class="muted" style="margin:0">Gratis al llegar al nivel ${t.lvl}, o desbloquéalo ya.</p>
      <button class="btn pri tint wide" id="buy"${S.gems < t.cost ? ' disabled' : ''}>${ic('gem')}Desbloquear por ${t.cost}</button>${S.gems < t.cost ? `<p class="tiny">Te faltan ${t.cost - S.gems} gemas</p>` : ''}</div>`);
    $('#buy', s).onclick = () => { S.gems -= t.cost; S.owned.push(id); S.theme = id; save(); sfx('coin'); confetti(80); s.close(); refresh(); };
  },
  reset: () => {
    const s = sheet(`<h2 class="lt" style="font-size:26px">¿Reiniciar todo?</h2><p class="muted">Perderás nivel, ELO, logros y lecciones. No se puede deshacer.</p><div style="display:grid;gap:10px;margin-top:16px"><button class="btn pri red tint wide" id="y">Sí, reiniciar</button><button class="btn glass wide" id="n">Cancelar</button></div>`);
    $('#y', s).onclick = () => { S = fresh(); save(); s.close(); tab = 'home'; renderTabs(); render(true); onboard(); };
    $('#n', s).onclick = () => s.close();
  }
};
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]');
  if (!a || !ACT[a.dataset.act]) return;
  ac();
  ACT[a.dataset.act](a.dataset.arg, a, e);
});

function shopSheet() {
  const s = sheet(`<div class="row"><h2 class="lt grow" style="font-size:28px">Tienda</h2><span class="chip glass">${ic('gem', 'c-gem')}<span class="num">${S.gems}</span></span></div>
    <p class="muted" style="margin:4px 0 14px">Ganas gemas con misiones, logros, victorias y subidas de nivel.</p>
    <button class="mode glass press" id="frz" style="--c1:#9ff3ff;--c2:#0f8fb3"><span class="mi">${ic('snow')}</span><div class="grow"><div class="t">Protector de racha</div><div class="s">Salva tu racha si un día no juegas. Tienes ${S.freezes}/2.</div></div><span class="tag">${ic('gem', 'c-gem')} 200</span></button>
    <div class="sec" style="padding-left:2px"><h2 style="font-size:18px">Tableros</h2></div>
    <div class="themes" style="margin-top:8px">${D.themes.filter(t => !S.owned.includes(t.id)).map(t => `<button class="theme glass press" data-act="theme" data-arg="${t.id}">${mini('8/8/8/8/8/8/8/8 w - - 0 1', false, t.id)}<span>${t.name}</span><span class="tl">${ic('gem', 'c-gem')}${t.cost}</span></button>`).join('') || '<p class="tiny">¡Los tienes todos!</p>'}</div>`);
  $('#frz', s).onclick = () => {
    if (S.freezes >= 2) return toast('Ya tienes el máximo de protectores', 'snow', '#9ff3ff', '#0f8fb3');
    if (S.gems < 200) return toast('No tienes gemas suficientes', 'gem', '#7cd3ff', '#0a84ff');
    S.gems -= 200; S.freezes++; save(); sfx('coin'); toast('Protector de racha equipado', 'snow', '#9ff3ff', '#0f8fb3'); s.close(); refresh();
  };
  $$('[data-act=theme]', s).forEach(b => b.addEventListener('click', () => s.close()));
}
function streakSheet() {
  const st = streakShown();
  sheet(`<div style="text-align:center;display:grid;justify-items:center;gap:4px"><span class="ava xl" style="--c1:#ffb340;--c2:#ff5e00">${ic('fire')}</span>
    <div class="bignum num" style="margin-top:8px">${st}</div><h2 class="lt" style="font-size:24px">${st === 1 ? 'día' : 'días'} de racha</h2>
    <p class="muted">Gana XP cada día (una partida, un problema o una lección) para mantenerla. Tu mejor racha: ${S.bestStreak}.</p>
    <div class="rewards"><span class="rw">${ic('snow')}Protectores: ${S.freezes}/2</span><span class="rw">${ic('trophy')}3 · 7 · 30 días = logros</span></div></div>`);
}
function renameSheet() {
  const s = sheet(`<h2 class="lt" style="font-size:26px;margin-bottom:12px">Tu nombre</h2><form id="f"><input class="field" id="nm" maxlength="18" value="${esc(S.name)}" placeholder="¿Cómo te llamas?" autocomplete="nickname"><button class="btn pri tint wide" style="margin-top:12px">Guardar</button></form>`);
  setTimeout(() => $('#nm', s).focus(), 350);
  $('#f', s).onsubmit = e => { e.preventDefault(); S.name = $('#nm', s).value.trim().slice(0, 18); save(); s.close(); refresh(); };
}
function openChest() {
  if (!chestReady()) return;
  S.q.chest = true;
  const gems = 40 + Math.floor(Math.random() * 6) * 10, frz = Math.random() < .25 && S.freezes < 2;
  S.gems += gems; if (frz) S.freezes++;
  save();
  sfx('lvl'); haptic([20, 30, 60]); confetti(180);
  modal(`<div class="burst"><span class="ava xl" style="--c1:#ffd60a;--c2:#ff9f0a">${ic('chest')}</span></div><h2>¡Cofre abierto!</h2><p>Misiones del día completadas.</p>
    <div class="rewards"><span class="rw">${ic('gem', 'c-gem')}+${gems}</span><span class="rw">${ic('star', 'c-gold')}+100 XP</span>${frz ? `<span class="rw">${ic('snow')}Protector de racha</span>` : ''}</div>
    <button class="btn pri orange tint wide" data-close>Genial</button>`, m => $('[data-close]', m).onclick = () => m.close()).then(() => { addXP(100); refresh(); });
}

/* ---------- Escenario (pantallas completas) ---------- */
let stageEl = null, stageCleanup = null;
function openStage(html) {
  closeStageNow();
  hold = true;
  stageEl = document.createElement('div');
  stageEl.className = 'stage';
  stageEl.innerHTML = html;
  document.body.append(stageEl);
  tabbar.classList.add('hide');
  document.body.classList.add('staged');
  return stageEl;
}
function closeStageNow() { if (stageEl) { stageCleanup && stageCleanup(); stageCleanup = null; stageEl.remove(); stageEl = null; } }
function closeStage() {
  if (!stageEl) return;
  const el = stageEl; stageCleanup && stageCleanup(); stageCleanup = null; stageEl = null;
  el.classList.add('out'); setTimeout(() => el.remove(), 330);
  tabbar.classList.remove('hide');
  document.body.classList.remove('staged');
  hold = false;
  render(false); renderTabs();
  runQueue();
}

/* ============================================================
   PARTIDA
   ============================================================ */
let GM = null;
const fmtClock = ms => { ms = Math.max(0, ms); const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function startGame(bot, o) {
  const user = o.color === 'r' ? (Math.random() < .5 ? 'w' : 'b') : o.color;
  GM = { bot, user, rated: !!(o.rated && bot), pos: new E.Pos(), fens: [E.START], over: false, busy: false, hints: 0,
    clock: o.time ? { w: o.time * 1000, b: o.time * 1000, t: Date.now() } : null, time: o.time,
    st: { checks: 0, caps: 0, castle: false, promo: false, ep: false }, legal: null, eloBefore: S.elo };
  const el = openStage(`<div class="in">
    <div class="tb"><button class="icon-btn glass" data-g="exit" aria-label="Salir">${ic('back')}</button><div class="grow"><div class="ttl">${bot ? `${GM.rated ? 'Clasificatoria' : 'Amistosa'} · ${bot.name}` : 'Dos jugadores'}</div><div class="tiny">${o.time ? `${o.time / 60} minutos` : 'Sin reloj'}${GM.rated && S.prov > 0 ? ' · calibración' : ''}</div></div><button class="icon-btn glass" data-g="sound" aria-label="Sonido">${ic('sound')}</button></div>
    <div style="position:relative"><div class="player glass" id="pT"></div><div id="bub"></div></div>
    <div class="bframe glass" id="bh"></div>
    <div class="player glass" id="pB"></div>
    <div class="moves" id="ml" aria-label="Jugadas"></div>
    <div class="actions glass">
      <button class="act" data-g="hint">${ic('bulb')}Pista${GM.rated ? `<small>${ic('gem')}10</small>` : ''}</button>
      <button class="act" data-g="undo"${GM.rated ? ' disabled' : ''}>${ic('undo')}Deshacer</button>
      <button class="act" data-g="flip">${ic('flip')}Girar</button>
      <button class="act" data-g="resign">${ic('flag')}${bot ? 'Rendirse' : 'Terminar'}</button>
    </div></div>`);
  GM.board = new Board($('#bh', el), {
    flip: user === 'b',
    canMove: () => !GM.over && !GM.busy && (!bot || GM.pos.turn === GM.user),
    board: () => GM.pos.b,
    mine: p => E.isW(p) === (GM.pos.turn === 'w'),
    legal: s => legal().filter(m => m.f === s),
    onMove: m => { GM.board.clearFx(); afterMove(m, true); if (!GM.over && bot) botMove(); }
  });
  GM.board.set(GM.pos.b);
  el.addEventListener('click', gameAction);
  players(); moveList();
  if (GM.clock) GM.timer = setInterval(tickClock, 200);
  const g = GM;
  stageCleanup = () => { clearInterval(g.timer); g.over = true; g.dead = true; };
  if (bot) setTimeout(() => say(bot.hi), 500);
  if (bot && user === 'b') setTimeout(botMove, 700);
}
const legal = () => GM.legal || (GM.legal = GM.pos.moves());
function side(color) {
  if (!GM.bot) return { name: color === 'w' ? 'Blancas' : 'Negras', sub: '', av: `<span class="ava sm" style="--c1:${color === 'w' ? '#f2f2f7' : '#3a3a3c'};--c2:${color === 'w' ? '#aeaeb2' : '#000'};color:${color === 'w' ? '#1c1c1e' : '#fff'}">${glyph('k')}</span>` };
  if (color === GM.user) return { name: S.name || 'Tú', sub: GM.rated ? `${S.elo}` : 'Amistosa', av: meAvatar() };
  return { name: GM.bot.name, sub: `${GM.bot.elo}`, av: avatar(GM.bot, 'sm') };
}
function captured(color) {
  const start = { p: 8, n: 2, b: 2, r: 2, q: 1 }, cnt = {};
  for (const p of GM.pos.b) if (p) cnt[p] = (cnt[p] || 0) + 1;
  const out = [];
  for (const t of 'qrbnp') { const ch = color === 'w' ? t : t.toUpperCase(); for (let i = 0; i < start[t] - (cnt[ch] || 0); i++) out.push(ch); }
  return out;
}
function material() { let s = 0; for (const p of GM.pos.b) if (p && p.toLowerCase() !== 'k') s += (E.isW(p) ? 1 : -1) * E.VAL[p.toLowerCase()]; return Math.round(s / 100); }
function players() {
  if (!GM || GM.dead) return;
  const bottom = GM.board.flip ? 'b' : 'w', top = bottom === 'w' ? 'b' : 'w', mat = material();
  const strip = c => {
    const s = side(c), caps = captured(c), adv = c === 'w' ? mat : -mat;
    const thinking = GM.busy && GM.bot && c !== GM.user;
    const ck = GM.clock ? `<div class="clock${GM.pos.turn === c && !GM.over ? ' on' : ''}${GM.clock[c] < 20000 ? ' low' : ''}" data-c="${c}">${fmtClock(GM.clock[c])}</div>` : '';
    return `${s.av}<div class="col grow"><div class="nm">${esc(s.name)} <span class="tiny num">${s.sub}</span>${thinking ? '<span class="think"><i></i><i></i><i></i></span>' : ''}</div><div class="caps">${caps.map(p => `<span>${glyph(p)}</span>`).join('')}${adv > 0 ? `<b>+${adv}</b>` : ''}</div></div>${ck}`;
  };
  $('#pT', stageEl).innerHTML = strip(top);
  $('#pB', stageEl).innerHTML = strip(bottom);
}
function moveList() {
  const pl = GM.pos.played;
  let h = '';
  pl.forEach((x, i) => { if (i % 2 === 0) h += `<span class="n">${i / 2 + 1}.</span>`; h += `<span class="${i === pl.length - 1 ? 'cur' : ''}">${x.san}</span>`; });
  const ml = $('#ml', stageEl);
  ml.innerHTML = h || '<span class="n">Mueve una pieza para empezar</span>';
  ml.scrollLeft = ml.scrollWidth;
}
function tickClock() {
  if (!GM || GM.over || !GM.clock) return;
  const now = Date.now(), c = GM.pos.turn;
  if (GM.pos.played.length >= 1) GM.clock[c] -= now - GM.clock.t;
  GM.clock.t = now;
  const el = $(`.clock[data-c="${c}"]`, stageEl);
  if (el) { el.textContent = fmtClock(GM.clock[c]); el.classList.toggle('low', GM.clock[c] < 20000); }
  if (GM.clock[c] <= 0) {
    const winner = c === 'w' ? 'b' : 'w';
    endGame(GM.bot ? (winner === GM.user ? 1 : 0) : (winner === 'w' ? 1 : 0), 'tiempo');
  }
}
function say(txt) {
  const b = $('#bub', stageEl); if (!b || !txt) return;
  b.innerHTML = `<div class="bubble glass thick">${esc(txt)}</div>`;
  clearTimeout(GM.sayT);
  GM.sayT = setTimeout(() => { const x = $('.bubble', b); if (x) { x.classList.add('out'); setTimeout(() => x.remove(), 300); } }, 3200);
}
function afterMove(m, byUser) {
  const pos = GM.pos;
  const isCap = !!m.c;
  pos.play(m);
  GM.legal = null;
  GM.fens.push(pos.fen());
  GM.board.animate(m, pos.b);
  GM.board.last(m);
  GM.board.check(pos);
  const chk = pos.inCheck();
  sfx(chk ? 'check' : isCap ? 'cap' : 'move');
  haptic(isCap ? 18 : 8);
  if (GM.clock) GM.clock.t = Date.now();
  const mover = pos.turn === 'w' ? 'b' : 'w';
  if (GM.bot && mover === GM.user) {
    if (chk) GM.st.checks++;
    if (isCap) GM.st.caps++;
    if (m.fl === 'k' || m.fl === 'q') GM.st.castle = true;
    if (m.pr) GM.st.promo = true;
    if (m.fl === 'e') GM.st.ep = true;
    if (isCap && Math.random() < .3) say(pick(GM.bot.cap));
    else if (chk && Math.random() < .35) say(pick(GM.bot.chk));
  }
  players(); moveList();
  const st = pos.status();
  if (st) {
    GM.lastM = m;
    if (st === 'mate') { const winner = mover; endGame(GM.bot ? (winner === GM.user ? 1 : 0) : (winner === 'w' ? 1 : 0), 'mate'); }
    else endGame(.5, st);
  }
}
async function botMove() {
  if (!GM || GM.over) return;
  GM.busy = true; players();
  const g = GM, t0 = Date.now(), b = g.bot;
  const early = g.pos.played.length < 8;
  const r = await ask({ type: 'best', fen: g.pos.fen(), hist: g.pos.hist, opt: { depth: b.depth, time: b.time, noise: early ? Math.max(b.noise, 30) : b.noise } });
  const minT = 450 + Math.random() * 500;
  const el = Date.now() - t0; if (el < minT) await wait(minT - el);
  if (g !== GM || g.over) return;
  g.busy = false;
  const m = r.move && g.pos.find(r.move);
  if (m) afterMove(m, false); else players();
}
async function gameAction(e) {
  const b = e.target.closest('[data-g]'); if (!b || !GM) return;
  const a = b.dataset.g; ac();
  if (a === 'exit') {
    if (!GM.over && GM.rated && GM.pos.played.length >= 2) {
      const s = sheet(`<h2 class="lt" style="font-size:26px">¿Abandonar la partida?</h2><p class="muted">Es una partida clasificatoria: salir cuenta como derrota.</p><div style="display:grid;gap:10px;margin-top:14px"><button class="btn pri red tint wide" id="y">Abandonar</button><button class="btn glass wide" id="n">Seguir jugando</button></div>`);
      $('#y', s).onclick = () => { s.close(); endGame(0, 'abandono'); };
      $('#n', s).onclick = () => s.close();
    } else closeStage();
  } else if (a === 'flip') { GM.board.setFlip(!GM.board.flip); GM.board.last(GM.pos.played.length ? GM.pos.played[GM.pos.played.length - 1].m : null); GM.board.check(GM.pos); players(); }
  else if (a === 'sound') { S.set.sound = !S.set.sound; save(); toast(S.set.sound ? 'Sonido activado' : 'Sonido desactivado', 'sound', '#ff6482', '#ff2d55'); }
  else if (a === 'undo') {
    if (GM.rated || GM.over || GM.busy) return;
    const n = GM.bot ? (GM.pos.turn === GM.user ? 2 : 1) : 1;
    for (let i = 0; i < n && GM.pos.played.length; i++) { GM.pos.undo(); GM.fens.pop(); }
    GM.legal = null; GM.board.set(GM.pos.b); GM.board.last(GM.pos.played.length ? GM.pos.played[GM.pos.played.length - 1].m : null); GM.board.check(GM.pos); GM.board.clearFx();
    players(); moveList(); sfx('tap');
  } else if (a === 'hint') {
    if (GM.over || GM.busy || (GM.bot && GM.pos.turn !== GM.user)) return;
    if (GM.rated) { if (S.gems < 10) return toast('Necesitas 10 gemas', 'gem', '#7cd3ff', '#0a84ff'); S.gems -= 10; save(); toast(`Pista: −10 gemas (te quedan ${S.gems})`, 'bulb', '#7cd3ff', '#0a84ff'); }
    b.disabled = true;
    const r = await ask({ type: 'best', fen: GM.pos.fen(), hist: GM.pos.hist, opt: { depth: 5, time: 900 } });
    b.disabled = false;
    if (!GM || !r.move) return;
    GM.hints++;
    GM.board.clearFx(); GM.board.arrow(E.sqIdx(r.move.slice(0, 2)), E.sqIdx(r.move.slice(2, 4)));
    sfx('ok');
  } else if (a === 'resign') {
    if (GM.over) return;
    const s = sheet(`<h2 class="lt" style="font-size:26px">${GM.bot ? '¿Rendirte?' : '¿Terminar la partida?'}</h2><p class="muted">${GM.bot ? (GM.rated ? 'Contará como derrota y perderás ELO.' : 'Contará como derrota en esta amistosa.') : 'Se declarará tablas.'}</p><div style="display:grid;gap:10px;margin-top:14px"><button class="btn pri red tint wide" id="y">${GM.bot ? 'Rendirme' : 'Terminar'}</button><button class="btn glass wide" id="n">Cancelar</button></div>`);
    $('#y', s).onclick = () => { s.close(); GM.bot ? endGame(0, 'abandono') : endGame(.5, 'acuerdo'); };
    $('#n', s).onclick = () => s.close();
  }
}
const REASON = { mate: 'por jaque mate', tiempo: 'por tiempo', abandono: 'por abandono', ahogado: 'por ahogado', repeticion: 'por triple repetición', material: 'por material insuficiente', cincuenta: 'por la regla de las 50 jugadas', acuerdo: 'de mutuo acuerdo' };
async function endGame(score, reason) {
  if (GM.over) return;
  const g = GM;
  g.over = true; clearInterval(g.timer); players();
  if (!g.bot) {
    sfx(score === .5 ? 'ok' : 'win');
    await wait(700);
    const t = score === .5 ? 'Tablas' : score === 1 ? 'Ganan blancas' : 'Ganan negras';
    addXP(15);
    const s = sheet(`<div style="text-align:center"><div class="result-h">${t}</div><p class="muted">${REASON[reason] || ''}</p><div class="rewards"><span class="rw">${ic('star', 'c-gold')}+15 XP</span></div><div style="display:grid;gap:10px"><button class="btn pri tint wide" id="again">Otra partida</button><button class="btn glass wide" id="out">Salir</button></div></div>`, { lock: true });
    $('#again', s).onclick = () => { s.close(); startGame(null, { color: 'w', time: 0, rated: false }); };
    $('#out', s).onclick = () => { s.close(); closeStage(); };
    return;
  }
  const b = g.bot, win = score === 1, draw = score === .5;
  sfx(win ? 'win' : draw ? 'ok' : 'lose'); haptic(win ? [30, 40, 30] : 40);
  say(win ? b.win : draw ? '¿Tablas? Me parece justo.' : b.lose);
  if (win) confetti();
  // Registro
  const rec = S.bots[b.id] || (S.bots[b.id] = { w: 0, d: 0, l: 0 });
  const firstBeat = win && !rec.w;
  const bi = D.bots.indexOf(b), nextLocked = bi + 1 < D.bots.length && !botUnlocked(bi + 1);
  rec[win ? 'w' : draw ? 'd' : 'l']++;
  const userMoves = Math.ceil(g.pos.played.length / 2);
  S.games++;
  if (win) { S.wins++; S.wstreak++; S.bestW = Math.max(S.bestW, S.wstreak); } else { S.wstreak = 0; draw ? S.draws++ : S.losses++; }
  // ELO
  let dElo = 0, shielded = false, promoted = null, demoted = null;
  const old = S.elo;
  if (g.rated) {
    dElo = eloDelta(b.elo, score);
    let ne = old + dElo;
    const L0 = league(old);
    if (ne < L0.min && S.shield > 0 && dElo < 0) { ne = L0.min; S.shield--; shielded = true; }
    S.elo = Math.max(100, ne); dElo = S.elo - old;
    if (S.prov > 0) S.prov--;
    S.peak = Math.max(S.peak, S.elo);
    S.eloHist.push(S.elo); S.eloHist = S.eloHist.slice(-200);
    const i0 = leagueIdx(old), i1 = leagueIdx(S.elo);
    if (i1 > i0) { promoted = D.leagues[i1]; S.shield = 3; S.gems += 50; }
    if (i1 < i0) demoted = D.leagues[i1];
  }
  save();
  // Misiones y logros inmediatos
  qev('game'); if (win) qev('win');
  if (g.st.checks) qev('check', g.st.checks);
  if (g.st.caps) qev('capture', g.st.caps);
  if (g.st.castle) qev('castle');
  if (g.st.promo) unlock('promote');
  if (g.st.ep) unlock('enpassant');
  if (win && reason === 'mate' && g.lastM) { const t = g.lastM.p.toLowerCase(); if (t === 'n') unlock('smother'); if (t === 'p' && !g.lastM.pr) unlock('pawnmate'); }
  if (win && b.elo - g.eloBefore >= 200) unlock('giant');
  if (win && b.id === 'oraculo') unlock('oracle');
  if (win && userMoves < 25 && reason !== 'abandono' && reason !== 'tiempo') unlock('quick');
  checkAch();
  await wait(900);
  if (g !== GM) return;
  // Hoja de resultados
  const L = league(S.elo), N = nextLeague(S.elo), lp = N ? (S.elo - L.min) / (N.min - L.min) : 1;
  const s = sheet(`<div style="text-align:center">
    <div class="row" style="justify-content:center">${avatar(b, '')}</div>
    <div class="result-h" style="color:${win ? 'var(--green)' : draw ? 'var(--ink)' : 'var(--red)'}">${win ? '¡Victoria!' : draw ? 'Tablas' : 'Derrota'}</div>
    <p class="muted" style="margin:2px 0 0">${REASON[reason] || ''} · ${userMoves} jugadas</p>
    ${g.rated ? `<div class="acc" style="grid-template-columns:auto 1fr auto">${emblem(L, 'sm')}<div><div class="tiny">${promoted ? '¡Ascenso!' : demoted ? 'Has bajado de liga' : 'Liga ' + L.name}${shielded ? ' · escudo usado' : ''}</div><div class="bar" style="margin-top:6px;--c1:${L.c1};--c2:${L.c2}"><i style="width:${lp * 100}%"></i></div></div><div style="text-align:right"><div class="pct num" id="eloN">${old}</div><b class="num ${dElo >= 0 ? 'up' : 'down'}">${fmtD(dElo)}</b></div></div>` : `<p class="tiny" style="margin-top:10px">Partida amistosa: sin cambios de ELO</p>`}
    <div id="an" class="acc" style="grid-template-columns:1fr"><div class="tiny">Analizando tu partida…</div><div class="bar"><i id="anp" style="width:0%"></i></div></div>
    <div class="xpl" id="xpl"></div>
    <div style="display:grid;gap:10px;grid-template-columns:1fr 1fr"><button class="btn glass" id="out">Salir</button><button class="btn pri tint" id="again" style="--c1:${b.c1};--c2:${b.c2}">Revancha</button></div>
  </div>`, { lock: true });
  if (g.rated) countUp($('#eloN', s), old, S.elo, 1100);
  // Análisis de precisión
  const userPlies = [];
  g.pos.played.forEach((x, i) => { const mover = i % 2 === 0 ? 'w' : 'b'; if (mover === g.user) userPlies.push(i + 1); });
  let acc = null, cls = null;
  if (userPlies.length >= 3) {
    const per = clamp(Math.round(3600 / g.fens.length), 35, 160);
    const r = await ask({ type: 'eval', fens: g.fens, depth: 3, time: per }, p => { const el = $('#anp', s); if (el) el.style.width = p * 100 + '%'; });
    if (r.evals) ({ acc, cls } = accuracy(r.evals, userPlies, g.user));
  }
  const an = $('#an', s);
  if (acc != null) {
    an.style.gridTemplateColumns = 'auto 1fr';
    an.innerHTML = `<div><div class="pct num" style="color:${acc >= 85 ? 'var(--green)' : acc >= 65 ? 'var(--orange)' : 'var(--red)'}">${acc}%</div><div class="tiny">Precisión</div></div><div class="cls">${CLS.map((c, i) => `<span><i style="background:${c[2]}"></i>${c[0]}<b class="num">${cls[i]}</b></span>`).join('')}</div>`;
    if (acc >= 75) qev('acc75');
    if (win && acc >= 90) unlock('flawless');
  } else an.innerHTML = `<div class="tiny">Partida demasiado corta para analizar</div>`;
  // XP
  const lines = [];
  const base = win ? 60 : draw ? 30 : 15;
  lines.push([win ? 'Victoria' : draw ? 'Tablas' : 'Participación', base]);
  const riv = Math.round(Math.max(0, b.elo - 300) / 25); if (riv) lines.push([`Rival de ${b.elo}`, riv]);
  if (acc != null && acc > 50) lines.push([`Precisión ${acc}%`, Math.round((acc - 50) * .6)]);
  if (win && S.firstWin !== dayStr()) { lines.push(['Primera victoria del día', 50]); S.firstWin = dayStr(); }
  if (win && S.wstreak >= 2) lines.push([`Racha de ${S.wstreak} victorias`, Math.round(base * Math.min(.5, .1 * (S.wstreak - 1)))]);
  if (firstBeat) lines.push([`Primera victoria contra ${b.name}`, b.boss ? 120 : 40]);
  let total = lines.reduce((a, l) => a + l[1], 0);
  if (!g.rated) { lines.push(['Partida amistosa', -Math.round(total / 2)]); total -= Math.round(total / 2); }
  const gemsWon = (win ? 10 : draw ? 5 : 2) + (firstBeat ? (b.boss ? 100 : 25) : 0);
  $('#xpl', s).innerHTML = lines.map((l, i) => `<div style="animation-delay:${i * .12}s"><span>${l[0]}</span><b class="num">${fmtD(l[1])} XP</b></div>`).join('') + `<div class="tot" style="animation-delay:${lines.length * .12}s"><span>Total</span><b class="num">${total} XP · ${gemsWon} gemas</b></div>`;
  addGems(gemsWon);
  setTimeout(() => addXP(total), lines.length * 120 + 200);
  if (promoted) enqueue(() => promoModal(promoted));
  if (demoted) toast(`Has bajado a ${demoted.name}`, 'shield', '#8e8e93', '#636366');
  if (firstBeat && nextLocked) enqueue(() => unlockBotModal(D.bots[bi + 1]));
  save();
  const rematch = { color: g.user === 'w' ? 'b' : 'w', time: g.time, rated: g.rated };
  $('#out', s).onclick = () => { s.close(); closeStage(); };
  $('#again', s).onclick = () => { s.close(); hold = false; runQueue(); setTimeout(() => startGame(b, rematch), queue.length ? 50 : 0); };
}
const CLS = [['Mejor', 2, '#30d158'], ['Excelente', 5, '#64d2ff'], ['Buena', 10, '#a1a1aa'], ['Imprecisión', 20, '#ffd60a'], ['Error', 35, '#ff9f0a'], ['Garrafal', 101, '#ff453a']];
function accuracy(ev, plies, user) {
  const wp = cp => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamp(cp, -2000, 2000))) - 1);
  const sg = user === 'w' ? 1 : -1, cls = CLS.map(() => 0);
  let sum = 0;
  for (const i of plies) {
    const before = wp(sg * ev[i - 1]), after = wp(sg * ev[i]);
    const loss = Math.max(0, before - after);
    sum += clamp(103.1668 * Math.exp(-0.04354 * loss) - 3.1669, 0, 100);
    cls[CLS.findIndex(c => loss < c[1])]++;
  }
  return { acc: Math.round(sum / plies.length), cls };
}
function countUp(el, a, b, ms) {
  if (!el) return;
  const t0 = performance.now();
  (function f(t) { const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(a + (b - a) * e); if (k < 1) requestAnimationFrame(f); })(t0);
}

/* ============================================================
   LECCIONES
   ============================================================ */
let LS = null;
const PRAISE = ['¡Correcto!', '¡Perfecto!', '¡Muy bien!', '¡Exacto!', '¡Bravo!', '¡Así se hace!'];
function startLesson(id) {
  const l = allLessons().find(x => x.id === id);
  if (!l) return;
  openStage(`<div class="in" id="ls"></div>`);
  const ls = LS = { l, i: 0, hearts: 3, mistakes: 0, busy: false };
  stageCleanup = () => { ls.dead = true; ls.board && ls.board.destroy(); };
  stageEl.addEventListener('click', lessonClick);
  step();
}
function lessonTop() {
  const n = LS.l.steps.length;
  return `<div class="tb lprog"><button class="icon-btn glass" data-l="exit" aria-label="Salir">${ic('close')}</button><div class="segs">${LS.l.steps.map((_, k) => `<i class="${k < LS.i ? 'on' : ''}"></i>`).join('')}</div><div class="hearts" aria-label="${LS.hearts} vidas">${[0, 1, 2].map(k => ic('heart', k < LS.hearts ? '' : 'off')).join('')}</div></div>`;
}
function step() {
  if (LS.board) { LS.board.destroy(); LS.board = null; }
  const st = LS.l.steps[LS.i], host = $('#ls', stageEl);
  LS.done = false; LS.busy = false;
  if (st.t === 'info') {
    host.innerHTML = `${lessonTop()}<div class="prompt glass"><div class="pk">${LS.l.unit.name}</div><div class="pt">${st.h}</div><p>${st.text}</p></div><div class="bframe glass" id="lb"></div><div class="foot"><button class="btn pri tint wide" data-l="next">Continuar</button></div>`;
    LS.board = new Board($('#lb', host), { interactive: false });
    LS.board.set(new E.Pos(st.fen).b);
    LS.board.mark('mark', (st.hl || []).map(E.sqIdx));
    return;
  }
  if (st.t === 'quiz') {
    host.innerHTML = `${lessonTop()}<div class="prompt glass"><div class="pk">Pregunta</div><div class="pt">${st.q}</div></div><div class="opts">${st.o.map((o, k) => `<button class="opt glass press" data-l="opt" data-k="${k}">${o}</button>`).join('')}</div><div id="fb"></div><div class="foot" id="ft"></div>`;
    return;
  }
  const pos = new E.Pos(st.fen);
  LS.pos = pos; LS.k = 0; LS.moves = 0; LS.got = new Set();
  const me = pos.turn;
  LS.me = me;
  const label = { stars: 'Recoge las estrellas', move: 'Tu jugada', check: 'Da jaque', mate: `Mate en ${st.n}`, line: 'Secuencia', win: 'Desafío' }[st.t];
  host.innerHTML = `${lessonTop()}<div class="prompt glass"><div class="pk">${label}${st.t === 'stars' ? ` · par ${st.par}` : ''}</div><div class="pt">${st.text}</div></div><div class="bframe glass" id="lb"></div><div id="fb"></div><div class="foot" id="ft">${['stars', 'quiz'].includes(st.t) ? '' : `<button class="btn glass wide" data-l="hint">${ic('bulb')}Pista</button>`}</div>`;
  LS.board = new Board($('#lb', host), {
    flip: me === 'b',
    canMove: () => !LS.done && !LS.busy && LS.pos.turn === LS.me,
    board: () => LS.pos.b,
    mine: p => E.isW(p) === (LS.me === 'w'),
    legal: s => LS.pos.moves().filter(m => m.f === s),
    onMove: m => lessonMove(m)
  });
  LS.board.set(pos.b);
  LS.board.check(pos);
  if (st.t === 'stars') LS.board.stars(st.stars.map(E.sqIdx).filter(s => !LS.got.has(s)));
}
function lessonPlay(m) {
  const p = LS.pos;
  const cap = !!m.c;
  p.play(m);
  LS.board.animate(m, p.b); LS.board.last(m); LS.board.check(p);
  sfx(p.inCheck() ? 'check' : cap ? 'cap' : 'move'); haptic(8);
}
async function lessonMove(m) {
  const st = LS.l.steps[LS.i], p = LS.pos, u = E.uci(m);
  LS.board.clearFx();
  if (st.t === 'stars') {
    lessonPlay(m);
    p.turn = LS.me; p.ep = -1;
    LS.moves++;
    const idx = st.stars.map(E.sqIdx);
    if (idx.includes(m.t) && !LS.got.has(m.t)) { LS.got.add(m.t); LS.board.grabStar(m.t); sfx('star'); haptic(15); }
    if (LS.got.size === idx.length) {
      const over = LS.moves > st.par;
      if (over) LS.mistakes++;
      return success(over ? `Lo lograste en ${LS.moves} jugadas. El par era ${st.par}: ¡inténtalo con menos la próxima vez!` : `En ${LS.moves} jugadas: ¡par perfecto!`);
    }
    return;
  }
  if (st.t === 'move') {
    if (st.ok.includes(u) || (m.pr && st.ok.includes(u.slice(0, 4)))) { lessonPlay(m); return success(); }
    return fail(m, 'Esa no es la jugada. Vuelve a intentarlo.');
  }
  if (st.t === 'check') {
    p.make(m); const ok = p.inCheck(); p.unmake(m);
    if (ok) { lessonPlay(m); return success(); }
    return fail(m, 'Esa jugada no ataca al rey.');
  }
  if (st.t === 'mate') {
    const left = st.n - LS.k;
    p.make(m); const ok = E.mated(p, left - 1); const isMate = p.status && !p.moves().length && p.inCheck(); p.unmake(m);
    if (!ok) return fail(m, left === 1 ? 'No es mate: el rey puede escapar.' : 'Esa jugada no fuerza el mate.');
    lessonPlay(m);
    if (isMate) return success('¡Jaque mate!');
    LS.k++; LS.busy = true;
    await wait(450);
    const r = await ask({ type: 'best', fen: p.fen(), opt: { depth: 2, time: 300 } });
    if (LS.dead) return;
    lessonPlay(p.find(r.move)); LS.busy = false;
    banner('tip', 'Buena jugada', 'Ahora remata.');
    return;
  }
  if (st.t === 'line') {
    const exp = st.line[LS.k];
    const last = LS.k === st.line.length - 1;
    let ok = u === exp || u === exp + 'q';
    if (!ok && last) { p.make(m); ok = !p.moves().length && p.inCheck(); p.unmake(m); }
    if (!ok) return fail(m, 'Hay algo mejor. Fíjate en lo que puedes atacar.');
    lessonPlay(m); LS.k++;
    if (LS.k >= st.line.length) return success();
    LS.busy = true;
    await wait(550);
    if (LS.dead) return;
    lessonPlay(p.find(st.line[LS.k])); LS.k++; LS.busy = false;
    if (LS.k >= st.line.length) return success();
    return;
  }
  if (st.t === 'win') {
    lessonPlay(m); LS.moves++;
    let s = p.status();
    if (s === 'mate') return success('¡Jaque mate! Técnica dominada.');
    if (s) return failReset(s === 'ahogado' ? '¡Ahogado! Es tablas. Deja siempre una casilla libre al rey.' : 'La partida terminó en tablas.');
    if (LS.moves >= st.max) return failReset(`Se acabaron las ${st.max} jugadas. ¡Inténtalo otra vez!`);
    LS.busy = true;
    const r = await ask({ type: 'best', fen: p.fen(), hist: p.hist, opt: { depth: 3, time: 400 } });
    await wait(250);
    if (LS.dead) return;
    lessonPlay(p.find(r.move)); LS.busy = false;
    s = p.status();
    if (s) return failReset('La partida terminó en tablas.');
    banner('tip', `Jugada ${LS.moves} de ${st.max}`, 'Sigue empujando al rey hacia el borde.');
  }
}
function banner(kind, t, sub) {
  const fb = $('#fb', stageEl); if (!fb) return;
  fb.innerHTML = `<div class="banner glass ${kind}"><span class="bi">${ic(kind === 'ok' ? 'check' : kind === 'no' ? 'close' : 'bulb')}</span><div><div class="bt">${t}</div>${sub ? `<div class="bs">${sub}</div>` : ''}</div></div>`;
}
function success(sub) {
  LS.done = true;
  sfx('ok'); haptic([10, 30, 10]);
  banner('ok', pick(PRAISE), sub || '');
  $('#ft', stageEl).innerHTML = `<button class="btn pri green tint wide" data-l="next">Continuar</button>`;
}
function loseHeart() {
  LS.hearts--; LS.mistakes++;
  sfx('bad'); haptic([40, 30, 40]);
  const h = $('.hearts', stageEl); if (h) h.outerHTML = `<div class="hearts">${[0, 1, 2].map(k => ic('heart', k < LS.hearts ? '' : 'off')).join('')}</div>`;
  if (LS.hearts <= 0) { setTimeout(outOfHearts, 600); return true; }
  return false;
}
function fail(m, msg) {
  LS.board.flash(m.t, false); LS.board.shake();
  const pc = LS.board.map[m.f]; if (pc) pc.style.transform = LS.board.tf(m.f);
  banner('no', 'Casi…', msg);
  loseHeart();
}
function failReset(msg) {
  LS.done = true;
  banner('no', 'Inténtalo de nuevo', msg);
  const dead = loseHeart();
  if (!dead) $('#ft', stageEl).innerHTML = `<button class="btn pri tint wide" data-l="retry">Reintentar</button>`;
}
function outOfHearts() {
  if (!LS || LS.dead) return;
  const s = sheet(`<div style="text-align:center;display:grid;gap:10px;justify-items:center"><span class="ava xl" style="--c1:#ff6a5f;--c2:#e2271c">${ic('heart')}</span><h2 class="lt" style="font-size:26px">Sin vidas</h2><p class="muted" style="margin:0">Equivocarse es parte de aprender. Recupera tus vidas o empieza la lección de nuevo.</p>
    <button class="btn pri red tint wide" id="refill"${S.gems < 30 ? ' disabled' : ''}>${ic('heart')}Recuperar vidas · ${ic('gem')}30</button><button class="btn glass wide" id="restart">Empezar de nuevo</button><button class="btn wide" id="quit">Salir</button></div>`, { lock: true });
  $('#refill', s).onclick = () => { S.gems -= 30; save(); LS.hearts = 3; s.close(); sfx('coin'); step(); };
  $('#restart', s).onclick = () => { s.close(); startLesson(LS.l.id); };
  $('#quit', s).onclick = () => { s.close(); closeStage(); };
}
async function lessonClick(e) {
  const b = e.target.closest('[data-l]'); if (!b || !LS) return;
  const a = b.dataset.l, st = LS.l.steps[LS.i];
  if (a === 'exit') {
    if (LS.i === 0) return closeStage();
    const s = sheet(`<h2 class="lt" style="font-size:26px">¿Salir de la lección?</h2><p class="muted">Perderás el progreso de esta lección.</p><div style="display:grid;gap:10px;margin-top:14px"><button class="btn pri red tint wide" id="y">Salir</button><button class="btn glass wide" id="n">Seguir aprendiendo</button></div>`);
    $('#y', s).onclick = () => { s.close(); closeStage(); };
    $('#n', s).onclick = () => s.close();
  } else if (a === 'next') {
    LS.i++; sfx('tap');
    if (LS.i >= LS.l.steps.length) return finishLesson();
    step();
  } else if (a === 'retry') step();
  else if (a === 'opt') {
    if (LS.done) return;
    const k = +b.dataset.k;
    if (k === st.a) {
      b.classList.add('right'); LS.done = true;
      sfx('ok'); haptic([10, 30, 10]);
      banner('ok', pick(PRAISE), st.ex);
      $('#ft', stageEl).innerHTML = `<button class="btn pri green tint wide" data-l="next">Continuar</button>`;
    } else {
      b.classList.add('wrong'); b.disabled = true;
      banner('no', 'No exactamente', 'Piénsalo otra vez.');
      loseHeart();
    }
  } else if (a === 'hint') {
    if (LS.done || LS.busy) return;
    let mv = null;
    if (st.t === 'line') mv = st.line[LS.k];
    else if (st.t === 'move') mv = st.ok[0];
    else if (st.t === 'check') { const m = LS.pos.moves().find(m => { LS.pos.make(m); const c = LS.pos.inCheck(); LS.pos.unmake(m); return c; }); mv = m && E.uci(m); }
    else if (st.t === 'mate') { const m = E.mateIn(LS.pos, st.n - LS.k); mv = m && E.uci(m); }
    else if (st.t === 'win') { b.disabled = true; const r = await ask({ type: 'best', fen: LS.pos.fen(), hist: LS.pos.hist, opt: { depth: 5, time: 800 } }); b.disabled = false; mv = r.move; }
    if (mv && LS.board) { LS.board.clearFx(); LS.board.arrow(E.sqIdx(mv.slice(0, 2)), E.sqIdx(mv.slice(2, 4))); sfx('tap'); }
  }
}
function finishLesson() {
  const l = LS.l, stars = LS.mistakes === 0 ? 3 : LS.mistakes === 1 ? 2 : 1;
  const prev = S.lessons[l.id] || 0;
  const xp = prev ? 10 + Math.max(0, stars - prev) * 5 : 20 + stars * 5;
  const gems = prev ? 0 : 5;
  S.lessons[l.id] = Math.max(prev, stars);
  save();
  qev('lesson'); if (stars === 3) qev('lesson3');
  checkAch();
  sfx('win'); confetti(stars === 3 ? 180 : 90); haptic([20, 40, 20]);
  const nl = nextLesson();
  $('#ls', stageEl).innerHTML = `<div style="margin:auto 0;text-align:center;display:grid;gap:8px;justify-items:center">
    <div class="row" style="gap:6px">${[1, 2, 3].map(k => `<svg class="i f" viewBox="0 0 24 24" style="width:${k === 2 ? 84 : 64}px;height:${k === 2 ? 84 : 64}px;color:${k <= stars ? '#ffcc00' : 'var(--ink3)'};${k <= stars ? 'filter:drop-shadow(0 4px 10px rgba(255,170,0,.5));' : ''}animation:pop .6s var(--spring) ${.25 * k}s both">${I.star}</svg>`).join('')}</div>
    <h2 class="lt" style="font-size:32px;margin-top:6px">¡Lección completada!</h2><p class="muted" style="margin:0">${l.name} · ${l.unit.name}</p>
    <div class="rewards"><span class="rw">${ic('star', 'c-gold')}+${xp} XP</span>${gems ? `<span class="rw">${ic('gem', 'c-gem')}+${gems}</span>` : ''}<span class="rw">${LS.mistakes ? `${LS.mistakes} fallo${LS.mistakes > 1 ? 's' : ''}` : 'Sin fallos'}</span></div>
    <div style="display:grid;gap:10px;width:100%">${nl ? `<button class="btn pri green tint wide" data-l="cont" data-id="${nl.id}">Siguiente: ${nl.name}</button>` : ''}<button class="btn glass wide" data-l="exit2">Volver al curso</button></div></div>`;
  addGems(gems);
  setTimeout(() => addXP(xp), 500);
  stageEl.addEventListener('click', e => {
    const b = e.target.closest('[data-l=cont],[data-l=exit2]'); if (!b) return;
    if (b.dataset.l === 'exit2') closeStage();
    else { const id = b.dataset.id; closeStageNow(); hold = false; runQueue(); startLesson(id); }
  });
}

/* ============================================================
   PROBLEMAS
   ============================================================ */
let PS = null;
function choosePuzzle(target, avoid) {
  const pool = PZ.filter(z => !avoid.includes(z.id));
  const src = pool.length ? pool : PZ;
  const sorted = src.slice().sort((a, b) => Math.abs(a.r - target) - Math.abs(b.r - target));
  return pick(sorted.slice(0, 6));
}
function startPuzzle(mode, rush) {
  let z;
  if (mode === 'daily') z = dailyPuzzle().z;
  else if (mode === 'rush') z = choosePuzzle(600 + rush.score * 55, rush.used);
  else z = choosePuzzle(S.pz.elo, S.pz.seen);
  if (mode === 'rush') rush.used.push(z.id);
  const first = !PS || PS.mode !== mode || !stageEl || PS.dead;
  const pos = new E.Pos(z.pre);
  const me = pos.turn === 'w' ? 'b' : 'w';
  const title = mode === 'daily' ? 'Problema del día' : mode === 'rush' ? 'Contrarreloj' : 'Clasificatorio';
  const hud = mode === 'rush'
    ? `<div class="rushbar glass" style="padding:10px 14px;border-radius:20px"><span class="sc num" id="rsc">${rush.score}</span><span class="tiny grow">puntos</span><div class="strikes">${[0, 1, 2].map(k => `<i class="${k < rush.strikes ? 'x' : ''}">×</i>`).join('')}</div><span class="timer num" id="rtm">${fmtClock(rush.end - Date.now())}</span></div>`
    : '';
  const html = `<div class="in">
    <div class="tb"><button class="icon-btn glass" data-p="exit" aria-label="Salir">${ic('close')}</button><div class="grow"><div class="ttl">${title}</div><div class="tiny">${mode === 'rated' ? `Tu ELO ${S.pz.elo} · problema ${z.r}` : mode === 'daily' ? 'Recompensa: 30 gemas' : `Dificultad ${z.r}`}</div></div></div>
    ${hud}
    <div class="prompt glass"><div class="pk">${me === 'w' ? 'Juegan blancas' : 'Juegan negras'}</div><div class="pt">Encuentra el mate en ${z.n}</div></div>
    <div class="bframe glass" id="pb"></div>
    <div id="fb"></div>
    <div class="foot" id="ft">${mode === 'rush' ? '' : `<button class="btn glass wide" data-p="hint">${ic('bulb')}Pista${mode === 'rated' ? ' (no suma ELO)' : ''}</button>`}</div></div>`;
  if (first) { openStage(html); stageEl.addEventListener('click', puzzleClick); stageCleanup = () => { if (PS) { PS.dead = true; if (PS.rush) clearInterval(PS.rush.timer); } }; }
  else { PS.dead = true; PS.board && PS.board.destroy(); stageEl.innerHTML = html; }
  PS = { mode, z, rush, left: z.n, failed: false, hinted: false, done: false, busy: true, pos, me };
  PS.board = new Board($('#pb', stageEl), {
    flip: me === 'b',
    canMove: () => !PS.done && !PS.busy,
    board: () => PS.pos.b,
    mine: p => E.isW(p) === (PS.me === 'w'),
    legal: s => PS.pos.moves().filter(m => m.f === s),
    onMove: m => puzzleMove(m)
  });
  PS.board.set(pos.b);
  const ps = PS;
  setTimeout(() => {
    if (ps !== PS || ps.dead) return;
    const m = pos.find(z.last);
    pos.play(m); ps.board.animate(m, pos.b); ps.board.last(m); ps.board.check(pos);
    sfx(m.c ? 'cap' : 'move');
    ps.busy = false;
  }, !first ? 350 : 700);
}
function pzPlay(m) {
  const p = PS.pos, cap = !!m.c;
  p.play(m); PS.board.animate(m, p.b); PS.board.last(m); PS.board.check(p);
  sfx(p.inCheck() ? 'check' : cap ? 'cap' : 'move'); haptic(8);
}
async function puzzleMove(m) {
  const p = PS.pos, ps = PS;
  ps.board.clearFx();
  p.make(m);
  const ok = E.mated(p, ps.left - 1), mate = !p.moves().length && p.inCheck();
  p.unmake(m);
  if (!ok) {
    ps.board.flash(m.t, false); ps.board.shake();
    const pc = ps.board.map[m.f]; if (pc) pc.style.transform = ps.board.tf(m.f);
    sfx('bad'); haptic([40, 30, 40]);
    return puzzleFail();
  }
  pzPlay(m);
  if (mate) return puzzleSolved();
  ps.left--; ps.busy = true;
  await wait(380);
  const r = await ask({ type: 'best', fen: p.fen(), opt: { depth: 2, time: 250 } });
  if (ps !== PS || ps.dead) return;
  pzPlay(p.find(r.move)); ps.busy = false;
}
function puzzleFail() {
  const ps = PS;
  if (ps.mode === 'rush') {
    ps.rush.strikes++;
    ps.done = true;
    $$('.strikes i', stageEl).forEach((x, k) => x.classList.toggle('x', k < ps.rush.strikes));
    S.pz.run = 0; save();
    if (ps.rush.strikes >= 3) return setTimeout(() => endRush(), 700);
    return setTimeout(() => { if (PS === ps && !ps.dead) startPuzzle('rush', ps.rush); }, 800);
  }
  if (!ps.failed && ps.mode === 'rated') {
    ps.failed = true;
    const ex = 1 / (1 + Math.pow(10, (ps.z.r - S.pz.elo) / 400)), d = Math.round(24 * (0 - ex));
    S.pz.elo = Math.max(100, S.pz.elo + d); S.pz.failed++; S.pz.run = 0;
    S.pz.hist.push(S.pz.elo); S.pz.hist = S.pz.hist.slice(-100);
    save();
    banner('no', 'Incorrecto', `${d} ELO de problemas. Puedes seguir intentándolo o ver la solución.`);
  } else {
    ps.failed = true;
    banner('no', 'No es esa', 'Busca jaques, capturas y amenazas.');
  }
  $('#ft', stageEl).innerHTML = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><button class="btn glass" data-p="sol">Ver solución</button><button class="btn pri tint" data-p="next">${ps.mode === 'daily' ? 'Salir' : 'Siguiente'}</button></div>`;
}
function puzzleSolved() {
  const ps = PS, z = ps.z;
  ps.done = true;
  sfx('ok'); haptic([10, 30, 10]);
  if (ps.mode === 'rush') {
    ps.rush.score++; S.pz.solved++; save();
    const el = $('#rsc', stageEl); if (el) { el.textContent = ps.rush.score; }
    floaty('+1', innerWidth / 2, innerHeight * .3);
    return setTimeout(() => { if (PS === ps && !ps.dead) startPuzzle('rush', ps.rush); }, 500);
  }
  const clean = !ps.failed && !ps.hinted;
  let sub = '', xp = 0, gems = 0;
  if (ps.mode === 'rated') {
    S.pz.seen.push(z.id); S.pz.seen = S.pz.seen.slice(-60);
    if (clean) {
      const ex = 1 / (1 + Math.pow(10, (z.r - S.pz.elo) / 400)), d = Math.round(24 * (1 - ex));
      S.pz.elo += d; S.pz.solved++; S.pz.run++; S.pz.best = Math.max(S.pz.best, S.pz.run);
      S.pz.hist.push(S.pz.elo); S.pz.hist = S.pz.hist.slice(-100);
      xp = 8 + Math.round(z.r / 150); sub = `+${d} ELO de problemas · racha ${S.pz.run}`;
      qev('puzzle'); qev('pstreak', 1);
      if (S.pz.run % 5 === 0) { gems = 5; sub += ' · bonus de racha'; }
    } else { xp = 3; sub = 'Resuelto con ayuda: no suma ELO'; }
  } else if (ps.mode === 'daily') {
    const first = S.pz.daily !== dayStr();
    S.pz.daily = dayStr();
    if (first) { gems = 30; xp = 40; S.pz.solved++; qev('puzzle'); confetti(120); }
    sub = first ? '¡Recompensa diaria conseguida!' : 'Ya lo resolviste hoy';
  }
  save(); checkAch();
  banner('ok', '¡Jaque mate!', sub);
  if (gems) addGems(gems);
  if (xp) addXP(xp);
  $('#ft', stageEl).innerHTML = ps.mode === 'daily' ? `<button class="btn pri green tint wide" data-p="exit">Hecho</button>` : `<button class="btn pri green tint wide" data-p="next">Siguiente problema</button>`;
}
async function showSolution() {
  const ps = PS; ps.busy = true; ps.done = true;
  while (!ps.dead) {
    const m = E.mateIn(ps.pos, ps.left);
    if (!m) break;
    ps.board.clearFx(); ps.board.arrow(m.f, m.t);
    await wait(650); if (ps.dead) return;
    pzPlay(m);
    if (!ps.pos.moves().length) break;
    await wait(500);
    const r = await ask({ type: 'best', fen: ps.pos.fen(), opt: { depth: 2, time: 250 } });
    if (ps.dead) return;
    pzPlay(ps.pos.find(r.move)); ps.left--;
    await wait(400);
  }
  ps.board.clearFx();
}
function puzzleClick(e) {
  const b = e.target.closest('[data-p]'); if (!b || !PS) return;
  const a = b.dataset.p;
  if (a === 'exit') {
    if (PS.mode === 'rush' && !PS.rush.over) { endRush(); return; }
    closeStage();
  } else if (a === 'next') { if (PS.mode === 'daily') closeStage(); else startPuzzle(PS.mode, PS.rush); }
  else if (a === 'sol') { b.disabled = true; showSolution(); }
  else if (a === 'hint') {
    if (PS.done || PS.busy) return;
    const m = E.mateIn(PS.pos, PS.left);
    if (!m) return;
    PS.hinted = true;
    if (!PS.hint1) { PS.hint1 = true; PS.board.mark('hint', [m.f]); banner('tip', 'Pista', 'Mueve la pieza resaltada.'); }
    else { PS.board.arrow(m.f, m.t); }
    sfx('tap');
  }
}
function startRushIntro() {
  const s = sheet(`<div style="text-align:center;display:grid;gap:8px;justify-items:center"><span class="ava xl" style="--c1:#ff6482;--c2:#ff2d55">${ic('clock')}</span><h2 class="lt" style="font-size:28px">Contrarreloj</h2>
    <p class="muted" style="margin:0">Resuelve todos los problemas que puedas en 3 minutos. Tres errores y se acaba. Cada acierto sube la dificultad.</p>
    <div class="rewards"><span class="rw">${ic('trophy')}Récord: ${S.pz.rush}</span><span class="rw">${ic('star', 'c-gold')}6 XP por punto</span></div>
    <button class="btn pri red tint wide" id="go">${ic('play')}Empezar</button></div>`);
  $('#go', s).onclick = () => {
    s.close();
    const rush = { score: 0, strikes: 0, used: [], end: Date.now() + 180000, over: false };
    PS = null;
    startPuzzle('rush', rush);
    rush.timer = setInterval(() => {
      const left = rush.end - Date.now(), el = $('#rtm', stageEl);
      if (el) { el.textContent = fmtClock(left); el.style.color = left < 20000 ? 'var(--red)' : ''; }
      if (left <= 0) endRush();
    }, 250);
  };
}
function endRush() {
  const ps = PS; if (!ps || !ps.rush || ps.rush.over) return;
  const r = ps.rush; r.over = true; clearInterval(r.timer); ps.done = true;
  const rec = r.score > S.pz.rush;
  if (rec) S.pz.rush = r.score;
  save();
  qev('rush', r.score); checkAch();
  sfx(rec ? 'win' : 'ok'); if (rec && r.score) confetti();
  const xp = r.score * 6, gems = r.score;
  const s = sheet(`<div style="text-align:center;display:grid;gap:6px;justify-items:center"><div class="tiny">${r.strikes >= 3 ? 'Tres errores' : 'Se acabó el tiempo'}</div><div class="bignum num">${r.score}</div><h2 class="lt" style="font-size:26px">${rec ? '¡Nuevo récord!' : 'puntos'}</h2><p class="muted" style="margin:0">Récord personal: ${S.pz.rush}</p>
    <div class="rewards"><span class="rw">${ic('star', 'c-gold')}+${xp} XP</span><span class="rw">${ic('gem', 'c-gem')}+${gems}</span></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%"><button class="btn glass" id="out">Salir</button><button class="btn pri red tint" id="again">Otra vez</button></div></div>`, { lock: true });
  addGems(gems); if (xp) addXP(xp);
  $('#out', s).onclick = () => { s.close(); closeStage(); };
  $('#again', s).onclick = () => { s.close(); closeStage(); setTimeout(startRushIntro, 400); };
}

/* ---------- Bienvenida ---------- */
function onboard() {
  if (S.onboard) return;
  const lv = [['Soy nuevo', 'Quiero aprender desde cero', 600, 700], ['Conozco las reglas', 'He jugado alguna vez', 800, 900], ['Juego a menudo', 'Conozco tácticas básicas', 1000, 1100], ['Soy fuerte', 'Juego torneos o en línea', 1200, 1300]];
  let pickd = 0;
  const s = sheet(`<div style="text-align:center;display:grid;gap:8px;justify-items:center">
    <div class="row" style="gap:4px">${['n', 'q', 'k'].map((g, i) => `<span class="ava" style="--c1:${['#5ac8fa', '#ffd60a', '#ff6482'][i]};--c2:${['#0a84ff', '#ff9f0a', '#ff2d55'][i]};animation:pop .6s var(--spring) ${i * .12}s both">${glyph(g)}</span>`).join('')}</div>
    <h2 class="lt" style="font-size:30px;margin-top:8px">Bienvenido a Gambito</h2>
    <p class="muted" style="margin:0">Aprende, resuelve problemas y escala la torre de rivales. Cada jugada te da experiencia.</p></div>
    <form id="f" style="margin-top:14px"><div class="lbl">¿Cómo te llamas?</div><input class="field" id="nm" maxlength="18" placeholder="Tu nombre" autocomplete="nickname">
    <div class="lbl">¿Cuánto sabes de ajedrez?</div><div class="opts" id="lv">${lv.map((l, i) => `<button type="button" class="opt glass press${i === 0 ? ' right' : ''}" data-i="${i}"><b>${l[0]}</b><div class="tiny">${l[1]}</div></button>`).join('')}</div>
    <button class="btn pri tint wide" style="margin-top:14px">Empezar a jugar</button></form>`, { lock: true });
  $('#lv', s).addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; pickd = +b.dataset.i; $$('#lv .opt', s).forEach(x => x.classList.toggle('right', x === b)); sfx('tap'); });
  $('#f', s).onsubmit = e => {
    e.preventDefault();
    S.name = $('#nm', s).value.trim().slice(0, 18);
    S.elo = S.peak = lv[pickd][2]; S.eloHist = [S.elo];
    S.pz.elo = lv[pickd][3]; S.pz.hist = [S.pz.elo];
    S.onboard = true; save();
    s.close(); sfx('lvl'); confetti(100);
    refresh();
    setTimeout(() => toast('¡+120 gemas de bienvenida!', 'gem', '#7cd3ff', '#0a84ff'), 500);
  };
}

/* ---------- Arranque ---------- */
quests();
renderTabs();
render(true);
onboard();
document.addEventListener('visibilitychange', () => { if (!document.hidden && !stageEl) refresh(); });
}
