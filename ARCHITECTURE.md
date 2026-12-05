# Project architecture

This project is a small, client-side React application. It has no server or database: React state holds the current collection, watchlist, and binders, with the library saved to browser localStorage so it survives reloads on the same device.

## Source layout

```text
src/
├── App.jsx                    Page composition and modal coordination
├── main.jsx                   React entry point and global stylesheet
├── data/
│   ├── starterCards.js        Example cards shown in a new session
│   └── tcgdexLanguages.js     Languages offered in Explore
├── hooks/
│   └── useCardLibrary.js      Collection, watchlist, and binder state
├── services/
│   ├── tcgdex.js              API requests and card/variant normalization
│   ├── cameoDatabase.js       Curated cameo lookup and TCGdex resolution
│   └── pokemonBinderTargets.js Pokémon-print, cameo, and evolution goal search
├── components/
│   ├── binder/                Fixed 9-pocket binder page
│   ├── cards/                 Card artwork and shared grid controls
│   ├── collection/            Collection page
│   ├── explore/               Catalog controls, print grid, and bulk-add page
│   │   └── useExploreCatalog.js Set/card loading and variant selection state
│   ├── layout/                App navigation
│   ├── modals/                Card details and TCGdex search dialogs
│   │   └── card-details/      Price, facts, variants, and binder panels
│   └── watchlist/             Watchlist page
└── styles/                    Global styles and shared UI module
```

Component-specific styles live beside their component as CSS Modules. `styles/global.css` contains only the global reset and document-level styles.

## App and library state

`main.jsx` mounts `App`. The app owns the active page, collection search and sort, grid column count, and which modal/card is open. It delegates library operations to `useCardLibrary`, then passes data and callbacks to the page components.

`useCardLibrary` owns the cards, watchlist, binders, and active binder. Cards, watchlist entries, and binder definitions are serialized together under a versioned localStorage key and restored on startup; storage errors appear in the top-bar save status. This is browser/device-local persistence, not account sync. A card has a unique ID for its specific print; binder records store those IDs rather than copying the card data. Removing a card from the collection also removes its ID from every binder. Bulk additions skip cards already in the destination.

Explore-specific API requests, filtering, pagination, and bulk-selection state live in `useExploreCatalog`. Explore opens on the set-logo catalog for the selected language; a card-name search queries the full catalog and groups matching cards by expansion. Optional cameo lookup uses `services/cameoDatabase.js` to fetch the matching Pokédex generation from the public [Cameo Pokémon Card Database](https://docs.google.com/spreadsheets/d/18nIkOgqQrHZTz0TrH_gL1e1nL1RcHiCmPF5finAjToY/edit?gid=1923267969#gid=1923267969), then resolves its set and card references with TCGdex. Promo rarity and non-standard stamps supplied by TCGdex are identified on each print; unlisted prize versions are not inferred. The page component composes that hook with the catalog controls, set grid, and print grid.

The Collection and Watchlist grids can change their column count and sort order. The default grid is three columns. The Binder intentionally uses a separate, fixed 3 × 3 layout and paginates nine cards at a time. TCGdex's chronological set-list order is preserved for binder and set sorting; Explore reverses it so expansion logos show newest first. Automatic binders resolve Pokémon goals to TCGdex print and variant targets during creation; uncollected pockets show monochrome card artwork and open that print's details when clicked. The details modal offers add or remove actions according to collection membership. Optional cameo targets use the curated cameo database, and optional evolution-line targets use PokéAPI. Binder sorting defaults to expansion, then card number, then rarity.

## TCGdex data flow

The `services/tcgdex.js` module is the boundary between the UI and the TCGdex REST API:

1. Explore asks the service for sets using the selected game and language, then shows the available expansion logos.
2. Selecting a set fetches its card summaries. Searching by card name queries all matching card summaries and groups them by expansion. Each visible card's full record is fetched as needed to discover available print variants.
3. `getTCGdexVariantOptions` turns TCGdex's variant metadata into displayable choices. `createTCGdexCard` maps a TCGdex record into the smaller card shape used by the app; each variant receives a distinct ID.
4. Search and card details use the same service for card lookup, prices, artwork URLs, and card facts.
5. Page components call library callbacks to add or remove normalized cards. API errors are displayed in the relevant page or dialog.
6. Pokémon binder goals search matching TCGdex prints before the binder is created, then resolve each print's available variants. Optional cameo results are resolved through `services/cameoDatabase.js`; optional evolution-family names come from PokéAPI. The binder stores variant-specific targets so matching collection cards fill their pockets automatically.

Requests use browser `fetch` and `AbortController` so that changing pages, sets, or languages can cancel requests that are no longer relevant. No API key or backend proxy is required.

## Adding a feature

- Put a new page under `src/components/<feature>/` and keep its CSS Module beside it.
- Put shared card display behavior under `src/components/cards/`.
- Keep collection/watchlist/binder mutations in `useCardLibrary`, not duplicated across page components.
- Add or update TCGdex mapping in `src/services/tcgdex.js` so UI components receive a consistent card shape.
- Use `ARCHITECTURE.md` and the feature README description as the quick orientation when moving between responsibilities.

## Local checks

```bash
npm run build
```
