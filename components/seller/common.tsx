"use client";

import { useMemo } from "react";
import { setDb, useDb } from "@/lib/db";
import { ME } from "@/lib/data/mock";
import { sellerShares } from "@/lib/analytics";
import { sellerStats, sellerSubs } from "@/lib/derive";
import type { OrderStatus, ProductRow, SubOrder } from "@/lib/types";
import { NOW, cn, money } from "@/lib/utils";

export const SELLER = ME.seller;

/** Everything the seller pages need, scoped to the signed-in shop. API: GET /seller/* */
export function useMine() {
  const db = useDb();
  const seller = db.sellers.find((s) => s.id === SELLER)!;
  const products = useMemo(() => db.products.filter((p) => p.seller === SELLER), [db.products]);
  const rows = useMemo(() => sellerSubs(db, SELLER), [db]);
  const stats = useMemo(() => sellerStats(db, SELLER), [db]);
  const share = useMemo(() => sellerShares(db).find((x) => x.seller.id === SELLER)?.share ?? 0.2, [db]);
  return { db, seller, products, rows, stats, share };
}

/** Move one shipment to a new status and record it in its history. API: PATCH /seller/orders/{order}/shipments/{id} */
export function updateSub(orderId: string, subId: string, next: OrderStatus, extra: Partial<SubOrder> = {}) {
  setDb((d) => ({
    ...d,
    orders: d.orders.map((o) => {
      if (o.id !== orderId) return o;
      const subs = o.subs.map((s) => (s.id !== subId ? s : { ...s, ...extra, status: next, history: [...s.history, { status: next, at: new Date(NOW).toISOString() }] }));
      const allDone = subs.every((s) => s.status === "delivered");
      return { ...o, subs, paymentStatus: allDone && o.paymentStatus === "pending" ? ("collected" as const) : o.paymentStatus };
    }),
  }));
}

export const COURIERS = ["TCS", "Leopards", "M&P", "Trax", "PostEx"];

export const stockState = (n: number) => (n === 0 ? "out" : n <= 5 ? "low" : "ok");
export const stockLabel = (n: number) => (n === 0 ? "Sold out" : n <= 5 ? `Low: ${n} left` : `${n} in stock`);

export const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Product card styled like the storefront card. */
export function ProductCardPreview({ name, price, compareAt, image, isNew, shop, className }: { name: string; price: number; compareAt?: number; image?: string; isNew?: boolean; shop: string; className?: string }) {
  const off = compareAt && compareAt > price ? Math.round(((compareAt - price) / compareAt) * 100) : 0;
  return (
    <div className={cn("w-full max-w-[260px]", className)}>
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-gs-ivory">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="h-full w-full object-cover object-top" />
        ) : (
          <div className="grid h-full place-items-center px-6 text-center text-[12.5px] text-gs-faint">Your first photo shows here</div>
        )}
        <div className="absolute left-2.5 top-2.5 flex gap-1.5">
          {isNew && <span className="rounded-md bg-white px-2 py-1 text-[11px] font-semibold text-gs-ink shadow-sm">New</span>}
          {off > 0 && <span className="rounded-md bg-gs-pink px-2 py-1 text-[11px] font-semibold text-white shadow-sm">{off}% off</span>}
        </div>
      </div>
      <div className="mt-2.5 px-0.5">
        <p className="truncate text-[11.5px] text-gs-muted">{shop}</p>
        <p className="truncate text-[14px] font-medium text-gs-ink">{name || "Product name"}</p>
        <p className="mt-0.5 flex items-baseline gap-2 text-[14px]">
          <b className="font-semibold text-gs-ink">{money(price || 0)}</b>
          {off > 0 && <span className="text-[12.5px] text-gs-faint line-through">{money(compareAt!)}</span>}
        </p>
      </div>
    </div>
  );
}

export function productStatusTone(p: ProductRow) {
  return p.status;
}
