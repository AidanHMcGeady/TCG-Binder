# TCG Binder

A lightweight React starter for a trading card collection binder. Browse the sample collection, search by card or set, filter by card type or favorites, and sort by name. Use **Add a card** to search and import real Pokémon card details and images from the [TCGdex REST API](https://tcgdex.dev/rest/cards).

TCGdex searches are made directly from the browser against `https://api.tcgdex.net/v2/en`; no API key is required. Imported card data is held in the page state and is not persisted between reloads.

## Run locally

```bash
npm install
npm run dev
```

Create a production build with `npm run build`.
