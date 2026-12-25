// Ajedrez por mensaje: la partida viaja dentro del enlace, sin servidor. Cada enlace lleva todas las jugadas.
import { Chess } from './vendor/chess.js'
import { Board } from './board.js'
import { S, save, day, reward } from './store.js'
import { register, go, $, ic, btn, sheet, closeSheet, toast, say, layout, copy, esc, uci } from './ui.js'
import { play } from './fx.js'
import { es, took } from './play.js'
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', sq = s => 'abcdefgh'.indexOf(s[0]) + 8 * (s[1] - 1), un = i => 'abcdefgh'[i % 8] + ((i >> 3) + 1)
export const pack = (id, L) => id + '.' + L.map(m => A[sq(m)] + A[sq(m.slice(2))] + (m[4] ? '~' + m[4] : '')).join('')
export function unpack(t) {
  const m = /([\w-]{5})\.((?:[\w-]{2}(?:~[qrbn])?)*)\s*$/.exec(String(t).trim()); if (!m) throw Error('formato'); const c = new Chess(), L = (m[2].match(/[\w-]{2}(?:~[qrbn])?/g) || []).map(x => un(A.indexOf(x[0])) + un(A.indexOf(x[1])) + (x[3] || '')); L.forEach(u => c.move(uci(u))); return { id: m[1], L }
}
const web = () => /^https?:$/.test(location.protocol) && (location.hostname.endsWith('github.io') || location.hostname === 'localhost') ? location.origin + location.pathname : ''
export const mails = () => Object.entries(S.mail ||= {}).map(([id, g]) => ({ id, ...g, n: g.L.length, mine: (g.L.length % 2 ? 'b' : 'w') === g.me && !g.end }))
export function open(txt) {
  const { id, L } = unpack(txt); S.mail ||= {}; const g = S.mail[id]
  if (!g) { if (Object.keys(S.mail).length > 19) delete S.mail[Object.keys(S.mail).sort((a, b) => S.mail[a].d < S.mail[b].d ? -1 : 1)[0]]; S.mail[id] = { me: L.length % 2 ? 'b' : 'w', L, d: day() } }
  else if (L.length > g.L.length && g.L.every((m, i) => m === L[i])) { g.L = L; g.d = day() } else if (L.length > g.L.length || !L.every((m, i) => m === g.L[i])) throw Error('otra')
  save(true); return id
}
export const askCode = () => sheet(`<h2>Abrir jugada recibida</h2><label class="mut sm" for="cod" style="display:block;margin:6px 0 12px">Pega el mensaje que te envió tu amigo.</label><textarea id="cod" rows="3"></textarea><div style="margin-top:12px">${btn('ok', 'Abrir', 'pri wide')}</div>`, { ok: () => { try { go('correo', { id: open($('#cod').value) }) } catch (e) { play('bad'); toast(e.message === 'otra' ? 'No encaja con la partida que tienes guardada' : 'Ese mensaje no contiene una partida') } } })

