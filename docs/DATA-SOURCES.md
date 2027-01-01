# Data sources and interpretation

## Live Bazaar data

- Endpoint: `https://api.hypixel.net/v2/skyblock/bazaar`
- Supplies current order-book summaries and weekly moving-volume fields for Bazaar products.
- Hypixel's `buy_summary` contains sell offers (asks); the app selects the **lowest-priced** valid entry as the InstaSell.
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

### SkyAH snapshots

- API documentation: `https://skyah.net/api`
- Live Bazaar endpoint: `https://api.skyah.net/v1/bazaar.json`
- The file contains every Bazaar product's current `buy` (cheapest Sell Offer / Buy Instantly) and `sell` (highest Buy Order / Sell Instantly) prices, plus 24-hour medians and weekly volumes.
- SkyAH documents this live file as updating every 20 seconds. Shard Scout requests it no more often than every 15 minutes and records local snapshots for the latest three days.
- SkyAH's separate beta daily archive contains one-minute observations and five levels of each order-book side, but it is a compressed 15–18 MB daily file. Shard Scout does not download those large archives into visitors' browsers.
- The live snapshot endpoint is attempted directly from the browser. If it fails (including a browser CORS failure), the app continues using Snipeline's history.

### Snipeline hourly history

- Developer documentation: `https://snipeline.net/developers`
- Bazaar endpoint pattern: `https://snipeline.net/api/v1/bazaar/{product}?range=month`
- Returns hourly averages for Buy Instantly (`insta_buy`) and Sell Instantly (`insta_sell`), oldest first, over the requested range.
- The API permits browser requests from any origin, is free without a key, and has a limit of 100 requests per minute per IP. Shard Scout spaces requests at approximately one every two seconds (30 per minute per app instance) and refreshes cached history at most hourly.
- Snipeline requires a visible link to `https://snipeline.net` wherever its data is displayed. The app provides this attribution in its footer.
- Snipeline hourly averages are not exact historical best-order quotes. They complement the shorter local SkyAH snapshot history by supplying hourly observations between snapshots and a longer baseline.

### Combining the sources

- SkyAH's `buy` field is the cheapest Sell Offer (Buy Instantly); its `sell` field is the highest Buy Order (Sell Instantly).
- Snipeline's `insta_buy` is the Buy Instantly side; `insta_sell` is the Sell Instantly side.
- Both sources are normalized to the same internal sides: Sell Instantly samples inform the Buy Order-side trend, and Buy Instantly samples inform the Sell Offer-side trend.
- SkyAH snapshots are stored locally in the visitor's browser for three days. Snipeline history is cached locally for one hour before being refreshed. The static GitHub Pages site does not share local history between visitors.
- The app merges the sources by timestamp, preferring SkyAH values when both providers have a sample at the same time, and keeps the latest 30 days.
- A failed or unavailable provider does not erase the other provider's cached history. Snipeline HTTP 404 is treated as unavailable for that item; other failures are retried after a backoff.

## Signals and limitations

- The Buy score requires at least four valid historical Sell Instantly observations from SkyAH or Snipeline, plus a valid current Highest Buy Order. Current Hypixel order-book prices are never counted as historical observations. It ranks the current Highest Buy Order within that shard's historical Sell Instantly price distribution, then adds estimated after-tax margin to the current InstaSell and a logarithmically scaled weekly-volume component.
- The Sell score independently requires at least four valid historical Buy Instantly observations from either provider and a valid current InstaSell.
- The Buy score combines up to 50 points for a low historical price percentile (full points at or below the 10th percentile), 30 for estimated after-tax margin (full points at 20% or more), and 20 for weekly volume (log-scaled). The Sell score maps the 50th historical percentile to 0 and the 95th percentile or higher to 100. Both use each shard's own price distribution rather than a universal coin or percentage threshold.
- Weekly volume uses the higher of Hypixel's Buy Order and Sell Offer moving-week totals rather than adding both sides and potentially counting the same traded items twice.
- Time-weighted averages weight each observation by the duration until the next observation. If there is no observation near the beginning of the 30-day window, the average covers only the observed portion; missing prices are not fabricated.
- The score and Sell Offer labels are heuristics, not forecasts. They do not model queue position, fill time, future supply, price movement, or guaranteed profit.
- The calculator assumes the entered Buy Order and Sell Offer prices are achieved. It subtracts the entered Bazaar sale tax from sell proceeds; the default is 1.25%, but the user can change it to reflect Bazaar Flipper or other applicable tax adjustments.
- The app is read-only and never places Bazaar orders.
