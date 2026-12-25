import { render } from 'preact';
import type { JSX } from 'preact';
import { useEffect } from 'preact/hooks';
import Hoy from './screens/hoy';
import { Icon, SheetHost, ToastHost, notify, type IconName } from './ui/kit';
import { TABS, define, go, idle, preload, route, screen, startRouter } from './ui/router';
import { startTheme } from './ui/theme';
import { state } from './store/state';

define({
  jugar: () => import('./screens/jugar'), rival: () => import('./screens/jugar'), entrenar: () => import('./screens/entrenar'), progreso: () => import('./screens/progreso'),
  ajustes: () => import('./screens/ajustes'), partida: () => import('./screens/partida'), revision: () => import('./screens/revision'), leccion: () => import('./screens/leccion'),
  ejercicios: () => import('./screens/ejercicios'), apertura: () => import('./screens/apertura'), final: () => import('./screens/finales'), maestra: () => import('./screens/maestra'),
  editor: () => import('./screens/editor'), amigo: () => import('./screens/amigo'),
}, { hoy: Hoy });

const LABEL: Record<string, [string, IconName]> = { hoy: ['Hoy', 'sun'], jugar: ['Jugar', 'chess-knight'], entrenar: ['Entrenar', 'barbell'], progreso: ['Progreso', 'chart-line'] };

function App(): JSX.Element {
  const r = route.value, S = screen.value ?? Hoy, tab = r.name === 'rival' ? 'jugar' : r.name, full = !(TABS as readonly string[]).includes(tab) || !state.value.intro;
  useEffect(() => { document.documentElement.className = [full ? 'notabs' : '', ['partida', 'revision', 'ejercicios', 'maestra', 'apertura', 'leccion', 'amigo', 'final', 'editor'].includes(r.name) ? 'wide' : ''].join(' ').trim(); }, [full, r.name]);
  return (
    <>
      <main id="main" tabIndex={-1}><S arg={r.arg} key={r.name + (r.name === 'rival' ? '' : r.arg)} /></main>
      <nav class="tabs" aria-label="Secciones">
        <div class="brand" aria-hidden="true"><i class="pc pc-bn" style="position:static;width:30px;height:30px" />Tempo</div>
        {TABS.map(t => <a key={t} href={'#' + t} aria-current={tab === t ? 'page' : undefined} onClick={e => { e.preventDefault(); go(t); }}><Icon n={LABEL[t][1]} fill={tab === t} />{LABEL[t][0]}</a>)}
      </nav>
      <SheetHost /><ToastHost />
    </>
  );
}

startTheme();
const root = document.getElementById('app')!;
root.textContent = '';
render(<App />, root);
startRouter();
performance.mark('tempo-listo');
document.addEventListener('tempo:sin-pantalla', () => notify('No se pudo abrir. Revisa la conexión e inténtalo otra vez.', 'alert-triangle'));

idle(() => {
  void import('./audio/wood').then(m => m.primeAudio());
  void import('./store/archive').then(async a => {
    const r = await a.recoverIfLost();
    if (r) { state.value = r; notify('Recuperamos tu progreso de una copia', 'history'); }
  });
  preload(['partida', 'jugar', 'entrenar', 'ejercicios', 'progreso', 'leccion', 'revision']);
  offline();
});

/** Guarda la aplicación para usarla sin conexión y, en cuanto puede, también el motor potente. */
function offline(): void {
  const sw = navigator.serviceWorker, ok = import.meta.env.PROD && (location.protocol === 'https:' || location.hostname === 'localhost') && document.querySelector('meta[name="tempo-sin-sw"]') === null;
  if (!sw || !ok) return;
  sw.register('./sw.js').then(r => {
    r.addEventListener('updatefound', () => { const n = r.installing; n?.addEventListener('statechange', () => { if (n.state === 'installed' && sw.controller) notify('Hay una versión nueva. La verás al volver a abrir Tempo.', 'refresh'); }); });
    return sw.ready;
  }).then(r => { r?.active?.postMessage('motor'); }, () => { /* sin instalación aquí */ });
}
