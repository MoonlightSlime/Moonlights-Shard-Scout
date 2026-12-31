# Quality, accessibility, security, and reliability audit

**Audited version:** v0.7.3 plus the proposed SkyAH/Snipeline history integration (unreleased)  
**Audit scope:** every tracked project file on the branch: HTML, CSS, both JavaScript modules, tests, validation script, GitHub Actions workflow, package metadata, README, changelog, data-source documentation, contributing guide, and license.  
**Review method:** source inspection, cross-checking external API documentation, regression-test additions, and static consistency checks. A real browser session and live in-game comparison were not available during this audit.

## Overall assessment

The app's live order-book mapping remains based on Hypixel: `sell_summary` supplies Buy Orders and `buy_summary` supplies Sell Offers. Historical data now uses SkyAH's live Bazaar snapshot file as the primary source and Snipeline's hourly Bazaar endpoint as the fallback/baseline. Both providers' documented field meanings and Snipeline's response schema were checked. Snipeline explicitly permits browser requests from any origin; SkyAH's API documentation does not explicitly describe its CORS policy, so that still requires a real browser test from the GitHub Pages origin. The app remains read-only and does not request player credentials or place orders.

This branch records SkyAH best-order snapshots locally every 15 minutes for three days, retrieves Snipeline's monthly hourly history at no more than one request per second, caches Snipeline results for one hour, and visibly credits Snipeline as required by its API terms. The two sources are normalized to the same Buy Instantly/Sell Instantly sides and merged by timestamp, preferring SkyAH when timestamps coincide. The validation workflow still covers pull requests targeting `main`.

The largest remaining confidence gap is still end-to-end browser verification. Automated tests cover the pure market-data helpers, but not live network requests, browser CORS, the generated DOM, chart rendering, calculator interactions, or the responsive layout.

## Findings addressed

### Medium — Skytrack 404 responses were retried indefinitely

A Skytrack item URL that returned HTTP 404 was treated like a temporary network failure. Each failed item could be retried after one minute, including during later history refreshes.

**Change:** HTTP errors now retain their status code. A 404 marks the item as not tracked by Skytrack for the current page session and removes it from later retry queues. Other request failures retain the one-minute retry backoff. The interface distinguishes an item that Skytrack does not track from an item whose request is temporarily failing.

### Medium — malformed Skytrack tiers could be accepted as empty history

The parser rejected a response without a `bazaar` object, but a response such as `{ "bazaar": {} }` could still be accepted as a successful empty history. That made an unexpected API response indistinguishable from a genuinely empty tracked item.

**Change:** the parser now requires at least one documented history tier, rejects non-array tiers, and rejects non-empty tiers that contain no valid points. Properly shaped empty arrays remain valid. Regression tests cover missing tiers, malformed tiers, invalid points, and valid empty history.

### Medium — API documentation was not checked against the actual current Skytrack contract

The old documentation described the item path and tuple format, but did not capture the current API's history-tier retention and response contract.

**Change:** the data-source guide now records the current `raw`, `hourly`, and `daily` tiers, the documented tuple order, the slug rules, and the 30-day application cutoff. The current Skytrack OpenAPI schema still describes each Bazaar point as `[timestamp_seconds, instabuy_price, instasell_price]`; the existing tuple indexes remain correct. Skytrack's documentation calls the tiers disjoint in time, so duplicate-timestamp merging is retained as defensive handling rather than a requirement of the current format.

### Low — the history summary counted fewer samples than the filters required

The dashboard's “shards with history” count previously included items with two samples per side, while the score and hide-untracked filter require four.

**Change:** the dashboard count now uses the same four-sample minimum on both historical sides.

### Low — the score's empty state could misidentify the missing input

A shard with enough Sell Instantly history but no current Highest Buy Order could be described as having insufficient history.

**Change:** the score status now distinguishes insufficient Sell Instantly history, missing current Highest Buy Order, an in-progress request, a temporary request failure, and an item absent from Skytrack.

### Low — weekly volume added both sides of the same market activity

The old weekly activity helper added `buyMovingWeek` and `sellMovingWeek`. Since those values describe the two sides of Bazaar trades, adding them can count the same traded items twice.

**Change:** the app now uses the higher of the two weekly side totals as its single weekly-volume estimate. The detail panel explains this interpretation.

### Low — background tabs continued polling

The page's timers continued making requests while the page was hidden.

**Change:** Hypixel and Skytrack polling pauses while the document is hidden. When the page becomes visible, the app refreshes if the Hypixel cache interval has elapsed; history refreshes retain a five-minute minimum.

### Low — validation workflow did not target the active pull-request base

The previous workflow's `pull_request.branches` list did not include `main`, so a pull request targeting the default branch was not covered by that trigger.

**Change:** pull requests targeting `main` now run the test and static-check jobs. Push validation also includes the compliance branch.

### Visual consistency — mixed surfaces and duplicate style rules

The previous stylesheet mixed decorative gradients, varied panel treatments, and appended responsive overrides.

**Change:** the stylesheet was replaced with a unified set of surface, border, spacing, typography, and status tokens. The dashboard now uses flatter panels, smaller consistent radii, calmer contrast, simpler controls, and matching mobile cards. Existing semantic sections and in-game labels were retained.

## Core behavior reviewed

