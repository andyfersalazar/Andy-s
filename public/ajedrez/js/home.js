// Hoy y apariencia
import { Board } from './board.js'
import { S, save, streak, level, day, note, setLevel, reset, reward } from './store.js'
import { patch, register, go, $, ic, btn, esc, sheet, closeSheet, toast, BOARDS, SETS, ACCENTS, loadSet, uri, setLook, look, refresh, seg as segs, row } from './ui.js'
import { play, buzz } from './fx.js'
import { daily, solver, tag } from './train.js'
import { plan } from './path.js'
import { streakSheet } from './progreso.js'
import './ideas.js'
import { bot, es } from './play.js'
import { Chess } from './vendor/chess.js'

register('hoy', v => {
  const n = streak(), lv = level(), done = S.daily === day(), P = plan(), nx = P.find(x => !x.done && x.a), all = P.every(x => x.done), rest = P.filter(x => !x.done && x.a && x !== nx && !(x.k === 'par' && S.live)); let sv, alive = true
  v.innerHTML = `<div class="hero"><div class="top" style="margin:0"><button class="tag" data-a="go:progreso" aria-label="Nivel: ${lv.name}">${ic(lv.piece)}${lv.name}</button><span class="grow"></span><button class="tag num ${n ? 'hot' : ''}" data-a="streak" aria-label="Racha de ${n} días">${ic('flame', 'fill')}${n}</button></div>
  <div class="cap1"><div><h1 class="tt">Reto del día</h1><p class="mut st">&nbsp;</p></div><button class="ibtn hb" data-a="hint" aria-label="Pista">${ic('hint')}</button></div><div class="bw"></div></div>
  <div class="plan">${S.on ? `<div class="steps" role="img" aria-label="Plan de hoy: ${P.filter(x => x.done).length} de 4">${P.map(x => `<i class="${x.done ? 'y' : x === nx ? 'n' : ''}"></i>`).join('')}</div>${all || !nx ? `<h2>${all ? 'Plan de hoy completo' : 'Solo falta el reto'}</h2><p class="why">${all ? 'Mañana tendrás uno nuevo, según cómo juegues.' : 'Resuélvelo en el tablero para cerrar el día.'}</p>${btn('go:jugar', 'Jugar otra partida', 'wide')}` : `<h2>${esc(nx.h)}</h2><p class="why">${esc(nx.why)}</p>${btn('nx', S.live && nx.k === 'par' ? 'Continuar partida' : 'Empezar', (done ? 'pri' : 'ink') + ' wide')}${rest.length || (S.live && nx.k !== 'par') ? `<div class="rest">${S.live && nx.k !== 'par' ? row('go:partida', 'play', 'Continuar partida', S.live.mode === 'two' ? 'Dos jugadores' : `Contra ${esc(bot(S.live.bot).name)}`) : ''}${rest.map(x => row('step:' + x.k, '<i class="rad"></i>', esc(x.h))).join('')}</div>` : ''}`}` : `<h2>Encuentra tu nivel</h2><p class="why">Ocho ejercicios ajustan rivales, lecciones y plan diario.</p><div class="stack">${btn('test', 'Hacer la prueba', 'pri wide')}<div class="row2">${btn('lvl:400', 'Empiezo de cero')}${btn('pick', 'Ya sé mi nivel')}</div></div>`}</div>`
  const b = new Board($('.bw', v), { coords: S.set.coords }), st = h => $('.st', v).innerHTML = h
  Promise.all([daily(), Promise.race([look(), new Promise(r => setTimeout(r, 1500))])]).then(([p]) => {
    if (!alive) return; const w = p.f.split(' ')[1] === 'w'; if (!w) { b.white = false; b.coords() } b.set(p.f, { animate: false }); b.deal()
    if (done) { const c = new Chess(p.f); let l; for (const m of p.s.split(' ')) l = c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }); b.set(c.fen(), { animate: false, last: [l.from, l.to] }); if (c.inCheck()) b.check(c.findPiece({ type: 'k', color: c.turn() })[0], c.isCheckmate()); st('Resuelto. Mañana hay otro.'); $('.hb', v).hidden = true; b.host.classList.add('still'); return }
    st(`Juegan ${w ? 'blancas' : 'negras'}${p.t.some(x => /^mate\d/.test(x)) ? ' y dan mate' : ' y ganan'}`); let h = 0, bad = 0
    sv = solver(b, p, { right: i => i < p.s.split(' ').length && st('Bien. Sigue.'), wrong: m => { bad++; st(`${es(m.san)} no es. Prueba otra vez.`) }, done: (_, m) => { S.daily = day(); note(tag(p), !bad && !h); const x = bad || h ? 12 : 25; play('win'); setTimeout(() => alive && b.wave(m.to), 260); buzz([20, 40, 60]); st(`<b class="up">Resuelto. +${x} XP</b>`); $('.hb', v).hidden = true; reward(x, 't'); b.setMoves(null); setTimeout(() => alive && !$('.sheet') && soft(), 1900) } })
    acts.hint = () => sv.hint(++h)
  }).catch(() => st('Sin conexión: no se pudo cargar el reto.'))
  const soft = () => { const y = v.scrollTop; refresh(); $('#view').scrollTop = y }
  const acts = { hint() {}, streak: streakSheet, nx: () => S.live && nx.k === 'par' ? go('partida') : go(nx.a, nx.p || {}), step: k => { const x = P.find(x => x.k === k); go(x.a, x.p || {}) }, test: () => go('tactica', { mode: 'test' }), lvl: r => { setLevel(+r); closeSheet(true); toast('Listo. Todo ajustado a tu nivel'); if (+r > 400) for (const id of ['torre', 'alfil', 'dama', 'caballo', 'peon', 'rey', 'valor', ...(+r > 800 ? ['jaque', 'mate', 'ahogado', 'enroque', 'especial', 'escalera'] : [])]) S.les[id] ||= 1; save(true); soft() }, pick: () => sheet(`<h2>¿Cuánto juegas?</h2><div class="stack" style="margin-top:16px">${[[800, 'Sé las reglas'], [1200, 'Juego a veces'], [1700, 'Juego en club']].map(([r, x]) => btn('lvl:' + r, x, 'wide')).join('')}</div>`, { lvl: r => acts.lvl(r) }) }
  return { acts, leave() { alive = false; sv?.kill() } }
})

