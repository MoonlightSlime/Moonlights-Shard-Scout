# Shard Scout

A read-only Hypixel SkyBlock Bazaar research tool for comparing shard prices, reviewing recent market history, and estimating patient buy-order flips.

**Live site:** https://moonlightslime.github.io/Moonlights-Shard-Scout/

## Features
- Live Hypixel Bazaar prices for eligible shard products.
- Seven-day historical bid and sell-offer context from Skytrack, with browser-local sampling as a fallback.
- Buy-opportunity and sell-order signals to help sort the market.
- Search, sorting, activity and price filters, and a persistent browser-local watchlist.
- Per-shard market details, price history chart, and flip calculator.
- Responsive dark sapphire interface.

## Project structure
```text
.
├── index.html          # App shell and semantic page structure
├── css/
│   └── styles.css      # Theme, layout, responsive rules, and component styles
├── js/
│   └── app.js          # Bazaar fetching, history, scoring, rendering, and calculator
├── docs/
│   ├── DATA-SOURCES.md # API sources and interpretation
│   └── AUDIT.md        # Quality, accessibility, and security findings
├── README.md
└── LICENSE
```

## Run locally
Run from a local static server (the app uses browser fetch APIs):
```bash
python -m http.server 8000
```
Then open http://localhost:8000.\n\nRun validation locally with `npm test` and `npm run check` (Node.js 22+). Node.js 22+ is only needed to run the built-in tests and checks.

## Data and privacy
Shard Scout uses public Hypixel Bazaar and item-resource endpoints plus Skytrack historical data. It does not ask for a Minecraft or Hypixel login, connect to a player account, or place orders. Watchlist and fallback history are stored in this browser's local storage.

See [Data sources and interpretation](docs/DATA-SOURCES.md).

## Disclaimer
Shard Scout is an independent community project and is not affiliated with Hypixel. Market data can be delayed, incomplete, or change before an order fills. Verify prices in-game before making decisions.
