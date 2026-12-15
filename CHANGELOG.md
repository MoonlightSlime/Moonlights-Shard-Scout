# Changelog

All notable user-facing changes to Shard Scout are documented here.

## Unreleased

### Changed
- Removed alphabetical A–Z shard sorting; the market now retains its existing order unless another available sort is selected.
- Replaced spread-based history/chart extrema calculations with loops to support larger historical series safely.
- Limited Skytrack history, averages, ranges, and charts to the latest 30 days, using time-weighted averages.
- Replaced the narrow-screen horizontally scrolling market table with labeled shard cards.
- Added a visible stale-price warning after failed live refreshes and an accessible text summary for the history chart.
- Clarified the Buy Order price sort direction.

### Fixed
- Corrected Hypixel order-book sides: the Highest Buy Order is selected from `sell_summary`, and the Lowest Sell Offer is selected from `buy_summary`.
- Corrected every label, table value, calculator default, filter, spread, and recommendation to use Highest Buy Order and Lowest Sell Offer.
- Use the last 30 days of Skytrack history as prediction baselines: Sell Instantly history for the Buy Order side and Buy Instantly history for the Sell Offer side.
- Removed the seven-day browser-local sampling dependency; current prices still refresh from Hypixel every 30 seconds.
- Clarified that Skytrack's historical instant prices are weighted trend data, not exact archived best-order quotes.

## [0.6.1] - 2026-12-15

### Changed
- Replaced technical Bazaar wording in the interface with the in-game terms **Highest Buy Order**, **Lowest Sell Offer**, **Buy Instantly**, and **Sell Instantly**.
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
- Hardened browser-local watchlist and fallback-history storage against malformed or unavailable data.

### Fixed
- Corrected Bazaar order-book interpretation: the best buy-order bid is read from `buy_summary`, and the lowest sell offer is read from `sell_summary`. This corrects the displayed prices, spread calculations, and related market signals.

### Notes
- Shard Scout remains read-only and does not place Bazaar orders or connect to a player account.
- Historical values are observed snapshots, not completed trade prices or guaranteed future fills.
- Browser-based Skytrack availability and live-price comparisons should still be verified in a real browser and in-game.

