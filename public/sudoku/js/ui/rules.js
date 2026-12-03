// Illustrated rules sheet: renders a real generated example of the variant.

import { h, UI } from './dom.js';
import { VARIANTS, icon, featureList } from '../core/variants.js';
import { generate } from '../core/generator.js';
import { previewBoard } from './board.js';
import { sheet } from './fx.js';

const exampleCache = {};
function example(variant) {
  if (!exampleCache[variant]) {
    const v = VARIANTS[variant];
    exampleCache[variant] = generate({ variant, size: v.small ? 6 : 9, difficulty: 0, seed: 'example:' + variant });
  }
  return exampleCache[variant];
}

export function showRules(variant, { spec = null, onClose, cta = 'Entendido' } = {}) {
  const v = VARIANTS[variant];
  const feats = spec && v.features.chaos ? featureList(spec.features) : null;
  const ex = spec && v.features.chaos ? spec : example(variant);
  const rules = feats
    ? ['Filas, columnas y cajas sin repetir dígitos.', ...feats.map((f) => `${VARIANTS[f].name}: ${VARIANTS[f].rules.slice(-1)[0]}`)]
    : v.rules;
  let s;
  const content = h('div', { class: 'rules', style: { '--wc': v.color } },
    h('div', { class: 'rules-head' },
      h('div', { class: 'rules-ico', html: icon(variant, 34) }),
      h('div', {}, h('div', { class: 'kicker' }, v.tag), h('h2', {}, v.name))),
    h('div', { class: 'rules-board' }, previewBoard(ex)),
    h('ul', { class: 'rules-list' }, rules.map((r) => h('li', {}, r))),
    h('div', { class: 'tip' }, h('span', { class: 'tip-ico', html: UI.bulb }), h('span', {}, v.tip)),
    h('button', { class: 'btn primary wide', onclick: () => s.close() }, cta));
  s = sheet(content, { onClose });
  return s;
}
