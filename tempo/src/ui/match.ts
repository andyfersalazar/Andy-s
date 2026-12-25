// Controlador de partida: turnos, reloj, premovimientos, rival y entrenador. La vista solo pinta lo que hay aquí.
import { Position, START, from, to, promo, isCapture, isCastle, sqName, colorOf, typeOf, P, type Move, type Color } from '../core/chess.ts'
import { Game, type Outcome } from '../core/game.ts'
import { words } from '../core/notation.ts'
import { S, set, type GameRec, type Live } from '../state/store.ts'
import { rivalById, echoFor, RIVALS, type Rival } from '../content/rivals.ts'
import { botMove, warm, preloadNet, stop } from '../engine/client.ts'
import { wantsResign, acceptsDraw } from '../engine/rival.ts'
import { advise, judge, speak, hush, type Advice, type Verdict } from '../coach/live.ts'
import { finishGame, type Result } from '../state/progress.ts'
import { play } from '../board/sound.ts'
import { fenMap, still, type Board, type Callbacks } from '../board/board.ts'
import { announce } from './kit.tsx'

export interface Cause { ply: number; text: string; move: number }
export class Match {
  g: Game; me: Color; mode: Live['mode']; rival: Rival; goal?: string
  over: Outcome | null = null; result: Result | null = null; rec: GameRec | null = null
  thinking = false; bubble = ''; advice: Advice | null = null; advising = false; verdict: Verdict | null = null; hint = 0; cause: Cause | null = null
  view = -1 // -1 = posición actual; si no, jugada que se está mirando
  pre: [string, string] | null = null
  time: { w: number; b: number; inc: number; base: number } | null; private tick = 0; private stamp = 0
  private evs: number[] = []; private wps: { ply: number; before: number; after: number; mv: string }[] = []; private told = -1; private said = new Set<string>(); private spoke = 0
  private token = 0; board: Board | null = null; askPromo: (c: Color) => Promise<string | null> = async () => 'q'
  helps: number; dead = false; key?: string; need = 1
  on: () => void = () => {}
  constructor(l: Live) {
    this.g = new Game(l.fen ?? START, l.moves); this.me = l.color; this.mode = l.mode; this.goal = l.goal; this.helps = l.helps; this.time = l.time ?? null; this.key = l.key; this.need = l.need ?? 1
    this.rival = l.rival === 'eco' ? { ...echoFor(l.mode === 'pos' ? 3000 : S.elo) } : rivalById(l.rival) ?? RIVALS[1]
    if (l.mode === 'pos') this.rival = { ...RIVALS[9], id: 'motor', name: 'Motor', hello: '', win: '', lose: '', quips: {}, bias: undefined, resigns: false }
    if (this.g.ply < 2 && this.rival.hello && this.mode !== 'dos') this.bubble = this.rival.hello
    if (this.mode !== 'dos') { preloadNet(this.rival.net); warm(true) }
  }
  get two() { return this.mode === 'dos' }
  get turn() { return this.g.pos.turn }
  get myTurn() { return !this.over && (this.two || this.turn === this.me) }
  attach(b: Board) { this.board = b; b.set(fenMap(this.fenAt()), 0); this.marks() }
  start() { this.over = this.g.outcome(); this.clock(); if (this.over) this.finish(this.over); else this.next() }
  destroy() { this.dead = true; this.token++; clearInterval(this.tick); stop(); hush(); if (!this.over) this.save() }
  fenAt() { return this.view < 0 ? this.g.pos.fen() : this.g.fens[this.view] }
  private save() { const t = this.time ? { ...this.time } : undefined; set(s => { s.live = { rival: this.rival.id === 'motor' ? 'eco' : this.rival.id, color: this.me, mode: this.mode, moves: this.g.ucis(), fen: this.g.start === START ? undefined : this.g.start, time: t, at: Date.now(), helps: this.helps, goal: this.goal, key: this.key, need: this.need } }) }

  marks() {
    const b = this.board; if (!b) return
    const n = this.view < 0 ? this.g.ply : this.view, m = this.g.moves[n - 1], p = this.view < 0 ? this.g.pos : new Position(this.g.fens[n])
    b.mark({ last: m ? [sqName(from(m)), sqName(to(m))] : [], check: p.inCheck() ? sqName(p.kings[p.turn]) : null, pre: this.pre ?? [], hint: this.mode === 'coach' && this.hint === 1 && this.advice && S.settings.coach === 'preguntas' ? [sqName(from(this.advice.best.m))] : [], bad: this.verdict?.fault ? [sqName(to(this.g.moves[this.g.ply - 1]))] : [] })
    const a = this.advice, show = this.mode === 'coach' && this.view < 0 && !this.over
    if (show && this.verdict?.fault?.reply) { const r = this.verdict.fault.reply; b.setArrows([{ from: sqName(from(r)), to: sqName(to(r)), kind: 'bad' }]) }
    else b.setArrows(show && a && this.myTurn && !this.verdict && (S.settings.coach === 'flechas' || this.hint >= 2) ? a.arrows : [])
  }
  refresh(ms = 190) { this.board?.set(fenMap(this.fenAt()), ms); this.marks(); this.on() }

