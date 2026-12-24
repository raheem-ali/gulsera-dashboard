"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Banknote, CheckCheck, Clock, Truck, Wallet } from "lucide-react";
import { patch, useDb } from "@/lib/db";
import type { Order } from "@/lib/types";
import { moneyShort, money, num, relTime } from "@/lib/utils";
import { orderStatus } from "@/lib/derive";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader, StatCard } from "@/components/ui/Surface";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ConfirmDialog } from "@/components/ui/Overlay";
import { StatusBadge, useToast, useDemoLoading } from "@/components/ui/Feedback";
import { Donut, CHART } from "@/components/charts/Charts";
import { stagger } from "@/components/ui/Bits";
import { logAudit } from "@/components/admin2/helpers";

const courierOf = (o: Order) => o.subs.find((s) => s.courier)?.courier ?? "Not shipped";

export default function PaymentsPage() {
  const db = useDb();
  const toast = useToast();
  const loading = useDemoLoading(450);
  const [batch, setBatch] = useState<string | null>(null);

  const live = db.orders.filter((o) => !["cancelled", "returned"].includes(orderStatus(o)));
  const sum = (f: (o: Order) => boolean) => live.filter(f).reduce((a, o) => a + o.total, 0);
  const collected = sum((o) => o.paymentStatus === "collected");
  const remitted = sum((o) => o.paymentStatus === "remitted");
  const pending = sum((o) => o.paymentStatus === "pending");

  const batches = useMemo(() => {
    const m = new Map<string, { courier: string; orders: Order[]; total: number }>();
    live.filter((o) => o.paymentStatus === "collected").forEach((o) => {
      const c = courierOf(o);
      const b = m.get(c) ?? { courier: c, orders: [], total: 0 };
      b.orders.push(o); b.total += o.total; m.set(c, b);
    });
    return [...m.values()].sort((a, b) => b.total - a.total);
  }, [live]);

  const remit = (ids: string[], label: string) => {
    ids.forEach((id) => patch("orders", id, { paymentStatus: "remitted" }));
    logAudit("Marked COD remitted", label);
    toast({ title: "Marked as remitted", body: `${ids.length} order${ids.length === 1 ? "" : "s"} reconciled.` });
  };

  const methodParts = [
    { name: "Cash on delivery", value: db.orders.filter((o) => o.payment === "cod").length, color: CHART.pink },
    { name: "Card on delivery", value: db.orders.filter((o) => o.payment === "card_on_delivery").length, color: CHART.burgundy },
  ];

  const columns: Column<Order>[] = [
    { key: "id", header: "Order", sortable: true, value: (o) => o.id, cell: (o) => <span><Link href={`/admin/orders/${o.id}`} onClick={(e) => e.stopPropagation()} className="font-semibold hover:text-gs-pink">{o.id}</Link><span className="block text-[12px] text-gs-muted">{relTime(o.createdAt)}</span></span> },
    { key: "customer", header: "Customer", hide: "sm", cell: (o) => <span>{o.customer.name}<span className="block text-[12px] text-gs-muted">{o.customer.city}</span></span> },
    { key: "method", header: "Method", hide: "md", cell: (o) => <StatusBadge status={o.payment} /> },
    { key: "courier", header: "Courier", hide: "lg", cell: (o) => courierOf(o) },
    { key: "total", header: "Amount", align: "right", sortable: true, value: (o) => o.total, cell: (o) => <span className="font-semibold tabular-nums">{money(o.total)}</span> },
    { key: "status", header: "Payment", cell: (o) => <StatusBadge status={o.paymentStatus} label={o.paymentStatus === "collected" ? "With courier" : undefined} /> },
  ];

  return (
    <div>
      <PageHeader title="Payments" description="Customers pay on delivery, so couriers hold the cash first. Reconcile each courier batch once it reaches Gulsera." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2  xl:grid-cols-4">
        <StatCard label="Cash with couriers" value={collected} format={moneyShort} icon={Truck} tone="pink" hint={`${live.filter((o) => o.paymentStatus === "collected").length} orders`} className="animate-fade-up" />
        <StatCard label="Remitted to Gulsera" value={remitted} format={moneyShort} icon={CheckCheck} tone="green" hint="reconciled" className="animate-fade-up" style={stagger(1)} />
        <StatCard label="Awaiting delivery" value={pending} format={moneyShort} icon={Clock} tone="amber" hint="not yet collected" className="animate-fade-up" style={stagger(2)} />
        <StatCard label="Total COD value" value={collected + remitted + pending} format={moneyShort} icon={Banknote} tone="rose" hint="live orders" className="animate-fade-up" style={stagger(3)} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Courier remittance batches" subtitle="Cash collected by each courier and not yet received." />
          {batches.length === 0 ? <p className="rounded-2xl bg-gs-greenSoft p-5 text-[14px] text-gs-green">Everything collected has been reconciled.</p> : (
            <ul className="grid grid-cols-1 gap-3  sm:grid-cols-2">
              {batches.map((b, i) => (
                <li key={b.courier} className="animate-fade-up rounded-2xl border border-gs-line p-4 transition hover:border-gs-blushDeep hover:shadow-card" style={stagger(i, 70)}>
                  <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-gs-blush text-gs-pink"><Truck className="h-5 w-5" strokeWidth={1.8} /></span><div><p className="text-[14.5px] font-semibold">{b.courier}</p><p className="text-[12px] text-gs-muted">{b.orders.length} parcels delivered</p></div></div>
                  <p className="mt-3 text-[22px] font-semibold tracking-tight tabular-nums">{money(b.total)}</p>
                  <Button size="sm" variant="soft" full className="mt-3" icon={<Wallet className="h-4 w-4" />} onClick={() => setBatch(b.courier)}>Mark batch remitted</Button>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title="Payment methods" subtitle="Share of all orders" />
          <Donut parts={methodParts} centerLabel="orders" size={170} />
          <ul className="mt-5 space-y-2.5">{methodParts.map((p) => <li key={p.name} className="flex items-center justify-between text-[13px]"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />{p.name}</span><b className="tabular-nums">{num(p.value)}</b></li>)}</ul>
        </Card>
      </div>

      <Card pad={false} className="mt-6 pt-5">
        <DataTable rows={live} columns={columns} rowKey={(o) => o.id} loading={loading} selectable pageSize={8} search={(o) => `${o.id} ${o.customer.name} ${o.customer.city}`} searchPlaceholder="Search orders"
          tabs={[{ key: "all", label: "All orders", match: () => true }, { key: "collected", label: "With courier", match: (o) => o.paymentStatus === "collected" }, { key: "pending", label: "Pending", match: (o) => o.paymentStatus === "pending" }, { key: "remitted", label: "Remitted", match: (o) => o.paymentStatus === "remitted" }]}
          filters={[{ key: "method", label: "Method", options: [{ value: "cod", label: "Cash on delivery" }, { value: "card_on_delivery", label: "Card on delivery" }], match: (o, v) => o.payment === v }]}
          bulk={(ids, clear) => { const ok = ids.filter((id) => db.orders.find((o) => o.id === id)?.paymentStatus === "collected"); return <Button size="sm" variant="soft" disabled={ok.length === 0} icon={<CheckCheck className="h-4 w-4" />} onClick={() => { remit(ok, `${ok.length} orders`); clear(); }}>Mark {ok.length} remitted</Button>; }}
          empty={{ icon: Wallet, title: "No payments found", text: "Orders that match this view will appear here." }} />
      </Card>

      <ConfirmDialog open={!!batch} onClose={() => setBatch(null)} confirmLabel="Mark remitted" title={`Mark ${batch} batch as remitted?`}
        text={`Confirm that the cash for ${batches.find((b) => b.courier === batch)?.orders.length ?? 0} parcels (${money(batches.find((b) => b.courier === batch)?.total ?? 0)}) has reached Gulsera's account.`}
        onConfirm={() => { const b = batches.find((x) => x.courier === batch); if (b) remit(b.orders.map((o) => o.id), `${b.courier} batch`); }} />
    </div>
  );
}
