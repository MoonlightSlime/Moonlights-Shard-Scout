import test from "node:test";
import assert from "node:assert/strict";
import {
  getHighestBuyOrder,
  getLowestSellOffer,
  hasOpportunityScoreHistory,
  calculateOpportunityScore,
  calculateSellScore,
  isShardProduct,
  recentHistoryWindow,
  parseSkyahBazaar,
  parseSnipelineBazaar,
  mergeSnipelineHistory,
  timeWeightedAverage
} from "../js/market-data.js";

test("highest Buy Order comes from sell_summary and selects the highest price", () => {
  const product = {
    buy_summary: [{ pricePerUnit: 4.8 }, { pricePerUnit: 4.9 }, { pricePerUnit: 5 }],
    sell_summary: [{ pricePerUnit: 4.2 }, { pricePerUnit: 4.7 }, { pricePerUnit: 4.5 }]
  };
  assert.equal(getHighestBuyOrder(product).pricePerUnit, 4.7);
});

test("lowest Sell Offer comes from buy_summary and selects the lowest price", () => {
  const product = {
    buy_summary: [{ pricePerUnit: 4.8 }, { pricePerUnit: 4.2 }, { pricePerUnit: 4.5 }],
    sell_summary: [{ pricePerUnit: 4.2 }, { pricePerUnit: 3.8 }]
  };
  assert.equal(getLowestSellOffer(product).pricePerUnit, 4.2);
});

test("invalid or missing order books return null", () => {
  assert.equal(getHighestBuyOrder({ sell_summary: [{ pricePerUnit: 0 }, {}] }), null);
  assert.equal(getLowestSellOffer({ buy_summary: null }), null);
});

test("only shard products other than prismarine are included", () => {
  assert.equal(isShardProduct("SHARD_OF_CRIMSON"), true);
  assert.equal(isShardProduct("ENCHANTED_PRISMARINE_SHARD"), false);
  assert.equal(isShardProduct("PRISMARINE_SHARD"), false);
  assert.equal(isShardProduct("ENCHANTED_DIAMOND"), false);
});


test("history window keeps only valid observations from the latest 30 days", () => {
  const now = 40 * 24 * 60 * 60 * 1000;
  const day = 24 * 60 * 60 * 1000;
  const samples = [
    { t: now - 31 * day, p: 10 },
    { t: now - 30 * day, p: 20 },
    { t: now - 2 * day, p: 30 },
    { t: now + day, p: 40 },
    { t: now - day, p: 0 }
  ];
  assert.deepEqual(recentHistoryWindow(samples, now).map((sample) => sample.p), [20, 30]);
});

test("time-weighted average accounts for the duration between observations", () => {
  const now = 10 * 60 * 60 * 1000;
  const hour = 60 * 60 * 1000;
  const samples = [{ t: now - 10 * hour, p: 10 }, { t: now - 9 * hour, p: 30 }];
  assert.equal(timeWeightedAverage(samples, now, 30 * 24 * hour), 28);
});

test("time-weighted average safely handles empty and single-point histories", () => {
  const now = 10 * 60 * 60 * 1000;
  assert.equal(timeWeightedAverage([], now), null);
  assert.equal(timeWeightedAverage([{ t: now - 1000, p: 12 }], now), 12);
});


test("sell score uses the shard's historical percentile rather than a fixed premium", () => {
  const history = [100, 110, 120, 130, 140, 150, 160, 170, 180, 190];
  assert.equal(calculateSellScore(100, history), 0);
  assert.equal(calculateSellScore(145, history), 0);
  assert.equal(calculateSellScore(190, history), 100);
  assert.equal(calculateSellScore(200, history), 100);
  assert.equal(calculateSellScore(120, [100, 110, 120]), null);
  assert.equal(calculateSellScore(0, history), null);
});

test("buy score balances historical price position, after-tax margin, and liquidity", () => {
  const history = [100, 110, 120, 130, 140, 150, 160, 170, 180, 190];
  assert.equal(calculateOpportunityScore(100, 10000, 150, history), 100);
  assert.equal(calculateOpportunityScore(150, 10000, 150, history), 20);
  assert.equal(calculateOpportunityScore(100, 0, 0, history), 50);
  assert.equal(calculateOpportunityScore(100, 1000, 150, [100, 110, 120]), null);
});

