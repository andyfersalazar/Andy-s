import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Chess, type Move } from 'chess.js'
import { Gem, Lightbulb, RotateCcw, X, ChevronRight, Sparkles } from 'lucide-react'
import { Board, type Arrow, type Marker, type Position } from '../board/Board'
import { PieceSvg } from '../board/Pieces'
import type { Challenge, PieceChar } from '../data/types'
import { botById } from '../data/bots'
import { engine } from '../engine/client'
import { isPromotion, kingInCheck, legalTargets, materialFor, playMoveSound, toPosition, uciToMove, gameEndReason } from '../lib/chessx'
import { dangerSquares, heroMoves, nextOptimal, solvePar } from '../lib/minigame'
import { haptic, sfx } from '../lib/sound'
import { actions, useProfile } from '../state/store'
import { Confetti, Press, RELIC_ICONS, Sheet, Stars } from '../ui/kit'

export interface PuzzleContext {
  storyId?: string
  storyIndex?: number
  relic?: { name: string; desc: string }
  daily?: boolean
  label?: string
}

type Tone = 'info' | 'good' | 'bad'
interface Result { ok: boolean; stars: number; text: string; reward?: { xp: number; gems: number } }

const wait = (ms: number) => new Promise(r => setTimeout(r, ms))

export function PuzzleScreen({ challenge, context = {}, onExit, onNext }: {
  challenge: Challenge; context?: PuzzleContext; onExit: () => void; onNext?: () => void
}) {
  const profile = useProfile()
  const s = profile.settings
  const g = challenge.goal
  const [run, setRun] = useState(0) // bump to restart

  // ------------------------------------------------------------- shared UI state
  const [coach, setCoach] = useState<{ text: string; tone: Tone; n: number }>({ text: challenge.brief, tone: 'info', n: 0 })
  const say = useCallback((text: string, tone: Tone = 'info') => setCoach({ text, tone, n: Date.now() }), [])
  const [arrows, setArrows] = useState<Arrow[]>([])
  const [shake, setShake] = useState<{ sq: string; n: number } | null>(null)
  const [flash, setFlash] = useState<{ sq: string; tone: 'good' | 'bad'; n: number } | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [fire, setFire] = useState(0)
  const mistakes = useRef(0)
  const hints = useRef(0)
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false; engine.reset() } }, [])

  const complete = useCallback((ok: boolean, stars: number, text: string) => {
    if (!alive.current) return
    let reward: Result['reward']
    if (ok) {
      const r = actions.challengeDone(challenge.id, stars, { story: context.storyId, daily: context.daily })
      reward = { xp: r.xp, gems: r.gems }
      setTimeout(() => { sfx.success(); setFire(f => f + 1); haptic([20, 40, 20]) }, 250)
    } else {
      sfx.fail(); haptic([30, 60, 30])
    }
    setTimeout(() => alive.current && setResult({ ok, stars, text, reward }), ok ? 650 : 500)
  }, [challenge.id, context.daily, context.storyId])

  const starsFromMistakes = () => {
    const m = mistakes.current + hints.current
    return m === 0 ? 3 : m <= 1 ? 2 : 1
  }

  // ======================================================== STARS MINI-GAME ====
  const par = useMemo(() => (g.type === 'stars' ? solvePar(g, g.stars) : 0), [g])
  const [hero, setHero] = useState(g.type === 'stars' ? g.hero : { piece: 'K' as PieceChar, sq: 'a1' })
  const [starsLeft, setStarsLeft] = useState<string[]>(g.type === 'stars' ? g.stars : [])
  const [heroMovesCount, setHeroMovesCount] = useState(0)
  const [heroLast, setHeroLast] = useState<[string, string] | null>(null)
  const danger = useMemo(() => (g.type === 'stars' ? dangerSquares(g.enemies) : new Set<string>()), [g])

  // ======================================================== CHESS PUZZLES ======
  const replay = useMemo(() => {
    if (g.type !== 'replay') return null
    const c = new Chess(); c.loadPgn(g.pgn)
    return c.history({ verbose: true })
  }, [g])
  const startFen = g.type === 'replay' ? replay![g.fromPly].before : g.type === 'stars' ? '' : g.fen
  const chess = useRef(new Chess(startFen || undefined))
  const [fen, setFen] = useState(startFen)
  const [last, setLast] = useState<[string, string] | null>(null)
  const [busy, setBusy] = useState(false)
  const playerColor = useRef<'w' | 'b'>('w')
  const ply = useRef(g.type === 'replay' ? g.fromPly : 0)
  const playerMoves = useRef(0)
  const startMat = useRef(0)
  const wrongOnPly = useRef(0)

  // (re)start
  useEffect(() => {
    mistakes.current = 0; hints.current = 0; wrongOnPly.current = 0
    setArrows([]); setResult(null); setLast(null); setBusy(false)
    if (g.type === 'stars') {
      setHero(g.hero); setStarsLeft(g.stars); setHeroMovesCount(0); setHeroLast(null)
      say(challenge.brief)
      return
    }
    chess.current = new Chess(startFen)
    playerColor.current = chess.current.turn()
    ply.current = g.type === 'replay' ? g.fromPly : 0
    playerMoves.current = 0
    startMat.current = materialFor(chess.current, playerColor.current)
    setFen(startFen)
    if (g.type === 'replay' && g.fromPly > 0) {
      const prev = replay![g.fromPly - 1]
      setLast([prev.from, prev.to])
      say(`Juega como ${g.master}. ${challenge.brief.includes('negras') ? '' : ''}Encuentra su jugada.`)
    } else say(challenge.brief)
  }, [run]) // eslint-disable-line react-hooks/exhaustive-deps

  const engineSkill = g.type === 'win' && g.bot ? botById(g.bot).skill : null

  const applyUci = (uci: string): Move => chess.current.move(uciToMove(uci))

  const opponentReply = async (move?: string) => {
    const c = chess.current
    setBusy(true)
    const t0 = performance.now()
    let uci = move
    if (!uci) {
      const hist = c.history({ verbose: true }).map(m => m.before)
      const r = engineSkill ? await engine.pick(c.fen(), engineSkill, hist) : await engine.analyze(c.fen(), { depth: 10, timeMs: 700 }, hist)
      uci = r.uci
    }
    await wait(Math.max(0, 480 - (performance.now() - t0)))
    if (!alive.current || !uci) return null
    const m = applyUci(uci)
    playMoveSound(m, c)
    setFen(c.fen()); setLast([m.from, m.to])
    setBusy(false)
    return m
  }

  const undoPlayer = (m: Move, msg: string) => {
    mistakes.current++
    sfx.illegal(); haptic([12, 40, 12])
    setFlash({ sq: m.to, tone: 'bad', n: Date.now() })
    say(msg, 'bad')
    setBusy(true)
    setTimeout(() => {
      if (!alive.current) return
      chess.current.undo()
      setFen(chess.current.fen())
      const h = chess.current.history({ verbose: true })
      const prevMove = h[h.length - 1] ?? (g.type === 'replay' && ply.current > 0 ? replay![ply.current - 1] : null)
      setLast(prevMove ? [prevMove.from, prevMove.to] : null)
      setShake({ sq: m.from, n: Date.now() })
      setBusy(false)
    }, 650)
  }

  const onChessMove = async (from: string, to: string, promotion?: string) => {
    if (busy || result) return
    const c = chess.current
    let m: Move
    try { m = c.move({ from, to, promotion: promotion ?? 'q' }) } catch { sfx.illegal(); return }
    playMoveSound(m, c)
    setFen(c.fen()); setLast([m.from, m.to]); setArrows([])
    playerMoves.current++
    actions.playerMove({ check: c.inCheck(), capture: !!m.captured })

    switch (g.type) {
      case 'mate': {
        if (c.isCheckmate()) { setFlash({ sq: m.to, tone: 'good', n: Date.now() }); say('¡Jaque mate!', 'good'); complete(true, starsFromMistakes(), '¡Jaque mate!'); return }
        const remaining = g.n - (playerMoves.current - 1)
        setBusy(true)
        const r = await engine.analyze(c.fen(), { depth: Math.max(3, (remaining - 1) * 2 + 1), timeMs: 2500 })
        if (!alive.current) return
        if (r.mate == null || r.mate >= 0 || -r.mate > remaining - 1) {
          playerMoves.current--
          setBusy(false)
          undoPlayer(m, remaining > 1 ? 'Buena idea, pero no fuerza el mate. Prueba otra.' : 'Eso no es mate. Busca otra jugada.')
          return
        }
        setFlash({ sq: m.to, tone: 'good', n: Date.now() })
        say('¡Bien! Sigue así…', 'good')
        await opponentReply(r.uci)
        say(`Mate en ${remaining - 1}. Remata.`)
        return
      }
      case 'tactic': {
        if (playerMoves.current === 1) {
          const keys = g.key.split('|')
          if (!keys.includes(m.from + m.to) && !c.isCheckmate()) {
            playerMoves.current--
            undoPlayer(m, 'Hay algo mejor. Busca un golpe que ataque dos cosas a la vez.')
            return
          }
          setFlash({ sq: m.to, tone: 'good', n: Date.now() })
          say('¡Exacto! Ahora cobra la ventaja.', 'good')
        }
        if (c.isCheckmate()) { complete(true, starsFromMistakes(), '¡Incluso mejor: jaque mate!'); return }
        const reply = c.isGameOver() ? null : await opponentReply()
        if (!alive.current) return
        const gain = materialFor(c, playerColor.current) - startMat.current
        if (gain >= g.gain) { say('¡Material ganado!', 'good'); complete(true, starsFromMistakes(), `Has ganado ${gain} puntos de material.`); return }
        if (playerMoves.current >= g.n || !reply) { complete(false, 0, 'Se escapó. La ventaja había que cobrarla de inmediato.'); return }
        return
      }
      case 'promote': {
        if (m.promotion) {
          say('¡Coronación! Veamos si sobrevive…', 'good')
          const reply = await opponentReply()
          if (!alive.current) return
          if (reply && reply.to === m.to) { complete(false, 0, 'La nueva dama fue capturada. Corona con la casilla protegida.'); return }
          complete(true, hints.current ? 2 : 3, '¡Peón coronado!')
          return
        }
        const end = gameEndReason(c)
        if (end) { complete(false, 0, end.result === 'draw' ? 'Tablas: el rey quedó ahogado.' : 'La partida terminó.'); return }
        const reply = await opponentReply()
        if (!alive.current) return
        const pawns = c.board().flat().filter(p => p && p.type === 'p' && p.color === playerColor.current).length
        if (!pawns) { complete(false, 0, 'El rey rival capturó tu peón. Usa tu rey para escoltarlo.'); return }
        if (reply && gameEndReason(c)) { complete(false, 0, 'Tablas.'); return }
        if (playerMoves.current > 30) { complete(false, 0, 'Demasiadas jugadas.'); return }
        return
      }
      case 'win': {
        if (c.isCheckmate()) {
          const used = playerMoves.current
          const st = used <= Math.ceil(g.maxMoves * 0.6) ? 3 : used <= g.maxMoves ? 2 : 1
          complete(true, Math.min(st, hints.current ? 2 : 3), `Mate en ${used} jugadas.`)
          return
        }
        const end = gameEndReason(c)
        if (end) { complete(false, 0, end.result === 'draw' ? `Tablas ${end.reason}.` : 'La partida terminó.'); return }
        if (playerMoves.current >= g.maxMoves) { complete(false, 0, `Se acabaron las ${g.maxMoves} jugadas.`); return }
        await opponentReply()
        if (!alive.current) return
        const end2 = gameEndReason(c)
        if (end2) { complete(false, 0, end2.result === 'draw' ? `Tablas ${end2.reason}.` : 'Has perdido esta vez.'); return }
        if (!g.bot) say(`Jugada ${playerMoves.current + 1} de ${g.maxMoves}`)
        return
      }
      case 'replay': {
        const exp = replay![ply.current]
        const match = exp.from === m.from && exp.to === m.to && (exp.promotion ?? 'q') === (m.promotion ?? 'q')
        if (!match && !c.isCheckmate()) {
          playerMoves.current--
          wrongOnPly.current++
          if (wrongOnPly.current >= 2) setArrows([{ from: exp.from, to: exp.from, color: 'var(--hint)' }])
          undoPlayer(m, wrongOnPly.current >= 2 ? `Pista: ${g.master} movió la pieza marcada.` : `${g.master} jugó otra cosa. ¡Inténtalo de nuevo!`)
          return
        }
        wrongOnPly.current = 0
        setFlash({ sq: m.to, tone: 'good', n: Date.now() })
        ply.current++
        if (c.isCheckmate() || ply.current >= replay!.length) {
          say(c.isCheckmate() ? '¡Jaque mate! Igual que el maestro.' : '¡Exacto! Así terminó la partida.', 'good')
          complete(true, starsFromMistakes(), c.isCheckmate() ? '¡Mate! Como en el original.' : 'Has repetido la obra maestra.')
          return
        }
        say(pickPraise(), 'good')
        const opp = replay![ply.current]
        await opponentReply(opp.from + opp.to + (opp.promotion ?? ''))
        ply.current++
        if (!alive.current) return
        say(`Respuesta: ${opp.san}. Tu turno.`)
        return
      }
    }
  }

  // ------------------------------------------------------------- stars moves
  const onHeroMove = (_from: string, to: string) => {
    if (result || g.type !== 'stars') return
    const n = heroMovesCount + 1
    setHeroMovesCount(n)
    setHeroLast([hero.sq, to])
    const promoted = hero.piece === 'P' && to[1] === '8'
    setHero({ piece: promoted ? 'Q' : hero.piece, sq: to })
    setArrows([])
    if (danger.has(to)) {
      sfx.capture(); haptic([30, 60, 30])
      setFlash({ sq: to, tone: 'bad', n: Date.now() })
      say('¡Te han capturado! Esa casilla estaba vigilada.', 'bad')
      complete(false, 0, 'Las casillas rojas están atacadas por las piezas negras.')
      return
    }
    if (promoted) sfx.promote(); else sfx.move()
    haptic(6)
    if (starsLeft.includes(to)) {
      const left = starsLeft.filter(x => x !== to)
      setStarsLeft(left)
      sfx.star(g.stars.length - left.length - 1)
      haptic(14)
      if (!left.length) {
        const st = Math.min(n <= par ? 3 : n <= par + 2 ? 2 : 1, hints.current ? 2 : 3)
        say(n <= par ? '¡Ruta perfecta!' : '¡Todas recogidas!', 'good')
        complete(true, st, `${n} movimientos (récord posible: ${par}).`)
      } else say(`¡Bien! Quedan ${left.length}.`, 'good')
    }
  }

  // ------------------------------------------------------------- hints
  const hint = async () => {
    if (result || busy) return
    hints.current++
    sfx.coin(); haptic(8)
    if (g.type === 'stars') {
      const to = nextOptimal({ hero, enemies: g.enemies }, starsLeft)
      if (to) setArrows([{ from: hero.sq, to, color: 'var(--hint)' }])
      return
    }
    if (g.type === 'replay') {
      const exp = replay![ply.current]
      setArrows([{ from: exp.from, to: exp.to, color: 'var(--hint)' }])
      return
    }
    if (g.type === 'tactic' && playerMoves.current === 0) {
      const k = g.key.split('|')[0]
      setArrows([{ from: k.slice(0, 2), to: k.slice(2, 4), color: 'var(--hint)' }])
      return
    }
    setBusy(true)
    const r = await engine.analyze(chess.current.fen(), { depth: 12, timeMs: 1200 })
    setBusy(false)
    if (r.uci) setArrows([{ from: r.uci.slice(0, 2), to: r.uci.slice(2, 4), color: 'var(--hint)' }])
  }

  // ------------------------------------------------------------- board props
  let position: Position, movable: 'w' | 'b' | null, legalFor: (sq: string) => string[], onMove: (f: string, t: string, p?: 'q' | 'r' | 'b' | 'n') => void
  let markers: Marker[] = []
  let lastMove: [string, string] | null
  let check: string | null = null
  let orientation: 'w' | 'b' = 'w'
  if (g.type === 'stars') {
    position = { [hero.sq]: hero.piece, ...Object.fromEntries((g.enemies ?? []).map(e => [e.sq, e.piece])) }
    movable = result ? null : 'w'
    legalFor = sq => (sq === hero.sq ? heroMoves(hero.piece, hero.sq, g.enemies) : [])
    onMove = onHeroMove
    markers = [...starsLeft.map(sq => ({ sq, kind: 'star' as const })), ...[...danger].map(sq => ({ sq, kind: 'danger' as const }))]
    lastMove = heroLast
  } else {
    const c = chess.current
    void fen
    position = toPosition(c)
    movable = busy || result ? null : playerColor.current
    legalFor = legalTargets(c)
    onMove = (f, t, p) => { void onChessMove(f, t, p) }
    lastMove = last
    check = kingInCheck(c)
    orientation = playerColor.current
  }

  const progress = g.type === 'stars'
    ? `${g.stars.length - starsLeft.length}/${g.stars.length}`
    : g.type === 'mate' ? `Mate en ${g.n}`
    : g.type === 'win' ? (g.bot ? 'Partida completa' : `${playerMoves.current}/${g.maxMoves}`)
    : g.type === 'replay' ? `${Math.ceil((ply.current - g.fromPly) / 2)}/${Math.ceil((replay!.length - g.fromPly) / 2)}`
    : g.type === 'promote' ? 'Corona' : 'Táctica'

  const RelicIcon = context.storyIndex != null ? RELIC_ICONS[context.storyIndex % RELIC_ICONS.length] : Sparkles

  return (
    <div className="screen puzzle">
      <header className="game-top">
        <Press className="icon-btn" onClick={onExit} ariaLabel="Salir"><X size={22} /></Press>
        <div className="game-title">
          <b>{challenge.title}</b>
          <small>{context.label ?? (challenge.boss ? 'Reto jefe' : 'Reto')}</small>
        </div>
        <span className="chip prog">{progress}</span>
      </header>

      <div className="coach">
        <div className={`coach-avatar tone-${coach.tone}`}>
          <PieceSvg piece={coach.tone === 'bad' ? 'n' : 'N'} />
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={coach.n}
            className={`coach-bubble tone-${coach.tone}`}
            initial={{ opacity: 0, x: -8, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 8 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
          >
            {coach.text}
            {coach.n === 0 && <small>{challenge.tip}</small>}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className={`board-wrap${busy ? ' busy' : ''}`}>
        <Board
          position={position}
          orientation={orientation}
          movable={movable}
          legalFor={legalFor}
          needsPromotion={g.type === 'stars' ? undefined : isPromotion(chess.current)}
          onMove={onMove}
          lastMove={lastMove}
          check={check}
          markers={markers}
          arrows={arrows}
          theme={s.board}
          coords={s.coords}
          showLegal={s.legal}
          shake={shake}
          flash={flash}
        />
      </div>

      <div className="puzzle-foot">
        <div className="turn-pill">
          <span className={`turn-dot ${g.type === 'stars' ? 'w' : chess.current.turn()}`} />
          {busy ? 'El rival piensa…' : g.type === 'stars' ? `Movimientos: ${heroMovesCount}${par ? ` · récord ${par}` : ''}` : chess.current.turn() === playerColor.current ? 'Te toca' : 'Turno rival'}
        </div>
        <div className="row gap">
          <Press className="act" onClick={() => { setRun(r => r + 1); sfx.whoosh() }}><RotateCcw size={18} /><span>Reiniciar</span></Press>
          <Press className="act" onClick={hint} disabled={busy || !!result}><Lightbulb size={18} /><span>Pista</span></Press>
        </div>
      </div>

      <Confetti fire={fire} />

      <Sheet open={!!result} onClose={() => (result?.ok ? onExit() : setRun(r => r + 1))} className="result-sheet">
        {result && (
          <div className="sheet-body center">
            {result.ok ? (
              <>
                <Stars n={result.stars} size={40} animate className="big-stars" />
                <h2 className="result-title">{result.stars === 3 ? '¡Perfecto!' : result.stars === 2 ? '¡Muy bien!' : '¡Superado!'}</h2>
                <p className="muted">{result.text}</p>
                {result.reward && (
                  <div className="reward-row">
                    <motion.span className="chip xp" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.2, type: 'spring' }}>+{result.reward.xp} XP</motion.span>
                    {result.reward.gems > 0 && <motion.span className="chip gem" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.35, type: 'spring' }}><Gem size={14} />+{result.reward.gems}</motion.span>}
                  </div>
                )}
                {context.relic && (
                  <motion.div className="relic-reveal" initial={{ opacity: 0, y: 20, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 1.6, type: 'spring', stiffness: 200, damping: 18 }}>
                    <div className="relic-ico"><RelicIcon size={26} /></div>
                    <div>
                      <small>Reliquia obtenida</small>
                      <b>{context.relic.name}</b>
                      <p>{context.relic.desc}</p>
                    </div>
                  </motion.div>
                )}
                <div className="row gap">
                  {result.stars < 3 && <Press className="btn ghost" onClick={() => setRun(r => r + 1)}><RotateCcw size={16} /> Repetir</Press>}
                  {onNext ? (
                    <Press className="btn primary" onClick={onNext}>Siguiente <ChevronRight size={18} /></Press>
                  ) : (
                    <Press className="btn primary" onClick={onExit}>Continuar</Press>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="sheet-icon warn"><X size={28} /></div>
                <h2 className="result-title">¡Casi!</h2>
                <p className="muted">{result.text}</p>
                <div className="row gap">
                  <Press className="btn ghost" onClick={onExit}>Salir</Press>
                  <Press className="btn primary" onClick={() => setRun(r => r + 1)}><RotateCcw size={16} /> Reintentar</Press>
                </div>
              </>
            )}
          </div>
        )}
      </Sheet>
    </div>
  )
}

const PRAISES = ['¡Exacto!', '¡Brillante!', '¡Eso es!', '¡Como el maestro!', '¡Precisión total!']
const pickPraise = () => PRAISES[Math.floor(Math.random() * PRAISES.length)]
