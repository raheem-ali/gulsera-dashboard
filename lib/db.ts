"use client";

// In-memory demo database. Pages read it with useDb() and change it with the
// helpers below. In phase 2 each helper becomes a Laravel API call and useDb()
// becomes a fetch; the page code does not need to change shape.

import { useSyncExternalStore } from "react";
import { seedDb, type DB } from "@/lib/data/mock";

let state: DB = seedDb();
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

/** Merge changes into one row. API: PATCH /{table}/{id} */
export function patch<K extends Tables>(table: K, id: string, change: Partial<DB[K][number]> | ((row: DB[K][number]) => Partial<DB[K][number]>)) {
  setDb((d) => ({
    ...d,
    [table]: (d[table] as { id: string }[]).map((r) => (r.id === id ? { ...r, ...(typeof change === "function" ? (change as (r: unknown) => object)(r) : change) } : r)),
  }));
}
/** Add a row at the top. API: POST /{table} */
export function add<K extends Tables>(table: K, row: DB[K][number]) {
  setDb((d) => ({ ...d, [table]: [row, ...(d[table] as unknown[])] }));
}
/** Remove a row. API: DELETE /{table}/{id} */
export function remove<K extends Tables>(table: K, id: string) {
  setDb((d) => ({ ...d, [table]: (d[table] as { id: string }[]).filter((r) => r.id !== id) }));
}
export function setSetting<K extends keyof DB["settings"]>(k: K, v: DB["settings"][K]) {
  setDb((d) => ({ ...d, settings: { ...d.settings, [k]: v } }));
}
export function markNoticesRead(role: "admin" | "seller" | "buyer") {
  setDb((d) => ({ ...d, notices: { ...d.notices, [role]: d.notices[role].map((n) => ({ ...n, unread: false })) } }));
}
export const uid = (p = "x") => `${p}${Math.random().toString(36).slice(2, 8)}`;
