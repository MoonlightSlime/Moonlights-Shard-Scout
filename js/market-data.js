function extremePrice(summary, direction) {
  if (!Array.isArray(summary)) return null;

  const validOrders = summary.filter((order) => {
    const price = Number(order?.pricePerUnit);
    return Number.isFinite(price) && price > 0;
  });

  if (validOrders.length === 0) return null;

  return validOrders.reduce((best, current) => {
    const bestPrice = Number(best.pricePerUnit);
    const currentPrice = Number(current.pricePerUnit);
    return direction === "highest"
      ? (currentPrice > bestPrice ? current : best)
      : (currentPrice < bestPrice ? current : best);
  });
}

// Hypixel's buy_summary contains sell offers (asks); sell_summary contains buy orders (bids).
export function getHighestBuyOrder(product) {
  return extremePrice(product?.sell_summary, "highest");
}

export function getLowestSellOffer(product) {
  return extremePrice(product?.buy_summary, "lowest");
}

export function isShardProduct(id) {
  const normalized = String(id ?? "").toUpperCase();
  return normalized.includes("SHARD") && !normalized.includes("PRISMARINE");
}


const DEFAULT_HISTORY_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export function recentHistoryWindow(samples, now = Date.now(), windowMs = DEFAULT_HISTORY_WINDOW_MS) {
  const cutoff = now - windowMs;
  if (!Array.isArray(samples)) return [];
  return samples.filter((sample) =>
    Number.isFinite(sample?.t) && sample.t >= cutoff && sample.t <= now &&
    Number.isFinite(sample?.p) && sample.p > 0
  );
}

export function timeWeightedAverage(samples, now = Date.now(), windowMs = DEFAULT_HISTORY_WINDOW_MS) {
  const cutoff = now - windowMs;
  const recent = recentHistoryWindow(samples, now, windowMs).slice().sort((a, b) => a.t - b.t);
  if (recent.length === 0) return null;
  let weightedTotal = 0;
  let elapsedTotal = 0;
  for (let index = 0; index < recent.length; index += 1) {
    const sample = recent[index];
    const nextTime = recent[index + 1]?.t ?? now;
    const duration = Math.max(0, Math.min(nextTime, now) - Math.max(sample.t, cutoff));
    weightedTotal += sample.p * duration;
    elapsedTotal += duration;
  }
  return elapsedTotal > 0 ? weightedTotal / elapsedTotal : recent[recent.length - 1].p;
}


export function hasOpportunityScoreHistory(sellInstantSamples, currentBuyOrder) {
  return Array.isArray(sellInstantSamples) &&
    sellInstantSamples.filter((sample) =>
      Number.isFinite(sample?.t) && Number.isFinite(sample?.p) && sample.p > 0
    ).length >= 4 &&
    Number.isFinite(currentBuyOrder) && currentBuyOrder > 0;
}

function percentileRank(currentPrice, historicalPrices) {
  const values = (Array.isArray(historicalPrices) ? historicalPrices : [])
    .filter((price) => Number.isFinite(price) && price > 0)
    .sort((a, b) => a - b);
  if (values.length < 4 || !Number.isFinite(currentPrice) || currentPrice <= 0) return null;
  const below = values.filter((price) => price < currentPrice).length;
  const equal = values.filter((price) => price === currentPrice).length;
  return (below + equal / 2) / values.length;
}

// Buy score: 50 price-position points, 30 estimated after-tax margin points, 20 liquidity points.
export function calculateOpportunityScore(buyOrder, weeklyVolume, sellOffer, historicalSellInstantPrices) {
  const rank = percentileRank(buyOrder, historicalSellInstantPrices);
  if (rank === null) return null;
  const priceScore = Math.max(0, Math.min(50, (0.5 - rank) / 0.4 * 50));
  const afterTaxProceeds = Number.isFinite(sellOffer) && sellOffer > 0 ? sellOffer * 0.9875 : 0;
  const margin = buyOrder > 0 ? (afterTaxProceeds - buyOrder) / buyOrder : 0;
  const marginScore = Math.max(0, Math.min(30, margin * 150));
  const liquidityScore = Math.min(20, Math.log10(1 + Math.max(0, weeklyVolume)) * 5);
  return Math.round(priceScore + marginScore + liquidityScore);
}

