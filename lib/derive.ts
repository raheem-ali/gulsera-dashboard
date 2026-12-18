import type { Order, OrderStatus, SubOrder } from "@/lib/types";
import { ORDER_FLOW } from "@/lib/types";
import type { DB } from "@/lib/data/mock";
import { DAY, NOW } from "@/lib/utils";

/** Overall order status = the slowest active shipment. */
export function orderStatus(o: Order): OrderStatus {
  const live = o.subs.filter((s) => s.status !== "cancelled");
  if (live.length === 0) return "cancelled";
  if (live.every((s) => s.status === "returned")) return "returned";
  const idx = Math.min(...live.map((s) => Math.max(0, ORDER_FLOW.indexOf(s.status === "returned" ? "delivered" : s.status))));
  return ORDER_FLOW[idx];
}

export const itemCount = (o: Order | SubOrder) => ("subs" in o ? o.subs.flatMap((s) => s.lines) : o.lines).reduce((n, l) => n + l.qty, 0);

export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = { placed: "confirmed", confirmed: "packed", packed: "shipped", shipped: "delivered" };
export const NEXT_LABEL: Partial<Record<OrderStatus, string>> = { placed: "Confirm order", confirmed: "Mark as packed", packed: "Hand to courier", shipped: "Mark delivered" };

/** Flattened shipments for one seller, newest first. */
export function sellerSubs(db: DB, seller: string) {
  return db.orders.flatMap((o) => o.subs.filter((s) => s.seller === seller).map((s) => ({ sub: s, order: o }))).sort((a, b) => +new Date(b.order.createdAt) - +new Date(a.order.createdAt));
}

export function sellerStats(db: DB, seller: string) {
  const rows = sellerSubs(db, seller);
  const live = rows.filter((r) => !["cancelled", "returned"].includes(r.sub.status));
  const gross = live.reduce((n, r) => n + r.sub.subtotal, 0);
  const acct = db.sellers.find((s) => s.id === seller);
  const fee = Math.round(gross * ((acct?.commission ?? 10) / 100));
  const week = live.filter((r) => NOW - +new Date(r.order.createdAt) < 30 * DAY);
  return {
    rows,
    orders: rows.length,
    newOrders: rows.filter((r) => r.sub.status === "placed").length,
    toShip: rows.filter((r) => ["confirmed", "packed"].includes(r.sub.status)).length,
    gross,
    fee,
    net: gross - fee,
    month: week.reduce((n, r) => n + r.sub.subtotal, 0),
    units: live.reduce((n, r) => n + r.sub.lines.reduce((m, l) => m + l.qty, 0), 0),
    pendingCod: rows.filter((r) => r.order.paymentStatus === "pending" && !["cancelled", "returned"].includes(r.sub.status)).reduce((n, r) => n + r.sub.subtotal, 0),
  };
}

export function platformStats(db: DB) {
  const live = db.orders.filter((o) => !["cancelled", "returned"].includes(orderStatus(o)));
  const gmv = live.reduce((n, o) => n + o.total, 0);
  const commission = live.reduce((n, o) => n + o.subs.reduce((m, s) => m + s.subtotal * ((db.sellers.find((x) => x.id === s.seller)?.commission ?? 10) / 100), 0), 0);
  return { gmv, commission: Math.round(commission), orders: db.orders.length, live: live.length };
}

export const sellerName = (db: DB, id: string) => db.sellers.find((s) => s.id === id)?.name ?? id;
export const productOf = (db: DB, id: string) => db.products.find((p) => p.id === id);
