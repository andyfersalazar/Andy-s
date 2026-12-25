// Golpe de una pieza de madera con fieltro sobre un tablero de madera, por síntesis modal:
// el tablero aporta el cuerpo grave, la pieza el «toc» y el contacto un chasquido mínimo.
// La madera apaga antes los agudos: por eso cada modo decae más rápido cuanto más alto suena.
const BOARD = [[230, .3], [380, .6], [590, 1], [840, .95], [1180, .6]], PIECE = [[1, 1], [2.42, .42], [4.1, .16]]
export function knock(sr, { f = 860, body = 1, clack = .55, hard = .5, len = .16 } = {}, rnd = Math.random) {
  const n = Math.floor(sr * len), out = new Float32Array(n), M = [], t0 = .0004 + (1 - hard) * .0011
  const mode = (hz, a, damp) => { if (hz < sr / 2.4) M.push([2 * Math.PI * hz * (1 + (rnd() - .5) * .05) / sr, a * (.88 + rnd() * .24), 1 / (sr * (1 / (damp + hz * .042))), rnd() * .5]) }
  for (const [hz, a] of BOARD) mode(hz, a * body, 17); for (const [k, a] of PIECE) mode(f * k, a * clack, 34)
  let lp = 0; const k = 1 - Math.exp(-2 * Math.PI * (1500 + hard * 2600) / sr)
  for (let i = 0; i < n; i++) { const t = i / sr; let s = 0; for (const [w, a, d, p] of M) s += a * Math.sin(w * i + p) * Math.exp(-i * d); lp += k * ((rnd() * 2 - 1) * Math.exp(-t / .0022) - lp); out[i] = (s * .3 + lp * hard * .8) * (t < t0 ? Math.sin(Math.PI / 2 * t / t0) : 1) * Math.min(1, (n - i) / (sr * .02)) }
  let mx = 0; for (const x of out) mx = Math.max(mx, Math.abs(x)); for (let i = 0; i < n; i++) out[i] /= mx; return out
}
