# Quality, reliability, and maintenance audit

**Audited baseline:** v0.8.1 (with the corrected Bazaar terminology carried in the pending label-change work).
**Scope:** all tracked application files, including HTML, CSS, JavaScript, tests, validation script, workflow, package metadata, README, changelog, data-source documentation, contributing guide, and license.
**Automated validation:** market-data unit tests, JavaScript syntax checks, and local HTML asset checks. These checks do not replace live browser testing.

## Summary

The core Hypixel order-book mapping is correct: `sell_summary` supplies Buy Orders and `buy_summary` supplies Sell Offers. The app selects the highest valid Buy Order and lowest valid Sell Offer. Current prices come from Hypixel; historical trend data is collected from SkyAH and Snipeline and stored in browser-local storage.

This audit addressed several maintenance and correctness issues:
- Corrected the two-card dashboard grid, which still reserved four columns.
- Corrected the Buy Order sort and maximum-price filter labels, and made zero-price order books sort as zero rather than as missing data.
- Preserved and merged existing Snipeline observations during refreshes so an empty or partial response cannot erase useful cached history.
- Corrected the no-score status shown when historical data exists but the current Buy Order is zero.
- Removed unused market-history calculations, redundant detail rendering, and obsolete four-sample helper/test left behind after the threshold was removed.
- Made the optional item-name request non-blocking, so a slow or unavailable names endpoint cannot hold up live Bazaar prices; failed name lookups are backed off for five minutes.
- Kept history progress from reporting fully up to date while a Snipeline retry is pending.
- Hardened history helpers against invalid samples and rejected implausibly future-dated SkyAH snapshots.
- Updated stale data-source wording and replaced the outdated audit record that still described PR #9 as unmerged.

## Data and calculation review

### Live Bazaar prices
- Highest Buy Order is selected from the highest positive finite `pricePerUnit` in Hypixel `sell_summary`.
- InstaSell (the lowest Sell Offer) is selected from the lowest positive finite `pricePerUnit` in Hypixel `buy_summary`.
- Missing order-book sides are represented as zero in the UI and calculator.
- Hypixel `quick_status` weighted prices are not substituted for the best visible order-book prices.
- Weekly volume uses the larger of the Buy Order and Sell Offer moving-week totals rather than adding both sides.

### Historical prices
- SkyAH `buy` is the lowest Sell Offer / Buy Instantly side; `sell` is the highest Buy Order / Sell Instantly side.
- Snipeline `insta_buy` and `insta_sell` are normalized to those same sides.
- The app combines provider observations by timestamp. SkyAH values take precedence when valid values overlap; Snipeline supplies hourly observations between local SkyAH snapshots and a longer baseline.
- Snipeline refreshes now merge incoming points with cached points by timestamp. A valid incoming side replaces the prior side, while a missing side does not erase a prior valid value. Cached points are filtered to the 30-day window.
- SkyAH snapshots are stored locally for up to three days and sampled no more often than every 15 minutes while the page is active. Snipeline responses are cached locally for one hour.
- Historical data is local to each browser. It is not shared between visitors and SkyAH snapshots accumulate only while the page is open.

### Scoring and calculator
- Buy score requires at least four valid historical Sell Instantly observations and a current positive Highest Buy Order. It combines historical price position (50 points), estimated after-tax margin to the current InstaSell (30 points), and log-scaled weekly volume (20 points).
- Historical price position gives full price points at or below the 10th percentile and zero at/above the median. This adapts to each shard's own price distribution instead of applying one fixed discount threshold to every item.
- Estimated margin uses the current order targets and a 1.25% sale-tax assumption. It is a theoretical margin only; the order may not fill, and the current InstaSell is a Sell Offer target rather than a guaranteed exit.
- Sell score requires at least four valid historical Buy Instantly observations and a current positive InstaSell price. It maps the 50th historical percentile to 0 and the 95th percentile or higher to 100.
- Both scores are ranking heuristics, not forecasts. They do not model queue position, fill time, future supply, price movement, or guaranteed profit.
- The calculator assumes the entered Buy Order and Sell Offer fill at their target prices, then subtracts the configured Bazaar tax. It does not model queue position, fill time, price movement, or other costs.

## Reliability and request behavior

- Hypixel Bazaar requests are spaced at least 60 seconds apart and respect a longer exposed `Cache-Control: max-age`.
- The app pauses scheduled work while the document is hidden and refreshes when it becomes visible.
- Snipeline product-history requests are sequential and spaced approximately two seconds apart per app instance. This is not a global IP-wide limiter: multiple tabs or devices sharing one public IP can add together.
- HTTP failures and timeouts are surfaced; Snipeline failures use retry backoff. A Snipeline 404 is treated as unavailable for the current page session.
- Storage failures are caught and reported, but browser quota limits or user-cleared site data can still remove local history and watchlist state.

## Code health and automated coverage

- Removed obsolete four-sample logic after the score threshold changed to one valid historical observation.
- Removed unused market-history calculations from the detail rendering path.
- Added regression coverage for Snipeline cache merging, including empty refreshes and complementary missing values.
- Added validation for invalid historical samples and future-dated SkyAH snapshots.
- The project remains dependency-free and uses static GitHub Pages hosting.
- Existing tests primarily cover pure market-data helpers. They do not exercise the full DOM lifecycle, browser storage failures, network timing, provider CORS, or responsive rendering.

## Remaining manual checks and limitations

1. Verify the deployed page can read the SkyAH endpoint from the GitHub Pages origin. Directly opening the API URL does not prove browser `fetch()` CORS access.
2. Verify Snipeline history still loads when SkyAH is blocked or unavailable.
3. Compare several live Highest Buy Order and InstaSell prices with in-game Bazaar listings.
4. Test HTTP 404, 429 with both forms of `Retry-After`, 500, timeout, malformed JSON, empty history, and storage quota failures in a browser.
5. Check desktop and narrow mobile layouts, keyboard navigation, and screen-reader announcements.
6. Remember that Snipeline's two-second pacing is per app instance, not shared across tabs or devices behind the same IP.

## Conclusion

The source review found no reversal of the Hypixel order-book sides. The fixes in this audit address stale layout assumptions, misleading filter/sort behavior, zero-price sorting, potential historical-data loss, stale documentation, and unused code. Automated checks can confirm syntax, helper behavior, and local assets, but live provider access and browser interaction still require manual verification.
