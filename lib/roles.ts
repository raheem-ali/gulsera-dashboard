"use client";

import { useEffect, useState } from "react";
import { get } from "@/lib/api";

export type Roles = { matrix: Record<string, string[]>; mine: string[] };

export function useRoles(enabled = true) {
  const [roles, setRoles] = useState<Roles | null>(null);
  useEffect(() => { if (enabled) get<Roles>("/admin/roles").then(setRoles).catch(() => {}); }, [enabled]);
  return [roles, setRoles] as const;
}

const PAGES: [string, string][] = [
  ["orders", "orders"], ["returns", "orders"], ["sellers", "users"], ["buyers", "users"], ["products", "products"], ["catalogue", "products"],
  ["reviews", "products"], ["homepage", "homepage"], ["marketing", "homepage"], ["payments", "payments"], ["payouts", "payments"],
  ["reports", "reports"], ["support", "support"], ["delivery", "staff"], ["staff", "staff"], ["audit", "staff"], ["settings", "staff"],
];
export const canOpen = (href: string, mine: string[]) => {
  const area = PAGES.find(([p]) => href.split("/")[2] === p)?.[1];
  return !area || mine.includes(area);
};
