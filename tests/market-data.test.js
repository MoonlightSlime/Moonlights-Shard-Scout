import test from "node:test";
import assert from "node:assert/strict";
import {
  getHighestBuyOrder,
  getLowestSellOffer,
  hasMinimumSamples,
  hasOpportunityScoreHistory,
  isShardProduct,
  recentHistoryWindow,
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
  assert.equal(hasMinimumSamples(Array(7).fill({ t: 1, p: 1 }), 8), false);
  assert.equal(hasMinimumSamples(Array(8).fill({ t: 1, p: 1 }), 8), true);
  assert.equal(hasMinimumSamples(null, 8), false);
});


test("opportunity score history only requires Sell Instantly samples and a current Buy Order", () => {
  assert.equal(hasOpportunityScoreHistory(Array(8).fill({ t: 1, p: 1 }), 10), true);
  assert.equal(hasOpportunityScoreHistory(Array(7).fill({ t: 1, p: 1 }), 10), false);
  assert.equal(hasOpportunityScoreHistory(Array(8).fill({ t: 1, p: 1 }), 0), false);
  assert.equal(hasOpportunityScoreHistory(null, 10), false);
});
