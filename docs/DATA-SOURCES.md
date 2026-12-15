# Data sources and interpretation

## Live Bazaar data
- Endpoint: `https://api.hypixel.net/v2/skyblock/bazaar`
- Supplies current order-book summaries and weekly moving-volume fields.
- The highest-priced entry in `buy_summary` is the best bid (highest buy order); the lowest-priced entry in `sell_summary` is the best ask (lowest sell offer). The app uses these order-book entries rather than the weighted `quick_status` averages for displayed top-of-book prices.

## Item names
- Endpoint: `https://api.hypixel.net/v2/resources/skyblock/items`
- Maps product IDs to in-game display names. A readable fallback is used if unavailable.

## Historical prices
- Endpoint pattern: `https://skytrack.twango.dev/data/items/{slug}.json`
- Reads recent `bazaar.raw`, `bazaar.hourly`, and `bazaar.daily` arrays.
- Tuples are interpreted as `[timestamp_seconds, instant_buy_price, instant_sell_price]`.
- The historical bid-side series uses tuple index 2; the ask-side series uses tuple index 1.
- Samples are filtered to seven days. They are observations, not completed player trades.

## Local fallback
When external history is missing, the app records a bid-side sample about every 15 minutes while the page is open. Samples are retained for up to seven days, capped per product, and stored in browser local storage. This history is browser-specific and may be cleared with site data.

## Signals and limitations
- The opportunity score is a sorting heuristic, not a forecast. It combines discount to the observed bid average, weekly activity, and order-book gap quality.
- The sell-order signal compares the current lowest sell offer with the historical average ask-side price.
- A high sell premium does not prove buyers will pay that price or that an order will fill.
- The calculator assumes the entered buy and sell prices are achieved and applies only the configured sell tax. It does not model queue position, fill time, market movement, or other costs.
- The app is read-only and never places Bazaar orders.