  callbacks(): Callbacks {
    return {
      canPick: sq => { if (this.over || this.view >= 0 || this.verdict?.fault) return false; const c = this.board?.position[sq]?.[0] === 'w' ? 0 : 1; return this.two ? c === this.turn : c === this.me },
      dests: sq => this.dests(sq), move: (a, b, d) => void this.tryMove(a, b, d),
      illegal: sq => { play('illegal'); this.board?.shake(sq); if (this.g.pos.inCheck() && this.myTurn) { this.bubble = ''; announce('Estás en jaque') } },
      select: () => { if (this.pre) { this.pre = null; this.marks() } },
    }
  }
  private dests(sq: string): string[] {
    const f = sq.charCodeAt(0) - 97 + (+sq[1] - 1) * 16
    if (this.myTurn) return [...new Set(this.g.pos.legal().filter(m => from(m) === f).map(m => sqName(to(m))))]
    const p = this.g.pos.clone(); p.makeNull(); const d = p.pseudo().filter(m => from(m) === f).map(m => sqName(to(m))) // premovimiento: aún no se sabe qué jugará el rival
    if (typeOf(p.b[f]) === P) for (const x of [-1, 1]) { const t = f + (colorOf(p.b[f]) ? -16 : 16) + x; if (!(t & 0x88)) d.push(sqName(t)) }
    return [...new Set(d)]
  }
  async tryMove(a: string, b: string, drag = false) {
    if (this.over) return
    if (!this.myTurn) { this.pre = [a, b]; play('tick'); this.marks(); return }
    const c = this.g.pos.legal().filter(m => sqName(from(m)) === a && sqName(to(m)) === b); if (!c.length) return
    let m = c[0]
    if (promo(m)) { const k = S.settings.autoQueen ? 'q' : await this.askPromo(this.turn); if (!k) { this.refresh(120); return } m = c.find(x => promo(x) === ' nbrq'.indexOf(k) + 1)! }
    this.apply(m, drag ? 90 : 190)
    if (!this.over) this.mode === 'coach' ? void this.afterMine(m) : this.next()
  }
  private apply(m: Move, ms = 190) {
    const p = this.g.pos, said = words(p, m), mover = p.turn, cap = isCapture(m)
    this.clock(); if (this.time && this.g.ply > 1) this.time[mover ? 'b' : 'w'] += this.time.inc * 1000
    this.g.push(m); this.view = -1; this.advice = null; this.verdict = null; this.hint = 0; this.cause = null
    if (mover === this.me || this.two) this.bubble = ''
    const chk = this.g.pos.inCheck(), o = this.g.outcome()
    play(o?.why === 'mate' ? 'mate' : chk ? 'check' : isCastle(m) ? 'castle' : cap ? 'capture' : 'move')
    this.board?.set(fenMap(this.g.pos.fen()), ms); if (cap && !still()) this.board?.ring(sqName(to(m)), 'tk')
    announce((this.two ? '' : mover === this.me ? 'Tú: ' : this.rival.name + ': ') + said + (o?.why === 'mate' ? ', jaque mate' : chk ? ', jaque' : ''))
    this.over = o; this.marks()
    if (o) this.finish(o); else this.save()
    this.on()
  }
  private next() {
    if (this.over || this.dead) return
    if (this.myTurn) {
      if (this.pre) { const [a, b] = this.pre; this.pre = null; const ok = this.g.pos.legal().some(m => sqName(from(m)) === a && sqName(to(m)) === b); this.marks(); if (ok) { setTimeout(() => { if (!this.dead && this.myTurn) void this.tryMove(a, b) }, 60); return } play('illegal') }
      if (this.mode === 'coach') void this.think()
      this.on()
    } else void this.bot()
  }
  private async bot() {
    const k = ++this.token; this.thinking = true; this.on()
    const left = this.time ? this.time[this.turn ? 'b' : 'w'] : undefined
    let r; try { r = await botMove(this.rival, this.g.start, this.g.ucis(), left) } catch { r = null }
    if (k !== this.token) return
    if (r) { await new Promise(ok => setTimeout(ok, r.ms)); if (k !== this.token) return }
    this.thinking = false
    const m = r ? this.g.pos.find(r.uci) : 0
    if (!m) { this.bubble = 'Me he liado. Inténtalo otra vez.'; this.on(); return }
    if (r) this.evs.push(r.ev)
    if (this.mode === 'rated' && wantsResign(this.rival, this.evs, this.g.pos)) { this.over = { winner: this.me, why: 'abandono' }; this.finish(this.over); this.on(); return }
    const cap = isCapture(m); this.apply(m)
    if (!this.over) { this.chat(cap, r?.ev ?? 0); this.next() }
  }
  private chat(cap: boolean, ev: number) {
    // Cada frase, una vez por partida y con aire entre una y otra: repetidas dejan de tener gracia.
    const q = this.rival.quips, quiet = this.g.ply - this.spoke < 8, pick = (a?: string[]) => { const l = quiet || Math.random() > .35 ? [] : (a ?? []).filter(x => !this.said.has(x)); return l[Math.floor(Math.random() * l.length)] ?? '' }
    this.bubble = (this.g.pos.inCheck() ? pick(q.check) : '') || (cap ? pick(q.capture) : '') || (this.g.ply > 16 ? pick(ev < -250 ? q.worse : ev > 250 ? q.better : undefined) : '')
    if (this.bubble) { this.said.add(this.bubble); this.spoke = this.g.ply }
  }
  // ——— Entrenador ———
  async think() {
    const k = ++this.token; this.advising = true; this.on()
    const n = this.g.ply, prev = this.g.moves[n - 1] ?? 0, pp = n ? new Position(this.g.fens[n - 1]) : null
    const a = await advise(this.g.start, this.g.ucis(), this.g.pos.clone(), pp, prev, this.me).catch(() => null)
    if (k !== this.token) return
    this.advising = false; this.advice = a
    if (a) {
      this._adv = { ply: this.g.ply, a }
      this.cause = this.findCause(a.wp); this.marks()
      const q = S.settings.coach === 'preguntas'; speak(q ? a.ask[0] : [a.threat?.text, `Te propongo ${words(this.g.pos, a.best.m)}.`, a.why].filter(Boolean).join(' '))
      if (a.wp < .05 && Math.abs(a.best.score) > 900) this.bubble = this.bubble || ''
    }
    this.on()
  }
  private async afterMine(m: Move) {
    const n = this.g.ply, before = new Position(this.g.fens[n - 1]), k = ++this.token
    let adv = this._adv; this.advising = true; this.on(); stop()
    if (!adv || adv.ply !== n - 1) { // movió antes de que llegara el consejo
      const a = await advise(this.g.start, this.g.ucis().slice(0, -1), before.clone(), null, 0, this.me, 180).catch(() => null)
      if (k !== this.token) return
      if (!a) { this.advising = false; this.next(); return }
      adv = { ply: n - 1, a }
    }
    const v = await judge(this.g.start, this.g.ucis(), before, m, adv.a, this.me).catch(() => null)
    if (k !== this.token) return
    this.advising = false
    if (v) { this.wps = this.wps.filter(w => w.ply < n - 1); this.wps.push({ ply: n - 1, before: adv.a.wp, after: v.wp, mv: words(before, m) }) }
    if (v?.fault) { this.verdict = v; play('bad'); this.marks(); speak(v.fault.text); announce(v.fault.text); this.on(); return }
    this.on(); this.next()
  }
  private _adv: { ply: number; a: Advice } | null = null // último consejo; la jugada lo borra de la pantalla
  private findCause(wp: number): Cause | null {
    if (wp > .36) return null
    const w = this.wps.filter(x => x.ply < this.g.ply - 1).sort((a, b) => (b.before - b.after) - (a.before - a.after))[0]
    if (!w || w.before - w.after < .12 || w.ply === this.told) return null
    this.told = w.ply; const n = Math.floor(new Position(this.g.fens[w.ply]).full)
    return { ply: w.ply, move: n, text: `Viene de tu ${w.mv}, en la jugada ${n}.` }
  }
  moreHint() { if (this.hint < 2) { this.hint++; this.helps++; this.marks(); if (this.advice) speak(this.advice.ask[this.hint]); this.on() } }
  /** Enseña el castigo sobre el tablero y vuelve. */
  async punish() {
    const v = this.verdict; if (!v?.after) return
    const k = this.token, p = this.g.pos.clone(), b = this.board!; b.setArrows([])
    for (const m of v.after.pv.slice(0, 3)) { if (!p.make(m)) break; b.set(fenMap(p.fen()), 260); b.mark({ last: [sqName(from(m)), sqName(to(m))], bad: [], check: p.inCheck() ? sqName(p.kings[p.turn]) : null }); play(isCapture(m) ? 'capture' : 'move'); await new Promise(ok => setTimeout(ok, 850)); if (k !== this.token || this.dead) return }
    await new Promise(ok => setTimeout(ok, 500)); if (k === this.token && !this.dead) this.refresh(260)
  }
  accept() { this.verdict = null; this.marks(); this.on(); this.next() }
  undo() {
    if (this.mode === 'rated' || !this.g.ply) return
    this.token++; stop(); this.thinking = this.advising = false; this.over = null; this.bubble = ''; this.pre = null
    if (this.two) this.g.pop(); else if (this.verdict?.fault || this.turn !== this.me) this.g.pop(); else { this.g.pop(); this.g.pop() }
    this.after()
  }
  goTo(ply: number) { this.token++; stop(); this.thinking = this.advising = false; this.over = null; while (this.g.ply > ply) this.g.pop(); this.wps = this.wps.filter(w => w.ply < ply); this.told = -1; this.after() }
  private after() { this.verdict = null; this.advice = null; this.cause = null; this.hint = 0; this.view = -1; this.helps++; this.save(); this.refresh(); this.next() }
  look(d: number) { const n = this.g.ply, v = this.view < 0 ? n : this.view, x = Math.max(0, Math.min(n, v + d)); this.view = x === n ? -1 : x; if (x !== v) play('tick'); this.refresh(150) }