register('correo', (v, P) => {
  let id = P.id; if (P.code) try { id = open(P.code) } catch (e) { toast(e.message === 'otra' ? 'Ese enlace no encaja con tu partida guardada' : 'Ese enlace no es válido') }
  if (!id || !S.mail?.[id]) { id = Array.from(crypto.getRandomValues(new Uint8Array(5)), x => A[x % 62]).join(''); S.mail ||= {}; S.mail[id] = { me: 'w', L: [], d: day() }; save(true) } P.id = id; P.code = null
  const g = S.mail[id], c = new Chess(); let cand = null
  layout(v, { title: 'Por mensaje', chrome: 330, pre: '<div class="who"><div class="g"><b>Tu amigo</b><div class="took o"></div></div></div>', post: '<div class="who"><div class="g"><b>Tú</b><div class="took m"></div></div></div>', side: '<div class="moves"></div><div class="lesson" aria-live="polite"></div><div class="foot"></div>' })
  const b = new Board($('.bw', v), { white: g.me === 'w', coords: S.set.coords, onSay: say, onMove: (m, dragged) => { const x = c.move(m); cand = m.from + m.to + (m.promotion || ''); b.play(x, { dragged, check: c.inCheck(), mate: c.isCheckmate() }); b.setMoves(null); draw() } })
  g.L.slice(0, -1).forEach(m => c.move(uci(m))); b.set(c.fen(), { animate: false }); if (g.L.length) setTimeout(() => { const x = c.move(uci(g.L.at(-1))); b.play(x, { check: c.inCheck(), mate: c.isCheckmate() }); draw() }, 450)
  const msg = () => { const L = cand ? [...g.L, cand] : g.L, w = web(), k = pack(id, L), last = c.history().at(-1); return { text: (last ? `Jugué ${es(last)}. Te toca.` : 'Te reto a una partida de ajedrez.') + (w ? '' : ' Pega este mensaje en Tempo, en Jugar > Por mensaje: ' + k), url: w && w + '#r=' + k } }
  function draw() {
    const mine = c.turn() === g.me && !cand, t = took(c), e = c.isGameOver(); $('.took.o', v).innerHTML = t[g.me === 'w' ? 'b' : 'w']; $('.took.m', v).innerHTML = t[g.me]; $('.moves', v).innerHTML = c.history().map((s, i) => (i % 2 ? '' : `<span>${i / 2 + 1}.</span>`) + `<button tabindex="-1">${es(s)}</button>`).join('')
    if (e && !cand && !g.end) { g.end = 1; save(); if (g.L.length > 7) reward(c.isCheckmate() && c.turn() !== g.me ? 40 : 20, 'g') }
    $('.lesson', v).innerHTML = `<p>${e ? (c.isCheckmate() ? (c.turn() === g.me ? 'Jaque mate. Gana tu amigo.' : 'Jaque mate. ¡Ganaste!') : 'Tablas.') + (cand ? ' Envíale el final.' : '') : cand ? 'Envía tu jugada o cámbiala.' : mine ? (g.L.length ? 'Te toca.' : 'Haz tu primera jugada y envíala.') : 'Esperando la respuesta de tu amigo.'}</p>`
    $('.foot', v).innerHTML = cand ? `<div class="row2">${btn('undo', 'Cambiar', '', 'undo')}${btn('send', 'Enviar', 'pri', 'send')}</div>` : e ? btn('rev', 'Analizar', 'pri wide', 'chart') : mine ? `<div class="acts"><button class="act" data-a="flip">${ic('flip')}Girar</button><button class="act" data-a="drop">${ic('trash')}Borrar</button></div>` : `<div class="row2">${btn('send', 'Reenviar', '', 'send')}${btn('paste', 'Pegar respuesta', 'pri', 'copy')}</div>`
    if (mine && !e) b.setMoves(c, g.me); else b.setMoves(null)
  }
  if (g.L.length < 1) draw()
  const keep = () => { if (cand) { g.L.push(cand); g.d = day(); cand = null; save(true) } draw() }
  return { acts: {
    undo: () => { c.undo(); cand = null; b.set(c.fen()); draw() }, flip: () => b.flip(), paste: askCode, rev: () => go('revision', { san: c.history() }), drop: () => sheet(`<h2>¿Borrar esta partida?</h2><p class="mut" style="margin:8px 0 20px">Tu amigo conservará la suya.</p><div class="stack">${btn('close', 'Conservar', 'ink wide')}${btn('yes', 'Borrar', 'dan wide')}</div>`, { yes: () => { delete S.mail[id]; save(true); go('jugar') } }),
    send: async () => { const m = msg(), full = m.text + (m.url ? ' ' + m.url : ''); if (navigator.share) { try { await navigator.share(m.url ? m : { text: m.text }); return keep() } catch (e) { if (e.name === 'AbortError') return } } await copy(full); keep(); if (!$('.sheet')) toast('Copiado. Pégalo en el chat con tu amigo') },
  } }
})
