import test from "node:test";
import assert from "node:assert/strict";
import {
  getHighestBuyOrder,
  getLowestSellOffer,
  isShardProduct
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
