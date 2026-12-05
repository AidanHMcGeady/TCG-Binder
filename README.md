# TCG Binder

A React app for collecting Pokémon trading cards. Browse Pokémon TCG and Pokémon TCG Pocket sets, add individual print variants to your collection or watchlist, and organize collection cards into named binders.

## What you can do

- **Collection:** search, sort, and resize the card grid. The default grid has five columns.
- **Binder:** organize cards into named binders and browse them in a fixed, paginated 3 × 3 pocket layout.
- **Watchlist:** save cards to revisit later, with its own search, sort, and grid controls.
- **Explore:** browse sets and languages, inspect print variants, and add multiple selections at once.
- **Card details:** preview artwork with a pointer-controlled tilt and holo effect, view market prices and available rolling averages, inspect card details, manage binder assignments, and add other print variants.

Card data, images, and price information come from the [TCGdex REST API](https://tcgdex.dev/rest/cards). The displayed price history uses the 1-, 7-, and 30-day Cardmarket averages TCGdex supplies; it is not a daily price series.

Requests go directly from the browser to `https://api.tcgdex.net/v2` and do not require an API key. Library state is held in memory and resets when the page reloads.

## Run locally

Requires Node.js and npm.

```bash
npm install
npm run dev
```

Create and preview a production build with:

```bash
npm run build
npm run preview
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the source layout and how card data moves through the app.
