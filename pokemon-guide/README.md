# Holo — Guía del mercado de cartas Pokémon

Aplicación web móvil (PWA) para entrar al mundo del Pokémon TCG como coleccionista o inversionista.

## Qué incluye
- **Inicio**: Índice Holo (19 cartas emblemáticas) con valor total y momentum 7 vs 30 días, cartas más valiosas, movimientos de la semana, sets recientes.
- **Explorar**: búsqueda de cualquier carta (filtros por Pokémon icónico y rareza, scroll infinito) y todos los sets por serie.
- **Detalle de carta**: imagen en alta resolución con efecto holo interactivo y zoom, precio en USD / MXN / PEN a la vez, TCGplayer por variante, Cardmarket 1/7/30 días, lectura automática (momentum, spread, grading, riesgo), seguir precio y agregar al portafolio.
- **Comprar**: 11 tipos de producto sellado con costo por sobre en tu moneda (tipo de cambio + prima de importación local), puntajes para invertir/abrir, pros, contras y consejos.
- **Herramientas**: valor esperado (EV) por sobre de cualquier set con tasas editables, ranking de sets recientes, planificador de presupuesto, ganancia neta por plataforma (TCGplayer, eBay, Cardmarket, Mercado Libre…), calculadora de grading (PSA, CGC, BGS, TAG).
- **Guía**: 10 capítulos (mercado, anatomía, rarezas, productos, grading, estrategias, comprar/vender en MX/PE/EE. UU., falsificaciones, cuidado, plan de 30 días) + glosario.
- **Portafolio**: posiciones con costo, valor de mercado y P&L; lista de seguimiento; respaldo exportable.
- **Monedas**: USD, MXN, PEN como principales + EUR, GBP, JPY, CAD, BRL, ARS, CLP, COP, AUD, KRW, CHF. Tipo de cambio en vivo (open.er-api.com) con caché y respaldo.

## Datos
- Precios: [pokemontcg.io](https://pokemontcg.io) (TCGplayer USD + Cardmarket EUR); respaldo automático en TCGdex.
- Todo se pide desde el navegador del usuario; el service worker guarda imágenes y última respuesta para uso sin conexión.

## Desarrollo
```bash
npm install
npm run dev          # servidor local
npm run build        # dist/ (rutas con carga diferida, ~30 KB gzip iniciales)
npm run build:single # dist-single/index.html autocontenido
```
`base: './'` permite publicarla en cualquier subruta (GitHub Pages, Netlify, Vercel…).

Información educativa, no es asesoría financiera. No afiliado a Nintendo, Game Freak, Creatures ni The Pokémon Company.
