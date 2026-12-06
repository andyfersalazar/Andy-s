import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Chess, type Move } from 'chess.js'
import { ChevronLeft, ChevronRight, Flag, Lightbulb, RefreshCw, SkipBack, SkipForward, Undo2, X, Gem, Repeat, Eye } from 'lucide-react'
import { Board, type Arrow } from '../board/Board'
import { PieceSvg } from '../board/Pieces'
import { botById, tierFor } from '../data/bots'
import type { Bot, PieceChar } from '../data/types'
import { engine } from '../engine/client'
import { captured, figurine, gameEndReason, isPromotion, kingInCheck, legalTargets, playMoveSound, toPosition } from '../lib/chessx'
import { haptic, sfx } from '../lib/sound'
import { actions, useProfile } from '../state/store'
import { Avatar, Confetti, CountUp, Press, Sheet } from '../ui/kit'

export interface TimeControl { id: string; label: string; base: number; inc: number }
export const TIME_CONTROLS: TimeControl[] = [
  { id: 'none', label: 'Sin reloj', base: 0, inc: 0 },
  { id: 'blitz', label: '3 + 2', base: 180, inc: 2 },
  { id: 'rapid', label: '10 min', base: 600, inc: 0 },
]

export type GameMode = { kind: 'bot'; botId: string; color: 'w' | 'b'; time: TimeControl } | { kind: 'local'; time: TimeControl }

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
const fmtClock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  if (ms < 10000 && ms > 0) return (Math.max(0, ms) / 1000).toFixed(1)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

interface Outcome { result: 'win' | 'loss' | 'draw'; reason: string; winner: 'w' | 'b' | 'draw'; reward?: ReturnType<typeof actions.gameOver> }

