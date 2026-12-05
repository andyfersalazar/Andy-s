// "Índice Holo": canasta de cartas emblemáticas (modernas y vintage) que sirve de termómetro del mercado.
// IDs de pokemontcg.io. Si alguna no existe en la fuente, simplemente se omite.
export const INDEX_IDS = [
  'base1-4', // Charizard · Base Set
  'neo1-9', // Lugia · Neo Genesis
  'neo4-107', // Shining Charizard · Neo Destiny
  'swsh7-215', // Umbreon VMAX (alt) · Evolving Skies
  'swsh7-218', // Rayquaza VMAX (alt) · Evolving Skies
  'swsh8-271', // Gengar VMAX (alt) · Fusion Strike
  'swsh9-154', // Charizard V (alt) · Brilliant Stars
  'swsh11-186', // Giratina V (alt) · Lost Origin
  'swsh12-186', // Lugia V (alt) · Silver Tempest
  'sv2-203', // Magikarp IR · Paldea Evolved
  'sv2-269', // Iono SIR · Paldea Evolved
  'sv3-223', // Charizard ex SIR · Obsidian Flames
  'sv3pt5-199', // Charizard ex SIR · 151
  'sv4pt5-234', // Charizard ex SIR · Paldean Fates
  'sv6-214', // Greninja ex SIR · Twilight Masquerade
  'sv8-238', // Pikachu ex SIR · Surging Sparks
  'sv8pt5-161', // Umbreon ex SIR · Prismatic Evolutions
  'sv8pt5-156', // Sylveon ex SIR · Prismatic Evolutions
  'svp-85', // Pikachu with Grey Felt Hat · promo
]

export const ICONIC = ['Charizard', 'Pikachu', 'Umbreon', 'Mew', 'Gengar', 'Rayquaza', 'Lugia', 'Eevee', 'Mewtwo', 'Gardevoir', 'Greninja', 'Sylveon']

// Filtros de rareza para Explorar (valor exacto del campo `rarity` en pokemontcg.io).
export const RARITY_FILTERS: Array<[string, string]> = [
  ['', 'Todas'],
  ['Special Illustration Rare', 'SIR'],
  ['Illustration Rare', 'Illustration Rare'],
  ['Hyper Rare', 'Hyper Rare'],
  ['Ultra Rare', 'Ultra Rare'],
  ['Double Rare', 'Double Rare'],
  ['Rare Holo', 'Holo vintage'],
  ['Rare Secret', 'Secret'],
]
