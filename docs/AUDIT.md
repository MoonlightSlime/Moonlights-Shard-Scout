# Quality, accessibility, and security audit

**Audited version:** v0.7.2 + Hypixel API policy follow-up  
**Audit scope:** all tracked application source, tests, validation scripts, GitHub Actions workflow, and project documentation on the follow-up branch.

## Overall assessment

The core Bazaar-side mapping and 30-day history behavior are implemented consistently with the project's documented interpretation. The application remains read-only and does not request player credentials or place orders.

The main remaining confidence gap is browser-level verification: the automated suite tests reusable market-data helpers and static assets, but does not exercise the live DOM, chart, API failure states, calculator, keyboard behavior, or responsive layout in a real browser.

## Findings addressed in this audit follow-up

### Medium — Sell Offer comparison could appear with too little history
The opportunity score incorrectly required eight observations from both historical sides even though its calculation only uses the Sell Instantly history. Separately, failed Skytrack requests were marked as loaded before success, preventing normal refreshes from retrying them.

**Change:** the opportunity score now requires only four recent Sell Instantly observations, while the Sell Offer comparison independently requires four Buy Instantly observations. Skytrack fetch failures remain retryable, use a one-minute backoff, and display a distinct failure state. Successful empty responses are cached as completed so genuinely unavailable history is not fetched every refresh. Regression tests cover the score threshold.

### Low — initial Bazaar failures left a permanent loading message
If the first Hypixel Bazaar request failed, the status line showed an error but the market table remained on “Loading shard market…”. The existing empty-state helper was not called.

**Change:** initial load failures now replace the loading message with a retry-oriented error state. When previously loaded products exist, the existing stale-price warning behavior remains in use.

### Low — historical audit notes contradicted the current implementation
Earlier audit sections still described the chart as lacking a text summary and the mobile table as requiring horizontal scrolling, even though v0.7.0 addressed both. The document also contained obsolete wording that implied no merge or release had occurred.

**Change:** this file now describes the audited v0.7.0 state and keeps the remaining manual verification items in one place.

## Core behavior reviewed

- Highest Buy Order is selected as the highest valid positive price in Hypixel `sell_summary`.
- Lowest Sell Offer is selected as the lowest valid positive price in Hypixel `buy_summary`.
- Current best-order values refresh no more often than once every 60 seconds and respect a longer Hypixel `Cache-Control: max-age` value when readable.
- Skytrack raw/hourly/daily observations are de-duplicated by timestamp and restricted to the latest 30 days.
- Skytrack tuple index 2 (Sell Instantly) is used for the Buy Order-side historical trend; tuple index 1 (Buy Instantly) is used for the Sell Offer-side trend.
- Historical Skytrack values are weighted instant-trade prices, not archived exact top-of-book quotes.
- Time-weighted averages weight each in-window observation by the duration until the next observation. If a shard has no observation near the start of the 30-day window, the average covers only the observed portion of the window; the app does not fabricate missing prices.
- The opportunity score requires four Sell Instantly observations because that is the historical series used in its price comparison; it does not require Buy Instantly observations. The Sell Offer comparison separately requires four Buy Instantly observations. The score remains a heuristic and does not model order queue position, fill time, future supply, updates, or guaranteed profit.
- The calculator assumes both target prices are achieved and applies the entered Bazaar tax; it does not model queue position, waiting time, market movement, or other costs.

## Security and privacy review

- The app is read-only and does not request a Hypixel API key, Minecraft login, player profile, or account credentials.
- It does not place or manage Bazaar orders.
- Requests are made to public Hypixel and Skytrack endpoints. No private tokens or secrets are embedded in the repository.
- API-provided names and IDs are escaped before insertion into generated markup; status messages use `textContent`.
- Browser storage contains only the local watchlist and is not sent to an application server.
- No dynamic code evaluation or third-party runtime script dependency is used.

## Performance and maintainability

- Bazaar requests have a 12-second timeout and refresh no more often than every 60 seconds; the browser HTTP cache is enabled and longer server cache directives are respected.
- Skytrack lookups use at most six concurrent requests, refresh every five minutes, and retry failed item requests after a one-minute backoff. Successful empty responses are retained as completed lookups until the next forced refresh.
- No third-party runtime library or build step is required.
- The market table is rendered from the filtered products, with a detail/chart panel for the selected shard.
- The application HTML was expanded into consistently indented markup. Compressed JavaScript statements were separated onto individual lines where safe; complex generated markup remains a template literal.
- The stylesheet, market-data helpers, tests, validation script, package metadata, and documentation were also reviewed. They already use readable line-based formatting; only minor whitespace cleanup was needed, so they were not needlessly rewritten.

## Automated verification

The workflow runs:
- Node.js market-data unit tests.
- JavaScript syntax checks.
- Static checks for missing local HTML assets and inline scripts/styles.

These checks do not provide end-to-end browser coverage.

## Remaining manual verification

1. Confirm Skytrack requests succeed from the GitHub Pages origin and verify CORS behavior in the target browser.
2. Compare current Highest Buy Order and Lowest Sell Offer values with in-game order listings for several shards.
3. Check desktop, tablet, and narrow mobile layouts in a browser.
4. Navigate the full page with keyboard only and test announcements with a screen reader.
5. Simulate Hypixel and Skytrack outages to confirm stale-price and history-unavailable states are understandable.
6. Verify the default 1.25% calculator tax assumption against current in-game Bazaar fees; the calculator allows the user to edit the rate.

## Audit conclusion

No critical security issue or new order-book mapping regression was identified in this source review. The follow-up fixes address the inconsistent historical signal threshold and the initial-load error state, and improve source readability across the HTML and JavaScript files. Browser/API/in-game checks remain outside the current automated test coverage.
