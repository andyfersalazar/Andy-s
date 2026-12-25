/** Reparte trabajo entre procesos hijos con un Stockfish cada uno. */
import { fork } from 'node:child_process';
import { cpus } from 'node:os';

export function pool<J, R>(file: string, jobs: J[], n = +(process.env.JOBS ?? cpus().length), tick?: (done: number) => void): Promise<R[]> {
  return new Promise(res => {
    const out: R[] = [];
    let live = 0, i = 0, done = 0;
    for (let k = 0; k < Math.min(n, Math.max(1, jobs.length)); k++) {
      const c = fork(file, [], { execArgv: ['--import', 'tsx'], env: { ...process.env, HIJO: '1' } });
      let cur = -1;
      live++;
      c.on('message', (m: any) => {
        if (m.r !== undefined) { out[cur] = m.r; tick?.(++done); }
        if (i < jobs.length) { cur = i++; c.send({ j: jobs[cur] }); } else { c.kill(); if (!--live) res(out); }
      });
    }
  });
}
export const worker = (run: (j: any) => Promise<unknown>): void => { process.on('message', async (m: any) => { process.send!({ r: await run(m.j).catch(e => ({ error: String(e) })) }); }); process.send!({ ready: true }); };
