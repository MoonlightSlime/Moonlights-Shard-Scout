function bestPrice(summary, direction) {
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

// Hypixel's buy_summary contains buy orders (bids); sell_summary contains sell offers (asks).
export function getBestBid(product) {
  return bestPrice(product?.buy_summary, "highest");
}

export function getBestAsk(product) {
  return bestPrice(product?.sell_summary, "lowest");
}

export function isShardProduct(id) {
  const normalized = String(id ?? "").toUpperCase();
  return normalized.includes("SHARD") && !normalized.includes("PRISMARINE");
}
