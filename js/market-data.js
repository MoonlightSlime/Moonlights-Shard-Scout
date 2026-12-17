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


export function hasMinimumSamples(samples, minimum = 8) {
  return Array.isArray(samples) && Number.isInteger(minimum) && minimum > 0 && samples.length >= minimum;
}

export function hasOpportunityScoreHistory(sellInstantSamples, currentBuyOrder, minimum = 8) {
  return hasMinimumSamples(sellInstantSamples, minimum) &&
    Number.isFinite(currentBuyOrder) && currentBuyOrder > 0;
}
