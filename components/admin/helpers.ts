import { ME, commit } from "@/lib/db";
import { api } from "@/lib/api";
import type { OrderStatus } from "@/lib/types";

/** The server writes the audit log itself on every action. Kept so screens can still call it. */
export function logAudit(_action: string, _target: string) { /* recorded by Laravel */ }

const OUT = (s: OrderStatus) => (s === "placed" ? "new" : s);

/** Move one seller shipment to a new status. The server records its history. */
export function setSubStatus(_orderId: string, subId: string, status: OrderStatus) {
  const path = ME.role === "admin" ? `/admin/shipments/${subId}/status` : `/seller/orders/${subId}/status`;
  void commit(() => api("POST", path, { status: OUT(status) }));
}
