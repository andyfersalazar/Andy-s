import { useEffect, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { BoardBox, Icon, Top, notify } from '../ui/kit';
import type { Arrow, Board, Mark } from '../ui/board';
import { Position, from, moveToUci, parseSq, promo, to, uciToMove, type Color, type Move, type Square } from '../core/chess';
import { THEME_HINTS, THEME_NAMES, type Theme } from '../coach/motifs';
import { whyBad, whyGood } from '../coach/advise';
import { cap, moveWords } from '../coach/words';
import { bestLines } from '../engine/client';
import { play } from '../audio/wood';
import { loadBank, pick, dueNow, record, type Puzzle } from '../train/puzzles';
import { dayKey, dayNumber } from '../store/days';
import { logDay, passStep, planDone, state, update } from '../store/state';
import { grant } from '../game/badges';
import { nextStep, themeShort } from '../train/path';
import { go } from '../ui/router';
import { PromoPick, say } from './partida';

type Mode = 'reto' | 'tema' | 'repaso' | 'nivel' | 'rapido' | 'mezcla';
const SIZE: Record<Mode, number> = { reto: 1, tema: 5, repaso: 10, nivel: 10, rapido: 999, mezcla: 8 };
const TITLE: Record<Mode, string> = { reto: 'Reto del día', tema: '', repaso: 'Repaso', nivel: 'Prueba de nivel', rapido: 'Contrarreloj', mezcla: 'Ejercicios para ti' };

export default function Ejercicios({ arg }: { arg: string }): JSX.Element {
  const [m0, ...rest] = arg.split('-'), mode = (m0 in SIZE ? m0 : 'mezcla') as Mode, theme = mode === 'tema' ? (rest.join('-') as Theme) : undefined;
  const [bank, setBank] = useState<Puzzle[] | null>(null), [cur, setCur] = useState<Puzzle | null>(null), [i, setI] = useState(0);
  const [res, setRes] = useState<boolean[]>([]), [end, setEnd] = useState(false), used = useRef<string[]>([]), level = useRef(state.value.pElo);
  const [left, setLeft] = useState(180), started = useRef(Date.now());
  const elo0 = useRef(state.value.pElo).current;

  const choose = async (all: Puzzle[], k: number, last?: boolean): Promise<Puzzle | null> => {
    if (mode === 'reto') return (await import('../data/daily')).dailyFor(dayNumber(dayKey()), state.value.pElo);
    if (mode === 'repaso') return dueNow(all).filter(p => !used.current.includes(p.id))[0] ?? null;
    if (mode === 'rapido') return pick(all, Math.max(350, elo0 - 350) + k * 45, undefined, used.current);
    if (mode === 'nivel') { if (last !== undefined) level.current += (last ? 1 : -1) * Math.max(45, 260 * 0.8 ** k); return pick(all, level.current, undefined, used.current); }
    return pick(all, state.value.pElo + (k % 3) * 40 - 40, theme, used.current);
  };
  useEffect(() => { void loadBank().then(async b => { setBank(b); const p = await choose(b, 0); if (p) { used.current.push(p.id); setCur(p); } else setEnd(true); }); }, []);
  useEffect(() => {
    if (mode !== 'rapido' || end || !cur) return;
    const t = setInterval(() => { const s = 180 - (Date.now() - started.current) / 1000; setLeft(Math.max(0, s)); if (s <= 0) finish(res); }, 200);
    return () => clearInterval(t);
  }, [mode, end, !!cur, res.length]);

  const finish = (r: boolean[]) => {
    if (end) return;
    const good = r.filter(Boolean).length;
    if (mode === 'tema' && theme) { if (good >= Math.min(3, r.length)) passStep('tema-' + theme); planDone('plan-tema'); planDone('tema-' + theme); }
    if (mode === 'repaso') planDone('plan-repaso');
    if (mode === 'reto') update(s => { s.daily = { day: dayKey(), done: true, ok: s.daily.day === dayKey() && s.daily.done ? s.daily.ok : good > 0 }; });
    if (mode === 'rapido') update(s => { s.rush = Math.max(s.rush, good); });
    if (mode === 'nivel') update(s => { const e = Math.round(Math.max(300, Math.min(2400, level.current)) / 10) * 10; s.pElo = e; if (s.eloGames < 5) { s.elo = Math.max(300, Math.round((e * 0.92) / 10) * 10); s.peak = s.elo; } });
    const b = grant();
    if (b.length) notify('Logro: ' + b.map(x => x.name).join(', '), 'award');
    setEnd(true);
  };
  const done = async (ok: boolean) => {
    const r = [...res, ok], first = res.length === i;
    if (!first) return;
    setRes(r);
    if (cur) { record(cur, ok, { rated: mode !== 'nivel', review: mode === 'repaso', theme }); logDay({ puzzles: 1, solved: ok ? 1 : 0 }); }
    if (mode === 'reto') finish(r);
    if (mode === 'rapido') { if (r.filter(x => !x).length >= 3) { finish(r); return; } await new Promise(q => setTimeout(q, ok ? 260 : 900)); void advance(r); }
  };
  const advance = async (r = res) => {
    const k = i + 1;
    if (k >= SIZE[mode]) { finish(r); return; }
    const p = await choose(bank!, k, r.at(-1));
    if (!p) { finish(r); return; }
    used.current.push(p.id);
    setCur(p); setI(k);
  };
  const title = theme ? THEME_NAMES[theme] ?? 'Ejercicios' : TITLE[mode];
  if (end && mode !== 'reto') return <Summary mode={mode} theme={theme} res={res} delta={state.value.pElo - elo0} level={level.current} />;
  return (
    <div class="game">
      <Top title={title} onBack={() => go(mode === 'reto' ? 'hoy' : 'entrenar')} right={mode === 'rapido' ? <span class="timer" style={{ paddingRight: '8px' }} role="timer">{Math.floor(left / 60)}:{String(Math.floor(left % 60)).padStart(2, '0')}</span> : mode === 'reto' ? null : <span class="line" style={{ gap: '5px', paddingRight: '8px' }} aria-label={`${i + 1} de ${SIZE[mode]}`}>{Array.from({ length: Math.min(SIZE[mode], 10) }, (_, k) => <i key={k} style={{ width: '8px', height: '8px', borderRadius: '50%', background: k < res.length ? (res[k] ? 'var(--ar-ok)' : 'var(--ar-bad)') : k === i ? 'var(--ink)' : 'var(--soft2)' }} />)}</span>} />
      {cur ? <Solve key={cur.id + i} p={cur} mode={mode} onDone={ok => void done(ok)} next={() => (mode === 'reto' ? go('hoy') : void advance())} score={mode === 'rapido' ? res.filter(Boolean).length : undefined} lives={3 - res.filter(x => !x).length} /> : <div class="boardbox skel" />}
    </div>
  );
}

function Solve({ p, mode, onDone, next, score, lives }: { p: Puzzle; mode: Mode; onDone: (ok: boolean) => void; next: () => void; score?: number; lives: number }): JSX.Element {
  const line = useRef<Move[]>([]), [k, setK] = useState(0), [pos, setPos] = useState(() => new Position(p.fen)), [last, setLast] = useState<Move>(0);
  const [st, setSt] = useState<'entra' | 'juega' | 'mal' | 'bien' | 'ver'>('entra'), [msg, setMsg] = useState(''), [failed, setFailed] = useState(false), [hint, setHint] = useState(0);
  const [promoAt, setPromo] = useState<{ a: Square; b: Square } | null>(null), board = useRef<Board | null>(null), live = useRef(true), firstPos = useRef<Position | null>(null);
  const side = (new Position(p.fen).turn ^ 1) as Color;
  if (!line.current.length) { const q = new Position(p.fen); for (const u of p.moves) { const m = uciToMove(q, u); line.current.push(m); q.make(m); } }
  const L = line.current;
  useEffect(() => {
    live.current = true;
    const t = setTimeout(() => { if (!live.current) return; const q = new Position(p.fen); const c = !!q.board[to(L[0])]; q.make(L[0]); firstPos.current = q.clone(); setPos(q); setLast(L[0]); setK(1); setSt('juega'); play(q.inCheck() ? 'jaque' : c ? 'capturar' : 'mover'); }, 420);
    return () => { live.current = false; clearTimeout(t); };
  }, []);
  const stepTo = (q: Position, m: Move) => { const c = !!q.board[to(m)], n = q.clone(); n.make(m); play(n.outcome()?.kind === 'mate' ? 'mate' : n.inCheck() ? 'jaque' : c ? 'capturar' : 'mover'); setPos(n); setLast(m); return n; };
  const win = () => {
    const f = firstPos.current!, m = L[1], mate = p.themes.some(t => t.startsWith('mate') || t === 'pasillo');
    setMsg(`${cap(moveWords(f, m))}. ${whyGood(f, { move: m, score: mate ? 30000 - (L.length - 1) : 400, pv: L.slice(1) }, null)}`);
    setSt('bien'); onDone(!failed);
    setTimeout(() => play('bien'), 180);
  };
  const move = async (a: Square, b: Square, pr = 0) => {
    const c = pos.moves().filter(m => from(m) === a && to(m) === b);
    if (!c.length || st !== 'juega') return;
    if (c.length > 1 && !pr) { setPromo({ a, b }); return; }
    setPromo(null);
    const m = c.length > 1 ? c.find(x => promo(x) === pr)! : c[0], before = pos, q = stepTo(pos, m), want = L[k];
    const mate = q.outcome()?.kind === 'mate';
    if (moveToUci(m) === moveToUci(want) || mate) {
      setHint(0);
      if (mate || k + 1 >= L.length) { win(); return; }
      setTimeout(() => { if (!live.current) return; stepTo(q, L[k + 1]); setK(k + 2); }, 380);
      return;
    }
    setSt('mal'); play('mal');
    if (!failed) { setFailed(true); if (mode === 'rapido') { onDone(false); return; } }
    setMsg('Esa no resuelve la posición.');
    const r = await bestLines(before.fen(), [m], { ms: 220 }).catch(() => []);
    if (!live.current || !r[0]) return;
    const w = whyBad(before, m, r[0].pv, 200 + Math.max(0, r[0].score), { move: want, score: 400, pv: L.slice(k) });
    setMsg(r[0].score > -120 ? w.text : 'Es buena, pero hay una mucho mejor.');
  };
  const retry = () => { const q = new Position(p.fen); for (let j = 0; j < k; j++) q.make(L[j]); setPos(q); setLast(L[k - 1]); setSt('juega'); setMsg(''); };
  const solution = async () => {
    setFailed(true); if (!failed) onDone(false);
    setSt('ver');
    let q = new Position(p.fen);
    for (let j = 0; j < k; j++) q.make(L[j]);
    setPos(q); setLast(L[k - 1]);
    for (let j = k; j < L.length; j++) { await new Promise(r => setTimeout(r, 620)); if (!live.current) return; q = stepTo(q, L[j]); }
    const f = firstPos.current!;
    setMsg(`${cap(moveWords(f, L[1]))}. ${whyGood(f, { move: L[1], score: p.themes.some(t => t.startsWith('mate')) ? 30000 - (L.length - 1) : 400, pv: L.slice(1) }, null)}`);
  };
  const marks: Mark[] = [], arrows: Arrow[] = [];
  if (st === 'juega' && hint > 1) marks.push({ sq: from(L[k]), kind: 'foco' });
  if (st === 'juega' && hint > 2) arrows.push({ from: from(L[k]), to: to(L[k]), kind: 'buena' });
  const themes = p.themes.slice(0, 2).map(t => THEME_NAMES[t]).join(' · ');
  return (
    <>
      <div style={{ position: 'relative' }}>
        <BoardBox pos={pos} last={last} flip={side === 1} free={st === 'juega' ? side : null} marks={marks} arrows={arrows} coords={state.value.settings.coords} board={b => { board.current = b; }}
          onMove={(a, b) => void move(a, b)} onIllegal={() => { play('ilegal'); board.current?.shake(); }} label={`Ejercicio. Juegas con ${side ? 'negras' : 'blancas'}`} />
        {promoAt && <PromoPick color={side} pick={t => void move(promoAt.a, promoAt.b, t)} cancel={() => { setPromo(null); setPos(pos.clone()); }} />}
      </div>
      <div class="coach" role="status" style={{ paddingTop: '14px' }}>
        {mode === 'rapido' ? <div class="line"><p class="lead grow">{side ? 'Juegan negras' : 'Juegan blancas'}</p><span class="tag ok">{score} aciertos</span><span class="tag">{'●'.repeat(Math.max(0, lives))}{'○'.repeat(3 - Math.max(0, lives))}<span class="sr">{lives} vidas</span></span></div> : <>
          <div class="txt">
            {st === 'bien' ? <><p class="lead"><b>{failed ? 'Ahora sí.' : '¡Bien visto!'}</b></p><p>{msg}</p><p class="mute small">{themes}</p></>
              : st === 'mal' ? <><p class="lead"><b>No es esa.</b></p><p>{msg}</p></>
              : st === 'ver' ? <><p class="lead"><b>La solución</b></p><p>{msg}</p><p class="mute small">{themes}</p></>
              : <><p class="lead">{side ? 'Juegan negras.' : 'Juegan blancas.'} {mode === 'reto' || mode === 'nivel' ? 'Encuentra la mejor jugada.' : 'Encuentra la mejor.'}</p>{hint > 0 && <p class="mute">{THEME_HINTS[p.themes[0]]}</p>}</>}
          </div>
          {st === 'bien' || st === 'ver' ? <button class="btn" onClick={next}>{mode === 'reto' ? 'Volver a hoy' : 'Siguiente'}</button>
            : st === 'mal' ? <><button class="btn" onClick={retry}>Probar otra vez</button><button class="btn bare" onClick={() => void solution()}>Ver la solución</button></>
            : <div class="btns"><button class="btn alt sm" disabled={hint > 2 || st !== 'juega'} onClick={() => { setHint(hint + 1); if (hint >= 1 && !failed) { setFailed(true); } }}><Icon n="bulb" s={20} />{hint ? 'Otra pista' : 'Pista'}</button><button class="btn alt sm" disabled={st !== 'juega'} onClick={() => void solution()}>Ver la solución</button></div>}
        </>}
      </div>
    </>
  );
}

function Summary({ mode, theme, res, delta, level }: { mode: Mode; theme?: Theme; res: boolean[]; delta: number; level: number }): JSX.Element {
  const good = res.filter(Boolean).length, s = state.value, nx = nextStep(s);
  const head = mode === 'nivel' ? `Tu nivel: ${Math.round(Math.max(300, Math.min(2400, level)) / 10) * 10}` : mode === 'repaso' && !res.length ? 'Nada que repasar hoy' : mode === 'rapido' ? `${good} ${good === 1 ? 'acierto' : 'aciertos'}` : res.length ? `${good} de ${res.length}` : 'No quedan ejercicios';
  const sub = mode === 'nivel' ? 'Usaremos este nivel para elegir ejercicios y rivales. Se ajusta solo con el uso.' : mode === 'rapido' ? (good >= s.rush && good > 0 ? 'Es tu mejor marca.' : `Tu mejor marca es ${s.rush}.`) : mode === 'repaso' && !res.length ? 'Los ejercicios que falles volverán aquí en el momento justo.'
    : good === res.length ? 'Todos a la primera. El siguiente será un poco más difícil.' : theme ? `Los que fallaste volverán en tu repaso. Ahora busca ${themeShort(theme)} en una partida.` : 'Los que fallaste volverán en tu repaso.';
  return (
    <div>
      <Top title={theme ? THEME_NAMES[theme] : TITLE[mode]} onBack={() => go('entrenar')} />
      <div class="stack g8" style={{ minHeight: '56dvh', justifyContent: 'center', textAlign: 'center', alignItems: 'center' }}>
        <p class="big" style={{ fontSize: '52px' }}>{head}</p>
        <p class="lead mute" style={{ maxWidth: '32ch' }}>{sub}</p>
        {mode !== 'nivel' && !!res.length && delta !== 0 && <p class={delta > 0 ? 'tag ok' : 'tag'}>Nivel táctico {s.pElo} ({delta > 0 ? '+' : ''}{delta})</p>}
      </div>
      {theme ? <button class="btn" onClick={() => go('jugar')}>Jugar una partida</button> : <button class="btn" onClick={() => go(nx?.to ?? 'jugar')}>{nx ? nx.title : 'Jugar una partida'}</button>}
      <button class="btn bare" onClick={() => go('hoy')}>Terminar</button>
    </div>
  );
}
export { parseSq, say };
