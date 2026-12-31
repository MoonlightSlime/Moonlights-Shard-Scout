import test from "node:test";
import assert from "node:assert/strict";
import {
  getHighestBuyOrder,
  getLowestSellOffer,
  hasMinimumSamples,
  hasOpportunityScoreHistory,
  isShardProduct,
  recentHistoryWindow,
  skytrackSlugFor,
  parseSkytrackHistory,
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


test("historical comparisons require the configured minimum sample count", () => {
  assert.equal(hasMinimumSamples(Array(3).fill({ t: 1, p: 1 }), 4), false);
  assert.equal(hasMinimumSamples(Array(4).fill({ t: 1, p: 1 }), 4), true);
  assert.equal(hasMinimumSamples(null, 4), false);
});


test("opportunity score history only requires Sell Instantly samples and a current Buy Order", () => {
  assert.equal(hasOpportunityScoreHistory(Array(4).fill({ t: 1, p: 1 }), 10), true);
  assert.equal(hasOpportunityScoreHistory(Array(3).fill({ t: 1, p: 1 }), 10), false);
  assert.equal(hasOpportunityScoreHistory(Array(4).fill({ t: 1, p: 1 }), 0), false);
  assert.equal(hasOpportunityScoreHistory(null, 10), false);
});


test("Skytrack item IDs use the provider's exact slug rules for JSON paths", () => {
  assert.equal(skytrackSlugFor("SHARD_OF_CRIMSON"), "shard-of-crimson");
  assert.equal(skytrackSlugFor("SHARD:INVISIBUG"), "shard.invisibug");
  assert.equal(skytrackSlugFor("SHARD:BLUE_BIRD"), "shard.blue-bird");
  assert.equal(skytrackSlugFor("  SHARD__BLUEBIRD  "), "shard--bluebird");
});

test("Skytrack history merges missing values across duplicate timestamps", () => {
  const now = 30 * 24 * 60 * 60 * 1000;
  const history = parseSkytrackHistory({
    bazaar: {
      raw: [[now / 1000 - 1000, null, 12]],
      hourly: [[now / 1000 - 1000, 15, null]],
      daily: [[now / 1000 - 2000, 14, 11]]
    }
  }, now);

  assert.deepEqual(history.sellInstantSamples, [
    { t: now - 1000000, p: 12 },
    { t: now - 2000000, p: 11 }
  ].sort((a, b) => a.t - b.t));
  assert.deepEqual(history.buyInstantSamples, [
    { t: now - 1000000, p: 15 },
    { t: now - 2000000, p: 14 }
  ].sort((a, b) => a.t - b.t));
});

test("Skytrack history rejects missing or malformed tiers instead of caching them as empty", () => {
  assert.throws(() => parseSkytrackHistory({}), /did not contain bazaar history/);
  assert.throws(() => parseSkytrackHistory({ bazaar: {} }), /did not contain history tiers/);
  assert.throws(() => parseSkytrackHistory({ bazaar: { raw: {} } }), /malformed history tier/);
  assert.throws(() => parseSkytrackHistory({ bazaar: { raw: [["bad", null, null]] } }), /valid history points/);
});

test("Skytrack history accepts documented empty tiers", () => {
  const history = parseSkytrackHistory({
    bazaar: { raw: [], hourly: [], daily: [] }
  });
  assert.deepEqual(history.sellInstantSamples, []);
  assert.deepEqual(history.buyInstantSamples, []);
});


import { parseSkyahBazaar, parseSnipelineBazaar } from "../js/market-data.js";

test("SkyAH Bazaar snapshots preserve instant-buy and instant-sell sides", () => {
  const result = parseSkyahBazaar({
    updated: 1_800_000_000,
    products: {
      SHARD_TEST: { buy: 125, sell: 100 },
      SHARD_EMPTY: { buy: null, sell: null }
    }
  });
  assert.equal(result.updated, 1_800_000_000_000);
  assert.deepEqual(result.products[0], {
    id: "SHARD_TEST",
    t: 1_800_000_000_000,
    buy: 125,
    sell: 100
  });
  assert.equal(result.products[1].buy, null);
  assert.equal(result.products[1].sell, null);
});

test("SkyAH parser rejects malformed snapshots", () => {
  assert.throws(() => parseSkyahBazaar({ products: {} }), /valid update timestamp/);
  assert.throws(() => parseSkyahBazaar({ updated: 1_800_000_000, products: [] }), /did not contain Bazaar products/);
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

test("Snipeline parser rejects malformed nonempty history", () => {
  assert.throws(() => parseSnipelineBazaar({ hours: {} }), /hourly Bazaar history/);
  assert.throws(() => parseSnipelineBazaar({ hours: [{ time: "bad", insta_buy: 10, insta_sell: 9 }] }), /valid hourly prices/);
});
