import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { JSX } from 'preact';
import { BoardBox, Icon, Top } from '../ui/kit';
import type { Arrow, Board, Mark } from '../ui/board';
import { Chart } from '../ui/chart';
import { Position, from, isCapture, promo, to, toSan, type Move, type Square } from '../core/chess';
import { whyGood, type Judgement } from '../coach/advise';
import { THEME_NAMES } from '../coach/motifs';
import { balancePast, balanceWords, costWords, moveWords } from '../coach/words';
import { play } from '../audio/wood';
import { judge } from '../engine/client';
import { practiceTheme, reviewOf, type Moment, type Report } from '../game/review';
import { getGame, type GameRecord } from '../store/archive';
import { themeShort } from '../train/path';
import { winP } from '../rivals/features';
import { state } from '../store/state';
import { go } from '../ui/router';
import { MoveList, PromoPick, say } from './partida';

export default function Revision({ arg }: { arg: string }): JSX.Element {
  const [g, setG] = useState<GameRecord | null | undefined>(undefined), [r, setR] = useState<Report | null>(null), [pr, setPr] = useState(0), [i, setI] = useState(-1), [view, setView] = useState<number | null>(null);
  useEffect(() => {
    let on = true;
    void getGame(arg).then(async x => { if (!on) return; setG(x); if (!x) return; const rep = await reviewOf(x, v => { if (on) setPr(v); }); if (on) setR(rep); });
    return () => { on = false; };
  }, [arg]);
  const at = (n: number): Position => { const p = new Position(g!.start); for (let k = 0; k < n; k++) p.make(g!.moves[k]); return p; };
  if (g === null) return <div><Top title="Revisión" onBack={() => go('progreso')} /><p class="lead mt24">Esta partida ya no está en este dispositivo.</p><button class="btn mt16" onClick={() => go('jugar')}>Jugar otra</button></div>;
  if (!g) return <div class="game"><Top title="Revisión" onBack={() => go('progreso')} /><div class="boardbox skel" /></div>;
  const n = g.moves.length, flip = g.color === 1, title = g.mode === 'local' ? 'Revisión' : `Contra ${g.rivalName}`;
  const cnt = r?.moments.length ?? 0;

  if (!r) return (
    <div class="game">
      <Top title={title} onBack={() => go('progreso')} />
      <BoardBox pos={at(Math.round(pr * n))} last={pr ? g.moves[Math.min(n, Math.round(pr * n)) - 1] ?? 0 : 0} flip={flip} still label="Analizando la partida" />
      <div class="coach" style={{ paddingTop: '16px' }}><div class="txt"><p class="lead">Repasando la partida…</p><div class="bar mt12" role="progressbar" aria-valuenow={Math.round(pr * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Análisis"><i style={{ transform: `scaleX(${pr})` }} /></div></div></div>
    </div>
  );

  // Resumen: la historia y la forma de la partida.
  if (i < 0) {
    const v = view ?? n;
    return (
      <div class="game">
        <Top title={title} onBack={() => go('progreso')} right={<span class="small mute" style={{ paddingRight: '8px' }}>Precisión {r.accuracy} %</span>} />
        {view !== null ? <BoardBox pos={at(v)} last={v ? g.moves[v - 1] : 0} flip={flip} still coords={state.value.settings.coords} label="Posición de la partida" /> : (
          <div class="story">{r.story.map(t => <p key={t}>{t}</p>)}</div>
        )}
        <div class="coach" style={{ paddingTop: '4px' }}>
          <div class="mt12"><Chart h={76} ys={r.evals.map(e => winP(e) * 100)} lo={0} hi={100} ref0={50} on={view ?? undefined} tip={k => (k ? `${Math.ceil(k / 2)}. ${toSan(at(k - 1), g.moves[k - 1])}: ` : '') + balanceWords(r.evals[k]).toLowerCase()} label="Quién llevaba ventaja en cada jugada: arriba, tú; abajo, tu rival"
            dots={r.moments.map((m, k) => ({ i: m.j.ply + 1, kind: m.good ? 'ok' as const : 'bad' as const, label: `Momento ${k + 1}, jugada ${at(m.j.ply).full}`, go: () => setI(k) }))} /></div>
          <div class="line small mute" style={{ justifyContent: 'space-between', margin: '6px 0 2px' }}><span>Arriba, tu ventaja</span><button class="link" onClick={() => setView(view === null ? n : null)}>{view === null ? 'Ver jugada a jugada' : 'Ver la historia'}</button></div>
          {view !== null && <MoveList start={g.start} moves={g.moves} view={v} set={setView} />}
          <div style={{ marginTop: 'auto' }}>
            {cnt ? <button class="btn" onClick={() => setI(0)}>{cnt === 1 ? 'Ver el momento clave' : `Ver los ${cnt} momentos clave`}</button> : <><p class="mute" style={{ marginBottom: '8px' }}>Sin errores que destacar: una partida muy limpia.</p><button class="btn" onClick={() => go('jugar')}>Jugar otra partida</button></>}
          </div>
        </div>
      </div>
    );
  }
  if (i >= cnt) return <Close r={r} title={title} back={() => setI(cnt - 1)} />;
  return <MomentView key={i} g={g} m={r.moments[i]} i={i} n={cnt} title={title} next={() => setI(i + 1)} prev={() => setI(i - 1)} />;
}

function MomentView({ g, m, i, n, next, prev, title }: { g: GameRecord; m: Moment; i: number; n: number; next: () => void; prev: () => void; title: string }): JSX.Element {
  const { j } = m, before = useMemo(() => { const p = new Position(g.start); for (let k = 0; k < j.ply; k++) p.make(g.moves[k]); return p; }, [j]);
  const [mode, setMode] = useState<'ver' | 'castigo' | 'intento' | 'bien' | 'mal' | 'mejor'>('ver'), [demo, setDemo] = useState<{ pos: Position; last: Move } | null>(null), [msg, setMsg] = useState(''), [tried, setTried] = useState<Move>(0), [pick, setPick] = useState<{ a: Square; b: Square } | null>(null);
  const board = useRef<Board | null>(null), alive = useRef(true), run = useRef(0), me = g.color;
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const playLine = async (line: Move[]) => {
    const id = ++run.current, p = before.clone();
    for (const x of line) {
      const c = isCapture(x);
      p.make(x); setDemo({ pos: p.clone(), last: x }); play(c ? 'capturar' : p.inCheck() ? 'jaque' : 'mover');
      await new Promise(r => setTimeout(r, 720));
      if (!alive.current || id !== run.current) return;
    }
  };
  const stop = () => { run.current++; setDemo(null); };
  const retry = () => { stop(); setMode('intento'); setMsg(''); setTried(0); };
  const move = async (a: Square, b: Square, pr = 0) => {
    const c = before.moves().filter(x => from(x) === a && to(x) === b);
    if (!c.length || mode !== 'intento') return;
    if (c.length > 1 && !pr) { setPick({ a, b }); return; }
    setPick(null);
    const x = c.length > 1 ? c.find(y => promo(y) === pr)! : c[0], q = before.clone();
    q.make(x); setTried(x); setDemo({ pos: q, last: x }); play(isCapture(x) ? 'capturar' : 'mover'); setMsg('Mirando tu jugada…');
    const v: Judgement | null = x === j.best ? null : await judge(g.start, g.moves.slice(0, j.ply), x).catch(() => null);
    if (!alive.current) return;
    if (x === j.best || (v && (v.verdict === 'mejor' || v.verdict === 'buena'))) {
      play('bien'); setMode('bien');
      setMsg(`${whyGood(before, x === j.best ? { move: x, score: j.before, pv: j.bestPv } : { move: x, score: v!.after, pv: [x, ...v!.reply] }, null)}${x === j.best ? '' : ` También era buena ${moveWords(before, j.best)}.`}`);
    } else { play('mal'); setMode('mal'); setMsg(x === j.move ? `Es la jugada de la partida. ${j.text}` : v?.text || 'Se queda corta: hay algo mejor.'); }
  };
  const arrows: Arrow[] = [], marks: Mark[] = [];
  if (!demo && mode === 'ver') {
    if (m.good) arrows.push({ from: from(j.move), to: to(j.move), kind: 'buena' });
    else { arrows.push({ from: from(j.move), to: to(j.move), kind: 'mala' }); }
  }
  if (!demo && mode === 'mejor') arrows.push({ from: from(j.best), to: to(j.best), kind: 'buena' });
  const best = { move: j.best, score: j.before, pv: j.bestPv };
  return (
    <div class="game">
      <Top title={title} onBack={() => { stop(); if (i) prev(); else prev(); }} right={<span class="small mute num" style={{ paddingRight: '8px' }}>{i + 1} de {n}</span>} />
      <div style={{ position: 'relative' }}>
        <BoardBox pos={demo?.pos ?? before} last={demo?.last ?? (j.ply ? g.moves[j.ply - 1] : 0)} flip={me === 1} free={mode === 'intento' && !demo ? me : null} arrows={arrows} marks={marks} coords={state.value.settings.coords} board={b => { board.current = b; }} onMove={(a, b) => void move(a, b)} onIllegal={() => { play('ilegal'); board.current?.shake(); }} label={`Momento clave, jugada ${before.full}`} />
        {pick && <PromoPick color={me} pick={t => void move(pick.a, pick.b, t)} cancel={() => { setPick(null); }} />}
      </div>
      <div class="coach" role="status" style={{ paddingTop: '14px' }}>
        {m.good && mode !== 'mejor' ? <>
          <div class="txt"><p class="lead"><b>Bien visto: {moveWords(before, j.move)}.</b></p><p>{whyGood(before, best, null)}</p><p class="mute">Jugada {before.full}. Aprovechaste el error de tu rival.</p></div>
          <button class="btn" onClick={next}>{i + 1 < n ? 'Siguiente momento' : 'Terminar'}</button>
        </> : mode === 'ver' || mode === 'castigo' ? <>
          <div class="txt"><p class="lead"><span class="key bad" /><b>Jugada {before.full}: {moveWords(before, j.move)}.</b></p><p>{j.text}</p><p class="mute">{j.loss > 5000 ? 'Costó la partida.' : `Costó ${costWords(j.loss)}.`}<span class="bal"> Antes {balancePast(j.before)}; después {balancePast(j.after)}.</span></p></div>
          <button class="btn" onClick={retry}>Intentarlo otra vez</button>
          <div class="btns"><button class="btn alt sm" onClick={() => { setMode('castigo'); void playLine([j.move, ...j.reply.slice(0, 3)]).then(() => { if (alive.current) setTimeout(() => { setDemo(null); setMode('ver'); }, 500); }); }} disabled={mode === 'castigo'}><Icon n="eye" s={20} />Qué pasó</button><button class="btn alt sm" onClick={() => { stop(); next(); }}>Saltar</button></div>
        </> : mode === 'intento' ? <>
          <div class="txt"><p class="lead">{msg || `Tu turno. ¿Qué jugarías ${me ? 'con negras' : 'con blancas'}?`}</p>{!msg && <p class="mute">Vale cualquier jugada buena, no solo la mejor.</p>}</div>
          <button class="btn alt" disabled={!!msg} onClick={() => { stop(); setMode('mejor'); }}>Ver qué era mejor</button>
        </> : mode === 'mal' ? <>
          <div class="txt"><p class="lead"><b>{say(before, tried)} no basta.</b></p><p>{msg}</p></div>
          <button class="btn" onClick={retry}>Probar otra vez</button><button class="btn bare" onClick={() => { stop(); setMode('mejor'); }}>Ver qué era mejor</button>
        </> : <>
          <div class="txt"><p class="lead"><b>{mode === 'bien' ? '¡Eso es!' : `Era mejor ${moveWords(before, j.best)}.`}</b></p><p>{mode === 'bien' ? msg : whyGood(before, best, null)}</p></div>
          <button class="btn" onClick={() => { stop(); next(); }}>{i + 1 < n ? 'Siguiente momento' : 'Terminar'}</button>
          {mode === 'mejor' && <button class="btn bare" onClick={() => void playLine(j.bestPv.slice(0, 4))}>Ver cómo seguía</button>}
        </>}
      </div>
    </div>
  );
}

function Close({ r, title, back }: { r: Report; title: string; back: () => void }): JSX.Element {
  const t = r.theme ? practiceTheme(r.theme) : null;
  return (
    <div>
      <Top title={title} onBack={back} />
      <div class="stack g12" style={{ minHeight: '56dvh', justifyContent: 'center' }}>
        <h2 style={{ fontSize: '28px' }}>{t ? THEME_NAMES[t] : 'Partida revisada'}</h2>
        <p class="lead mute">{t ? (r.times > 1 ? `Es lo que más te costó: ${r.times} veces en esta partida. Con cinco ejercicios lo verás antes en la próxima.` : `Fue tu error más caro. Practica ${themeShort(t)} y juega otra.`) : 'No hubo fallos que se repitan. Sigue jugando.'}</p>
      </div>
      {t ? <button class="btn" onClick={() => go('ejercicios-tema-' + t)}>Practicar {themeShort(t)}</button> : <button class="btn" onClick={() => go('jugar')}>Jugar otra partida</button>}
      {t && <button class="btn bare" onClick={() => go('jugar')}>Jugar otra partida</button>}
    </div>
  );
}
