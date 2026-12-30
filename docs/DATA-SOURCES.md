# Data sources and interpretation

## Live Bazaar data

- Endpoint: `https://api.hypixel.net/v2/skyblock/bazaar`
- Supplies current order-book summaries and weekly moving-volume fields for Bazaar products.
- Hypixel's `buy_summary` contains sell offers (asks); the app selects the **lowest-priced** valid entry as the Lowest Sell Offer.
- Hypixel's `sell_summary` contains buy orders (bids); the app selects the **highest-priced** valid entry as the Highest Buy Order.
- The app uses these best visible order prices, not `quick_status.sellPrice` or `quick_status.buyPrice`, which are weighted averages of the top 2% of orders.
- Bazaar polling is limited to at least 60 seconds between requests. The app also reads `Cache-Control: max-age` when exposed by the response and waits longer when Hypixel specifies a longer cache period.
- Browser HTTP caching is enabled. The app refreshes automatically; there is no manual refresh control.
- The static GitHub Pages site has no shared server-side cache. Each visitor's browser caches its own responses; requests are not routed through an AI assistant, MCP integration, or proxy.
- Only public, no-key endpoints are used. The app does not request player data, account credentials, or an API key.

## Item names

- Endpoint: `https://api.hypixel.net/v2/resources/skyblock/items`
- Maps Bazaar product IDs to in-game display names. A readable ID-based fallback is used if the resource request fails.

## Historical prices

- Skytrack API documentation: `https://skytrack.twango.dev/docs`
- Item endpoint pattern: `https://skytrack.twango.dev/data/items/{slug}.json`
- Slugs are generated from the Hypixel product ID by lowercasing it, converting underscores to hyphens, and converting colons to periods. Examples: `SHARD_HAGGARD` → `shard-haggard`; `SHARD:INVISIBUG` → `shard.invisibug`.
- The current Skytrack OpenAPI schema describes `bazaar.raw`, `bazaar.hourly`, and `bazaar.daily` as arrays of tuples: `[timestamp_seconds, instabuy_price, instasell_price]`. The API documentation describes the tiers as disjoint in time: raw observations are sampled every 15 minutes for roughly 35 days, hourly observations are thinned to 4-hour points for up to two years, and daily observations are retained indefinitely.
- The app concatenates the three tiers, merges complementary values if timestamps overlap, sorts by timestamp, and keeps only observations in the latest 30 days.
- Tuple index 1 is Buy Instantly (the lowest Sell Offer side); tuple index 2 is Sell Instantly (the Highest Buy Order side).
- Historical Sell Instantly samples inform the Buy Order-side trend. Historical Buy Instantly samples inform the Sell Offer-side trend.
- Skytrack's historical instant prices are weighted trade prices, not exact archived best-order quotes. They are trend baselines, not guaranteed order prices or completed-trade records.
- A Skytrack HTTP 404 means the item is not present in Skytrack's history catalog. The app marks that item as unavailable for the current page session rather than retrying the same missing URL every minute. Other request or parsing failures are retried after a one-minute backoff.
- Malformed history payloads (missing tiers, invalid tier types, or tiers containing no valid points) are treated as failures rather than valid empty history. Properly shaped but empty tiers are accepted as an item with no observations.

## Signals and limitations

- The opportunity score requires at least four Sell Instantly observations and a valid current Highest Buy Order. It compares that current price with Skytrack's last-30-day time-weighted Sell Instantly average, then considers weekly Bazaar volume and the current gap to the Lowest Sell Offer.
- The Sell Offer comparison independently requires at least four Buy Instantly observations and a valid current Lowest Sell Offer.
- Weekly volume uses the higher of Hypixel's Buy Order and Sell Offer moving-week totals rather than adding both sides and potentially counting the same traded items twice.
- Time-weighted averages weight each observation by the duration until the next observation. If there is no observation near the beginning of the 30-day window, the average covers only the observed portion; missing prices are not fabricated.
- The score and Sell Offer labels are heuristics, not forecasts. They do not model queue position, fill time, future supply, price movement, or guaranteed profit.
- The calculator assumes the entered Buy Order and Sell Offer prices are achieved. It subtracts the entered Bazaar sale tax from sell proceeds; the default is 1.25%, but the user can change it to reflect Bazaar Flipper or other applicable tax adjustments.
- The app is read-only and never places Bazaar orders.
