// Productos sellados. Precios en USD de EE. UU.; MSRP = precio sugerido de lanzamiento (aprox. 2025–2026).
// "street" = rango habitual de mercado para sets regulares en circulación (sets especiales cotizan más alto).
export type Product = {
  id: string
  name: string
  alias: string
  packs: number
  contents: string
  msrp: number
  street: [number, number]
  goals: Array<'abrir' | 'sellado' | 'regalo' | 'jugar'>
  invest: number // 1–5 idoneidad para guardar sellado
  open: number // 1–5 relación valor/precio para abrir
  pros: string[]
  cons: string[]
  tip: string
}

export const PRODUCTS: Product[] = [
  {
    id: 'pack', name: 'Sobre suelto', alias: 'Booster pack', packs: 1,
    contents: '10 cartas: 4 comunes, 3 infrecuentes, 2 reverse holo (una puede ser IR/SIR) y 1 rara o superior. Carta de energía/código.',
    msrp: 4.49, street: [4.5, 7], goals: ['abrir', 'regalo'], invest: 1, open: 2,
    pros: ['Entrada mínima para probar suerte', 'Fácil de conseguir en cualquier tienda'],
    cons: ['El costo por sobre más alto', 'Riesgo de sobres "pesados" o manipulados en exhibidores abiertos'],
    tip: 'Compra sobres de cajas selladas frente a ti. Evita sobres sueltos de vendedores sin reputación: existen sobres resellados.',
  },
  {
    id: 'blister', name: 'Blíster de 3 sobres', alias: '3-pack blister / Checklane', packs: 3,
    contents: '3 sobres + carta promocional holo y moneda (según versión).',
    msrp: 14.99, street: [13, 20], goals: ['abrir', 'regalo'], invest: 2, open: 2,
    pros: ['Promo exclusiva', 'Sobres protegidos dentro del blíster'],
    cons: ['Costo por sobre similar o peor que el sobre suelto'],
    tip: 'Los blísters con arte de un Pokémon popular a veces se aprecian sellados por la promo.',
  },
  {
    id: 'bundle', name: 'Booster Bundle', alias: 'Paquete de 6 sobres', packs: 6,
    contents: '6 sobres en caja de cartón, sin accesorios.',
    msrp: 26.94, street: [24, 38], goals: ['abrir'], invest: 2, open: 4,
    pros: ['Mismo costo por sobre que la caja (≈ MSRP del sobre)', 'Ideal para abrir sin pagar accesorios'],
    cons: ['Poco atractivo para guardar sellado (packaging simple)'],
    tip: 'La mejor relación precio/sobre después de la booster box. Perfecto para principiantes que quieren abrir.',
  },
  {
    id: 'etb', name: 'Elite Trainer Box', alias: 'ETB', packs: 9,
    contents: '9 sobres, 65 fundas, 45 energías, dados, contadores, separadores, guía del jugador y carta promo.',
    msrp: 49.99, street: [42, 70], goals: ['sellado', 'regalo', 'abrir'], invest: 4, open: 2,
    pros: ['El formato sellado más coleccionado del mundo', 'Caja atractiva y fácil de almacenar', 'Accesorios útiles para jugar'],
    cons: ['Pagas ≈ $10 por accesorios al abrir', 'Sets muy reimpresos tardan años en apreciarse'],
    tip: 'Para invertir: compra a MSRP o menos, en sets populares, y guárdala con protector acrílico o plástico. Horizonte 4+ años.',
  },
  {
    id: 'pcetb', name: 'ETB Pokémon Center', alias: 'PC ETB', packs: 11,
    contents: '11 sobres, promo con sello exclusivo y accesorios de la ETB estándar.',
    msrp: 59.99, street: [60, 120], goals: ['sellado'], invest: 5, open: 2,
    pros: ['Tirada menor que la ETB de tienda', 'Históricamente de lo que más se aprecia'],
    cons: ['Venta principalmente en Pokémon Center (EE. UU./Canadá/RU)', 'Envío/importación encarece en LATAM'],
    tip: 'Si puedes comprarla a precio oficial, es de las apuestas selladas con mejor historial.',
  },
  {
    id: 'box', name: 'Booster Box', alias: 'Display de 36 sobres', packs: 36,
    contents: '36 sobres en display sellado de fábrica (plástico con logotipo).',
    msrp: 161.64, street: [130, 230], goals: ['sellado', 'abrir'], invest: 5, open: 5,
    pros: ['Menor costo por sobre', 'Referente de valor del set; muy líquida en reventa', 'Sellado de fábrica verificable'],
    cons: ['Desembolso alto', 'Verifica el plástico: hay cajas reselladas'],
    tip: 'La forma más eficiente de abrir un set y el estándar del "sellado de inversión". Compra a distribuidores o tiendas oficiales.',
  },
  {
    id: 'tin', name: 'Lata / Mini lata', alias: 'Tin / Mini tin', packs: 3,
    contents: 'Lata: 3–4 sobres + promo. Mini lata: 2 sobres + moneda/sticker.',
    msrp: 19.99, street: [12, 28], goals: ['regalo', 'abrir'], invest: 2, open: 2,
    pros: ['Buen regalo', 'Las mini latas con arte completo forman series coleccionables'],
    cons: ['Sobres de sets mezclados o más antiguos según tirada'],
    tip: 'Revisa qué sets incluye antes de comprar: el valor depende totalmente de los sobres.',
  },
  {
    id: 'collection', name: 'Colección / Caja premium', alias: 'Collection box, Premium collection', packs: 5,
    contents: '4–7 sobres, cartas promo foil, a veces figura, pin o carta jumbo.',
    msrp: 29.99, street: [22, 50], goals: ['regalo', 'sellado'], invest: 3, open: 2,
    pros: ['Promos exclusivas de Pokémon populares', 'Algunas (de Charizard, Eevee, Pikachu) se revalorizan'],
    cons: ['Pagas extra por promos y figuras'],
    tip: 'Elige las de Pokémon icónicos; las de Pokémon menos queridos suelen bajar de precio.',
  },
  {
    id: 'upc', name: 'Ultra Premium Collection', alias: 'UPC', packs: 16,
    contents: '16–18 sobres, cartas promo metálicas o etched, playmat, fundas, dados premium.',
    msrp: 119.99, street: [110, 260], goals: ['sellado'], invest: 5, open: 2,
    pros: ['Producto "trofeo" con tirada limitada', 'Historial fuerte de apreciación (Charizard, Mew, Pikachu)'],
    cons: ['Caja grande y pesada de almacenar', 'Costo por sobre alto si la abres'],
    tip: 'Producto para guardar, no para abrir. Las de Charizard y de sets especiales son las más buscadas.',
  },
  {
    id: 'jpbox', name: 'Booster Box japonesa', alias: 'Caja JP (30 sobres de 5 cartas)', packs: 30,
    contents: '30 sobres de 5 cartas. Mayor calidad de impresión y tasa de aparición más consistente.',
    msrp: 38, street: [45, 160], goals: ['abrir', 'sellado'], invest: 4, open: 4,
    pros: ['Impresión y centrado superiores (ideal para gradear)', 'Precio de lanzamiento muy bajo en Japón (≈ ¥5,400–6,000)', 'Mercado asiático en crecimiento'],
    cons: ['Escasez en Japón: se venden con límite por cliente', 'Reventa fuera de Japón con sobreprecio'],
    tip: 'Compra con shrink (plástico) original y verifica proveedores. Las cartas JP en PSA 10 tienen alta demanda.',
  },
  {
    id: 'bnb', name: 'Build & Battle / Mazo', alias: 'Productos para jugar', packs: 4,
    contents: 'Mazo de 40 cartas + 4 sobres (prerelease kit) o mazo listo para jugar.',
    msrp: 21.99, street: [18, 30], goals: ['jugar'], invest: 1, open: 3,
    pros: ['La mejor puerta de entrada para aprender a jugar'],
    cons: ['Bajo potencial de inversión'],
    tip: 'Si quieres jugar, empieza aquí y luego compra singles para tu mazo: sale mucho más barato que abrir sobres.',
  },
]