export function GameScreen({ mode, onExit, onRematch }: { mode: GameMode; onExit: () => void; onRematch: (m: GameMode) => void }) {
  const profile = useProfile()
  const s = profile.settings
  const bot: Bot | null = mode.kind === 'bot' ? botById(mode.botId) : null
  const me: 'w' | 'b' = mode.kind === 'bot' ? mode.color : 'w'
  const botColor = me === 'w' ? 'b' : 'w'

  const chess = useRef(new Chess())
  const [fen, setFen] = useState(chess.current.fen())
  const [moves, setMoves] = useState<Move[]>([])
  const [thinking, setThinking] = useState(false)
  const [over, setOver] = useState<Outcome | null>(null)
  const [showResult, setShowResult] = useState(false)
  const [review, setReview] = useState<number | null>(null)
  const [orientation, setOrientation] = useState<'w' | 'b'>(me)
  const [autoFlip, setAutoFlip] = useState(false)
  const [arrows, setArrows] = useState<Arrow[]>([])
  const [speech, setSpeech] = useState<{ text: string; n: number } | null>(null)
  const [confirmResign, setConfirmResign] = useState(false)
  const [evalCp, setEvalCp] = useState(0)
  const [fire, setFire] = useState(0)
  const token = useRef(0)

  // Clocks
  const tc = mode.time
  const [clock, setClock] = useState<{ w: number; b: number }>({ w: tc.base * 1000, b: tc.base * 1000 })
  const clockRef = useRef(clock)
  clockRef.current = clock
  const lastTick = useRef(performance.now())

  const say = useCallback((text?: string) => {
    if (!text) return
    setSpeech({ text, n: Date.now() })
  }, [])
  useEffect(() => {
    if (!speech) return
    const t = setTimeout(() => setSpeech(null), 3200)
    return () => clearTimeout(t)
  }, [speech])

  useEffect(() => { if (bot) setTimeout(() => say(pick(bot.lines.hello)), 500) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { token.current++; engine.reset() }, [])

  const finish = useCallback((winner: 'w' | 'b' | 'draw', reason: string) => {
    token.current++
    setThinking(false)
    const result: Outcome['result'] = winner === 'draw' ? 'draw' : winner === me ? 'win' : 'loss'
    let reward: Outcome['reward']
    if (bot) reward = actions.gameOver(bot.id, result, chess.current.history().length)
    setOver({ result, reason, winner, reward })
    if (bot) say(result === 'win' ? pick(bot.lines.lose) : result === 'loss' ? pick(bot.lines.win) : undefined)
    setTimeout(() => {
      setShowResult(true)
      if (result === 'win' || mode.kind === 'local') { sfx.win(); setFire(f => f + 1); haptic([30, 50, 30, 50, 80]) } else if (result === 'loss') sfx.fail()
    }, 900)
  }, [bot, me, mode.kind, say])

  const afterMove = useCallback((m: Move, byPlayer: boolean) => {
    const c = chess.current
    playMoveSound(m, c)
    setFen(c.fen())
    setMoves(c.history({ verbose: true }))
    setArrows([])
    if (tc.base) setClock(cl => ({ ...cl, [m.color]: cl[m.color] + tc.inc * 1000 }))
    if (byPlayer && mode.kind === 'bot') {
      actions.playerMove({ check: c.inCheck(), capture: !!m.captured, promotion: !!m.promotion, inGame: true })
      if (bot && m.captured && ['q', 'r', 'n', 'b'].includes(m.captured) && Math.random() < 0.45) setTimeout(() => say(pick(bot.lines.blunder)), 300)
    }
    if (!byPlayer && bot) {
      if (c.inCheck() && Math.random() < 0.5) say(pick(bot.lines.check))
      else if (m.captured && Math.random() < 0.35) say(pick(bot.lines.capture))
    }
    const end = gameEndReason(c)
    if (end) { finish(end.result, end.reason); return }
    if (mode.kind === 'local' && autoFlip) setTimeout(() => setOrientation(c.turn()), 350)
  }, [autoFlip, bot, finish, mode.kind, say, tc.base, tc.inc])

  // Bot turn
  useEffect(() => {
    if (!bot || over || review != null) return
    const c = chess.current
    if (c.turn() !== botColor || c.isGameOver()) return
    const my = ++token.current
    setThinking(true)
    const started = performance.now()
    const minThink = 350 + Math.random() * 650 + (c.history().length < 4 ? 0 : 200)
    const hist = c.history({ verbose: true }).map(m => m.before)
    engine.pick(c.fen(), bot.skill, hist).then(r => {
      const wait = Math.max(0, minThink - (performance.now() - started))
      setTimeout(() => {
        if (my !== token.current || !r.uci) return
        try {
          const m = c.move({ from: r.uci.slice(0, 2), to: r.uci.slice(2, 4), promotion: r.uci[4] || undefined })
          setThinking(false)
          afterMove(m, false)
        } catch { setThinking(false) }
      }, wait)
    }).catch(() => { if (my === token.current) setThinking(false) })
  }, [fen, bot, botColor, over, review, afterMove])

  // Clock ticking
  useEffect(() => {
    if (!tc.base || over) return
    lastTick.current = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      const dt = now - lastTick.current
      lastTick.current = now
      const c = chess.current
      if (c.history().length === 0) return // clock starts after White's first move
      const side = c.turn()
      const left = clockRef.current[side] - dt
      if (left <= 0) {
        setClock(cl => ({ ...cl, [side]: 0 }))
        finish(side === 'w' ? 'b' : 'w', 'por tiempo')
        return
      }
      if (side === me && left < 10000 && Math.floor(left / 1000) !== Math.floor(clockRef.current[side] / 1000)) sfx.tick()
      setClock(cl => ({ ...cl, [side]: left }))
    }, 100)
    return () => clearInterval(id)
  }, [tc.base, over, finish, me])

  // Eval bar
  useEffect(() => {
    if (!s.evalBar || over) return
    let live = true
    const c = chess.current
    const turn = c.turn()
    const t = setTimeout(() => {
      engine.analyze(c.fen(), { depth: 8, timeMs: 300 }).then(r => {
        if (!live) return
        const cp = r.mate != null ? (r.mate > 0 ? 2000 : -2000) : r.score
        setEvalCp(turn === 'w' ? cp : -cp)
      }).catch(() => {})
    }, thinking ? 50 : 200)
    return () => { live = false; clearTimeout(t) }
  }, [fen, s.evalBar, over]) // eslint-disable-line react-hooks/exhaustive-deps

  const onMove = (from: string, to: string, promotion?: string) => {
    const c = chess.current
    if (over || review != null) return
    try {
      const m = c.move({ from, to, promotion: promotion ?? 'q' })
      afterMove(m, true)
    } catch { sfx.illegal() }
  }

  const playerToMove = !over && review == null && (mode.kind === 'local' || chess.current.turn() === me) && !thinking

  const hint = () => {
    if (!playerToMove) return
    if (!actions.spendGems(3)) { sfx.illegal(); haptic([10, 30, 10]); return }
    sfx.coin()
    engine.analyze(chess.current.fen(), { depth: 12, timeMs: 900 }).then(r => {
      if (!r.uci) return
      setArrows([{ from: r.uci.slice(0, 2), to: r.uci.slice(2, 4), color: 'var(--hint)' }])
      haptic(10)
    }).catch(() => {})
  }

  const undo = () => {
    const c = chess.current
    if (over || thinking || c.history().length === 0) return
    if (mode.kind === 'bot') {
      if (c.history().length < (me === 'w' ? 2 : 3)) return
      if (!actions.spendGems(2)) { sfx.illegal(); haptic([10, 30, 10]); return }
      c.undo()
      if (c.turn() !== me) c.undo()
    } else c.undo()
    token.current++
    sfx.whoosh(); haptic(8)
    setFen(c.fen()); setMoves(c.history({ verbose: true })); setArrows([])
  }

  const resign = () => { setConfirmResign(false); finish(me === 'w' ? 'b' : 'w', 'por abandono') }

  // Review navigation
  const viewIdx = review ?? moves.length
  const viewFen = viewIdx === 0 ? new Chess().fen() : moves[viewIdx - 1]?.after ?? fen
  const viewChess = useMemo(() => (review == null ? chess.current : new Chess(viewFen)), [review, viewFen, fen]) // eslint-disable-line react-hooks/exhaustive-deps
  const position = useMemo(() => toPosition(viewChess), [viewChess, fen]) // eslint-disable-line react-hooks/exhaustive-deps
  const last = viewIdx > 0 ? moves[viewIdx - 1] : null
  const goto = (i: number) => {
    const n = Math.max(0, Math.min(moves.length, i))
    if (n === viewIdx) return
    setReview(n === moves.length ? null : n)
    const m = moves[n - 1]
    if (m) { if (m.captured) sfx.capture(); else sfx.move() } else sfx.tap()
  }

  const cap = captured(viewChess)
  const stripRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = stripRef.current?.querySelector('.mv.cur') as HTMLElement | null
    el?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [viewIdx, moves.length])

  const top: 'w' | 'b' = orientation === 'w' ? 'b' : 'w'
  const bottom: 'w' | 'b' = orientation

  const barFor = (color: 'w' | 'b') => {
    const isBot = bot && color === botColor
    const name = isBot ? bot.name : mode.kind === 'local' ? (color === 'w' ? 'Blancas' : 'Negras') : profile.name || 'Tú'
    const elo = isBot ? bot.elo : mode.kind === 'bot' ? profile.elo : null
    const caps = color === 'w' ? cap.byWhite : cap.byBlack
    const lead = color === 'w' ? cap.lead : -cap.lead
    const active = !over && chess.current.turn() === color && review == null
    return (
      <div className={`pbar${active ? ' active' : ''}`}>
        {isBot ? <Avatar hue={bot.hue} piece={bot.piece} size={40} /> : <Avatar hue={mode.kind === 'local' ? (color === 'w' ? 40 : 230) : profile.avatarHue} piece={color === 'w' ? 'k' : 'q'} size={40} />}
        <div className="pbar-id">
          <div className="pbar-name">
            {name}
            {elo != null && <span className="pbar-elo">{elo}</span>}
            {isBot && thinking && <span className="dots"><i /><i /><i /></span>}
          </div>
          <div className="pbar-caps">
            {caps.map((t, i) => <PieceSvg key={i} piece={(color === 'w' ? t : t.toUpperCase()) as PieceChar} className="cap" />)}
            {lead > 0 && <span className="lead">+{lead}</span>}
          </div>
        </div>
        {tc.base > 0 && (
          <div className={`clock${active ? ' on' : ''}${clock[color] < 20000 ? ' low' : ''}`}>{fmtClock(clock[color])}</div>
        )}
        <AnimatePresence>
          {isBot && speech && (
            <motion.div key={speech.n} className="bubble" initial={{ opacity: 0, y: -6, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4 }} transition={{ type: 'spring', stiffness: 400, damping: 26 }}>
              {speech.text}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    )
  }

  const evalPct = 50 + 50 * (2 / (1 + Math.exp(-evalCp / 350)) - 1)

  return (
    <div className="screen game">
      <header className="game-top">
        <Press className="icon-btn" onClick={() => (over || chess.current.history().length === 0 ? onExit() : setConfirmResign(true))} ariaLabel="Salir"><X size={22} /></Press>
        <div className="game-title">
          <b>{bot ? `vs ${bot.name}` : 'Partida local'}</b>
          <small>{bot ? `${tierFor(bot.elo).name} · ${tc.label}` : tc.label}</small>
        </div>
        <Press className="icon-btn" onClick={() => { setOrientation(o => (o === 'w' ? 'b' : 'w')); sfx.whoosh() }} ariaLabel="Girar tablero"><RefreshCw size={20} /></Press>
      </header>

      {barFor(top)}

      <div className="board-wrap">
        {s.evalBar && (
          <div className={`evalbar${orientation === 'b' ? ' flip' : ''}`}>
            <div className="evalbar-w" style={{ height: `${evalPct}%` }} />
            <span>{Math.abs(evalCp) >= 2000 ? 'M' : (Math.abs(evalCp) / 100).toFixed(1)}</span>
          </div>
        )}
        <Board
          position={position}
          orientation={orientation}
          movable={playerToMove ? (mode.kind === 'local' ? chess.current.turn() : me) : null}
          legalFor={legalTargets(chess.current)}
          needsPromotion={isPromotion(chess.current)}
          onMove={onMove}
          lastMove={last ? [last.from, last.to] : null}
          check={kingInCheck(viewChess)}
          arrows={arrows}
          theme={s.board}
          coords={s.coords}
          showLegal={s.legal}
        />
      </div>

      {barFor(bottom)}

      <div className="strip" ref={stripRef}>
        {moves.length === 0 && <span className="strip-empty">{mode.kind === 'bot' && me === 'b' ? `${bot?.name} juega con blancas` : 'Tu turno: mueve una pieza'}</span>}
        {moves.map((m, i) => (
          <button key={i} className={`mv${i + 1 === viewIdx ? ' cur' : ''}`} onClick={() => over && goto(i + 1)}>
            {i % 2 === 0 && <span className="mvn">{i / 2 + 1}.</span>}
            {figurine(m.san)}
          </button>
        ))}
      </div>

      {over ? (
        <div className="actions">
          <Press className="act" onClick={() => goto(0)} ariaLabel="Inicio"><SkipBack size={20} /></Press>
          <Press className="act" onClick={() => goto(viewIdx - 1)} ariaLabel="Anterior"><ChevronLeft size={24} /></Press>
          <Press className="act" onClick={() => goto(viewIdx + 1)} ariaLabel="Siguiente"><ChevronRight size={24} /></Press>
          <Press className="act" onClick={() => goto(moves.length)} ariaLabel="Final"><SkipForward size={20} /></Press>
          <Press className="act wide primary" onClick={() => setShowResult(true)}><Eye size={18} /> Resultado</Press>
        </div>
      ) : (
        <div className="actions">
          <Press className="act" onClick={() => setConfirmResign(true)} disabled={chess.current.history().length === 0}><Flag size={18} /><span>Rendirse</span></Press>
          <Press className="act" onClick={undo} disabled={thinking || chess.current.history().length === 0}>
            <Undo2 size={18} /><span>Deshacer{mode.kind === 'bot' && <em><Gem size={10} />2</em>}</span>
          </Press>
          {mode.kind === 'bot' ? (
            <Press className="act" onClick={hint} disabled={!playerToMove}><Lightbulb size={18} /><span>Pista<em><Gem size={10} />3</em></span></Press>
          ) : (
            <Press className={`act${autoFlip ? ' on' : ''}`} onClick={() => setAutoFlip(a => !a)}><Repeat size={18} /><span>Auto-giro</span></Press>
          )}
        </div>
      )}

      <Confetti fire={fire} />

      <Sheet open={confirmResign} onClose={() => setConfirmResign(false)}>
        <div className="sheet-body center">
          <div className="sheet-icon warn"><Flag size={28} /></div>
          <h3>¿Abandonar la partida?</h3>
          <p className="muted">{mode.kind === 'bot' ? 'Contará como derrota y perderás puntos de ELO.' : 'La partida terminará ahora.'}</p>
          <div className="row gap">
            <Press className="btn ghost" onClick={() => setConfirmResign(false)}>Seguir jugando</Press>
            <Press className="btn danger" onClick={() => { if (chess.current.history().length === 0) onExit(); else resign() }}>Abandonar</Press>
          </div>
        </div>
      </Sheet>

      <Sheet open={showResult && !!over} onClose={() => setShowResult(false)} className="result-sheet">
        {over && (
          <div className="sheet-body center">
            <motion.div className={`result-badge ${over.result}`} initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }}>
              {mode.kind === 'local'
                ? <PieceSvg piece={over.winner === 'b' ? 'k' : 'K'} />
                : over.result === 'win' ? <PieceSvg piece={me === 'w' ? 'K' : 'k'} /> : over.result === 'loss' ? <PieceSvg piece={botColor === 'w' ? 'K' : 'k'} /> : <PieceSvg piece="Q" />}
            </motion.div>
            <h2 className="result-title">
              {mode.kind === 'local'
                ? over.winner === 'draw' ? 'Tablas' : over.winner === 'w' ? 'Ganan las blancas' : 'Ganan las negras'
                : over.result === 'win' ? '¡Victoria!' : over.result === 'loss' ? 'Derrota' : 'Tablas'}
            </h2>
            <p className="muted">{over.reason}</p>

            {over.reward && (
              <>
                <div className="elo-change">
                  <span className="elo-from">{over.reward.before}</span>
                  <ChevronRight size={18} />
                  <CountUp className="elo-to" from={over.reward.before} value={over.reward.after} duration={1.4} />
                  <motion.span className={`delta ${over.reward.delta >= 0 ? 'up' : 'down'}`} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 }}>
                    {over.reward.delta >= 0 ? '+' : ''}{over.reward.delta}
                  </motion.span>
                </div>
                <div className="reward-row">
                  <motion.span className="chip xp" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.9, type: 'spring' }}>+{over.reward.xp} XP</motion.span>
                  <motion.span className="chip gem" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.05, type: 'spring' }}><Gem size={14} />+{over.reward.gems}</motion.span>
                  {over.reward.firstBeat && <motion.span className="chip gold" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.2, type: 'spring' }}>¡Primera victoria contra {bot?.name}!</motion.span>}
                </div>
              </>
            )}

            <div className="row gap">
              <Press className="btn ghost" onClick={() => { setShowResult(false) }}>Revisar</Press>
              <Press className="btn primary" onClick={() => onRematch(mode.kind === 'bot' ? { ...mode, color: mode.color === 'w' ? 'b' : 'w' } : mode)}>Revancha</Press>
            </div>
            <Press className="btn link" onClick={onExit}>Volver</Press>
          </div>
        )}
      </Sheet>
    </div>
  )
}
