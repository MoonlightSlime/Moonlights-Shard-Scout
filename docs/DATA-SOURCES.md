# Data sources and interpretation

## Live Bazaar data
- Endpoint: `https://api.hypixel.net/v2/skyblock/bazaar`
- Supplies current order-book summaries and weekly moving-volume fields.
- The app selects the **lowest-priced** entry in `buy_summary` as the Lowest Buy Order target.
- The app selects the **highest-priced** entry in `sell_summary` as the Highest Sell Offer target.
- These are the outer posted prices for patient limit orders. They are not the prices used by Buy Instantly or Sell Instantly.

## Item names
- Endpoint: `https://api.hypixel.net/v2/resources/skyblock/items`
- Maps product IDs to in-game display names. A readable fallback is used if unavailable.

## Historical prices
- Endpoint pattern: `https://skytrack.twango.dev/data/items/{slug}.json`
- Reads recent `bazaar.raw`, `bazaar.hourly`, and `bazaar.daily` arrays.
- Tuples are interpreted as `[timestamp_seconds, instant_buy_price, instant_sell_price]`.
- Tuple index 1 is the Buy Instantly price; tuple index 2 is the Sell Instantly price.
- These Skytrack values are displayed separately as instant-trade context. They are not used as historical Lowest Buy Order or Highest Sell Offer values.

## Browser-local order-price history
- While the page is open, the app records the current Lowest Buy Order and Highest Sell Offer about every 15 minutes.
- Each price series is retained for up to seven days and capped at 350 samples per shard.
- The data is stored in browser local storage and is specific to this browser. It may be lost if site data is cleared.
- The seven-day averages, ranges, opportunity score, and Sell Offer comparison use these local order-price samples. They begin collecting after the update is deployed and the page remains open; Skytrack history is not substituted for missing order-price history.

## Signals and limitations
- The opportunity score is a sorting heuristic, not a forecast. It combines how far the Lowest Buy Order is below its observed local average, weekly activity, and the gap between the Lowest Buy Order and Highest Sell Offer.
- The Sell Offer signal compares the current Highest Sell Offer with its local seven-day average.
- A high Sell Offer does not prove buyers will pay that price or that an order will fill. A low Buy Order may also take longer to fill than a more competitive price.
- The calculator assumes the entered Buy Order and Sell Offer prices are achieved and applies only the configured Sell Offer tax. It does not model queue position, fill time, market movement, or other costs.
- The app is read-only and never places Bazaar orders.
