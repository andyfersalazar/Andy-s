// Extrae de Tabler Icons (MIT) solo los iconos que usa la aplicación.
import { readFileSync, writeFileSync } from 'node:fs';
const line = 'sun chess-knight barbell chart-line settings arrow-left chevron-right chevron-left chevron-down flame shield-check search flag arrow-back-up bulb dots x check volume volume-off users message-circle book puzzle trophy clock refresh eye share copy download upload trash plus pencil player-play star lock circle-check crown award school route compass rotate alert-triangle heart-handshake target-arrow bolt history chess chess-king chess-rook chess-queen chess-bishop repeat calendar player-track-next player-track-prev arrows-exchange microphone device-floppy external-link moon question-mark arrow-right mood-smile typography palette'.split(' ');
const fill = 'sun chess-knight barbell flame star'.split(' ');
const get = (d, n) => { try { return readFileSync(`node_modules/@tabler/icons/icons/${d}/${n}.svg`, 'utf8').replace(/[\s\S]*?<svg[^>]*>/, '').replace('</svg>', '').replace(/<path stroke="none" d="M0 0h24v24H0z" fill="none" ?\/>/, '').replace(/\s*\n\s*/g, '').trim(); } catch { console.warn('falta', d, n); return null; } };
const o = {}, f = {};
for (const n of line) { const v = get('outline', n); if (v) o[n] = v; }
for (const n of fill) { const v = get('filled', n); if (v) f[n] = v; }
writeFileSync('src/ui/icons-data.ts', `/** Generado por scripts/icons.mjs a partir de Tabler Icons (MIT, © Paweł Kuna). */\nexport const LINE = ${JSON.stringify(o, null, 1)} as const;\nexport const FILL: Record<string, string> = ${JSON.stringify(f, null, 1)};\n`);
console.log(Object.keys(o).length, Object.keys(f).length);
