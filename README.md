# TCG Binder

A lightweight React trading card collection binder. Browse and filter your collection, arrange cards in a paginated 9-pocket binder, and keep a separate watchlist. Explore Pokémon TCG and Pokémon TCG Pocket sets in multiple languages, select available print variants (such as holo, reverse holo, and shadowless) as individual cards, then add multiple cards to your collection or watchlist at once. Search the [TCGdex REST API](https://tcgdex.dev/rest/cards) to add real Pokémon card details and images.

TCGdex requests are made directly from the browser against `https://api.tcgdex.net/v2`; no API key is required. Imported card data is held in the page state and is not persisted between reloads.

## Run locally

```bash
npm install
npm run dev
```

Create a production build with `npm run build`.
