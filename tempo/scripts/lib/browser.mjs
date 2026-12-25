// Encuentra Playwright en el proyecto o instalado globalmente.
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
const here = createRequire(import.meta.url);
export function playwright() {
  try { return here('playwright'); } catch { /* sigue */ }
  try { return createRequire(execSync('npm root -g').toString().trim() + '/x.js')('playwright'); } catch { throw new Error('Falta Playwright. Instálalo con: npm i -D playwright && npx playwright install chromium'); }
}
