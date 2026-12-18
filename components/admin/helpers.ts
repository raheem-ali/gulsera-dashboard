import { add, setDb, uid } from "@/lib/db";
import { NOW } from "@/lib/utils";
import type { OrderStatus } from "@/lib/types";

/** Record an admin action in the audit log. API: POST /admin/audit (the backend should do this itself). */
export function logAudit(action: string, target: string) {
  add("audit", { id: uid("a"), actor: "Amina Rahman", role: "Super admin", action, target, at: new Date(NOW).toISOString(), ip: "39.40.12.100" });
}

/** Move one seller shipment to a new status and record it in its history. API: PATCH /admin/orders/{order}/shipments/{sub} */
export function setSubStatus(orderId: string, subId: string, status: OrderStatus) {
  setDb((d) => ({
    ...d,
    orders: d.orders.map((o) => {
      if (o.id !== orderId) return o;
      const subs = o.subs.map((s) => (s.id === subId ? { ...s, status, history: [...s.history, { status, at: new Date(NOW).toISOString() }] } : s));
      const allDone = subs.every((s) => s.status === "delivered");
      return { ...o, subs, paymentStatus: allDone && o.paymentStatus === "pending" ? "collected" : o.paymentStatus };
    }),
  }));
}
