# Changelog

## [0.8.3] - 2027-01-01 — Recalibrated scoring

### Changed
- Rename Best score to Buy score.
- Rework Buy score around historical price position, estimated after-tax margin, and weekly liquidity.
- Rework Sell score to compare current InstaSell with each shard's historical price distribution.
- Require four valid historical observations for both scores.

### Fixed
- Align score eligibility checks and regression tests with the four-observation minimum.


## [0.8.2] - 2026-12-31 — Sell timing score and audit fixes

### Added
- Add a Sell score that ranks shards by how far the current InstaSell price is above its 30-day historical average.
- Reduce sorting to Best score, Lowest Buy Order, and Best time to sell.

### Fixed
- Correct dashboard layout, Buy Order sorting/filtering, zero-price handling, Snipeline history merging, history validation, and status messaging.
- Remove unused calculations and redundant rendering, and update data-source and audit documentation.

### Validation
- Market-data tests, JavaScript syntax checks, and local HTML asset validation passed in GitHub Actions.

## [0.8.1] - 2026-12-31 — Simplified market view and scoring

### Changed
- Limit sorting to Best score, Lowest Buy Order, and Best time to sell.
- Add a Sell score from 0–100 based on the current InstaSell premium over its 30-day historical average; 20% above average reaches 100.
- Show progress and queued states while Snipeline history loads.
- Simplify the market table and shard details, use Highest Buy Order wording, and show missing order prices as zero.
- Use the presence of historical Sell Instantly data from SkyAH or Snipeline instead of requiring four observations before showing opportunity scores.
- Correct the opportunity-score gap bonus so a wider positive gap can contribute the final 10 points, allowing the score to reach 100.


## [0.8.0] - 2026-12-31 — SkyAH history with Snipeline fallback

### Changed
- Replace Skytrack historical price requests with combined SkyAH live Bazaar snapshots and Snipeline hourly Bazaar history.
- Sample SkyAH's live best-order prices every 15 minutes and retain three days locally; cache Snipeline's hourly history for one hour.
- Attribute Snipeline in the app footer and throttle its per-product requests to 30 per minute per app instance, below the published 100-per-minute per-IP limit.
- Keep historical Buy Instantly and Sell Instantly sides consistent across both providers.

## [0.7.3] - 2026-12-30 — Hypixel API policy, Skytrack reliability, and interface refresh

### Changed
- Refresh the dashboard with a consistent, flatter dark theme, simpler controls, and cleaner responsive shard cards.
- Pause scheduled Hypixel and Skytrack polling while the page is in a background tab.
- Use the higher of the weekly Buy Order and Sell Offer volume totals instead of adding both sides together.
- Run validation for pull requests targeting main and pushes to the compliance branch.

### Fixed
- Treat Skytrack HTTP 404 responses as untracked items instead of retrying missing history every minute.
- Reject missing or malformed Skytrack history tiers instead of caching invalid responses as empty history.
- Align the dashboard's history count with the four-sample minimum used by its signals.
- Distinguish missing current Buy Order data from insufficient historical samples.
- Clarify the dashboard's lowest current Buy Order summary metric.

- Reduce public Bazaar polling from 30 seconds to at least 60 seconds, matching Hypixel's published caching guidance.
- Respect longer `Cache-Control: max-age` values when exposed by the response and allow browser HTTP caching rather than forcing `no-store`.
- Remove the manual refresh control because automatic polling already uses the same minimum request interval, leaving no useful manual-refresh window.
- Correct Skytrack item URL generation to match its current slug rules: underscores become hyphens and colons become periods.
- Document the app's read-only, no-key use of public endpoints and its per-browser cache limitation as a static GitHub Pages site.


## [Unreleased]\n\n### Changed\n- Rename Best score to Buy score and recalibrate both scores around each shard's historical price distribution, estimated after-tax margin, and weekly liquidity.\n\nAll notable user-facing changes to Shard Scout are documented here.

## [0.7.2] - 2026-12-29

### Compatibility warning
- This version and earlier releases predate the current Hypixel API policy-alignment updates. Their Bazaar polling may be more frequent than current caching guidance recommends. Users should update to v0.7.3 or later. See https://developer.hypixel.net/policies/.