test("opportunity score history accepts any valid provider history and a current Buy Order", () => {
  assert.equal(hasOpportunityScoreHistory([{ t: 1, p: 1 }], 10), true);
  assert.equal(hasOpportunityScoreHistory([], 10), false);
  assert.equal(hasOpportunityScoreHistory([{ t: 1, p: 1 }], 0), false);
  assert.equal(hasOpportunityScoreHistory(null, 10), false);
  assert.equal(hasOpportunityScoreHistory([{ t: 1, p: 0 }], 10), false);
  assert.equal(hasOpportunityScoreHistory([{ t: 1, p: 1 }], 0), false);
});

test("opportunity score can reach 100 when discount, liquidity, and order gap are all strong", () => {
  assert.equal(calculateOpportunityScore(1, 100_000, 80, 100), 100);
});

test("opportunity score keeps the 90-point base when there is no positive order gap", () => {
  assert.equal(calculateOpportunityScore(1, 100_000, 100, 100), 90);
});


test("SkyAH Bazaar snapshots preserve instant-buy and instant-sell sides", () => {
  const result = parseSkyahBazaar({
    updated: 1_800_000_000,
    products: {
      SHARD_TEST: { buy: 125, sell: 100 },
      SHARD_EMPTY: { buy: null, sell: null }
    }
  }, 1_800_000_000_000);
  assert.equal(result.updated, 1_800_000_000_000);
  assert.deepEqual(result.products[0], {
    id: "SHARD_TEST",
    t: 1_800_000_000_000,
    buy: 125,
    sell: 100
  });
  assert.equal(result.products.length, 1);
});

test("SkyAH parser rejects malformed or empty snapshots", () => {
  assert.throws(() => parseSkyahBazaar({ products: {} }, 1_800_000_000_000), /valid update timestamp/);
  assert.throws(() => parseSkyahBazaar({ updated: 1_800_000_000, products: [] }, 1_800_000_000_000), /did not contain Bazaar products/);
  assert.throws(() => parseSkyahBazaar({ updated: 1_800_000_000, products: { SHARD_TEST: {} } }, 1_800_000_000_000), /valid Bazaar product prices/);
  assert.throws(() => parseSkyahBazaar({ updated: 1_800_000_000, products: { SHARD_TEST: [] } }, 1_800_000_000_000), /valid Bazaar product prices/);
  assert.throws(() => parseSkyahBazaar({ updated: 1_900_000_000, products: { SHARD_TEST: { buy: 1 } } }, 1_800_000_000_000), /valid update timestamp/);
});

test("Snipeline Bazaar history parses hourly Buy Instantly and Sell Instantly averages", () => {
  const now = Date.parse("2026-12-30T12:00:00Z");
  const history = parseSnipelineBazaar({
    product: "SHARD_TEST",
    hours: [
      { time: "2026-12-30T10:00:00Z", insta_buy: 125, insta_sell: 100 },
      { time: "2026-12-30T11:00:00Z", insta_buy: 130, insta_sell: 105 }
    ]
  }, now);
  assert.deepEqual(history.buyInstantSamples, [
    { t: Date.parse("2026-12-30T10:00:00Z"), p: 125 },
    { t: Date.parse("2026-12-30T11:00:00Z"), p: 130 }
  ]);
  assert.deepEqual(history.sellInstantSamples, [
    { t: Date.parse("2026-12-30T10:00:00Z"), p: 100 },
    { t: Date.parse("2026-12-30T11:00:00Z"), p: 105 }
  ]);
});

test("Snipeline refreshes preserve older and complementary cached observations", () => {
  const now = Date.parse("2026-12-30T12:00:00Z");
  const hour = 60 * 60 * 1000;
  const existing = [
    [now - 3 * hour, 100, 90],
    [now - 2 * hour, 110, null]
  ];
  const incoming = [
    [now - 3 * hour, null, 95],
    [now - hour, 120, 105]
  ];

  assert.deepEqual(mergeSnipelineHistory(existing, incoming, now), [
    [now - 3 * hour, 100, 95],
    [now - 2 * hour, 110, null],
    [now - hour, 120, 105]
  ]);
  assert.deepEqual(mergeSnipelineHistory(existing, [], now), existing);
});

test("Snipeline parser rejects malformed nonempty history", () => {
  assert.throws(() => parseSnipelineBazaar({ hours: {} }), /hourly Bazaar history/);
  assert.throws(() => parseSnipelineBazaar({ hours: [{ time: "bad", insta_buy: 10, insta_sell: 9 }] }), /valid hourly prices/);
});
