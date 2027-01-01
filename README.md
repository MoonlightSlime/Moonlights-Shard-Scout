# Shard Scout

A read-only Hypixel SkyBlock Bazaar tool for finding shard Buy Order targets and Sell Offer targets,
comparing recent 30-day price trends, and estimating potential profit.

**Live site:** https://moonlightslime.github.io/Moonlights-Shard-Scout/

**Current version:** v0.8.3

## Features
- Live Hypixel Bazaar prices for eligible shard products.
- Highest Buy Order and InstaSell targets, refreshed from Hypixel no more often than once per 60 seconds, while respecting longer server cache instructions.
- 30-day Bazaar history combining SkyAH best-order snapshots with Snipeline hourly averages.
- Separate Buy score and Sell score rankings: Buy score balances historical price position, estimated after-tax margin, and weekly volume; Sell score ranks today's InstaSell against that shard's own historical price distribution.
- Search, sorting, activity and price filters, and a persistent browser-local watchlist.
- Simple per-shard price history and flip calculator.
- Consistent dark interface with compact shard cards on narrow screens.

## Project structure
```text
.
├── .github/
│   └── workflows/
│       └── validate.yml       # Pull-request and main-branch validation
├── css/
│   └── styles.css             # Theme, layout, responsive rules, and styles
├── docs/
│   ├── AUDIT.md               # Quality, accessibility, and security audit
│   └── DATA-SOURCES.md        # API sources and data interpretation
├── js/
│   ├── app.js                 # Bazaar fetching, history, rendering, and calculator
│   └── market-data.js         # Reusable order-book and product helpers
├── scripts/
│   └── validate-html.mjs      # Static HTML and local-asset checks
├── tests/
│   └── market-data.test.js    # Market-data regression tests
├── index.html                 # Semantic application shell
├── package.json               # Version and validation scripts
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE
└── README.md
```

## Run locally
Run from a local static server (the app uses browser fetch APIs):

```bash
python -m http.server 8000
```

Then open http://localhost:8000.

Run validation locally with `npm test` and `npm run check` (Node.js 22+). Node.js 22+ is only needed to run the built-in tests and checks.

## Data and privacy
Shard Scout uses public Hypixel Bazaar and item-resource endpoints plus SkyAH Bazaar snapshots and Snipeline hourly history as a fallback. It does not ask for a Minecraft or Hypixel login, connect to a player account, or place orders. The watchlist and cached historical Bazaar observations are stored in this browser's local storage. SkyAH snapshots are retained for three days, while Snipeline history is cached for one hour. Snipeline is credited in the app footer.

See [Data sources and interpretation](docs/DATA-SOURCES.md).

## Disclaimer
Shard Scout is an independent community project and is not affiliated with Hypixel. Market data can be delayed, incomplete, or change before an order fills. Verify prices in-game before making decisions.

**Older-version warning:** Shard Scout v0.7.2 and earlier predate the current Hypixel API policy-alignment updates. Those versions may poll the public Bazaar API more frequently than current caching guidance recommends. Users of older versions should update to v0.8.1 or later. See the [Hypixel API policies](https://developer.hypixel.net/policies/).
