"use client";

import { useRouter } from "next/navigation";
import { CheckCircle2, Download, PackageCheck, Truck, XCircle } from "lucide-react";
import { useDb } from "@/lib/db";
import { orderStatus } from "@/lib/derive";
import { CITIES } from "@/lib/data/delivery";
import { money, relTime } from "@/lib/utils";
import type { Order } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Card, PageHeader, StatCard } from "@/components/ui/Surface";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { StatusBadge, useDemoLoading, useToast } from "@/components/ui/Feedback";
import { Avatar, Thumb, stagger } from "@/components/ui/Bits";
import { logAudit, setSubStatus } from "@/components/admin/helpers";

export default function AdminOrders() {
  const db = useDb();
  const router = useRouter();
  const toast = useToast();
  const loading = useDemoLoading();
  const st = (o: Order) => orderStatus(o);
  const count = (f: (o: Order) => boolean) => db.orders.filter(f).length;

  const columns: Column<Order>[] = [
    { key: "id", header: "Order", sortable: true, value: (o) => o.createdAt, cell: (o) => <div><p className="font-semibold">{o.id}</p><p className="text-[12px] text-gs-muted">{relTime(o.createdAt)}</p></div> },
    { key: "cust", header: "Customer", cell: (o) => <span className="flex items-center gap-2.5"><Avatar name={o.customer.name} size={32} /><span><span className="block font-medium">{o.customer.name}</span><span className="block text-[12px] text-gs-muted">{o.customer.city}</span></span></span> },
    { key: "items", header: "Items", hide: "md", cell: (o) => <span className="flex -space-x-2">{o.subs.flatMap((s) => s.lines).slice(0, 3).map((l, i) => <Thumb key={i} src={l.image} className="h-10 w-8 !rounded-lg ring-2 ring-white" />)}</span> },
    { key: "shops", header: "Shops", hide: "lg", cell: (o) => <span className="text-[13px]">{o.subs.map((s) => db.sellers.find((x) => x.id === s.seller)?.name).join(", ")}</span> },
    { key: "pay", header: "Payment", hide: "md", cell: (o) => <div className="space-y-1"><StatusBadge status={o.payment} /><div><StatusBadge status={o.paymentStatus} /></div></div> },
    { key: "total", header: "Total", align: "right", sortable: true, value: (o) => o.total, cell: (o) => <span className="font-semibold tabular-nums">{money(o.total)}</span> },
    { key: "status", header: "Status", align: "right", cell: (o) => <StatusBadge status={st(o)} /> },
  ];

  return (
    <div>
      <PageHeader title="Orders" description="Every order across all shops. A cart with items from several boutiques becomes one order with a shipment per shop."
        actions={<Button variant="secondary" icon={<Download className="h-4 w-4" />} onClick={() => toast({ title: "Export started", body: "We will email the CSV shortly.", tone: "info" })}>Export</Button>} />
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="To confirm" value={count((o) => st(o) === "placed")} format={String} icon={PackageCheck} tone="amber" hint="waiting for shops" className="animate-fade-up" style={stagger(0)} />
        <StatCard label="In transit" value={count((o) => st(o) === "shipped")} format={String} icon={Truck} tone="pink" hint="with couriers" className="animate-fade-up" style={stagger(1)} />
        <StatCard label="Delivered" value={count((o) => st(o) === "delivered")} format={String} icon={CheckCircle2} tone="green" hint="latest sample" className="animate-fade-up" style={stagger(2)} />
        <StatCard label="Cancelled or returned" value={count((o) => ["cancelled", "returned"].includes(st(o)))} format={String} icon={XCircle} tone="rose" hint="latest sample" className="animate-fade-up" style={stagger(3)} />
      </div>
      <Card pad={false} className="pt-5">
        <DataTable rows={db.orders} columns={columns} rowKey={(o) => o.id} loading={loading} selectable pageSize={10} onRowClick={(o) => router.push(`/admin/orders/${o.id}`)}
          search={(o) => `${o.id} ${o.customer.name} ${o.customer.phone} ${o.customer.city}`} searchPlaceholder="Search order, name or phone"
          tabs={[
            { key: "all", label: "All", match: () => true },
            { key: "new", label: "New", match: (o) => st(o) === "placed" },
            { key: "processing", label: "Processing", match: (o) => ["confirmed", "packed"].includes(st(o)) },
            { key: "shipped", label: "Shipped", match: (o) => st(o) === "shipped" },
            { key: "delivered", label: "Delivered", match: (o) => st(o) === "delivered" },
            { key: "closed", label: "Cancelled", match: (o) => ["cancelled", "returned"].includes(st(o)) },
          ]}
          filters={[
            { key: "pay", label: "Payment", options: [{ value: "cod", label: "Cash on delivery" }, { value: "card_on_delivery", label: "Card on delivery" }], match: (o, v) => o.payment === v },
            { key: "city", label: "City", options: CITIES.map((c) => ({ value: c, label: c })), match: (o, v) => o.customer.city === v },
          ]}
          bulk={(ids, clear) => (
            <Button size="sm" variant="secondary" onClick={() => {
              db.orders.filter((o) => ids.includes(o.id)).forEach((o) => o.subs.filter((s) => s.status === "placed").forEach((s) => setSubStatus(o.id, s.id, "confirmed")));
              logAudit("Confirmed orders in bulk", `${ids.length} orders`);
              toast({ title: "Orders confirmed", body: `${ids.length} selected orders were moved forward.` });
              clear();
            }}>Confirm new orders</Button>
          )} />
      </Card>
    </div>
  );
}
