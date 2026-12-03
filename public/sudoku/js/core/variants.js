// Variant catalogue: rules text, colors, feature flags and icons.
// Feature flags are consumed by the generator; everything else by the UI.

export const VARIANTS = {
  classic: {
    name: 'Clásico', tag: 'El origen', color: '#5b8cff',
    features: {}, small: true, symmetric: true,
    rules: ['Coloca los dígitos del 1 al 9 en cada fila, columna y caja de 3×3 sin repetir.'],
    tip: 'Busca la única casilla libre de una caja para cada número: es la técnica más rápida.',
  },
  diagonal: {
    name: 'Diagonal X', tag: 'Dos líneas más', color: '#ff6b9a',
    features: { diag: true }, small: true, symmetric: true,
    rules: ['Reglas clásicas.', 'Las dos diagonales principales tampoco pueden repetir dígitos.'],
    tip: 'Las diagonales cruzan la caja central: úsala como punto de partida.',
  },
  hyper: {
    name: 'Hyper', tag: 'Ventanas ocultas', color: '#22c3a6',
    features: { hyper: true }, small: false, symmetric: true,
    rules: ['Reglas clásicas.', 'Las 4 ventanas sombreadas de 3×3 tampoco repiten dígitos.'],
    tip: 'Cada ventana comparte celdas con 4 cajas: combina ambas restricciones.',
  },
  evenodd: {
    name: 'Par-Impar', tag: 'Sombras y luces', color: '#ffb02e',
    features: { parity: true }, small: true, symmetric: true,
    rules: ['Reglas clásicas.', 'Las casillas con cuadro gris contienen dígitos PARES.', 'Las casillas sin cuadro contienen dígitos IMPARES.'],
    tip: 'Una fila con 4 casillas grises ya sabe dónde van el 2, 4, 6 y 8.',
  },
  jigsaw: {
    name: 'Irregular', tag: 'Rompecabezas', color: '#a77bff',
    features: { jigsaw: true }, small: true, symmetric: false,
    rules: ['Cada fila y columna contiene todos los dígitos.', 'Las cajas tienen formas irregulares (marcadas por colores y bordes gruesos) y tampoco repiten.'],
    tip: 'Regla del conjunto: lo que sobresale de unas filas debe entrar en otras.',
  },
  consecutive: {
    name: 'Consecutivo', tag: 'Vecinos unidos', color: '#3ad1ff',
    features: { consec: true }, small: true, symmetric: false,
    rules: ['Reglas clásicas.', 'Una barra blanca entre dos casillas indica dígitos consecutivos (ej. 4 y 5).', 'Si NO hay barra, los dígitos NO son consecutivos.'],
    tip: 'La regla negativa es poderosa: un 5 rodeado sin barras no puede tener 4 ni 6 al lado.',
  },
  greater: {
    name: 'Mayor-Menor', tag: 'Comparaciones', color: '#ff7a45',
    features: { greater: true }, small: true, symmetric: false,
    rules: ['Reglas clásicas.', 'Los símbolos < > entre casillas de una caja indican cuál es mayor. La punta señala al dígito menor.'],
    tip: 'Una casilla con todas las flechas apuntándole es el mínimo de su zona: casi siempre un 1.',
  },
  antiking: {
    name: 'Anti-Rey', tag: 'Ajedrez I', color: '#e0c341',
    features: { king: true }, small: true, symmetric: true,
    rules: ['Reglas clásicas.', 'Dos casillas que se tocan (incluso en diagonal) no pueden tener el mismo dígito, como el movimiento del rey.'],
    tip: 'Selecciona una casilla: se marcan con puntos las casillas que el rey “ataca”.',
  },
  antiknight: {
    name: 'Anti-Caballo', tag: 'Ajedrez II', color: '#8fd14f',
    features: { knight: true }, small: true, symmetric: true,
    rules: ['Reglas clásicas.', 'Dos casillas separadas por un salto de caballo de ajedrez (en L) no pueden tener el mismo dígito.'],
    tip: 'Selecciona una casilla para ver sus saltos de caballo resaltados.',
  },
  killer: {
    name: 'Killer', tag: 'Sumas letales', color: '#ff4d5e',
    features: { killer: true }, small: true, symmetric: false,
    rules: ['Reglas clásicas.', 'Los dígitos de cada jaula punteada suman el número de su esquina.', 'Dentro de una jaula no se repiten dígitos.'],
    tip: 'Una fila, columna o caja suma 45. Resta las jaulas completas para hallar casillas sueltas.',
  },
  thermo: {
    name: 'Termo', tag: 'Temperatura', color: '#ff8fb1',
    features: { thermo: true }, small: true, symmetric: false,
    rules: ['Reglas clásicas.', 'En cada termómetro, los dígitos aumentan estrictamente desde el bulbo hacia el extremo.'],
    tip: 'Un termómetro de 5 casillas: el bulbo es como máximo 5 y la punta como mínimo 5.',
  },
  arrow: {
    name: 'Flecha', tag: 'Suma en camino', color: '#4fd1c5',
    features: { arrow: true }, small: true, symmetric: false,
    rules: ['Reglas clásicas.', 'El dígito del círculo es igual a la suma de los dígitos sobre su flecha.', 'Los dígitos de una flecha pueden repetirse si no lo impiden las reglas clásicas.'],
    tip: 'Un círculo con flecha de 3 casillas vale al menos 6 (1+2+3).',
  },
  kropki: {
    name: 'Kropki', tag: 'Puntos blancos y negros', color: '#c9d1e8',
    features: { kropki: true }, small: true, symmetric: false,
    rules: ['Reglas clásicas.', 'Punto blanco: dígitos consecutivos.', 'Punto negro: uno es el doble del otro.', 'Si no hay punto, no se cumple ninguna de las dos.'],
    tip: 'El par 1-2 puede llevar cualquiera de los dos puntos. Busca los dígitos con pocos “dobles”: 5, 7 y 9 no tienen.',
  },
  sandwich: {
    name: 'Sándwich', tag: 'Entre el 1 y el 9', color: '#f5a524',
    features: { sandwich: true }, small: true, symmetric: false,
    rules: ['Reglas clásicas.', 'Los números fuera de la cuadrícula indican la suma de los dígitos situados entre el 1 y el 9 (o el máximo) de esa fila o columna.'],
    tip: 'Una pista 0 significa que el 1 y el 9 están pegados. Una pista 35 deja sólo dos huecos fuera.',
  },
  killerx: {
    name: 'Killer X', tag: 'Fusión', color: '#ff5c8a',
    features: { killer: true, diag: true }, small: false, symmetric: false,
    rules: ['Reglas de Killer.', 'Además, las dos diagonales principales no repiten dígitos.'],
    tip: 'Las jaulas que tocan las diagonales tienen menos combinaciones posibles.',
  },
  kropkijig: {
    name: 'Kropki Irregular', tag: 'Fusión', color: '#b69cff',
    features: { kropki: true, jigsaw: true }, small: true, symmetric: false,
    rules: ['Reglas de Kropki.', 'Las cajas tienen formas irregulares.'],
    tip: 'Los bordes extraños crean cadenas de puntos muy largas: síguelas.',
  },
  thermoarrow: {
    name: 'Termo-Flecha', tag: 'Fusión', color: '#ff9f6b',
    features: { thermo: true, arrow: true }, small: false, symmetric: false,
    rules: ['Reglas de Termo y de Flecha a la vez.'],
    tip: 'Los bulbos acotan por abajo y los círculos por arriba: crúzalos.',
  },
  chaos: {
    name: 'Caos', tag: 'Gran Maestro', color: '#ff3df2',
    features: { chaos: true }, small: false, symmetric: false,
    rules: ['Cada nivel combina al azar varias variantes. Lee los iconos de la cabecera para saber qué reglas aplican.'],
    tip: 'Antes de colocar nada, identifica cada tipo de pista en el tablero.',
  },
};

