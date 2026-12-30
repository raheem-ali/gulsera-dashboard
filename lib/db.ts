"use client";

// Client cache of the signed-in user's live data. It starts empty and is filled
// from the Laravel API by lib/live.ts. Pages read it with useDb().

import { useSyncExternalStore } from "react";
import type { DB, Role } from "@/lib/types";
import { api } from "@/lib/api";
import { write } from "@/lib/sync";
import { loadLive } from "@/lib/live";

export const emptyDb = (): DB => ({
  sellers: [], buyers: [], products: [], orders: [], reviews: [], returns: [], payouts: [], tickets: [], coupons: [], notices: { admin: [], seller: [], buyer: [] },
  audit: [], staff: [], slides: [], campaigns: [], subscribers: [], categories: [], subcategories: [], occasions: [], collections: [], addresses: [], cities: [], couriers: [], saved: [],
  settings: { siteName: "Gulsera", supportEmail: "", currency: "PKR", defaultCommission: 10, cod: true, cardOnDelivery: true, jazzcash: false, easypaisa: false, autoApproveProducts: false, payoutSchedule: "", minPayout: 5000, returnWindowDays: 7, codFee: 0 },
});

/** Ids of the signed-in user, set by AuthProvider. buyer = user id, seller = shop slug. */
export const ME = { buyer: "", seller: "", role: "buyer" as Role };

let loaded = false;
export const useLoaded = () => useSyncExternalStore(subscribe, () => loaded, () => false);
export function markLoaded(v: boolean) { loaded = v; listeners.forEach((l) => l()); }

let state: DB = emptyDb();
export function resetDb() { state = emptyDb(); loaded = false; listeners.forEach((l) => l()); }
const listeners = new Set<() => void>();

export const getDb = () => state;
export const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export function useDb(): DB {
  return useSyncExternalStore(subscribe, getDb, getDb);
}
export function setDb(fn: (d: DB) => DB) {
  state = fn(state);
  listeners.forEach((l) => l());
}

type Tables = { [K in keyof DB]: DB[K] extends Array<infer T> ? (T extends { id: string } ? K : never) : never }[keyof DB];

/** Tell the screen something failed. ToastProvider listens for this. */
const fail = (e: unknown) => window.dispatchEvent(new CustomEvent("gs-api-error", { detail: e instanceof Error ? e.message : "Something went wrong." }));

/** Save a change on the server, then reload so the screen shows exactly what was saved. */
export async function commit(job: () => Promise<unknown>) {
  try { await job(); } catch (e) { fail(e); }
  await loadLive(ME.role).catch(fail);
}

/** Change one row. Shows at once, saves in the background. API: see lib/sync.ts */
export function patch<K extends Tables>(table: K, id: string, change: Partial<DB[K][number]> | ((row: DB[K][number]) => Partial<DB[K][number]>)) {
  const prev = (state[table] as { id: string }[]).find((r) => r.id === id);
  const data = typeof change === "function" ? (change as (r: unknown) => object)(prev) : change;
  setDb((d) => ({ ...d, [table]: (d[table] as { id: string }[]).map((r) => (r.id === id ? { ...r, ...data } : r)) }));
  void commit(() => write("patch", table, id, prev as never, data));
}
/** Add a row. The server assigns the real id. */
export function add<K extends Tables>(table: K, row: DB[K][number]) {
  if (table !== "audit") setDb((d) => ({ ...d, [table]: [row, ...(d[table] as unknown[])] }));
  void commit(() => write("add", table, (row as { id: string }).id, undefined, row as never));
}
/** Remove a row. */
export function remove<K extends Tables>(table: K, id: string) {
  const prev = (state[table] as { id: string }[]).find((r) => r.id === id);
  setDb((d) => ({ ...d, [table]: (d[table] as { id: string }[]).filter((r) => r.id !== id) }));
  void commit(() => write("remove", table, id, prev as never, {}));
}
export const uid = (p = "x") => `${p}${Math.random().toString(36).slice(2, 8)}`;
export function markNoticesRead(role: Role) {
  setDb((d) => ({ ...d, notices: { ...d.notices, [role]: d.notices[role].map((n) => ({ ...n, unread: false })) } }));
  void commit(() => api("POST", "/notifications/read", {}));
}
