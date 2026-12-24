import { bucket, sum, delta, type Range, type Row } from "@/lib/data/series";
import type { DB } from "@/lib/types";
import { money, num, moneyShort } from "@/lib/utils";

export type Metric = "gmv" | "orders" | "buyers" | "commission";
export const METRICS: Record<Metric, { label: string; fmt: (n: number) => string; short: (n: number) => string }> = {
  gmv: { label: "Sales", fmt: money, short: moneyShort },
  commission: { label: "Commission", fmt: money, short: moneyShort },
  orders: { label: "Orders", fmt: num, short: num },
  buyers: { label: "New buyers", fmt: num, short: num },
};

const LIVE = (s: string) => !["cancelled", "returned"].includes(s);

/** Rows behind a metric. Pass `seller` to limit to one shop. */
export function metricRows(db: DB, metric: Metric, seller?: string): Row[] {
  if (metric === "buyers") {
    if (!seller) return db.buyers.map((b) => ({ at: b.joined, value: 1 }));
    const first = new Map<string, string>(); // buyer -> first order date with this shop
    for (const o of [...db.orders].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) if (o.subs.some((s) => s.seller === seller) && !first.has(o.buyerId)) first.set(o.buyerId, o.createdAt);
    return [...first.values()].map((at) => ({ at, value: 1 }));
  }
  const out: Row[] = [];
  for (const o of db.orders) {
    let counted = false;
    for (const s of o.subs) {
    if (seller && s.seller !== seller) continue;
    if (!LIVE(s.status)) continue;
    if (metric === "orders") { if (counted) continue; counted = true; } // an order counts once, even with several shops
    const rate = (db.sellers.find((x) => x.id === s.seller)?.commission ?? 0) / 100;
    out.push({ at: o.createdAt, value: metric === "gmv" ? s.subtotal : metric === "orders" ? 1 : Math.round(s.subtotal * rate) });
    }
  }
  return out;
}
export const metricSeries = (db: DB, metric: Metric, range: Range, seller?: string) => bucket(range, metricRows(db, metric, seller));
export const yearTotal = (db: DB, metric: Metric, seller?: string) => sum(metricSeries(db, metric, "year", seller));
export { sum, delta };

/** Each seller's share of marketplace sales. */
export function sellerShares(db: DB) {
  const gross = new Map<string, number>();
  for (const o of db.orders) for (const s of o.subs) if (LIVE(s.status)) gross.set(s.seller, (gross.get(s.seller) ?? 0) + s.subtotal);
  const total = [...gross.values()].reduce((a, b) => a + b, 0) || 1;
  return db.sellers.map((s) => ({ seller: s, share: (gross.get(s.id) ?? 0) / total }));
}

/** Orders by weekday (rows) and time band (cols), counted from real orders. */
export function heat(db: DB, seller?: string) {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const cols = ["6a", "9a", "12p", "3p", "6p", "9p", "12a"];
  const values = days.map(() => cols.map(() => 0));
  for (const o of db.orders) {
    if (seller && !o.subs.some((s) => s.seller === seller)) continue;
    const d = new Date(o.createdAt); const day = (d.getDay() + 6) % 7; const h = d.getHours();
    const c = h >= 3 && h < 8 ? 0 : h >= 8 && h < 11 ? 1 : h >= 11 && h < 14 ? 2 : h >= 14 && h < 17 ? 3 : h >= 17 && h < 20 ? 4 : h >= 20 && h < 23 ? 5 : 6;
    values[day][c] += 1;
  }
  return { days, cols, values };
}
