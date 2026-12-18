"use client";

import { useState } from "react";
import { CheckCircle2, Clock, RotateCcw, Undo2 } from "lucide-react";
import { patch, useDb } from "@/lib/db";
import { money, moneyShort, num, relTime } from "@/lib/utils";
import type { ReturnRequest, ReturnStatus } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Card, PageHeader, StatCard } from "@/components/ui/Surface";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge, StatusBadge, useDemoLoading, useToast } from "@/components/ui/Feedback";
import { Drawer } from "@/components/ui/Overlay";
import { KeyValue, Thumb, stagger } from "@/components/ui/Bits";
import { logAudit } from "@/components/admin/helpers";

const FLOW: ReturnStatus[] = ["requested", "approved", "received", "refunded"];

export default function AdminReturns() {
  const db = useDb();
  const toast = useToast();
  const loading = useDemoLoading();
  const [open, setOpen] = useState<string | null>(null);
  const cur = db.returns.find((r) => r.id === open);
  const shop = (id: string) => db.sellers.find((s) => s.id === id)?.name ?? id;
  const move = (r: ReturnRequest, status: ReturnStatus, msg: string) => { patch("returns", r.id, { status }); logAudit(msg, r.id); toast({ title: msg, body: `${r.id} · ${r.productName}`, tone: status === "rejected" ? "info" : "success" }); };

  const columns: Column<ReturnRequest>[] = [
    { key: "id", header: "Request", sortable: true, value: (r) => r.createdAt, cell: (r) => <div><p className="font-semibold">{r.id}</p><p className="text-[12px] text-gs-muted">{relTime(r.createdAt)}</p></div> },
    { key: "item", header: "Item", cell: (r) => <span className="flex items-center gap-3"><Thumb src={r.image} className="h-12 w-9" /><span className="min-w-0"><span className="block max-w-[220px] truncate font-medium">{r.productName}</span><span className="block text-[12px] text-gs-muted">{r.orderId} · {r.buyerName}</span></span></span> },
    { key: "shop", header: "Shop", hide: "lg", cell: (r) => shop(r.seller) },
    { key: "reason", header: "Reason", hide: "md", cell: (r) => <span className="text-gs-muted">{r.reason}</span> },
    { key: "type", header: "Type", hide: "md", cell: (r) => <Badge tone={r.type === "exchange" ? "sky" : "gray"} dot={false}>{r.type === "exchange" ? "Exchange" : "Return"}</Badge> },
    { key: "amt", header: "Amount", align: "right", sortable: true, value: (r) => r.amount, cell: (r) => <span className="font-semibold tabular-nums">{money(r.amount)}</span> },
    { key: "status", header: "Status", align: "right", cell: (r) => <StatusBadge status={r.status} /> },
  ];
  const n = (s: ReturnStatus) => db.returns.filter((r) => r.status === s).length;
  const refunded = db.returns.filter((r) => r.status === "refunded").reduce((a, r) => a + r.amount, 0);

  return (
    <div>
      <PageHeader title="Returns" description={`Shoppers can return or exchange within ${db.settings.returnWindowDays} days of delivery. Step in when a shop and a buyer disagree.`} />
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Waiting for a decision" value={n("requested")} format={num} icon={Clock} tone="amber" className="animate-fade-up" style={stagger(0)} />
        <StatCard label="In progress" value={n("approved") + n("received")} format={num} icon={RotateCcw} tone="pink" className="animate-fade-up" style={stagger(1)} />
        <StatCard label="Refunded" value={refunded} format={moneyShort} icon={CheckCircle2} tone="green" className="animate-fade-up" style={stagger(2)} />
        <StatCard label="Rejected" value={n("rejected")} format={num} icon={Undo2} tone="rose" className="animate-fade-up" style={stagger(3)} />
      </div>
      <Card pad={false} className="pt-5">
        <DataTable rows={db.returns} columns={columns} rowKey={(r) => r.id} loading={loading} onRowClick={(r) => setOpen(r.id)} search={(r) => `${r.id} ${r.orderId} ${r.productName} ${r.buyerName}`} searchPlaceholder="Search request, order or buyer"
          tabs={[{ key: "all", label: "All", match: () => true }, ...(["requested", "approved", "received", "refunded", "rejected"] as ReturnStatus[]).map((s) => ({ key: s, label: s[0].toUpperCase() + s.slice(1), match: (r: ReturnRequest) => r.status === s }))]}
          empty={{ icon: RotateCcw, title: "No return requests", text: "Requests from shoppers will appear here." }} />
      </Card>

      <Drawer open={!!cur} onClose={() => setOpen(null)} title={cur?.id ?? ""} subtitle={cur ? `${cur.type === "exchange" ? "Exchange" : "Return"} for ${cur.orderId}` : ""}
        footer={cur && !["refunded", "rejected"].includes(cur.status) && (
          <div className="flex flex-wrap justify-end gap-2.5">
            <Button variant="danger" onClick={() => move(cur, "rejected", "Rejected return")}>Reject</Button>
            {cur.status === "requested" && <Button onClick={() => move(cur, "approved", "Approved return")}>Approve</Button>}
            {cur.status === "approved" && <Button onClick={() => move(cur, "received", "Marked return received")}>Mark received</Button>}
            {cur.status === "received" && <Button onClick={() => move(cur, "refunded", "Refunded buyer")}>Refund {money(cur.amount)}</Button>}
          </div>
        )}>
        {cur && (
          <div className="space-y-5">
            <div className="flex items-center gap-4 rounded-2xl bg-gs-ivory p-3.5"><Thumb src={cur.image} className="h-20 w-16" /><div><p className="font-semibold">{cur.productName}</p><p className="text-[13px] text-gs-muted">{shop(cur.seller)}</p><p className="mt-1 text-[14px] font-semibold">{money(cur.amount)}</p></div></div>
            <ol className="flex items-center">
              {FLOW.map((s, i) => { const done = cur.status !== "rejected" && FLOW.indexOf(cur.status) >= i; return (
                <li key={s} className="flex flex-1 items-center last:flex-none"><span className="flex flex-col items-center gap-1.5"><span className={`grid h-7 w-7 place-items-center rounded-full text-[12px] font-bold ${done ? "bg-gs-pink text-white" : "bg-gs-ivory text-gs-faint"}`}>{i + 1}</span><span className={`text-[11.5px] ${done ? "font-medium text-gs-ink" : "text-gs-faint"}`}>{s[0].toUpperCase() + s.slice(1)}</span></span>{i < FLOW.length - 1 && <span className={`mx-2 mb-5 h-0.5 flex-1 rounded ${done && FLOW.indexOf(cur.status) > i ? "bg-gs-pink" : "bg-gs-border"}`} />}</li>
              ); })}
            </ol>
            {cur.status === "rejected" && <p className="rounded-xl bg-gs-redSoft p-3 text-[13px] text-gs-red">This request was rejected.</p>}
            <KeyValue rows={[["Buyer", cur.buyerName], ["Reason", cur.reason], ["Requested", relTime(cur.createdAt)], ["Order", cur.orderId]]} />
            {cur.note && <p className="rounded-xl bg-gs-amberSoft p-3 text-[13px] text-gs-amber">Buyer note: {cur.note}</p>}
          </div>
        )}
      </Drawer>
    </div>
  );
}
