/** Escribe en el README la tabla de resultados a partir de resultados/*.json. Uso: node scripts/report.mjs */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const j = f => (existsSync(`resultados/${f}.json`) ? JSON.parse(readFileSync(`resultados/${f}.json`, 'utf8')) : null), s = x => (x / 1000).toFixed(2).replace('.', ',') + ' s', c = x => String(x).replace('.', ',');
const m = j('mediciones'), t = j('torneo'), e = j('ejercicios'), w = j('puntos-debiles'), nico = t.regalos.find(r => r.rival === 'Nico'), min = Math.min(...t.escalera.map(r => r.partidas)), low = t.escalera.reduce((a, b) => (b.pct < a.pct ? b : a));
const n = m.nuevo, g = m.conProgreso, nc = m.nuevoConConexion, gc = m.conProgresoConConexion, lh = m.nuevoLighthouse, max = (k, ...a) => Math.max(...a.map(x => x[k])), ok = b => (b === null ? '**en parte**' : b ? 'cumple' : '**no cumple**');
const both = (a, b, lim) => (b <= lim ? true : a <= lim ? null : false);
const rows = [
  ['Primera señal visual', '≤ 0,5 s', `${s(max('primeraSenalPeor', n, g))} desde que responde la red; ${s(max('primeraSenalPeor', nc, gc))} si se suma abrir la conexión, solo en la primera visita`, both(max('primeraSenalPeor', n, g), max('primeraSenalPeor', nc, gc), 500)],
  ['Inicio utilizable', '≤ 1,5 s', `${s(max('utilizablePeor', n, g))}; ${s(max('utilizablePeor', nc, gc))} sumando abrir la conexión`, both(max('utilizablePeor', n, g), max('utilizablePeor', nc, gc), 1500)],
  ['Siguientes aperturas', '≤ 0,5 s', `${s(m.siguientes.utilizable)} (peor ${s(m.siguientes.utilizablePeor)})`, m.siguientes.utilizablePeor <= 500],
  ['Animaciones, procesador 4× más lento', '60 fps, ninguno > 34 ms', `${c(m.fluidez.total.fps)} fps, el peor ${c(m.fluidez.total.peor)} ms`, m.fluidez.total.masDe34 === 0 && m.fluidez.total.fps >= 59],
  ['Consejo del entrenador', '≤ 1 s', `${s(m.entrenador.mediana)} (peor ${s(m.entrenador.peor)}) en ${m.entrenador.consejos} consejos, con el ${m.entrenador.condiciones}`, m.entrenador.peor <= 1000],
  ['Rival más débil: piezas regaladas a la vista', '< 1 %', `${c(nico.porcentaje)} % (${nico.regalos} de ${nico.jugadas} jugadas)`, nico.porcentaje < 1],
  ['Orden de rivales', 'cada uno supera al anterior en ≥ 30 partidas', `${t.escalera.length} de 9, con ${min} o más partidas; el más justo, ${low.superior} a ${low.inferior}: ${c(low.pct)} %`, t.escalera.every(r => r.pct > 50 && r.partidas >= 30)],
  ['Ejercicios verificados', '100 %', `${e.correctos} de ${e.total}`, e.correctos === e.total],
];
const md = `<!-- resultados -->
## Resultados medidos

Medido el ${m.fecha.split('-').reverse().join('/')} en Chromium de escritorio imitando un móvil: 360×640, procesador 4 veces más lento, 1,6 Mb/s y 150 ms de latencia. No sustituye a probarlo en un teléfono real. Se da siempre el peor de cinco intentos. Con el método más duro de Lighthouse, que encarece cada petición, la primera visita da ${s(lh.primeraSenalPeor)} y ${s(lh.utilizablePeor)}.

| Criterio | Límite | Resultado | |
|---|---|---|---|
${rows.map(r => `| ${r[0]} | ${r[1]} | ${r[2]} | ${ok(r[3])} |`).join('\n')}
${w ? `
**Puntos débiles.** Con una amenaza de su tipo ya sobre el tablero, qué porcentaje de las veces no la para cada rival, y cuántas serían sin ese punto débil: ${w.map(x => `${x.rival} (${x.punto}), ${x.conPuntoDebil} % frente a ${x.sinPuntoDebil} %`).join('; ')}. Son ${w[0].posiciones} posiciones por rival. Los demás puntos débiles son de estilo (no enrocarse, cambiar piezas, flojear en finales) y no se han medido.
` : ''}
Los datos completos están en \`resultados/\`, y las capturas en \`resultados/capturas/\`.

### Qué es aproximado

- **El Elo de los rivales.** El orden está comprobado; la cifra es orientativa. Se ajustó con predicciones de Maia 3, no con partidas contra personas.
- **La dificultad de los ejercicios.** Es una estimación por longitud, tipo de jugada y material. Los ejercicios son propios, sacados de partidas simuladas con Maia; la mayoría son de nivel principiante e intermedio.
- **El sonido.** Imita la madera por síntesis; no son grabaciones.
<!-- /resultados -->`;
let r = readFileSync('README.md', 'utf8');
r = r.replace(/<!-- resultados -->(?:[\s\S]*<!-- \/resultados -->)?/, () => md);
writeFileSync('README.md', r);
for (const x of rows) console.log(x[3] === null ? '~' : x[3] ? '✓' : '✗', x[0], '|', x[2]);
