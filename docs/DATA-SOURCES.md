# Data sources and interpretation

## Live Bazaar data
- Endpoint: `https://api.hypixel.net/v2/skyblock/bazaar`
- Supplies the current top order-book levels and weekly moving-volume fields.
- Hypixel's `buy_summary` contains sell offers (asks); the app selects the **lowest-priced** entry as the Lowest Sell Offer.
- Hypixel's `sell_summary` contains buy orders (bids); the app selects the **highest-priced** entry as the Highest Buy Order.
- Live Bazaar polling is limited to at least 60 seconds between requests. The app also reads the response `Cache-Control: max-age` directive and waits longer when Hypixel specifies a longer cache period.
- Browser HTTP caching is enabled for Hypixel requests instead of forcing `no-store`, allowing the browser to reuse cached responses. Bazaar data refreshes automatically; there is no manual refresh control that could compete with the automatic polling schedule.
- The app uses only public, no-key endpoints and does not request player data. Its static GitHub Pages architecture has no shared server-side cache, so caching is per browser; requests are not sent through an AI assistant, MCP integration, or proxy.
- These are the best currently posted prices: Highest Buy Order for the Buy Order side, Lowest Sell Offer for the Sell Offer side.

## Item names
- Endpoint: `https://api.hypixel.net/v2/resources/skyblock/items`
- Maps product IDs to in-game display names. A readable fallback is used if unavailable.

## Historical prices and prediction baselines
- Endpoint pattern: `https://skytrack.twango.dev/data/items/{slug}.json`
- Reads `bazaar.raw`, `bazaar.hourly`, and `bazaar.daily` observations, then keeps only the most recent 30 days.
- Tuples are interpreted as `[timestamp_seconds, instant_buy_price, instant_sell_price]`.
- Tuple index 1 is Buy Instantly (the lowest sell-offer side); tuple index 2 is Sell Instantly (the highest buy-order side).
- The app maps historical Sell Instantly prices to the Buy Order-side trend and historical Buy Instantly prices to the Sell Offer-side trend.
- Skytrack's historical prices are weighted instant-trade prices, not archived exact top-of-book quotes. They are suitable as recent trend baselines, but should not be described as exact historical highest Buy Orders or lowest Sell Offers.
- Raw, hourly, and daily observations are de-duplicated by timestamp, preferring the first available value in raw → hourly → daily order. The 30-day cutoff is applied after de-duplication.
- Historical averages are time-weighted: each observation contributes according to the time until the next observation. This avoids allowing denser raw samples to dominate hourly or daily periods merely because they contain more rows.

## Signals and limitations
- The opportunity score requires at least four Sell Instantly observations and compares the current Highest Buy Order with Skytrack's last-30-day time-weighted Sell Instantly average, then considers weekly Bazaar volume and the spread to the current Lowest Sell Offer. It does not require Buy Instantly history.
- The Sell Offer signal independently requires at least four Buy Instantly observations and compares the current Lowest Sell Offer with Skytrack's last-30-day time-weighted Buy Instantly average.
- These are trend-based heuristics, not forecasts. Skytrack's weighted instant prices do not reveal the exact best posted order at every historical moment.
- The calculator assumes the entered Buy Order and Sell Offer prices are achieved and applies only the configured Sell Offer tax. It does not model queue position, fill time, market movement, or other costs.
- The app is read-only and never places Bazaar orders.