// Sell score maps a shard's own historical price percentile to a 0–100 ranking.
export function calculateSellScore(currentPrice, historicalBuyInstantPrices) {
  const rank = percentileRank(currentPrice, historicalBuyInstantPrices);
  if (rank === null) return null;
  return Math.max(0, Math.min(100, Math.round((rank - 0.5) / 0.45 * 100)));
}

export function parseSkyahBazaar(data, now = Date.now()) {
  if (!data || typeof data !== "object" || !data.products ||
      typeof data.products !== "object" || Array.isArray(data.products)) {
    throw new Error("SkyAH response did not contain Bazaar products");
  }

  const updated = Number(data.updated) * 1000;
  if (!Number.isFinite(updated) || updated <= 0 || updated > now + 5 * 60 * 1000) {
    throw new Error("SkyAH response did not contain a valid update timestamp");
  }

  const products = [];
  for (const [id, product] of Object.entries(data.products)) {
    if (!product || typeof product !== "object" || Array.isArray(product)) continue;
    const buy = Number(product.buy);
    const sell = Number(product.sell);
    const validBuy = Number.isFinite(buy) && buy > 0 ? buy : null;
    const validSell = Number.isFinite(sell) && sell > 0 ? sell : null;
    if (validBuy === null && validSell === null) continue;
    products.push({ id, t: updated, buy: validBuy, sell: validSell });
  }

  if (products.length === 0) {
    throw new Error("SkyAH response did not contain valid Bazaar product prices");
  }

  return { updated, products };
}

export function mergeSnipelineHistory(existingPoints, incomingPoints, now = Date.now(), windowMs = DEFAULT_HISTORY_WINDOW_MS) {
  const cutoff = now - windowMs;
  const merged = new Map();
  const validPrice = (value) => Number.isFinite(value) && value > 0 ? value : null;

  for (const point of [...(Array.isArray(existingPoints) ? existingPoints : []), ...(Array.isArray(incomingPoints) ? incomingPoints : [])]) {
    if (!Array.isArray(point) || point.length < 3) continue;
    const [timestamp, rawBuy, rawSell] = point;
    if (!Number.isFinite(timestamp) || timestamp < cutoff || timestamp > now) continue;

    const previous = merged.get(timestamp) ?? [timestamp, null, null];
    const buy = validPrice(rawBuy) ?? previous[1];
    const sell = validPrice(rawSell) ?? previous[2];
    if (buy !== null || sell !== null) merged.set(timestamp, [timestamp, buy, sell]);
  }

  return [...merged.values()].sort((a, b) => a[0] - b[0]);
}

export function parseSnipelineBazaar(data, now = Date.now(), windowMs = DEFAULT_HISTORY_WINDOW_MS) {
  if (!data || typeof data !== "object" || !Array.isArray(data.hours)) {
    throw new Error("Snipeline response did not contain hourly Bazaar history");
  }

  const points = [];
  let validPointCount = 0;
  for (const point of data.hours) {
    if (!point || typeof point !== "object") continue;
    const timestamp = Date.parse(point.time);
    if (!Number.isFinite(timestamp) || timestamp <= 0) continue;

    const buy = Number(point.insta_buy);
    const sell = Number(point.insta_sell);
    const validBuy = Number.isFinite(buy) && buy > 0 ? buy : null;
    const validSell = Number.isFinite(sell) && sell > 0 ? sell : null;
    if (validBuy === null && validSell === null) continue;

    points.push([timestamp, validBuy, validSell]);
    validPointCount += 1;
  }

  if (data.hours.length > 0 && validPointCount === 0) {
    throw new Error("Snipeline response did not contain valid hourly prices");
  }

  const cutoff = now - windowMs;
  const recent = points
    .filter(([timestamp]) => timestamp >= cutoff && timestamp <= now)
    .sort((a, b) => a[0] - b[0]);

  return {
    points: recent,
    buyInstantSamples: recent
      .filter((point) => Number.isFinite(point[1]) && point[1] > 0)
      .map(([t, p]) => ({ t, p: p })),
    sellInstantSamples: recent
      .filter((point) => Number.isFinite(point[2]) && point[2] > 0)
      .map(([t, , p]) => ({ t, p }))
  };
}
