// Progreso: tu nivel, tus partidas, qué corregir, constancia y ajustes
import { S, streak, level, daysAgo, week, weak, due, ACH, reset, backup, restore } from './store.js'
import { patch, register, go, back, $, ic, btn, bar, stars, sheet, toast, look, setLook, copy, refresh, seg, row, count, SETS, BOARDS } from './ui.js'
import { play } from './fx.js'
import { LABEL, LESSON } from './ideas.js'
import { LESSONS } from './data-lecciones.js'
import { HAS, practice } from './path.js'
import { HABIT, canSpeak, speak } from './coach.js'
import { bot, avatar } from './play.js'

const D = 'DLMXJVS'
const weekRow = () => `<div class="week">${[6, 5, 4, 3, 2, 1, 0].map(i => { const k = daysAgo(i), y = S.days[k]?.xp, z = !y && S.frz[k], d = new Date(k + 'T12:00'); return `<div class="${y ? 'y' : z ? 'z' : ''} ${i ? '' : 'n'}"><i>${y ? ic('check') : z ? ic('ice') : ''}</i>${D[d.getDay()]}</div>` }).join('')}</div>`
export const streakSheet = () => { const n = streak(); sheet(`<div class="big"><span class="fl0">${ic('flame', 'fill')}</span><h2>${n ? `${n} ${n === 1 ? 'día seguido' : 'días seguidos'}` : 'Empieza tu racha'}</h2><p class="mut">${S.best > n ? `Tu mejor racha: ${S.best} días.` : 'Entrena un poco cada día.'}</p></div>${weekRow()}<div class="li" style="border:0;margin:14px 0 4px"><span class="dotk2">${ic('ice')}</span><span class="g"><h3>${S.ice} ${S.ice === 1 ? 'protector' : 'protectores'} de 2</h3><p>Cubren un día perdido. Ganas uno cada 7 días seguidos.</p></span></div><div class="stack">${btn('recap', 'Resumen semanal', 'wide', 'chart')}${btn('close', 'Listo', 'ink wide')}</div>`, { recap: () => recap(0) }) }
export function recap(back) {
  const a = week(back), b = week(back + 1), w = weak(2)[0], dif = (x, y, u = '') => y && x !== y ? `<span class="${x > y ? 'up' : 'dn'}">${x > y ? '+' : '−'}${Math.abs(x - y)}${u}</span>` : '', k = (v, n, d = '') => `<div class="kpi"><b>${v}</b><span>${n} ${d}</span></div>`
  sheet(`<div class="big"><h2>${back ? 'Tu semana pasada' : 'Tu semana'}</h2><p class="mut">${a.days ? `Entrenaste ${a.days} de 7 días` : 'Aún sin actividad'}</p></div><div class="kpis">${k(a.xp, 'XP', dif(a.xp, b.xp))}${k(a.t, 'Ejercicios', dif(a.t, b.t))}${k(a.l, 'Lecciones', dif(a.l, b.l))}</div><div class="kpis">${k(a.g ? `${a.won}/${a.g}` : '–', 'Victorias')}${k(a.acc ? a.acc + ' %' : '–', 'Precisión', a.acc && b.acc ? dif(a.acc, b.acc) : '')}${k((a.d > 0 ? '+' : a.d < 0 ? '−' : '') + Math.abs(a.d), 'Elo')}</div><p style="margin:4px 0 18px">${w ? `Lo que más puntos te cuesta: <b>${LABEL[w.t]}</b>. Tu plan de hoy ya lo trabaja.` : 'Juega y resuelve ejercicios para descubrir tu punto débil.'}</p>${btn('close', 'Seguir', 'pri wide')}`)
}

