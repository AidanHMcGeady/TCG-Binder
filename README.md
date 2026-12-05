# TCG Binder

A React app for collecting Pokémon and Yu-Gi-Oh! trading cards. Browse Pokémon TCG sets or search Yu-Gi-Oh! cards, add print variants to your collection or watchlist, and organize cards into named binders.

## What you can do

- **Collection:** search, sort, and resize the card grid. The default grid has three columns.
- **Binder:** create manual binders or plan Pokémon/expansion goals that fill as matching cards enter the collection. Pokémon goals search TCGdex for matching prints and their available variants, with clickable monochrome artwork for uncollected targets and optional cameos, promo/prize/event sets, and full evolution lines. Clicking a wanted card opens its details with an add-to-collection action; collected cards open with a remove action. Sort the fixed, paginated 3 × 3 layout by expansion oldest-first, then card number and rarity by default.
- **Watchlist:** save cards to revisit later, with its own search, sort, and grid controls.
- **Explore:** browse Pokémon expansion logos by language from newest to oldest, search card names across expansions, optionally include curated Pokémon cameos, identify TCGdex-listed promo and prize/event-stamped prints, or search Yu-Gi-Oh! cards and add print variants.
- **Card details:** preview artwork with a pointer-controlled tilt and distinct Reverse Holo, Holo, Full Art, and SIR foil treatments, view market prices and available rolling averages, inspect card details, manage binder assignments, and add other print variants.

Cards, binders, and the watchlist are saved in browser localStorage and restored on reload on the same device. This is local-only storage, not account sync; storage failures are reported in the app’s save status. Pokémon card data, images, and price information come from the [TCGdex REST API](https://tcgdex.dev/rest/cards). Yu-Gi-Oh! card records and current price estimates come from the [YGOPRODeck API](https://ygoprodeck.com/api-guide/); its API does not provide historical prices. Yu-Gi-Oh! images are downloaded through the local Vite cache endpoint rather than hotlinked; image files are cached under `.cache/yugioh-images` and image blobs are also cached in browser IndexedDB. The displayed Pokémon price history uses the 1-, 7-, and 30-day Cardmarket averages TCGdex supplies; it is not a daily price series.
Cameo lookups use the public [Cameo Pokémon Card Database](https://docs.google.com/spreadsheets/d/18nIkOgqQrHZTz0TrH_gL1e1nL1RcHiCmPF5finAjToY/edit?gid=1923267969#gid=1923267969) and resolve its set/card references through TCGdex. Evolution-line goals use PokéAPI species and evolution-chain data. Promo/prize/event set matching is limited to records listed by TCGdex; unlisted stamps or prize versions cannot be inferred.

TCGdex and YGOPRODeck card-data requests go directly from the browser and do not require an API key. Yu-Gi-Oh! artwork requests use a same-origin Vite middleware which only downloads numeric card IDs from YGOPRODeck's image host. Yu-Gi-Oh! response and image caches persist locally as well.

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

The image-cache endpoint is available through the Vite development and preview servers. A static deployment must provide the same restricted `/api/yugioh/images/:cardId.jpg` endpoint for Yu-Gi-Oh! artwork; do not replace it with direct image hotlinks.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the source layout and how card data moves through the app.
