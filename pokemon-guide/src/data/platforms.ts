// Comisiones aproximadas para el vendedor (2025–2026). Verifica tarifas vigentes y tu categoría de cuenta.
export type Platform = { id: string; name: string; region: string; pct: number; fixed: number; note: string }
export const PLATFORMS: Platform[] = [
  { id: 'tcgp', name: 'TCGplayer', region: 'EE. UU.', pct: 0.1275, fixed: 0.3, note: '10.25% comisión de mercado + 2.5% procesamiento + US$0.30 por pedido.' },
  { id: 'ebay', name: 'eBay', region: 'Global', pct: 0.1325, fixed: 0.4, note: '≈13.25% sobre el total (incluye envío) + US$0.40 por pedido > US$10.' },
  { id: 'cm', name: 'Cardmarket', region: 'Europa', pct: 0.05, fixed: 0, note: '5% de comisión para vendedores particulares; el comprador paga envío.' },
  { id: 'ml', name: 'Mercado Libre', region: 'México / LATAM', pct: 0.16, fixed: 0.5, note: '≈13–17% según categoría y tipo de publicación + cargo fijo en artículos baratos.' },
  { id: 'fb', name: 'Venta directa / grupos', region: 'Local', pct: 0, fixed: 0, note: 'Sin comisión. Usa punto de encuentro seguro o pago protegido; mayor riesgo de fraude.' },
  { id: 'store', name: 'Venta a tienda (buylist)', region: 'Local', pct: 0.35, fixed: 0, note: 'Las tiendas suelen pagar 50–70% del valor de mercado (más en crédito de tienda).' },
  { id: 'auction', name: 'Casa de subastas', region: 'Global', pct: 0.1, fixed: 0, note: 'Para piezas de alto valor (PSA 10 vintage). Comisión variable, a veces 0% al vendedor.' },
]

export type Grader = { id: string; name: string; cost: number; days: string; note: string }
export const GRADERS: Grader[] = [
  { id: 'psa', name: 'PSA', cost: 32, days: '45–65 días', note: 'La más líquida: un PSA 10 suele cotizar por encima de cualquier otra empresa.' },
  { id: 'cgc', name: 'CGC', cost: 18, days: '20–40 días', note: 'Más económica y estricta. CGC 10 Pristine muy valorado.' },
  { id: 'bgs', name: 'Beckett (BGS)', cost: 25, days: '30–60 días', note: 'Subgrados. Un BGS 10 Black Label es de lo más cotizado del hobby.' },
  { id: 'tag', name: 'TAG', cost: 20, days: '15–30 días', note: 'Grading con tecnología de imagen y reporte detallado. Creciendo en liquidez.' },
]
