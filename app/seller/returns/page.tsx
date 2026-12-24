"use client";

import { ME } from "@/lib/db";
import { useState } from "react";
import { CheckCircle2, PackageCheck, RotateCcw, Undo2, XCircle } from "lucide-react";
import { patch } from "@/lib/db";
import { fmtDate, money, num, relTime } from "@/lib/utils";
import type { ReturnRequest } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Card, PageHeader, StatCard } from "@/components/ui/Surface";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Skeleton, StatusBadge, useDemoLoading, useToast } from "@/components/ui/Feedback";
import { Drawer, ConfirmDialog } from "@/components/ui/Overlay";
import { Avatar, KeyValue, Thumb, stagger } from "@/components/ui/Bits";
import { useMine } from "@/components/seller/common";

const STEPS: ReturnRequest["status"][] = ["requested", "approved", "received", "refunded"];
const NEXT: Partial<Record<ReturnRequest["status"], { to: ReturnRequest["status"]; label: string; done: string }>> = {
  requested: { to: "approved", label: "Approve request", done: "Request approved" },
  approved: { to: "received", label: "Mark as received", done: "Marked as received" },
  received: { to: "refunded", label: "Refund customer", done: "Refund issued" },
};

export default function SellerReturns() {
  const { db } = useMine();
  const toast = useToast();
  const loading = useDemoLoading(450);
  const [open, setOpen] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const rows = db.returns.filter((r) => r.seller === ME.seller);
  const cur = rows.find((r) => r.id === open);

  const advance = (r: ReturnRequest) => { const n = NEXT[r.status]; if (!n) return; patch("returns", r.id, { status: n.to }); toast({ title: n.done, body: `${r.id} · ${r.buyerName}` }); };

  const cols: Column<ReturnRequest>[] = [
    { key: "id", header: "Request", sortable: true, value: (r) => r.id, cell: (r) => <div><p className="font-semibold">{r.id}</p><p className="text-[12px] text-gs-muted">{relTime(r.createdAt)}</p></div> },
    { key: "item", header: "Item", cell: (r) => <div className="flex items-center gap-3"><Thumb src={r.image} className="h-12 w-9" /><div className="min-w-0"><p className="max-w-[200px] truncate font-medium">{r.productName}</p><p className="text-[12px] text-gs-muted">{r.reason}</p></div></div> },
    { key: "buyer", header: "Customer", hide: "md", cell: (r) => <span className="flex items-center gap-2"><Avatar name={r.buyerName} size={28} />{r.buyerName}</span> },
    { key: "type", header: "Type", hide: "lg", cell: (r) => <span className="capitalize">{r.type}</span> },
    { key: "amount", header: "Amount", align: "right", sortable: true, value: (r) => r.amount, cell: (r) => <span className="font-semibold tabular-nums">{money(r.amount)}</span> },
    { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div>
      <PageHeader title="Returns and exchanges" description="Shoppers can return within the return window. Approve fairly and refund quickly to protect your rating." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2  xl:grid-cols-4">
        {loading ? [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[112px] rounded-3xl" />) : <>
          <StatCard label="Waiting for you" value={rows.filter((r) => r.status === "requested").length} format={num} hint="to approve or reject" icon={RotateCcw} tone="amber" className="animate-fade-up" />
          <StatCard label="In progress" value={rows.filter((r) => ["approved", "received"].includes(r.status)).length} format={num} hint="approved or received" icon={PackageCheck} tone="sky" style={stagger(1, 60)} className="animate-fade-up" />
          <StatCard label="Refunded" value={rows.filter((r) => r.status === "refunded").reduce((n, r) => n + r.amount, 0)} format={money} hint="all time" icon={Undo2} tone="green" style={stagger(2, 60)} className="animate-fade-up" />
          <StatCard label="Rejected" value={rows.filter((r) => r.status === "rejected").length} format={num} hint="requests" icon={XCircle} tone="rose" style={stagger(3, 60)} className="animate-fade-up" />
        </>}
      </div>
      <Card pad={false} className="mt-6 pt-5 md:pt-6">
        <DataTable rows={rows} rowKey={(r) => r.id} columns={cols} loading={loading} onRowClick={(r) => setOpen(r.id)} search={(r) => `${r.id} ${r.productName} ${r.buyerName} ${r.orderId}`} searchPlaceholder="Search requests"
          tabs={[{ key: "all", label: "All", match: () => true }, { key: "requested", label: "New", match: (r) => r.status === "requested" }, { key: "active", label: "In progress", match: (r) => ["approved", "received"].includes(r.status) }, { key: "done", label: "Closed", match: (r) => ["refunded", "rejected"].includes(r.status) }]}
          empty={{ icon: RotateCcw, title: "No returns", text: "When a shopper asks to return or exchange an item, it will show up here." }} />
      </Card>

      <Drawer open={!!cur} onClose={() => setOpen(null)} title={cur ? `${cur.type === "exchange" ? "Exchange" : "Return"} ${cur.id}` : ""} subtitle={cur ? `Order ${cur.orderId} · ${fmtDate(cur.createdAt)}` : undefined}
        footer={cur && (NEXT[cur.status] || cur.status === "requested") ? (
          <div className="flex justify-end gap-2.5">
            {cur.status === "requested" && <Button variant="danger" onClick={() => setRejecting(true)}>Reject</Button>}
            {NEXT[cur.status] && <Button icon={<CheckCircle2 className="h-4 w-4" />} onClick={() => advance(cur)}>{NEXT[cur.status]!.label}</Button>}
          </div>
        ) : undefined}>
        {cur && (
          <div className="space-y-6">
            <div className="flex gap-4"><Thumb src={cur.image} className="h-24 w-[76px]" /><div><p className="text-[15px] font-semibold">{cur.productName}</p><p className="mt-1 text-[13px] text-gs-muted">Reason: {cur.reason}</p><div className="mt-2"><StatusBadge status={cur.status} /></div></div></div>
            {cur.note && <p className="rounded-2xl bg-gs-ivory p-4 text-[13.5px] text-gs-muted">“{cur.note}”</p>}
            <ol className="flex items-center">
              {STEPS.map((s, i) => { const idx = STEPS.indexOf(cur.status); const on = cur.status !== "rejected" && i <= idx; return (
                <li key={s} className="flex flex-1 items-center last:flex-none"><span className="flex flex-col items-center gap-1.5"><span className={`grid h-7 w-7 place-items-center rounded-full border-2 text-[11px] font-bold ${on ? "border-gs-pink bg-gs-pink text-white" : "border-gs-border text-gs-faint"}`}>{i + 1}</span><span className={`text-[11.5px] capitalize ${on ? "text-gs-ink" : "text-gs-faint"}`}>{s}</span></span>{i < STEPS.length - 1 && <span className={`mx-1 mb-5 h-0.5 flex-1 rounded ${on && i < idx ? "bg-gs-pink" : "bg-gs-border"}`} />}</li>
              ); })}
            </ol>
            <KeyValue rows={[["Customer", cur.buyerName], ["Refund amount", money(cur.amount)], ["Type", cur.type === "exchange" ? "Exchange for another size" : "Return for refund"], ["Return window", `${db.settings.returnWindowDays} days after delivery`]]} />
          </div>
        )}
      </Drawer>
      <ConfirmDialog open={rejecting} onClose={() => setRejecting(false)} danger title="Reject this request?" text="The customer will be told their request was declined. Only reject if the item is outside the return policy or was used." confirmLabel="Reject request"
        onConfirm={() => { if (cur) { patch("returns", cur.id, { status: "rejected" }); toast({ title: "Request rejected", tone: "info" }); } }} />
    </div>
  );
}
