"use client";

import Link from "next/link";
import { useState } from "react";
import { Ban, Mail, MapPin, Phone, UserCheck, Users } from "lucide-react";
import { patch, useDb } from "@/lib/db";
import { orderStatus } from "@/lib/derive";
import { CITIES } from "@/lib/data/delivery";
import { fmtDate, money, num, relTime } from "@/lib/utils";
import type { Buyer } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Card, PageHeader, StatCard } from "@/components/ui/Surface";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { StatusBadge, useDemoLoading, useToast } from "@/components/ui/Feedback";
import { Avatar, KeyValue, stagger } from "@/components/ui/Bits";
import { Drawer } from "@/components/ui/Overlay";
import { logAudit } from "@/components/admin/helpers";

export default function AdminBuyers() {
  const db = useDb();
  const toast = useToast();
  const loading = useDemoLoading();
  const [open, setOpen] = useState<string | null>(null);
  const orders = (b: Buyer) => db.orders.filter((o) => o.buyerId === b.id);
  const spent = (b: Buyer) => orders(b).filter((o) => !["cancelled", "returned"].includes(orderStatus(o))).reduce((n, o) => n + o.total, 0);
  const cur = db.buyers.find((b) => b.id === open);

  const columns: Column<Buyer>[] = [
    { key: "name", header: "Buyer", sortable: true, value: (b) => b.name, cell: (b) => <span className="flex items-center gap-3"><Avatar name={b.name} size={36} /><span><span className="block font-semibold">{b.name}</span><span className="block text-[12px] text-gs-muted">{b.email}</span></span></span> },
    { key: "city", header: "City", hide: "md", sortable: true, value: (b) => b.city, cell: (b) => b.city },
    { key: "orders", header: "Orders", hide: "sm", align: "right", sortable: true, value: (b) => orders(b).length, cell: (b) => <span className="tabular-nums">{orders(b).length}</span> },
    { key: "spent", header: "Spent", hide: "md", align: "right", sortable: true, value: (b) => spent(b), cell: (b) => <span className="font-semibold tabular-nums">{money(spent(b))}</span> },
    { key: "joined", header: "Joined", hide: "lg", sortable: true, value: (b) => b.joined, cell: (b) => <span className="text-gs-muted">{fmtDate(b.joined, { month: "short", year: "numeric" })}</span> },
    { key: "status", header: "Status", align: "right", cell: (b) => <StatusBadge status={b.status} /> },
  ];
  const toggle = (b: Buyer) => {
    const next = b.status === "active" ? "blocked" : "active";
    patch("buyers", b.id, { status: next });
    logAudit(next === "blocked" ? "Blocked buyer" : "Unblocked buyer", b.name);
    toast({ title: next === "blocked" ? `${b.name} is blocked` : `${b.name} can order again`, tone: next === "blocked" ? "info" : "success" });
  };

  return (
    <div>
      <PageHeader title="Buyers" description="Shoppers who have created a Gulsera account." />
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Buyers" value={db.buyers.length} format={num} icon={Users} tone="pink" className="animate-fade-up" style={stagger(0)} />
        <StatCard label="Active" value={db.buyers.filter((b) => b.status === "active").length} format={num} icon={UserCheck} tone="green" className="animate-fade-up" style={stagger(1)} />
        <StatCard label="Subscribed to emails" value={db.buyers.filter((b) => b.marketing).length} format={num} icon={Mail} tone="sky" className="animate-fade-up" style={stagger(2)} />
        <StatCard label="Blocked" value={db.buyers.filter((b) => b.status === "blocked").length} format={num} icon={Ban} tone="rose" className="animate-fade-up" style={stagger(3)} />
      </div>
      <Card pad={false} className="pt-5">
        <DataTable rows={db.buyers} columns={columns} rowKey={(b) => b.id} loading={loading} onRowClick={(b) => setOpen(b.id)} search={(b) => `${b.name} ${b.email} ${b.phone} ${b.city}`} searchPlaceholder="Search name, email or phone"
          tabs={[{ key: "all", label: "All", match: () => true }, { key: "active", label: "Active", match: (b) => b.status === "active" }, { key: "blocked", label: "Blocked", match: (b) => b.status === "blocked" }]}
          filters={[{ key: "city", label: "City", options: CITIES.map((c) => ({ value: c, label: c })), match: (b, v) => b.city === v }]} />
      </Card>

      <Drawer open={!!cur} onClose={() => setOpen(null)} title={cur?.name ?? ""} subtitle={cur?.email}
        footer={cur && <div className="flex justify-end"><Button variant={cur.status === "active" ? "danger" : "primary"} icon={<Ban className="h-4 w-4" />} onClick={() => toggle(cur)}>{cur.status === "active" ? "Block buyer" : "Unblock buyer"}</Button></div>}>
        {cur && (
          <div className="space-y-6">
            <div className="flex items-center gap-4"><Avatar name={cur.name} size={60} /><div><StatusBadge status={cur.status} /><p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-gs-muted"><MapPin className="h-3.5 w-3.5" />{cur.city}</p><p className="flex items-center gap-1.5 text-[13px] text-gs-muted"><Phone className="h-3.5 w-3.5" />{cur.phone}</p></div></div>
            <KeyValue rows={[["Joined", fmtDate(cur.joined)], ["Orders", String(orders(cur).length)], ["Total spent", money(spent(cur))], ["Marketing emails", cur.marketing ? "Subscribed" : "Opted out"]]} />
            <div>
              <h3 className="mb-2 text-[13px] font-semibold text-gs-muted">Recent orders</h3>
              {orders(cur).length === 0 ? <p className="text-[13.5px] text-gs-muted">No orders yet.</p> : (
                <ul className="divide-y divide-gs-line">
                  {orders(cur).slice(0, 5).map((o) => (
                    <li key={o.id}><Link href={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:text-gs-pink"><span><span className="block text-[14px] font-medium">{o.id}</span><span className="block text-[12px] text-gs-muted">{relTime(o.createdAt)}</span></span><span className="flex items-center gap-3"><span className="text-[13.5px] font-semibold tabular-nums">{money(o.total)}</span><StatusBadge status={orderStatus(o)} /></span></Link></li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
