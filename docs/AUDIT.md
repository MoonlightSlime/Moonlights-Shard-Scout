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
- Skytrack full-history series provide long-term trend context; they do not reconstruct exact historical top-of-book quotes.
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