const MIX = { studio: ['Tempo', 'pizarra', 'tempo', 'bermellon', false], salon: ['Salón', 'roble', 'marfil', 'esmeralda', true], torneo: ['Torneo', 'club', 'clasica', 'cobalto', false], gabinete: ['Gabinete', 'nogal', 'nogal', 'frambuesa', true], marino: ['Marino', 'oceano', 'celta', 'cobalto', false], imprenta: ['Imprenta', 'papel', 'merida', 'grafito', false], flora: ['Cobre', 'arena', 'cobre', 'bermellon', false], arcade: ['Arcade', 'menta', 'bolsillo', 'violeta', false] }
register('estilo', v => {
  const s = S.set, two = (b, x = '') => `<i class="two" style="--l:${BOARDS[b][1]};--d:${BOARDS[b][2]}">${x}</i>`, seg = (k, L) => segs('set:' + k, L, s[k]), tog = (k, n) => `<button class="tog" role="switch" aria-checked="${!!s[k]}" data-a="tog:${k}"><span>${n}</span><i></i></button>`; let b
  const sw = (a, on, inner, n, c = '') => `<button class="sw ${on ? 'on' : ''} ${c}" aria-pressed="${on}" data-a="${a}">${inner}${n}</button>`
  v.innerHTML = `<div><div class="top"><button class="ibtn" data-a="back" aria-label="Volver">${ic('back')}</button><div class="ttl">Apariencia</div><span style="width:34px"></span></div><div class="prev"><div class="bw"></div></div><div class="opt"></div></div>`
  const draw = () => patch($('.opt', v), `<p class="lab">Tema</p>${seg('theme', [['light', 'Claro'], ['dark', 'Oscuro'], ['auto', 'Automático']])}
  <p class="lab">Ambientes</p><div class="grid">${Object.entries(MIX).map(([k, m]) => sw('mix:' + k, s.board === m[1] && s.pieces === m[2] && s.accent === m[3], two(m[1], `<img alt="" data-s="${m[2]}:bN">`), m[0])).join('')}</div>
  <p class="lab">Piezas</p><div class="grid">${Object.entries(SETS).map(([k, n]) => sw('set:pieces:' + k, s.pieces === k, `<i><img alt="" data-s="${k}:wN"></i>`, n, 'ps')).join('')}</div>
  <p class="lab">Tablero</p><div class="grid">${Object.entries(BOARDS).map(([k, x]) => sw('set:board:' + k, s.board === k, two(k), x[0])).join('')}</div>
  <p class="lab">Color</p><div class="grid">${Object.entries(ACCENTS).map(([k, x]) => sw('set:accent:' + k, s.accent === k, `<i class="dotc" style="background:${document.documentElement.dataset.ui === 'dark' ? x[2] : x[1]}"></i>`, x[0])).join('')}</div>
  <p class="lab">Detalles</p>${tog('veta', 'Veta de madera')}${tog('coords', 'Coordenadas')}`)
  const imgs = () => v.querySelectorAll('img[data-s]').forEach(async e => { const [k, p] = e.dataset.s.split(':'); try { e.src = uri((await loadSet(k))[p]) } catch {} })
  const demo = new Chess('r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4'), mk = () => { $('.bw', v).innerHTML = ''; b = new Board($('.bw', v), { coords: s.coords }); b.set(demo.fen(), { animate: false }); b.onMove = (m, d) => { const x = demo.move(m); b.play(x, { dragged: d, check: demo.inCheck(), mate: demo.isCheckmate() }); demo.isGameOver() ? setTimeout(() => { demo.reset(); b.set(demo.fen()); b.setMoves(demo, 'both') }, 1200) : b.setMoves(demo, 'both') }; b.setMoves(demo, 'both') }
  mk(); draw(); imgs()
  const up = async p => { const y = v.scrollTop; await setLook(p); if ('pieces' in p) { b.deal(); play('move') } else play('tick'); if ('coords' in p) mk(); draw(); imgs(); v.scrollTop = y }
  return { acts: { set: a => { const [k, x] = a.split(':'); up({ [k]: x }) }, tog: k => up({ [k]: !s[k] }), mix: k => { const m = MIX[k]; up({ board: m[1], pieces: m[2], accent: m[3], veta: m[4] }) } } }
})
