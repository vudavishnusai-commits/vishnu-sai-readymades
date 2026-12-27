import type { Product } from "./types";
import { formatINR } from "./utils";

/**
 * Pure client-safe comparison summarizer (does not import node:sqlite).
 */
export function buildComparisonSummary(products: Product[]): string {
  if (products.length < 2) {
    return "Select at least two products to compare price, fabric, fit, colours, sizes, and stock status side by side.";
  }
  const cheapest = [...products].sort((a, b) => a.price - b.price)[0];
  const highestDiscount = [...products]
    .map((p) => ({
      p,
      pct:
        p.original_price && p.original_price > p.price
          ? Math.round(((p.original_price - p.price) / p.original_price) * 100)
          : 0,
    }))
    .sort((a, b) => b.pct - a.pct)[0];
  const mostSizes = [...products].sort((a, b) => b.sizes.length - a.sizes.length)[0];
  const inStockCount = products.filter((p) => p.stock_status === "in_stock").length;

  const parts = [`Lowest price: ${cheapest.name} at ${formatINR(cheapest.price)}.`];
  if (highestDiscount.pct > 0) {
    parts.push(`Highest savings: ${highestDiscount.p.name} (${highestDiscount.pct}% off MRP).`);
  }
  parts.push(`Widest size range: ${mostSizes.name} (${mostSizes.sizes.join(", ")}).`);
  parts.push(`${inStockCount} of ${products.length} compared items are currently In Stock for showroom trial.`);
  return parts.join(" ");
}