### Fixed
- Correct Skytrack history item paths by converting Bazaar IDs to lowercase provider slugs (underscores to hyphens and colons to periods).
- Merge complementary raw, hourly, and daily history values for matching timestamps instead of discarding valid values from incomplete duplicates.
- Reject malformed Skytrack history responses so failed data retrieval is reported and retried rather than treated as valid empty history.
- Require four Sell Instantly observations for the opportunity score, independently of the four Buy Instantly observations required for the Sell Offer comparison.

### Improved
- Clarify the separate historical-data requirements in the interface.
- Add regression coverage for Skytrack path generation, duplicate-timestamp merging, and invalid response shapes.


## [0.7.1] - 2026-12-16

### Fixed
- Require at least eight recent Buy Instantly observations before showing a Sell Offer comparison (the previous threshold, now reduced to four).
- Show a clear retry-oriented error in the market table when the initial Hypixel Bazaar request fails.

### Improved
- Reformat the application HTML and split compressed JavaScript statements for easier review and maintenance.
- Review repository-wide readability, including stylesheets, tests, scripts, workflows, and documentation; preserve files that were already consistently formatted.


## [0.7.0] - 2026-12-15

### Added
- A 30-day historical market view with time-weighted Skytrack averages for more useful recent
  trend comparisons.
- A visible historical chart summary with observation count, date range, average, and observed price range.
- Labeled shard cards on narrow screens for a more usable mobile layout.

### Changed
- Removed alphabetical A–Z shard sorting; the market retains its existing order unless another available sort is selected.
- Replaced spread-based history/chart extrema calculations with safe loops for large historical series.
- Clarified Buy Order price sort direction and updated Bazaar terminology throughout the interface.
- Kept current Hypixel best-order prices refreshing every 30 seconds, independently of five-minute Skytrack history refreshes.

### Fixed
- Corrected Hypixel order-book sides: the Highest Buy Order is selected from `sell_summary`, and the InstaSell is selected from `buy_summary`.
- Corrected labels, table values, calculator defaults, filters, spread calculations, and recommendations to use the proper order-book sides.
- Limited Skytrack history, averages, ranges, and charts to the latest 30 days. Historical Sell
  Instantly data informs the Buy Order-side trend, while Buy Instantly data informs the Sell Offer-
  side trend.
- Added a visible stale-price warning after failed live refreshes, preserving the last successful update time.
- Clarified that Skytrack historical instant prices are weighted trend data, not exact archived best-order quotes.
- Removed the seven-day browser-local sampling dependency.

## [0.6.1] - 2026-12-15

### Changed
- Replaced technical Bazaar wording in the interface with the in-game terms **Highest Buy Order**, **InstaSell**, **Buy Instantly**, and **Sell Instantly**.
- Unified the interface typography with one font stack, six reusable text sizes, consistent weights, and shared color tokens.
- Matched the price-history chart typography and colors to the rest of the interface.
- Simplified the history and market-signal explanations without changing calculations or data sources.

## [0.6.0] - 2026-12-15

### Added
- A maintainable project layout with separate HTML, CSS, application JavaScript, and market-data helpers.
- Regression tests and GitHub Actions validation for market-data behavior, JavaScript syntax, and local HTML assets.
- Documentation for data sources, project contribution, and the quality/accessibility/security audit.

### Changed
- Refined the dark sapphire dashboard, responsive layout, keyboard navigation, and screen-reader announcements.
- De-duplicated overlapping Skytrack raw, hourly, and daily history samples while preferring the most granular observation.
- Hardened browser-local watchlist storage against malformed or unavailable data.

### Fixed
- Corrected Bazaar order-book interpretation: the best Buy Order is read from `sell_summary`, and the lowest Sell Offer is read from `buy_summary`.

### Notes
- Shard Scout remains read-only and does not place Bazaar orders or connect to a player account.
- Historical values are observed snapshots, not completed trade prices or guaranteed future fills.
- Browser-based Skytrack availability and live-price comparisons should still be verified in a real browser and in-game.
