# Quality, accessibility, and security audit

This audit describes the current development branch. It is not a claim that the live GitHub Pages deployment has changed.

## Findings addressed in this branch

### Critical — Bazaar summary sides were interpreted backwards
Hypixel's `buy_summary` represents sell offers (asks), while `sell_summary` represents buy orders (bids). The implementation now:
- Selects the **highest** valid price in `sell_summary` as the Highest Buy Order.
- Selects the **lowest** valid price in `buy_summary` as the Lowest Sell Offer.
- Uses these correct best-order prices consistently in the table, filters, calculator defaults, spread, and current market recommendations.
- Keeps the terms Buy Instantly and Sell Instantly distinct from the posted order-book target labels.

### High — historical price sources needed consistent interpretation
- Skytrack tuple index 1 is Buy Instantly history and index 2 is Sell Instantly history.
- Historical Sell Instantly data is used as the Buy Order-side trend baseline; historical Buy Instantly data is used as the Sell Offer-side trend baseline.
- The full available raw, hourly, and daily Skytrack series is loaded, de-duplicated by timestamp, and preferred at the most granular available resolution.
- Skytrack historical prices are weighted instant-trade prices, not exact historical top-of-book quotes. The interface and predictions must preserve that distinction.

### Medium — browser storage was trusted too broadly
Saved watchlists are normalized to the expected array shape. Invalid product records are skipped rather than interrupting the market refresh.

## Accessibility improvements
- Market rows can be selected using Enter or Space as well as a pointer.
- Watchlist controls have item-specific accessible labels.
- The live connection status is announced as a status region.
- The market table has a screen-reader-only caption.
- Visible keyboard focus and reduced-motion support are included in the stylesheet.

## Data interpretation
- Hypixel live order-book targets refresh every 30 seconds.
- Skytrack history is restricted to the most recent 30 days and provides recent trend context; they do not reconstruct exact historical top-of-book quotes.
- The opportunity score is a heuristic. It is not a forecast, and it does not account for order queue position, future supply, event changes, or the time required for an order to fill.
- A low Sell Offer is a competitive listing target; a high Buy Order is the best current price a buyer is offering. Neither guarantees a fill.

## Performance review
- Bazaar data refreshes every 30 seconds, with a 12-second request timeout.
- Skytrack history lookups use a maximum of six concurrent requests and are refreshed on a five-minute cycle.
- No third-party runtime libraries or build step are required.
- The page renders only the filtered market rows and the selected product's detail/chart panel.

## Security and privacy review
- The app is read-only and does not request a Hypixel API key, Minecraft login, player profile, or other account credentials.
- It does not place or manage Bazaar orders.
- Requests go to public Hypixel and Skytrack endpoints. No private tokens or secrets are embedded in the repository.
- API-provided names and IDs are HTML-escaped before insertion into generated markup; status messages use textContent.
- Browser storage contains only the local watchlist. It is not sent to a server by this application.
- No dynamic code evaluation or third-party script dependency is used.

## Automated checks
The repository includes dependency-free Node.js tests for order-book interpretation and product filtering, plus checks for JavaScript syntax and local HTML asset references. GitHub Actions runs these checks on pull requests and pushes to main.

## Remaining manual verification
1. Confirm the Skytrack endpoint allows browser requests from the GitHub Pages origin (CORS behavior can differ by environment).
2. Compare the Highest Buy Order and Lowest Sell Offer values with the in-game order listings for several shards.
3. Check the layout at desktop, tablet, and narrow mobile widths.
4. Navigate the full page using only a keyboard and verify announcements with a screen reader.
5. Observe refresh behavior during a Hypixel or Skytrack outage and confirm stale data is clearly understood.

No merge, version change, or deployment is part of this audit.


## Follow-up audit — December 2026

