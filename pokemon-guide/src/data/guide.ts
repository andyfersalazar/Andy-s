export type Block =
  | { t: 'p'; x: string }
  | { t: 'h'; x: string }
  | { t: 'list'; x: string[] }
  | { t: 'steps'; x: Array<[string, string]> }
  | { t: 'tip' | 'warn'; x: string }
  | { t: 'table'; head: string[]; rows: string[][] }
  | { t: 'cta'; label: string; to: string }

export type Chapter = { id: string; n: number; title: string; kicker: string; min: number; level: 'Básico' | 'Intermedio' | 'Avanzado'; blocks: Block[] }

export const CHAPTERS: Chapter[] = [
  {
    id: 'mercado', n: 1, title: 'Cómo funciona el mercado', level: 'Básico', min: 4,
    kicker: 'Quién fija los precios, dónde se negocian y por qué suben o bajan.',
    blocks: [
      { t: 'p', x: 'El Pokémon TCG es el juego de cartas coleccionables más vendido del mundo. Se imprime en dos grandes líneas: la internacional (inglés y otros idiomas occidentales) y la japonesa, que sale primero y con sets distintos. Cada año salen 4 sets principales y 1–2 sets especiales, y cada set vive unos 12–24 meses en impresión.' },
      { t: 'h', x: 'Los tres mercados que debes distinguir' },
      { t: 'table', head: ['Mercado', 'Qué es', 'Para quién'], rows: [
        ['Sellado', 'Sobres, ETB y cajas sin abrir', 'Inversión a largo plazo y abrir'],
        ['Singles (raw)', 'Cartas sueltas sin gradear', 'Coleccionar y jugar con precisión'],
        ['Gradeado (slabs)', 'Cartas certificadas por PSA, CGC, BGS o TAG', 'Inversión en piezas de alto valor'],
      ] },
      { t: 'h', x: 'De dónde salen los precios' },
      { t: 'list', x: [
        'TCGplayer (EE. UU.): referencia mundial en dólares. Su "market price" es el promedio de ventas recientes reales.',
        'Cardmarket (Europa): referencia en euros. Publica tendencia y medias de 1, 7 y 30 días; útil para ver momentum.',
        'eBay "vendidos": la mejor fuente para cartas gradeadas y piezas raras. Mira ventas cerradas, no anuncios.',
        'Mercados locales (Mercado Libre, grupos, tiendas): suelen cotizar con prima por importación y menor liquidez.',
      ] },
      { t: 'tip', x: 'Regla de oro: un precio solo es real si alguien pagó por él. Compara siempre con ventas cerradas (comps), nunca con el precio que pide un vendedor.' },
      { t: 'h', x: 'Qué mueve los precios' },
      { t: 'list', x: [
        'Popularidad del Pokémon: Charizard, Pikachu, Umbreon y las Eeveelutions, Gengar, Mew/Mewtwo, Rayquaza y Lugia dominan los precios.',
        'Arte y artista: las ilustraciones con escena (SIR/Alt Art) de artistas reconocidos se cotizan mucho más.',
        'Oferta: reimpresiones, tasas de aparición (pull rates) y fin de impresión (out of print).',
        'Ciclos de hype: aniversarios, anime, videojuegos y creadores de contenido generan picos que suelen corregir.',
        'Tipo de cambio: en México y Perú un dólar más caro sube el precio local aunque el precio en USD no cambie.',
      ] },
      { t: 'cta', label: 'Ver el índice en vivo', to: '#/' },
    ],
  },
  {
    id: 'anatomia', n: 2, title: 'Anatomía de una carta', level: 'Básico', min: 3,
    kicker: 'Aprende a leer número, rareza, set e idioma en 10 segundos.',
    blocks: [
      { t: 'p', x: 'Todo lo que define el valor de una carta está impreso en ella. Antes de comprar, identifica exactamente qué versión tienes enfrente: dos cartas con el mismo Pokémon pueden valer $0.10 o $1,000.' },
      { t: 'steps', x: [
        ['Número de colección', 'Abajo a la izquierda, p. ej. 199/165. Si el primer número es mayor que el total, es una carta "secreta" (SIR, Hyper Rare), normalmente la más valiosa.'],
        ['Símbolo de rareza', 'Junto al número: ● común, ◆ infrecuente, ★ rara. En Escarlata y Púrpura: ★★ Double Rare, ★ dorada Illustration Rare, ★★ dorada Special Illustration Rare, ★★★ dorada Hyper Rare.'],
        ['Símbolo y código del set', 'Identifica la expansión (p. ej. "MEW" para 151). Es clave para buscar el precio correcto.'],
        ['Marca de regulación', 'Letra en un recuadro (G, H, I, J…): indica si la carta es legal en el formato competitivo Estándar.'],
        ['Acabado', 'Normal, holo (ilustración brillante), reverse holo (brillo fuera de la ilustración), textura y foil especial. Cada variante tiene precio distinto.'],
        ['Idioma y edición', 'Inglés, japonés, español, etc. En cartas vintage, el sello "Edition 1" o la ausencia de sombra (shadowless) multiplican el valor.'],
      ] },
      { t: 'tip', x: 'En Holo, toca cualquier carta para ver su número, rareza, artista y el precio de cada variante por separado.' },
      { t: 'cta', label: 'Explorar cartas', to: '#/explorar' },
    ],
  },
  {
    id: 'rarezas', n: 3, title: 'Rarezas y probabilidades', level: 'Básico', min: 4,
    kicker: 'Qué tan difícil es sacar cada carta y por qué eso no siempre define el precio.',
    blocks: [
      { t: 'p', x: 'Cada sobre moderno trae 10 cartas con estructura fija. Lo que cambia es el "slot" de rara y los dos reverse holo, donde pueden aparecer Illustration Rare y Special Illustration Rare. Estas son probabilidades aproximadas por sobre en inglés (varían por set):' },
      { t: 'table', head: ['Rareza', 'Probabilidad por sobre', 'Comentario'], rows: [
        ['Double Rare (ex)', '≈ 1 en 6', 'Valor bajo salvo cartas muy jugadas'],
        ['Ultra Rare (full art)', '≈ 1 en 15', 'Full art de ex y entrenadores'],
        ['Illustration Rare', '≈ 1 en 12', 'Arte completo; muy coleccionables'],
        ['Special Illustration Rare', '≈ 1 en 60 (1 en 30–90)', 'El chase principal del set'],
        ['Hyper Rare (dorada)', '≈ 1 en 90 (1 en 55–140)', 'Escasas, demanda irregular'],
        ['Caja de 36 sobres', '≈ 0–1 SIR específica', 'Una caja NO garantiza la carta que buscas'],
      ] },
      { t: 'warn', x: 'Una SIR concreta puede aparecer 1 vez cada 1,000–2,000 sobres. Si quieres una carta específica, cómprala suelta: casi siempre es mucho más barato que intentar sacarla.' },
      { t: 'p', x: 'La rareza fija la oferta, pero la demanda la fija el Pokémon y el arte. Una SIR de un Pokémon poco popular puede valer menos que una Illustration Rare de Pikachu o Eevee.' },
      { t: 'cta', label: 'Calcular el valor esperado de un set', to: '#/herramientas/ev' },
    ],
  },
  {
    id: 'que-comprar', n: 4, title: 'Qué productos comprar', level: 'Básico', min: 5,
    kicker: 'Sobres, bundles, ETB, cajas y UPC: cuál conviene según tu objetivo.',
    blocks: [
      { t: 'p', x: 'Antes de gastar, decide tu objetivo. La misma compra puede ser excelente para guardar y mala para abrir.' },
      { t: 'table', head: ['Objetivo', 'Compra recomendada', 'Evita'], rows: [
        ['Abrir y disfrutar', 'Booster Bundle o Booster Box', 'Sobres sueltos de reventa'],
        ['Una carta concreta', 'Single (carta suelta)', 'Abrir cajas buscándola'],
        ['Invertir en sellado', 'Booster Box, ETB (mejor PC ETB), UPC', 'Latas y blísters de sets genéricos'],
        ['Regalar', 'ETB o colección de un Pokémon popular', 'Productos con sobres antiguos y sobreprecio'],
        ['Jugar', 'Build & Battle + singles', 'Abrir sobres para armar un mazo'],
      ] },
      { t: 'h', x: 'El costo por sobre manda' },
      { t: 'p', x: 'Divide el precio entre el número de sobres. Si abres, busca el menor costo por sobre; si guardas, busca el producto más deseado por coleccionistas en el futuro (cajas completas y ETB).' },
      { t: 'tip', x: 'Compara el costo por sobre con el valor esperado (EV) del set. Si el EV es menor que lo que pagas por sobre —lo normal—, abrir es entretenimiento, no inversión.' },
      { t: 'cta', label: 'Ver catálogo de productos', to: '#/productos' },
    ],
  },
  {
    id: 'condicion', n: 5, title: 'Condición y grading', level: 'Intermedio', min: 6,
    kicker: 'NM, LP, PSA 10: cómo la condición multiplica o destruye el valor.',
    blocks: [
      { t: 'table', head: ['Condición', 'Descripción', 'Valor aprox. vs NM'], rows: [
        ['Near Mint (NM)', 'Casi perfecta, desgaste mínimo', '100%'],
        ['Lightly Played (LP)', 'Leve desgaste en bordes o superficie', '80–90%'],
        ['Moderately Played (MP)', 'Desgaste visible, rayones', '60–75%'],
        ['Heavily Played (HP)', 'Desgaste fuerte, marcas', '40–55%'],
        ['Damaged (DMG)', 'Dobleces, roturas, agua', '20–40%'],
      ] },
      { t: 'h', x: 'Gradear: cuándo vale la pena' },
      { t: 'p', x: 'Una empresa de grading evalúa centrado, esquinas, bordes y superficie, asigna una nota del 1 al 10 y sella la carta en una cápsula. Un 10 puede valer 2–10 veces el precio raw; un 8 a veces vale menos que la carta sin gradear.' },
      { t: 'steps', x: [
        ['Revisa centrado', 'Los márgenes opuestos deben ser casi iguales (55/45 o mejor para aspirar a 10).'],
        ['Esquinas y bordes', 'Usa luz fuerte y lupa. Cualquier punto blanco en el reverso baja la nota.'],
        ['Superficie', 'Inclina la carta bajo la luz: rayones de impresión o huellas eliminan el 10.'],
        ['Haz las cuentas', 'Vale la pena si (precio PSA 10 × probabilidad de 10) + (precio PSA 9 × prob. de 9) supera precio raw + costo de grading + envío.'],
      ] },
      { t: 'tip', x: 'Las cartas modernas en PSA 9 se venden con frecuencia por debajo de su precio raw + costos. Gradea solo lo que tenga posibilidad real de 10 o sea vintage valioso.' },
      { t: 'cta', label: 'Calculadora de grading', to: '#/herramientas/grading' },
    ],
  },
  {
    id: 'estrategias', n: 6, title: 'Estrategias de inversión', level: 'Intermedio', min: 6,
    kicker: 'Cinco enfoques probados, con su horizonte, riesgo y capital necesario.',
    blocks: [
      { t: 'table', head: ['Estrategia', 'Horizonte', 'Riesgo'], rows: [
        ['Sellado a MSRP', '4–10 años', 'Medio'],
        ['Singles "chase" de Pokémon icónicos', '2–5 años', 'Medio'],
        ['Vintage gradeado (WotC 1999–2003)', '5+ años', 'Bajo–medio, capital alto'],
        ['Japonés en PSA 10', '2–5 años', 'Medio–alto'],
        ['Flipping (comprar barato, vender rápido)', 'Días–meses', 'Alto, requiere tiempo'],
      ] },
      { t: 'h', x: 'Sellado a precio oficial' },
      { t: 'p', x: 'El enfoque más pasivo: comprar booster boxes y ETB al precio sugerido (o menos) y guardarlos hasta que el set salga de impresión y la oferta se reduzca. Los sets con chase de Pokémon icónicos y los sets especiales son los que mejor se han comportado históricamente.' },
      { t: 'h', x: 'Singles de alta demanda' },
      { t: 'p', x: 'Compra la carta, no la lotería. Las SIR y Alt Arts de Pokémon icónicos suelen tocar fondo 6–12 meses después del lanzamiento, cuando el set deja de abrirse masivamente.' },
      { t: 'h', x: 'Reglas de gestión del riesgo' },
      { t: 'list', x: [
        'Invierte solo dinero que no necesitarás en años; este mercado es ilíquido en caídas.',
        'Diversifica por set, era, idioma y tipo de producto.',
        'Lleva registro de cada compra (precio, fecha, comisiones). Holo lo hace por ti en Portafolio.',
        'Calcula siempre comisiones y envíos: vender cuesta entre 5% y 35% del precio.',
        'Desconfía de la urgencia. "Va a subir mañana" es la frase más cara del hobby.',
      ] },
      { t: 'warn', x: 'Nada en esta guía es asesoría financiera. Los precios pasados no garantizan rendimientos futuros; Pokémon puede reimprimir cualquier producto.' },
      { t: 'cta', label: 'Abrir mi portafolio', to: '#/portafolio' },
    ],
  },
  {
    id: 'comprar-vender', n: 7, title: 'Comprar y vender en México, Perú y EE. UU.', level: 'Intermedio', min: 5,
    kicker: 'Dónde comprar, cómo vender y cuánto te quedas después de comisiones.',
    blocks: [
      { t: 'table', head: ['País', 'Dónde comprar', 'Dónde vender'], rows: [
        ['México', 'Tiendas TCG locales y distribuidores oficiales, cadenas departamentales y de autoservicio, Mercado Libre (vendedores con reputación)', 'Mercado Libre, grupos de Facebook verificados, torneos y convenciones'],
        ['Perú', 'Tiendas TCG en Lima y provincias, grandes almacenes, importación vía courier', 'Grupos de Facebook y WhatsApp, Marketplace, eventos locales'],
        ['EE. UU.', 'Pokémon Center, Target, Walmart, Best Buy, tiendas locales, TCGplayer', 'TCGplayer, eBay, tiendas (buylist), subastas'],
      ] },
      { t: 'h', x: 'Importar desde EE. UU. o Japón' },
      { t: 'list', x: [
        'Suma: precio + envío internacional + impuestos de importación + comisión del courier. Holo estima una prima por país en el catálogo de productos.',
        'México y Perú tienen umbrales de importación y regímenes de courier que cambian; consulta los límites vigentes de SAT/aduanas y SUNAT antes de importar.',
        'Agrupa compras para diluir el envío y asegura paquetes de alto valor.',
      ] },
      { t: 'h', x: 'Comprar seguro' },
      { t: 'list', x: [
        'Pide fotos frontales y traseras con luz natural, y video del producto sellado.',
        'Usa métodos con protección al comprador; evita transferencias a desconocidos.',
        'Compara con ventas cerradas y con el precio en Holo en tu moneda.',
      ] },
      { t: 'cta', label: 'Calcular ganancia neta de una venta', to: '#/herramientas/venta' },
    ],
  },
  {
    id: 'falsificaciones', n: 8, title: 'Detectar falsificaciones', level: 'Intermedio', min: 4,
    kicker: 'Las pruebas rápidas que separan una carta real de una réplica.',
    blocks: [
      { t: 'steps', x: [
        ['Precio imposible', 'Si una SIR de $300 se ofrece en $40, no es una ganga.'],
        ['Tipografía y texto', 'Las falsas tienen fuentes ligeramente distintas, errores ortográficos o símbolos de energía mal dibujados.'],
        ['Prueba de luz', 'Una linterna detrás de la carta: las originales tienen una capa interna oscura y dejan pasar poca luz.'],
        ['Color del reverso', 'El azul del reverso original es profundo y uniforme; las réplicas suelen verse lavadas o moradas.'],
        ['Textura y holo', 'Las SIR y full art modernas tienen textura en relieve al tacto. Muchas falsas son lisas o con holo "arcoíris" plano.'],
        ['Sellado de fábrica', 'Cajas: plástico ajustado con logotipo o pliegues limpios; desconfía de plástico flojo o pegamento.'],
        ['Slabs', 'Verifica el número de certificado en la web de la empresa de grading y que la foto coincida.'],
      ] },
      { t: 'warn', x: 'Nunca hagas la "prueba de rasgar" con una carta que quieras conservar, y no compres sobres que parezcan abiertos o pesados selectivamente.' },
    ],
  },
  {
    id: 'cuidado', n: 9, title: 'Almacenamiento y cuidado', level: 'Básico', min: 3,
    kicker: 'Protege tu colección del principal enemigo del valor: el daño.',
    blocks: [
      { t: 'list', x: [
        'Funda (penny sleeve) + toploader o funda rígida para cualquier carta de más de US$5.',
        'Binders de hojas con apertura lateral; evita anillos que marcan las cartas.',
        'Lugar seco, fresco y oscuro: la humedad deforma y el sol decolora. Usa sobres de sílica en climas húmedos.',
        'Producto sellado: protectores acrílicos o plásticos para ETB y cajas; guárdalos horizontalmente sin peso encima.',
        'Fotografía y registra tu colección para seguros y reventa.',
      ] },
      { t: 'tip', x: 'Abre los sobres con cuidado y enfunda los hits inmediatamente: el primer minuto fuera del sobre es cuando más cartas se rayan.' },
    ],
  },
  {
    id: 'plan', n: 10, title: 'Tu plan de 30 días', level: 'Básico', min: 3,
    kicker: 'Una ruta concreta para entrar al hobby sin errores caros.',
    blocks: [
      { t: 'steps', x: [
        ['Semana 1 · Observa', 'Sigue 10 cartas en Holo y anota su precio diario. Aprende a leer número, rareza y variante.'],
        ['Semana 2 · Define', 'Elige objetivo (colección, inversión o juego) y presupuesto mensual fijo. Usa el planificador de presupuesto.'],
        ['Semana 3 · Primera compra', 'Un Booster Bundle para abrir y 1–2 singles que te encanten. Registra todo en Portafolio.'],
        ['Semana 4 · Evalúa', 'Compara el valor de lo que abriste con lo que pagaste. Decide si sigues abriendo o te enfocas en singles/sellado.'],
      ] },
      { t: 'cta', label: 'Planificador de presupuesto', to: '#/herramientas/presupuesto' },
    ],
  },
]

