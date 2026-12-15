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
