// Momentos a pantalla completa: subida de rango, etapa superada, racha y resumen semanal
import { play, buzz, reduced } from './fx.js'
import { pc, ic, esc } from './ui.js'
const Q = []; let on = false
const run = () => { if (on || !Q.length) return; if (document.querySelector('.scrim:not(.bye)')) return setTimeout(run, 500); on = true; Q.shift()() }
function curtain(cls, html, ms, start) {
  Q.push(() => {
    const e = document.createElement('div'); e.className = 'curtain ' + cls; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Celebración'); e.innerHTML = `<div class="cin">${html}</div><button class="cx">Continuar</button>`; document.body.append(e); start?.(e); const b = e.querySelector('.cx'); b.focus({ preventScroll: true })
    let end = () => { end = () => {}; clearTimeout(t); e.classList.add('bye'); setTimeout(() => { e.remove(); on = false; run() }, reduced() ? 0 : 320) }; const t = setTimeout(() => end(), ms); e.onclick = () => end()
  }); setTimeout(run, 60)
}
export const pending = () => on || Q.length > 0
// La pieza anterior cede el sitio a la nueva
export function rankUp(a, b) {
  const same = a.piece === b.piece; curtain('rank', `<div class="morph">${same ? '' : pc('w' + a.piece, 'old')}${pc('w' + b.piece, 'new' + (same ? ' same' : ''))}<i class="pl"></i></div><p>Nuevo rango</p><h1>${esc(b.name)}</h1>`, 4200, () => { play('win'); buzz([20, 60, 20, 60, 80]) })
}
// Desfile de las seis piezas
export function stageDone(name, next) { curtain('stagec', `<div class="parade">${'PNBRQK'.split('').map((t, i) => `<span style="--i:${i}">${pc('w' + t)}</span>`).join('')}</div><p>Etapa superada</p><h1>${esc(name)}</h1>${next ? `<p>Siguiente: ${esc(next)}</p>` : '<p>Has completado el camino</p>'}`, 5200, () => { 'PNBRQK'.split('').forEach((_, i) => setTimeout(() => play('combo', i * 2), 260 + i * 130)); buzz([20, 40, 20, 40, 20, 40, 90]) }) }
export function streakUp(n, ice) { curtain('fire', `<div class="flame">${ic('flame', 'fill')}<b>${n}</b></div><h1>${n} días seguidos</h1><p>${ice ? 'Ganas un protector: cubrirá un día que no puedas entrenar.' : 'Sigue así.'}</p>`, 4000, () => { play('win'); buzz([30, 40, 60]) }) }