export const GLOSSARY: Array<[string, string]> = [
  ['Alt Art', 'Arte alternativo con escena completa (era Espada y Escudo). Equivalente a las SIR actuales.'],
  ['Booster Box', 'Display de 36 sobres (inglés) o 30 (japonés).'],
  ['Buylist', 'Precio al que una tienda te compra cartas.'],
  ['Chase', 'La carta más buscada y cara de un set.'],
  ['Comps', 'Ventas comparables cerradas, la base para valorar.'],
  ['ETB', 'Elite Trainer Box: 9 sobres + accesorios.'],
  ['EV', 'Valor esperado: lo que vale en promedio el contenido de un sobre.'],
  ['Gem rate', 'Porcentaje de cartas enviadas que reciben un 10.'],
  ['Hit', 'Carta de rareza alta obtenida en un sobre.'],
  ['MSRP', 'Precio de venta sugerido por el fabricante.'],
  ['NM', 'Near Mint: estado casi perfecto.'],
  ['OOP', 'Out of print: fuera de impresión, ya no se fabrica.'],
  ['Pop report', 'Cantidad de copias gradeadas en cada nota.'],
  ['Pull rate', 'Probabilidad de obtener una rareza por sobre.'],
  ['Raw', 'Carta sin gradear.'],
  ['Reverse holo', 'Variante con brillo fuera de la ilustración.'],
  ['SIR', 'Special Illustration Rare: arte especial, la rareza estrella moderna.'],
  ['Slab', 'Cápsula sellada de una carta gradeada.'],
  ['UPC', 'Ultra Premium Collection: producto premium de edición limitada.'],
  ['WotC', 'Wizards of the Coast: editora de la era vintage (1999–2003).'],
]
