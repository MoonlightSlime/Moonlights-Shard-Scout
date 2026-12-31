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


export function hasMinimumSamples(samples, minimum = 4) {
  return Array.isArray(samples) && Number.isInteger(minimum) && minimum > 0 && samples.length >= minimum;
}

export function hasOpportunityScoreHistory(sellInstantSamples, currentBuyOrder, minimum = 4) {
  return hasMinimumSamples(sellInstantSamples, minimum) &&
    Number.isFinite(currentBuyOrder) && currentBuyOrder > 0;
}


export function skytrackSlugFor(itemId) {
  return String(itemId ?? "")
    .trim()
    .toLowerCase()
    .replaceAll("_", "-")
    .replaceAll(":", ".");
}

export function parseSkytrackHistory(data, now = Date.now(), windowMs = DEFAULT_HISTORY_WINDOW_MS) {
  if (!data || typeof data !== "object" || !data.bazaar || typeof data.bazaar !== "object") {
    throw new Error("Skytrack response did not contain bazaar history");
  }

  const tiers = [data.bazaar.raw, data.bazaar.hourly, data.bazaar.daily];
  if (tiers.some((tier) => tier !== undefined && !Array.isArray(tier))) {
    throw new Error("Skytrack response contained a malformed history tier");
  }
  if (!tiers.some(Array.isArray)) {
    throw new Error("Skytrack response did not contain history tiers");
  }

  const byTime = new Map();
  let invalidPointCount = 0;
  let validPointCount = 0;

  for (const series of tiers) {
    if (!Array.isArray(series)) continue;

    for (const point of series) {
      if (!Array.isArray(point) || point.length < 3) {
        invalidPointCount += 1;
        continue;
      }
      const timestamp = Number(point[0]);
      if (!Number.isFinite(timestamp) || timestamp <= 0) {
        invalidPointCount += 1;
        continue;
      }
      validPointCount += 1;

      const existing = byTime.get(timestamp) ?? [timestamp, null, null];
      for (const index of [1, 2]) {
        const value = Number(point[index]);
        if ((existing[index] === null || !Number.isFinite(existing[index]) || existing[index] <= 0) &&
            Number.isFinite(value) && value > 0) {
          existing[index] = value;
        }
      }
      byTime.set(timestamp, existing);
    }
  }

  if (invalidPointCount > 0 && validPointCount === 0) {
    throw new Error("Skytrack response did not contain valid history points");
  }

  const points = [...byTime.values()].sort((a, b) => a[0] - b[0]);
  const buyOrderSide = recentHistoryWindow(
    points.filter((point) => Number.isFinite(point[2]) && point[2] > 0)
      .map((point) => ({ t: point[0] * 1000, p: point[2] })),
    now,
    windowMs
  );
  const sellOfferSide = recentHistoryWindow(
    points.filter((point) => Number.isFinite(point[1]) && point[1] > 0)
      .map((point) => ({ t: point[0] * 1000, p: point[1] })),
    now,
    windowMs
  );

  return {
    sellInstantSamples: buyOrderSide,
    buyInstantSamples: sellOfferSide
  };
}


export function parseSkyahBazaar(data) {
  if (!data || typeof data !== "object" || !data.products ||
      typeof data.products !== "object" || Array.isArray(data.products)) {
    throw new Error("SkyAH response did not contain Bazaar products");
  }

  const updated = Number(data.updated) * 1000;
  if (!Number.isFinite(updated) || updated <= 0) {
    throw new Error("SkyAH response did not contain a valid update timestamp");
  }

  const products = [];
  for (const [id, product] of Object.entries(data.products)) {
    if (!product || typeof product !== "object") continue;
    const buy = Number(product.buy);
    const sell = Number(product.sell);
    products.push({
      id,
      t: updated,
      buy: Number.isFinite(buy) && buy > 0 ? buy : null,
      sell: Number.isFinite(sell) && sell > 0 ? sell : null
    });
  }

  return { updated, products };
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
      .map(([t, p]) => ({ t, p: p }))
  };
}
