# Quality, accessibility, and security audit

This audit describes the current development branch. It is not a claim that the live GitHub Pages deployment has changed.

## Findings addressed in this branch

### Critical — live bid and ask sides were reversed
The original application read sell_summary as the best buy-order bid and buy_summary as the lowest sell offer. Hypixel's order-book semantics are the opposite for those actions:
- buy_summary contains buy orders; the highest price is the best bid.
- sell_summary contains sell offers; the lowest price is the best ask.

This affected the displayed spread, historical bid comparison, opportunity score, and sell-order signal. The mapping is corrected in js/market-data.js and covered by regression tests.

### High — historical samples could be double-counted
Skytrack raw, hourly, and daily series can overlap at the same timestamp. The loader now de-duplicates by timestamp and keeps the first occurrence in raw → hourly → daily order, preferring the most granular available observation.

### Medium — browser storage was trusted too broadly
Saved watchlists and history are now normalized to the expected array/object shapes. Invalid product records are skipped rather than interrupting the market refresh. Storage write failures remain visible in the status area.

### Accessibility improvements
- Market rows can be selected using Enter or Space as well as a pointer.
- Watchlist controls have item-specific accessible labels.
- The live connection status is announced as a status region.
- The market table has a screen-reader-only caption.
- Visible keyboard focus and reduced-motion support are included in the stylesheet.

## Data interpretation

- Current top-of-book prices use the actual best visible order in the relevant summary array, not the weighted quick_status average.
- Historical bid prices use Skytrack tuple index 2 (instant-sell / bid-side observations); historical ask prices use index 1 (instant-buy / ask-side observations).
- Local fallback history samples the current best bid while the page is open. It cannot reconstruct periods when the page was closed.
- The opportunity score is a heuristic. It is not a forecast, and it does not account for order queue position, future supply, event changes, or the time required for an order to fill.
- A high sell-offer premium does not establish that buyers will pay that price.

## Performance review

- Bazaar data refreshes every 30 seconds, with a 12-second request timeout.
- Skytrack history lookups use a maximum of six concurrent requests and are refreshed on a five-minute cycle.
- Local fallback sampling is limited to one sample per product every 15 minutes, seven-day retention, and 700 samples per product.
- No third-party runtime libraries or build step are required.
- The page renders only the filtered market rows and the selected product's detail/chart panel.

## Security and privacy review

- The app is read-only and does not request a Hypixel API key, Minecraft login, player profile, or other account credentials.
- It does not place or manage Bazaar orders.
- Requests go to public Hypixel and Skytrack endpoints. No private tokens or secrets are embedded in the repository.
- API-provided names and IDs are HTML-escaped before insertion into generated markup; status messages use textContent.
- Browser storage contains only the local watchlist and fallback price samples. It is not sent to a server by this application.
- No dynamic code evaluation or third-party script dependency is used.

## Automated checks

The repository now includes dependency-free Node.js tests for order-book interpretation and product filtering, plus checks for JavaScript syntax and local HTML asset references. GitHub Actions runs these checks on pull requests and pushes to main.

## Remaining manual verification

These checks require an actual browser session and should be completed before merging:
1. Confirm the Skytrack endpoint allows browser requests from the GitHub Pages origin (CORS behavior can differ by environment).
2. Compare a few live bid/ask values with the in-game Bazaar and confirm the displayed item names.
3. Check the layout at desktop, tablet, and narrow mobile widths.
4. Navigate the full page using only a keyboard and verify announcements with a screen reader.
5. Observe refresh behavior during a Hypixel or Skytrack outage and confirm stale data is clearly understood.

No merge, version change, or deployment is part of this audit.