const spark = h => { if (h.length < 2) return '<p class="mut sm" style="padding:14px 0">Tu progreso aparecerá al jugar partidas puntuadas.</p>'; const a = Math.min(...h) - 15, z = Math.max(...h) + 15, P = h.map((x, i) => `${(i / (h.length - 1) * 100).toFixed(1)} ${(100 - (x - a) / (z - a) * 100).toFixed(1)}`).join('L'); return `<svg class="graph" style="pointer-events:none" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Evolución de tu Elo"><path d="M0 100L${P}L100 100z" fill="var(--accent)" opacity=".12"/><path d="M${P}" fill="none" stroke="var(--accent)" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>` }
const cap = t => t[0].toUpperCase() + t.slice(1), MES = 'ene feb mar abr may jun jul ago sep oct nov dic'.split(' '), when = d => d === daysAgo(0) ? 'Hoy' : d === daysAgo(1) ? 'Ayer' : `${+d.slice(8)} ${MES[+d.slice(5, 7) - 1]}`
const top = (t, a) => `<div class="top"><button class="ibtn" data-a="back" aria-label="Volver">${ic('back')}</button><div class="ttl">${t}</div>${a || '<span style="width:34px"></span>'}</div>`
// Una partida en una línea: rival, cuándo, y cómo acabó
export const gameRow = (g, a = 'game:' + g.id, d) => { const b = g.bot && bot(g.bot); return row(a, b ? avatar(b) : `<span class="av">${ic('two')}</span>`, b ? b.name : 'Dos jugadores', d || `${when(g.date)}, ${g.acc != null ? g.acc + ' % de precisión' : 'sin revisar'}`, `<span class="res ${b ? (g.res === 1 ? 'up' : g.res ? 'mut' : 'dn') : 'mut'}">${b ? (g.res === 1 ? 'Ganada' : g.res ? 'Tablas' : 'Perdida') : ''}</span>`) }
const openGame = (id, at) => go('revision', { game: S.games.find(g => g.id === +id), at: +at || 0 })
const missed = t => S.games.flatMap(g => (g.k || []).filter(k => k[1] === t).map(k => [g, k[0]]))

register('progreso', v => {
  const l = level(), n = streak(), W = weak(2).slice(0, 3), r = due().length, h = S.rh.slice(-11), dif = h.length > 1 ? h.at(-1) - h[0] : 0, k = h.length - 1, A = S.games.filter(g => g.acc != null), prec = A.length ? Math.round(A.reduce((a, g) => a + g.acc, 0) / A.length) : null, sec = (t, x = '') => `<div class="sec"><h2>${t}</h2>${x}</div>`
  v.innerHTML = `<div><div class="top"><h1>Progreso</h1><button class="ibtn" data-a="go:ajustes" aria-label="Ajustes">${ic('gear')}</button></div>
  <div class="elo"><b class="num">${S.rating}</b><span>Elo</span><p class="mut">${k ? `${dif ? `<span class="${dif > 0 ? 'up' : 'dn'}">${dif > 0 ? '+' : '−'}${Math.abs(dif)}</span>` : 'Sin cambios'} en ${k === 1 ? 'tu última partida puntuada' : `tus últimas ${k} puntuadas`}` : 'Juega una partida puntuada para empezar a medirlo.'}</p></div>${k ? spark(S.rh) : ''}
  <p class="mut det"><span>Táctica <b class="num">${S.puz.r}</b></span>${prec != null ? `<span>Precisión <b class="num">${prec} %</b></span>` : ''}</p>
  ${sec('Tus partidas', S.games.length > 3 ? `<button data-a="go:partidas">Ver las ${S.games.length}</button>` : '')}${S.games.length ? S.games.slice(0, 3).map(g => gameRow(g)).join('') : '<p class="mut" style="margin-bottom:8px">Aquí verás tus partidas para revisarlas.</p>'}${row('go:revision', 'search', 'Tablero de análisis', 'Libre o con una partida en PGN')}
  ${sec('Qué corregir')}${W.map(w => row('tema:' + w.t, '', cap(LABEL[w.t]), `Fallaste ${w.miss} de los últimos ${w.n}`)).join('')}${r ? row('srs', 'repeat', 'Repaso', 'Ejercicios que fallaste', `<b class="num">${r}</b>`) : ''}${W.length || r ? '' : '<p class="mut">Cuando juegues y resuelvas ejercicios, aquí saldrá tu punto débil.</p>'}
  ${sec('Constancia')}<div class="me"><span class="av">${ic(l.piece)}</span><div><h3>${l.name}</h3>${bar(l.at / l.of)}<p class="mut sm num">${l.of - l.at} XP para subir</p></div></div>
  ${row('streak', ic('flame', 'fill' + (n ? ' hot' : '')), 'Racha', '', `<b class="num">${n} ${n === 1 ? 'día' : 'días'}</b>`)}${row('recap', 'week', 'Resumen semanal')}${row('go:logros', 'medal', 'Logros', '', `<b class="num">${Object.keys(S.ach).length} de ${ACH.length}</b>`)}</div>`
  count($('.elo b', v), S.rating, Math.round(S.rating * .92), 700)
  return { acts: { game: openGame, tema: t => go('tema', { id: t }), srs: () => go('tactica', { mode: 'srs' }), streak: streakSheet, recap: () => recap(0) } }
})