- Highest Buy Order is the highest valid positive price in Hypixel `sell_summary`.
- Lowest Sell Offer is the lowest valid positive price in Hypixel `buy_summary`.
- The app uses those best visible order prices, not Hypixel `quick_status` weighted averages.
- Bazaar polling waits at least 60 seconds and honors a longer readable `Cache-Control: max-age` value.
- Browser HTTP caching is not disabled. Each GitHub Pages visitor has a separate browser cache; there is no shared server-side cache.
- SkyAH's `buy` field is the lowest Sell Offer (Buy Instantly); its `sell` field is the highest Buy Order (Sell Instantly).
- Snipeline's `insta_buy` and `insta_sell` fields are hourly averages for those same two sides.
- SkyAH snapshots are stored locally for three days; Snipeline provides the older monthly baseline and is cached locally for one hour.
- Historical data is restricted to the latest 30 days. Sell Instantly history informs the Buy Order-side trend; Buy Instantly history informs the Sell Offer-side trend.
- The opportunity score requires four Sell Instantly samples and a valid current Highest Buy Order. The Sell Offer comparison independently requires four Buy Instantly samples and a valid current Lowest Sell Offer.
- Time-weighted averages use the time until the next observation. Missing time at the beginning of the 30-day window is not filled with fabricated values.
- The calculator subtracts the entered tax from sell proceeds only. The default 1.25% rate is editable for users with Bazaar Flipper reductions.
- The watchlist and cached SkyAH/Snipeline historical observations are stored locally in the visitor's browser. The app does not store player data.

## Security and privacy review

- No Hypixel API key, Minecraft login, player profile, or account credential is requested.
- The app does not place, modify, or cancel orders.
- Requests are limited to public Hypixel resources/Bazaar endpoints, SkyAH's public Bazaar endpoint, and Snipeline's public Bazaar endpoint.
- No private token or secret is embedded in the repository.
- API-provided item names and IDs are escaped before insertion into generated markup. Status messages use `textContent`.
- Watchlist storage is browser-local and is not sent to an application server.
- No dynamic code evaluation or third-party runtime script dependency is used.
- The application has no backend, so it cannot provide a shared cache or enforce one site-wide request schedule across visitors.

## Maintainability and performance review

- HTML remains semantic and keeps styles and behavior in separate files.
- CSS now uses shared tokens and one responsive rule set rather than late appended overrides.
- Market-data parsing and order-book helpers remain separate from DOM rendering.
- SkyAH snapshot requests have a 12-second timeout and are made no more often than every 15 minutes.
- Snipeline product-history requests are spaced two seconds apart per app instance, have a 12-second timeout, and are cached for one hour. The API limit is per IP, so multiple tabs or devices sharing one public IP can add to the combined request rate. Retry-After is honored when supplied; 404s are not retried during the current page session.
- Hidden tabs stop scheduled polling; visibility restoration is throttled by the normal request intervals.
- Hypixel requests have a 12-second timeout and a minimum 60-second interval, extended by a longer readable server cache directive.
- The project remains dependency-free and does not require a build step.
- Browser CORS behavior for SkyAH still needs confirmation; if it is blocked, Snipeline's documented cross-origin support provides the historical fallback.
- The package and interface versions are v0.7.3. Versions v0.7.2 and earlier predate the current Hypixel API policy-alignment updates; users should update to v0.7.3 or later.

## Automated verification

The GitHub Actions workflow runs:

- Node.js market-data unit tests.
- JavaScript syntax checks for `js/app.js` and `js/market-data.js`.
- Static checks for missing local HTML assets and inline scripts/styles.

New regression tests cover SkyAH snapshot parsing, Snipeline hourly-series parsing, and malformed provider payloads. The workflow's pull-request filter targets `main`. The current branch's automated run is still being checked; do not treat earlier v0.7.3 run results as validation of this new provider integration.

## Remaining manual verification

1. Open the deployed site in a real browser and confirm the SkyAH `/v1/bazaar.json` request is readable from the GitHub Pages origin. If it is blocked by CORS, verify that Snipeline still supplies usable history.
2. Inspect at least one Snipeline Bazaar response and compare its hourly `insta_buy`/`insta_sell` values with the app's displayed sample counts and averages.
3. Compare SkyAH best-order snapshot values and Snipeline hourly averages against their documented meanings; do not treat the Snipeline averages as exact historical top-of-book quotes.
4. Compare several current Highest Buy Order and Lowest Sell Offer values with in-game Bazaar order listings.
5. Test the first-load failure, stale-price warning, Snipeline 404, malformed provider payloads, rate-limit Retry-After handling, and temporary network-failure states.
6. Check desktop, tablet, narrow mobile, and very narrow mobile widths.
7. Navigate the market, watchlist, filters, details, and calculator with keyboard only; check the page with a screen reader.
8. Verify the 1.25% default tax against the player's current Bazaar Flipper level and any applicable event effects.
9. Review score ranking against real fill behavior over time. A score is a sorting heuristic, not a profitability or fill-probability model.

## Audit conclusion

No critical security issue or order-book side reversal was identified in this source review. Provider field mappings are covered by regression tests, and Snipeline's request rate is kept below its published per-IP limit. SkyAH's browser CORS behavior remains the primary unresolved integration check; Snipeline is documented to support browser access and is used as the fallback.

The app is not yet fully verified for release because live browser/CORS behavior, in-game price comparison, accessibility, and responsive rendering still require hands-on testing. The branch should remain unmerged until the automated workflow succeeds and the SkyAH/Snipeline browser behavior is checked.