  // ——— Reloj ———
  private clock() {
    if (!this.time) return
    const now = performance.now(); if (this.stamp && this.g.ply > 1 && !this.over) this.time[this.turn ? 'b' : 'w'] = Math.max(0, this.time[this.turn ? 'b' : 'w'] - (now - this.stamp)); this.stamp = now
    if (!this.tick) this.tick = window.setInterval(() => {
      if (this.over) return; this.clock(); const t = this.time![this.turn ? 'b' : 'w']
      if (t <= 0) { const w = (this.turn ^ 1) as Color; this.over = this.g.pos.insufficient(w) ? { winner: null, why: 'material' } : { winner: w, why: 'tiempo' }; this.token++; this.finish(this.over) }
      this.on()
    }, 200)
  }
  // ——— Final ———
  resign() { this.end({ winner: (this.two ? this.turn ^ 1 : this.me ^ 1) as Color, why: 'abandono' }) }
  end(o: Outcome) { this.token++; this.over = o; this.finish(o); this.on() }
  offerDraw(): string {
    const c = this.g.claimable(); if (c) { this.end({ winner: null, why: c }); return '' }
    if (this.two) { this.end({ winner: null, why: 'acuerdo' }); return '' }
    if (acceptsDraw(this.rival, this.evs[this.evs.length - 1] ?? 0, this.g.ply)) { this.end({ winner: null, why: 'acuerdo' }); return '' }
    return this.rival.bias === 'nodraw' ? 'Yo no acepto tablas.' : 'Prefiero seguir jugando.'
  }
  private finish(o: Outcome) {
    clearInterval(this.tick); this.tick = 0; this.thinking = this.advising = false; stop(); this.token++
    if (this.rec) return
    const res = o.winner === null ? .5 : this.two ? (o.winner === 0 ? 1 : 0) : o.winner === this.me ? 1 : 0
    if (!this.two) this.bubble = res === 1 ? this.rival.lose : res === 0 ? this.rival.win : 'Tablas. Partida justa.'
    this.rec = { id: Date.now().toString(36), at: Date.now(), rival: this.rival.id, relo: this.rival.elo, color: this.me, mode: this.mode, moves: this.g.ucis(), fen: this.g.start === START ? undefined : this.g.start, res: res as 0 | 1 | .5, why: o.why, clock: this.time?.base }
    this.result = finishGame(this.rec); set(s => { s.live = null; if (this.key && res >= this.need) s.done[this.key] ??= Date.now() })
    if (o.why === 'mate') { const k = sqName(this.g.pos.kings[this.turn]); setTimeout(() => { this.board?.topple(k); this.board?.ring(k, res === 1 ? 'ok' : 'no') }, 180) }
    hush()
  }
}
/** Prepara una partida nueva; la pantalla #partida la recoge. */
export function newGame(o: { rival: string; color: 0 | 1 | -1; mode: Live['mode']; fen?: string; moves?: string[]; mins?: number; inc?: number; goal?: string; key?: string; need?: number }) {
  const color = o.color < 0 ? (Math.random() < .5 ? 0 : 1) : o.color as 0 | 1
  set(s => { s.live = { rival: o.rival, color, mode: o.mode, moves: o.moves ?? [], fen: o.fen, at: Date.now(), helps: 0, goal: o.goal, key: o.key, need: o.need, time: o.mins ? { w: o.mins * 6e4, b: o.mins * 6e4, inc: o.inc ?? 0, base: o.mins } : undefined } })
}