register('partidas', (v, P) => {
  const F = { all: ['Todas', () => 1], new: ['Sin revisar', g => g.acc == null], lost: ['Perdidas', g => g.bot && g.res === 0] }; let f = P.f || 'all'
  const draw = () => { const L = S.games.filter(F[f][1]); patch(v, `<div>${top('Tus partidas')}${seg('f', Object.entries(F).map(([k, x]) => [k, x[0]]), f)}<div class="lst">${L.map(g => gameRow(g)).join('') || `<p class="mut" style="padding:32px 0;text-align:center">${f === 'new' ? 'Has revisado todas.' : f === 'lost' ? 'Ninguna derrota por aquí.' : 'Aún no hay partidas.'}</p>`}</div></div>`) }; draw()
  return { acts: { f: k => { f = P.f = k; play('tick'); draw() }, game: openGame } }
})

// Un punto débil con todo lo necesario para arreglarlo: idea, ejercicios, lección y tus propios fallos
register('tema', (v, P) => {
  const t = LABEL[P.id] ? P.id : 'horquilla', w = weak(0).find(x => x.t === t), le = LESSONS.find(l => l.id === LESSON[t]), M = missed(t).slice(0, 6), dots = S.log.filter(x => x[0] === t).slice(-8)
  v.innerHTML = `<div>${top('')}<h1 class="tt">${cap(LABEL[t])}</h1><p class="lead1">${HABIT[t] || (t === 'sacrificio' ? 'Antes de sacrificar, cuenta los jaques y las capturas que siguen.' : 'Empuja el peón pasado y escóltalo con el rey.')}</p>
  ${dots.length ? `<div class="tr" role="img" aria-label="Últimos ${dots.length}: ${dots.filter(x => x[1]).length} aciertos">${dots.map(x => `<i class="${x[1] ? 'y' : ''}">${ic(x[1] ? 'check' : 'close')}</i>`).join('')}</div>` : ''}
  <div class="stack">${btn('prac', HAS[t] ? 'Practicar cinco ejercicios' : 'Empezar la lección', 'pri wide')}</div>
  ${HAS[t] && le ? `<div class="sec"><h2>Aprende la idea</h2></div>${row('les', 'entrenar', le.name, 'Lección', S.les[le.id] ? stars(S.les[le.id]) : undefined)}` : ''}
  <div class="sec"><h2>Dónde te pasó</h2></div>${M.map(([g, i]) => gameRow(g, `game:${g.id}:${i}`, `${when(g.date)}, jugada ${Math.ceil(i / 2)}`)).join('') || `<p class="mut">${w ? 'Lo fallaste en ejercicios. ' : ''}Al revisar tus partidas, aquí saldrán las jugadas de este tipo.</p>`}</div>`
  return { acts: { prac: () => go(...practice(t)), les: () => go('leccion', { id: le.id }), game: a => openGame(...a.split(':')) } }
})

