# Quality, accessibility, security, and reliability audit

**Audited baseline:** v0.7.3
**Proposed changes:** PR #9 — SkyAH snapshots with Snipeline hourly history
**Audit scope:** all tracked project files, including HTML, CSS, JavaScript modules, tests, validation script, workflow, package metadata, README, changelog, data-source documentation, contributing guide, and license.
**Method:** source review, provider documentation/schema checks, regression tests, and GitHub Actions validation. Live browser testing and in-game comparison remain outstanding.

## Summary

The core Hypixel order-book mapping remains correct: `sell_summary` supplies Buy Orders and `buy_summary` supplies Sell Offers. Current order targets continue to come from Hypixel; the new providers are used only for historical trends.

SkyAH's public Bazaar file contains current best-order prices and is refreshed by its provider every 20 seconds. Shard Scout samples it at most every 15 minutes and stores up to three days of observations locally. Snipeline provides hourly Buy Instantly and Sell Instantly averages for the monthly history range. Its API documentation permits browser requests from any origin, requires visible attribution, and sets a limit of 100 requests per minute per IP. Shard Scout spaces product-history requests two seconds apart per app instance and links to Snipeline in the footer. SkyAH's CORS behavior is not explicitly documented and still needs browser verification from the GitHub Pages origin.

The branch is not ready to merge until the automated run for its latest commit completes and the live browser checks below are performed.

## Findings addressed in this audit

### Medium — per-instance Snipeline pacing left too little headroom

The first implementation spaced requests one second apart (up to 60 requests per minute per app instance) against a 100-per-minute limit shared by all requests from the same public IP. Multiple tabs or devices behind one IP could exceed that limit.

**Change:** requests are now spaced two seconds apart (up to 30 per minute per app instance). HTTP `Retry-After` is parsed as either seconds or an HTTP date. This reduces the risk but is not a global per-IP limiter: several tabs/devices sharing one IP can still add together.

### Low — stale cached history could be mistaken for usable history

The availability check previously treated any non-empty cached Snipeline array as usable, even if all its timestamps had aged outside the 30-day window or its entries were malformed.

**Change:** availability now checks timestamps, window bounds, and positive price values on both sides before reporting cached history as usable.

### Low — malformed SkyAH responses could look like successful empty snapshots

A response with a valid timestamp but an empty products object (or product objects with no usable prices) was accepted.

**Change:** the parser now requires at least one product with a valid positive price on at least one side. Regression tests cover empty and malformed product entries.

### Low — local-storage warning described only the watchlist

Historical snapshots and Snipeline responses are now also stored locally, so a quota/storage failure could affect more than the watchlist.

**Change:** the warning now says local data, including the watchlist or cached history, may not persist.

## Core behavior reviewed

- Highest Buy Order is the highest valid positive price in Hypixel `sell_summary`.
- Lowest Sell Offer is the lowest valid positive price in Hypixel `buy_summary`.
- SkyAH `buy` means cheapest Sell Offer / Buy Instantly; `sell` means highest Buy Order / Sell Instantly.
- Snipeline `insta_buy` and `insta_sell` represent hourly averages for those same sides.
- SkyAH observations are sampled locally every 15 minutes while the page is active and retained for up to three days.
- Snipeline monthly history is cached locally for one hour. Its requests are sequential and spaced two seconds apart per app instance.
- Both sources are normalized to the same sides and combined by timestamp. Exact timestamp collisions prefer valid SkyAH values; Snipeline supplies the longer hourly baseline and observations between local SkyAH snapshots.
- Historical calculations use the latest 30 days. The time-weighted average holds each observation until the next observation; it does not fabricate data before the first observation.
- At least one valid historical Sell Instantly observation from SkyAH or Snipeline plus a valid current Highest Buy Order is required for the opportunity score. The Sell Offer comparison independently requires at least one historical Buy Instantly observation and a valid current Lowest Sell Offer. Live Hypixel order-book prices do not count as historical observations.
- The weekly volume estimate uses the higher of Hypixel's Buy Order and Sell Offer moving-week totals rather than adding both sides.
- The calculator is read-only and never places orders. It subtracts the entered sale tax from sell proceeds only.

## Security, privacy, and accessibility

- The app requests no Hypixel API key, Minecraft login, player profile, or account credentials.
- It does not place, modify, or cancel Bazaar orders.
- Provider URLs are fixed in code; Snipeline product IDs are URL-encoded. No user-controlled arbitrary URL proxy is present.
- API-provided item names and IDs are escaped before insertion into generated markup; status messages use `textContent`.
- Watchlist and history data stay in browser-local storage and are not sent to an application server.
- External footer links opened in a new tab use `rel="noopener noreferrer"`.
- The page uses semantic sections, labeled form controls, keyboard-operable shard rows, visible focus styling, live status announcements, and a text summary alongside the canvas chart.
- The stylesheet includes responsive layouts and a reduced-motion preference.
- The project remains dependency-free and compatible with static GitHub Pages hosting.

## Automated validation

The GitHub Actions workflow runs the market-data unit tests, JavaScript syntax checks, and static local-asset/inline-code checks. These checks do not exercise real network requests, browser CORS, DOM interactions, chart drawing, or responsive rendering.

The latest source changes include tests for both provider parsers and malformed/empty payloads. The final Actions result for the latest commit must be checked before merging.

## Remaining risks and manual checks

1. **SkyAH CORS:** open the deployed page and confirm the browser can read `https://api.skyah.net/v1/bazaar.json`. A successful direct navigation to the URL does not prove that cross-origin `fetch()` is allowed.
2. **Snipeline fallback:** if SkyAH fetch is blocked, confirm Snipeline requests still populate both historical sides and the score/Sell Offer comparison can become available.
3. **Request limits:** the two-second interval is per app instance, not a shared IP-wide limiter. Multiple tabs or devices using the same public IP can increase the combined rate; watch for HTTP 429 and verify the retry delay.
4. **Initial loading time:** Snipeline history is requested one product at a time. The first history load can take several minutes depending on the number of Bazaar shards and provider response times.
5. **Local history:** SkyAH's three-day history exists only in that browser's local storage and accumulates only while the page is open. Clearing site data or switching devices resets it.
6. Compare several live Highest Buy Order and Lowest Sell Offer values with in-game Bazaar listings.
7. Exercise HTTP 404, 429 with both forms of `Retry-After`, 500, timeout, malformed JSON, empty provider data, and storage quota failures.
8. Check desktop, tablet, narrow mobile, keyboard-only navigation, and screen-reader announcements.
9. Verify the default 1.25% Bazaar tax against current in-game rules and the user's applicable reductions.
10. Compare the opportunity score against actual fill behavior; it is a sorting heuristic, not a fill-probability or profitability prediction.

## Conclusion

No critical security flaw or reversal of the live Bazaar order-book sides was found in this source review. The provider field mappings match their published descriptions, Snipeline attribution is present, and request pacing has been made more conservative. The remaining release blockers are live SkyAH CORS verification, confirmation that Snipeline fallback works from the deployed origin, and successful validation of the latest branch commit. Keep PR #9 unmerged until those checks are complete.
