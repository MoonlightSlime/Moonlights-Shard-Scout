# Quality, accessibility, security, and reliability audit

**Audited version:** v0.7.3 with the Hypixel policy, Skytrack, and interface updates  
**Audit scope:** every tracked project file on the branch: HTML, CSS, both JavaScript modules, tests, validation script, GitHub Actions workflow, package metadata, README, changelog, data-source documentation, contributing guide, and license.  
**Review method:** source inspection, cross-checking external API documentation, regression-test additions, and static consistency checks. A real browser session and live in-game comparison were not available during this audit.

## Overall assessment

The app's core order-book mapping is consistent with Hypixel's documented Bazaar response: `sell_summary` supplies Buy Orders and `buy_summary` supplies Sell Offers. The Skytrack URL convention and tuple schema were checked against Skytrack's current API documentation and OpenAPI schema. The app remains read-only and does not request player credentials or place orders.

Several reliability and clarity issues were corrected in this follow-up: missing Skytrack items no longer trigger repeated retries, malformed history payloads cannot silently become valid empty histories, weekly volume no longer adds both sides of the same traded volume, and background tabs stop polling. The validation workflow was also corrected so pull requests targeting `main` actually trigger it.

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
- Skytrack item IDs are lowercased, underscores become hyphens, and colons become periods.
- Skytrack tuple index 1 is Buy Instantly and tuple index 2 is Sell Instantly.
- Historical data is restricted to the latest 30 days even though Skytrack retains older hourly and daily tiers.
- Sell Instantly history informs the Buy Order-side trend; Buy Instantly history informs the Sell Offer-side trend.
- The opportunity score requires four Sell Instantly samples and a valid current Highest Buy Order. The Sell Offer comparison independently requires four Buy Instantly samples and a valid current Lowest Sell Offer.
- Time-weighted averages use the time until the next observation. Missing time at the beginning of the 30-day window is not filled with fabricated values.
- The calculator subtracts the entered tax from sell proceeds only. The default 1.25% rate is editable for users with Bazaar Flipper reductions.
- The watchlist is stored locally in the visitor's browser. The app does not store player data.

## Security and privacy review

- No Hypixel API key, Minecraft login, player profile, or account credential is requested.
- The app does not place, modify, or cancel orders.
- Requests are limited to public Hypixel resources/Bazaar endpoints and public Skytrack history endpoints.
- No private token or secret is embedded in the repository.
- API-provided item names and IDs are escaped before insertion into generated markup. Status messages use `textContent`.
- Watchlist storage is browser-local and is not sent to an application server.
- No dynamic code evaluation or third-party runtime script dependency is used.
- The application has no backend, so it cannot provide a shared cache or enforce one site-wide request schedule across visitors.

## Maintainability and performance review

- HTML remains semantic and keeps styles and behavior in separate files.
- CSS now uses shared tokens and one responsive rule set rather than late appended overrides.
- Market-data parsing and order-book helpers remain separate from DOM rendering.
- Skytrack requests are limited to six concurrent lookups and have a 12-second timeout.
- Temporary Skytrack failures use a one-minute backoff; 404s are not retried during the current page session.
- Successful empty Skytrack histories remain cached until the next five-minute refresh.
- Hidden tabs stop scheduled polling; visibility restoration is throttled by the normal request intervals.
- Hypixel requests have a 12-second timeout and a minimum 60-second interval, extended by a longer readable server cache directive.
- The project remains dependency-free and does not require a build step.
- The package and interface versions are v0.7.3. Versions v0.7.2 and earlier predate the current Hypixel API policy-alignment updates; users should update to v0.7.3 or later.

## Automated verification

The GitHub Actions workflow runs:

- Node.js market-data unit tests.
- JavaScript syntax checks for `js/app.js` and `js/market-data.js`.
- Static checks for missing local HTML assets and inline scripts/styles.

New regression tests cover Skytrack tier validation and valid empty tiers. The workflow's pull-request filter now targets `main`.

**Status:** GitHub Actions runs #117 (push) and #118 (pull request) both completed successfully on code commit `7ccfac2`. The market-data tests and JavaScript/static-asset checks passed in both runs. This audit-document update does not change application code.

## Remaining manual verification

1. Open the deployed site in a real browser and confirm the Skytrack JSON requests succeed from the GitHub Pages origin, including CORS behavior.
2. Inspect at least one shard URL directly and compare its returned history with the app's displayed sample counts and averages.
3. Compare several Highest Buy Order and Lowest Sell Offer values with in-game Bazaar order listings.
4. Test the first-load failure, stale-price warning, Skytrack 404, malformed history, and temporary network-failure states.
5. Check desktop, tablet, narrow mobile, and very narrow mobile widths.
6. Navigate the market, watchlist, filters, details, and calculator with keyboard only; check the page with a screen reader.
7. Verify the 1.25% default tax against the player's current Bazaar Flipper level and any applicable event effects.
8. Review score ranking against real fill behavior over time. A score is a sorting heuristic, not a profitability or fill-probability model.

## Audit conclusion

No critical security issue or order-book side reversal was identified in this source review. The current Skytrack documentation confirms the slug convention and tuple schema used by the app; the parser and retry behavior have been hardened for missing or malformed data. The dashboard styling and labels are more consistent, and the CI trigger now covers pull requests to `main`.

The app is not yet fully verified for release because live browser/CORS behavior, in-game price comparison, accessibility, and responsive rendering still require hands-on testing. The branch should remain unmerged until the automated workflow result and these manual checks are reviewed.