register('logros', v => {
  const Y = ACH.filter(a => S.ach[a[0]]), N = ACH.filter(a => !S.ach[a[0]])
  v.innerHTML = `<div>${top('Logros')}<p class="lead1" style="margin-bottom:12px">${Y.length} de ${ACH.length} conseguidos</p>${[...Y, ...N].map(([id, n, d]) => `<div class="li"><span class="medal s ${S.ach[id] ? 'y' : ''}">${ic(S.ach[id] ? 'star' : 'lock', S.ach[id] ? 'fill' : '')}</span><span class="g"><h3>${n}</h3><p>${d}</p></span>${S.ach[id] ? `<span class="mut sm">${when(S.ach[id])}</span>` : ''}</div>`).join('')}</div>`
  return {}
})

register('ajustes', v => {
  const s = S.set, tog = (k, n) => `<button class="tog" role="switch" aria-checked="${!!s[k]}" data-a="tog:${k}"><span>${n}</span><i></i></button>`, sec = t => `<div class="sec"><h2>${t}</h2></div>`
  const draw = () => patch(v, `<div>${top('Ajustes')}${row('go:estilo', 'style', 'Apariencia', `${{ light: 'Claro', dark: 'Oscuro', auto: 'Automático' }[s.theme]}, piezas ${SETS[s.pieces]}, tablero ${BOARDS[s.board]?.[0]}`)}
  ${sec('Entrenador')}<p class="lab">Cómo te ayuda</p>${seg('set:guide', [['show', 'Con flechas'], ['ask', 'Con preguntas']], s.guide)}<div class="tgs">${tog('words', 'Jugadas con palabras')}${tog('evalbar', 'Barra de ventaja')}${canSpeak() ? tog('voice', 'Leer en voz alta') : ''}</div>
  ${sec('Sonido y movimiento')}<div class="tgs">${tog('sound', 'Sonido')}${tog('haptic', 'Vibración')}${tog('fx', 'Partículas')}${tog('talk', 'Frases de los rivales')}</div><p class="lab">Velocidad de las piezas</p>${seg('set:speed', [['0.7', 'Pausada'], ['1', 'Natural'], ['1.6', 'Rápida']], s.speed)}
  ${sec('Tus datos')}${row('backup', 'copy', 'Copiar mi progreso')}${row('restore', 'load', 'Recuperar un progreso')}${row('about', 'info', 'Acerca de Tempo')}${row('wipe', 'trash', 'Borrar todo', '', '', 'style="color:var(--bad)"')}</div>`)
  draw(); const up = async p => { await setLook(p); play('tick'); draw() }
  return { acts: { set: a => { const [k, x] = a.split(':'); up({ [k]: k === 'speed' ? +x : x }) }, tog: k => { up({ [k]: !s[k] }); if (k === 'voice') speak(S.set.voice ? 'De acuerdo. Te lo voy contando.' : '') }, about: () => sheet(`<h2>Acerca de Tempo</h2><p class="mut" style="margin:12px 0 24px">Motores: Stockfish 10 y 18 (GPL-3.0). Reglas: chess.js (BSD-2). Iconos: Tabler Icons (MIT). Piezas Tempo y Cobre: diseño propio; las demás son de C. Burnett, A. Hernández Marroquín, A. Luengas, M. Monge, RhosGFX, M. Chupin y N. Anzarov. El Elo es orientativo.</p>${btn('close', 'Listo', 'wide')}`), backup: () => copy(backup()), restore: () => sheet(`<h2>Recuperar progreso</h2><p class="mut sm" style="margin:6px 0 12px">Pega el texto que copiaste. Sustituye al actual.</p><textarea id="datos" rows="5" aria-label="Progreso copiado"></textarea><div style="margin-top:12px">${btn('ok', 'Recuperar', 'pri wide')}</div>`, { ok: () => { try { restore($('#datos').value); look(); refresh(); toast('Progreso recuperado') } catch { play('bad'); toast('Ese texto no es válido') } } }), wipe: () => sheet(`<h2>¿Borrar todo?</h2><p class="mut" style="margin:8px 0 20px">Perderás partidas, niveles, racha y logros. No se puede deshacer.</p><div class="stack">${btn('close', 'Conservar', 'ink wide')}${btn('yes', 'Borrar todo', 'dan wide')}</div>`, { yes: () => { reset(); look(); go('hoy') } }) } }
})
