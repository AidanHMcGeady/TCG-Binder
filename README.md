# TCG Binder

A lightweight React trading card collection binder. Browse and filter your collection, organize cards across named binders, arrange them in a paginated 9-pocket layout, and keep a separate watchlist. Collection, Watchlist, and Explore grids support adjustable columns, sorting, and relevant filters; the Binder keeps its fixed 9-pocket layout. Open any card for a tiltable 3D preview with a moving holo sheen, TCGplayer and Cardmarket pricing, available Cardmarket rolling averages, and card details. A dedicated Variants tab lists other prints and lets you add them directly to your collection. Explore Pokémon TCG and Pokémon TCG Pocket sets in multiple languages, select available print variants as individual cards, and add multiple cards to your collection or watchlist at once.

Card details, prices, and images come from the [TCGdex REST API](https://tcgdex.dev/rest/cards). Price history is shown as TCGdex's available 1-, 7-, and 30-day Cardmarket averages; TCGdex does not provide a complete daily price series.

TCGdex requests are made directly from the browser against `https://api.tcgdex.net/v2`; no API key is required. Imported card data is held in the page state and is not persisted between reloads.

## Run locally

```bash
npm install
npm run dev
```

Create a production build with `npm run build`.