export const BOARDS = [
  { id: 'I', name: 'Tablero I · Fundamentos', worlds: ['classic', 'diagonal', 'hyper', 'evenodd', 'jigsaw', 'consecutive', 'greater', 'antiking', 'antiknight'] },
  { id: 'II', name: 'Tablero II · Maestría', worlds: ['killer', 'thermo', 'arrow', 'kropki', 'sandwich', 'killerx', 'kropkijig', 'thermoarrow', 'chaos'] },
];

export const WORLD_ORDER = BOARDS.flatMap((b) => b.worlds);

export const DAILY_POOL = ['classic', 'diagonal', 'hyper', 'evenodd', 'jigsaw', 'consecutive', 'greater', 'antiking', 'antiknight', 'killer', 'thermo', 'arrow', 'kropki', 'sandwich'];

export const DIFFICULTIES = [
  { id: 0, name: 'Fácil', color: '#4ade80' },
  { id: 1, name: 'Medio', color: '#facc15' },
  { id: 2, name: 'Difícil', color: '#fb923c' },
  { id: 3, name: 'Experto', color: '#f43f5e' },
];

// Small inline SVG glyphs (viewBox 0 0 24 24) used as variant icons.
export const ICONS = {
  classic: '<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18" stroke="currentColor" stroke-width="1.2" opacity=".7"/>',
  diagonal: '<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  hyper: '<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><rect x="5.5" y="5.5" width="5" height="5" rx="1" fill="currentColor" opacity=".8"/><rect x="13.5" y="5.5" width="5" height="5" rx="1" fill="currentColor" opacity=".8"/><rect x="5.5" y="13.5" width="5" height="5" rx="1" fill="currentColor" opacity=".8"/><rect x="13.5" y="13.5" width="5" height="5" rx="1" fill="currentColor" opacity=".8"/>',
  evenodd: '<rect x="3" y="3" width="8" height="8" rx="2" fill="currentColor"/><circle cx="17" cy="7" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="7" cy="17" r="4" fill="none" stroke="currentColor" stroke-width="2"/><rect x="13" y="13" width="8" height="8" rx="2" fill="currentColor"/>',
  jigsaw: '<path d="M3 3h10v6h-4v6H3z" fill="currentColor" opacity=".85"/><path d="M13 3h8v12h-6V9h-2z" fill="currentColor" opacity=".45"/><path d="M3 15h6V9h0v6h6v6H3z" fill="currentColor" opacity=".6"/><path d="M15 15h6v6h-6z" fill="currentColor" opacity=".3"/>',
  consecutive: '<rect x="2" y="7" width="9" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="13" y="7" width="9" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="10" y="9.5" width="4" height="5" rx="1" fill="currentColor"/>',
  greater: '<path d="M4 6l8 6-8 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity=".5"/>',
  antiking: '<path d="M5 19h14l1-9-4 3-4-6-4 6-4-3z" fill="currentColor"/><path d="M12 2v4M10 4h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  antiknight: '<path d="M7 20h11c0-5-1-9-4-12l1-4-3 2c-3 1-6 4-7 8l3 1 2-2c0 3-2 5-3 7z" fill="currentColor"/><circle cx="12" cy="8" r="1" fill="#000" opacity=".5"/>',
  killer: '<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2.2"/><text x="6" y="11" font-size="7" font-weight="800" fill="currentColor" font-family="sans-serif">15</text>',
  thermo: '<circle cx="6.5" cy="17.5" r="4" fill="currentColor"/><path d="M6.5 17.5L18 6" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
  arrow: '<circle cx="6.5" cy="6.5" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.5 9.5L19 19M19 19h-5M19 19v-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  kropki: '<circle cx="7" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17" cy="12" r="4.2" fill="currentColor"/>',
  sandwich: '<path d="M3 8c0-3 4-5 9-5s9 2 9 5z" fill="currentColor"/><rect x="3" y="10" width="18" height="3" rx="1.5" fill="currentColor" opacity=".55"/><path d="M3 15h18v2c0 2-2 4-4 4H7c-2 0-4-2-4-4z" fill="currentColor"/>',
  killerx: '<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2.2"/><path d="M7 7l10 10M17 7L7 17" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  kropkijig: '<path d="M3 3h10v6h-4v6H3z" fill="currentColor" opacity=".35"/><circle cx="8" cy="12" r="3.4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="16" cy="12" r="3.4" fill="currentColor"/>',
  thermoarrow: '<circle cx="5.5" cy="18.5" r="3.4" fill="currentColor"/><path d="M5.5 18.5l6-6" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><circle cx="16" cy="8" r="3.3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M18.5 10.5l3 3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  chaos: '<path d="M12 2l2.6 6.4L21 9l-5 4.4L17.6 21 12 17.4 6.4 21 8 13.4 3 9l6.4-.6z" fill="currentColor"/>',
};

export function icon(id, size = 24, extra = '') {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" ${extra}>${ICONS[id] || ICONS.classic}</svg>`;
}

// Which feature icons to show for a concrete puzzle (used by chaos).
export function featureList(features) {
  const map = { diag: 'diagonal', hyper: 'hyper', parity: 'evenodd', jigsaw: 'jigsaw', consec: 'consecutive', greater: 'greater', king: 'antiking', knight: 'antiknight', killer: 'killer', thermo: 'thermo', arrow: 'arrow', kropki: 'kropki', sandwich: 'sandwich' };
  return Object.keys(features).filter((k) => features[k] && map[k]).map((k) => map[k]);
}