### Changes made in this follow-up
- Removed the Name (A–Z) sort choice and removed the alphabetical fallback comparator. The remaining sort modes are opportunity score, Highest Buy Order price, historical discount, Sell Offer comparison, historical low, weekly volume, and spread.
- Replaced spread-argument extrema calculations for Skytrack history ranges and chart ranges with iterative loops. This avoids argument-count/stack failures if a history series becomes very large.

### Findings and limitations

#### Medium — historical averages are sample-weighted, not time-weighted
Skytrack raw, hourly, and daily series are merged by timestamp, preferring raw observations when timestamps overlap. The current average then gives every retained observation equal weight. Since the source tiers have different sampling intervals, periods represented by denser raw observations can influence the full-history average more heavily than periods represented by hourly or daily observations. The displayed average is therefore a sample average, not a time-weighted market average. Treat the signal as a broad historical reference, not a statistically uniform long-term baseline.

#### Medium — automated tests do not exercise the full browser application
The current Node tests cover the reusable order-book helpers and shard filtering. The static checks cover JavaScript syntax and local asset references, but they do not run the DOM UI, simulate API failures, verify chart rendering, or test calculator interactions. Browser-level tests would improve confidence in refresh, history loading, filters, watchlist behavior, keyboard interaction, and responsive rendering.

#### Medium — live data can remain visible after a refresh failure
When a later Hypixel request fails, the previous product data remains rendered while the status line reports the refresh error. This preserves useful last-known data, but the table itself does not carry a timestamp/stale indicator. Users should interpret the displayed values as the last successful snapshot when the status reports an error.

#### Low — sort labels should make direction explicit
The Highest Buy Order price sort currently orders from lower to higher prices, despite the label not stating the direction. This is not changed as part of the requested removal of alphabetical sorting; consider labels such as “Lowest to highest Buy Order” or “Highest to lowest Buy Order” if this becomes confusing.

#### Low — accessibility and responsive behavior still need browser verification
The project has keyboard row selection and accessible watchlist labels, but the custom canvas chart has no equivalent text summary for screen-reader users. The table also requires horizontal scrolling at narrow widths. Verify the full experience in a browser with keyboard-only navigation, a screen reader, and mobile viewport sizes.

### Verification scope
The repository's automated workflow currently runs dependency-free unit tests, JavaScript syntax checks, and local HTML asset checks. It is not an end-to-end browser test suite. API availability, CORS behavior, actual in-game price matching, and real-device layout remain manual checks.


## Follow-up — 30-day history and remaining audit fixes

### Historical window and averaging
- Skytrack observations are restricted to the most recent 30 days. Older raw, hourly, and daily records are discarded after de-duplication and are not used by charts, averages, ranges, filters, or scoring.
- Historical baselines use a time-weighted average: each observed price is weighted by the time until the next observation, rather than giving every sample equal influence. This reduces bias from uneven sampling density.
- The 30-day window reflects the preference that recent market conditions are more useful because game updates and balance changes can make older prices misleading.
- Current Hypixel best-order prices continue refreshing every 30 seconds; Skytrack history continues refreshing every five minutes.

### Other findings addressed
- **Stale live data:** a failed Hypixel refresh now labels displayed values as stale and shows the time of the last successful refresh. A successful refresh clears the warning.
- **Sort direction:** the Buy Order price sort now explicitly states that it sorts from lowest to highest.
- **Chart accessibility:** the canvas has an accessible label and a visible text summary containing its observation count, date range, time-weighted average, and observed price range.
- **Narrow screens:** at mobile widths, the market table becomes a labeled card layout instead of requiring horizontal scrolling. The desktop/tablet table remains tabular.
- **Automated regression coverage:** added tests for the 30-day cutoff and time-weighted averaging, including empty and single-observation histories.

### Remaining verification
- End-to-end browser testing is still not automated. The repository does not currently include a browser automation framework, so actual pointer, keyboard, screen-reader, and viewport behavior should still be checked in a browser.
- Skytrack CORS availability and agreement between Hypixel live prices and in-game order listings still require real-world verification.
