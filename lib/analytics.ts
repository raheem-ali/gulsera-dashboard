import { timeSeries, sum, delta, type Range } from "@/lib/data/series";
import type { DB } from "@/lib/data/mock";
import { mulberry32, money, num, moneyShort } from "@/lib/utils";

export type Metric = "gmv" | "orders" | "buyers" | "commission";
export const METRICS: Record<Metric, { label: string; scale: number; seed: number; fmt: (n: number) => string; short: (n: number) => string }> = {
  gmv: { label: "Sales", scale: 9_200_000, seed: 11, fmt: money, short: moneyShort },
  commission: { label: "Commission", scale: 920_000, seed: 12, fmt: money, short: moneyShort },
  orders: { label: "Orders", scale: 1850, seed: 13, fmt: num, short: num },
  buyers: { label: "New buyers", scale: 430, seed: 14, fmt: num, short: num },
};

export function metricSeries(metric: Metric, range: Range, mult = 1, seedOffset = 0) {
  const m = METRICS[metric];
  return timeSeries(range, m.scale * mult, m.seed + seedOffset);
}
export const yearTotal = (metric: Metric, mult = 1, seedOffset = 0) => sum(metricSeries(metric, "year", mult, seedOffset));
export { sum, delta };

/** Each seller's share of marketplace sales, from the order sample. */
export function sellerShares(db: DB) {
  const gross = new Map<string, number>();
  for (const o of db.orders) for (const s of o.subs) if (!["cancelled", "returned"].includes(s.status)) gross.set(s.seller, (gross.get(s.seller) ?? 0) + s.subtotal);
  const total = [...gross.values()].reduce((a, b) => a + b, 0) || 1;
  return db.sellers.map((s) => ({ seller: s, share: (gross.get(s.id) ?? 0) / total }));
}

/** Orders by weekday (rows) and time band (cols), deterministic. */
export function heat(seed: number) {
  const r = mulberry32(seed);
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const cols = ["6a", "9a", "12p", "3p", "6p", "9p", "12a"];
  const curve = [0.15, 0.45, 0.7, 0.6, 0.85, 1, 0.3];
  const values = days.map((_, d) => cols.map((_, c) => Math.round(curve[c] * (d >= 4 ? 70 : 48) * (0.7 + r() * 0.6))));
  return { days, cols, values };
}
