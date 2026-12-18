"use client";

import { useState } from "react";
import { Banknote, CheckCircle2, Clock, MoreHorizontal, Percent, RotateCcw, Send, Wallet } from "lucide-react";
import { patch, useDb } from "@/lib/db";
import type { Payout } from "@/lib/types";
import { fmtDate, money, moneyShort } from "@/lib/utils";
import { sellerName } from "@/lib/derive";
import { Button } from "@/components/ui/Button";
import { Card, PageHeader, StatCard } from "@/components/ui/Surface";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ConfirmDialog, Menu, type MenuItem } from "@/components/ui/Overlay";
import { Callout, StatusBadge, useToast, useDemoLoading } from "@/components/ui/Feedback";
import { stagger } from "@/components/ui/Bits";
import { logAudit } from "@/components/admin2/helpers";

type Action = "approve" | "paid" | "retry";
const COPY: Record<Action, { title: string; verb: string; to: Payout["status"]; done: string }> = {
  approve: { title: "Approve payout", verb: "Approve", to: "processing", done: "Payout approved and sent to the bank" },
  paid: { title: "Mark payout as paid", verb: "Mark paid", to: "paid", done: "Payout marked as paid" },
  retry: { title: "Retry payout", verb: "Retry", to: "processing", done: "Payout retried" },
};

export default function PayoutsPage() {
  const db = useDb();
  const toast = useToast();
  const loading = useDemoLoading(450);
  const [ask, setAsk] = useState<{ ids: string[]; action: Action } | null>(null);

  const total = (s: Payout["status"][]) => db.payouts.filter((p) => s.includes(p.status)).reduce((a, p) => a + p.amount, 0);
  const run = (ids: string[], action: Action) => {
    const c = COPY[action];
    ids.forEach((id) => patch("payouts", id, { status: c.to }));
    logAudit(c.title, ids.join(", "));
    toast({ title: c.done, body: `${ids.length} payout${ids.length === 1 ? "" : "s"} updated.` });
  };

  const columns: Column<Payout>[] = [
    { key: "id", header: "Payout", sortable: true, value: (p) => p.id, cell: (p) => <span><b className="font-semibold">{p.id}</b><span className="block text-[12px] text-gs-muted">{fmtDate(p.createdAt, { day: "numeric", month: "short" })}</span></span> },
    { key: "seller", header: "Seller", sortable: true, value: (p) => sellerName(db, p.seller), cell: (p) => sellerName(db, p.seller) },
    { key: "period", header: "Period", hide: "md", cell: (p) => <span>{p.period}<span className="block text-[12px] text-gs-muted">{p.orders} orders</span></span> },
    { key: "fee", header: "Commission", hide: "lg", align: "right", cell: (p) => <span className="tabular-nums text-gs-muted">{money(p.fee)}</span> },
    { key: "amount", header: "Payout", align: "right", sortable: true, value: (p) => p.amount, cell: (p) => <span className="font-semibold tabular-nums">{money(p.amount)}</span> },
    { key: "method", header: "Method", hide: "lg", cell: (p) => <span className="text-gs-muted">{p.method}</span> },
    { key: "status", header: "Status", cell: (p) => <StatusBadge status={p.status} /> },
    { key: "act", header: "", align: "right", cell: (p) => {
      const items: MenuItem[] = [];
      if (p.status === "pending") items.push({ label: "Approve payout", icon: <Send className="h-4 w-4" />, onClick: () => setAsk({ ids: [p.id], action: "approve" }) });
      if (p.status === "processing") items.push({ label: "Mark as paid", icon: <CheckCircle2 className="h-4 w-4" />, onClick: () => setAsk({ ids: [p.id], action: "paid" }) });
      if (p.status === "failed") items.push({ label: "Retry payout", icon: <RotateCcw className="h-4 w-4" />, onClick: () => setAsk({ ids: [p.id], action: "retry" }) });
      if (items.length === 0) return <span className="text-[12px] text-gs-faint">Done</span>;
      return <Menu label={`Actions for ${p.id}`} trigger={<span className="grid h-9 w-9 place-items-center rounded-xl hover:bg-gs-ivory"><MoreHorizontal className="h-5 w-5" /></span>} items={items} />;
    } },
  ];

  const askRows = ask ? db.payouts.filter((p) => ask.ids.includes(p.id)) : [];

  return (
    <div>
      <PageHeader title="Payouts" description="Money owed to sellers after delivery, minus Gulsera's commission." />
      <div className="mb-6"><Callout tone="info" title={`Payouts run ${db.settings.payoutSchedule.toLowerCase()}`}>Sellers with at least {money(db.settings.minPayout)} in delivered, remitted orders are included. Change the schedule in Settings.</Callout></div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2  xl:grid-cols-4">
        <StatCard label="Waiting for approval" value={total(["pending"])} format={moneyShort} icon={Clock} tone="amber" hint={`${db.payouts.filter((p) => p.status === "pending").length} payouts`} className="animate-fade-up" />
        <StatCard label="On the way" value={total(["processing"])} format={moneyShort} icon={Send} tone="sky" hint="with the bank" className="animate-fade-up" style={stagger(1)} />
        <StatCard label="Paid out" value={total(["paid"])} format={moneyShort} icon={Wallet} tone="green" hint="last 60 days" className="animate-fade-up" style={stagger(2)} />
        <StatCard label="Commission kept" value={db.payouts.reduce((a, p) => a + p.fee, 0)} format={moneyShort} icon={Percent} tone="pink" hint="Gulsera revenue" className="animate-fade-up" style={stagger(3)} />
      </div>

      <Card pad={false} className="mt-6 pt-5">
        <DataTable rows={db.payouts} columns={columns} rowKey={(p) => p.id} loading={loading} selectable pageSize={8} search={(p) => `${p.id} ${sellerName(db, p.seller)}`} searchPlaceholder="Search payouts"
          tabs={[{ key: "all", label: "All", match: () => true }, { key: "pending", label: "Pending", match: (p) => p.status === "pending" }, { key: "processing", label: "Processing", match: (p) => p.status === "processing" }, { key: "paid", label: "Paid", match: (p) => p.status === "paid" }, { key: "failed", label: "Failed", match: (p) => p.status === "failed" }]}
          filters={[{ key: "seller", label: "Seller", options: db.sellers.filter((s) => s.status === "active").map((s) => ({ value: s.id, label: s.name })), match: (p, v) => p.seller === v }]}
          bulk={(ids, clear) => { const ok = ids.filter((id) => db.payouts.find((p) => p.id === id)?.status === "pending"); return <Button size="sm" variant="soft" disabled={ok.length === 0} icon={<Banknote className="h-4 w-4" />} onClick={() => { setAsk({ ids: ok, action: "approve" }); clear(); }}>Approve {ok.length}</Button>; }}
          empty={{ icon: Wallet, title: "No payouts here", text: "Payouts that match this view will show up in this list." }} />
      </Card>

      <ConfirmDialog open={!!ask} onClose={() => setAsk(null)} title={ask ? COPY[ask.action].title : ""} confirmLabel={ask ? COPY[ask.action].verb : "Confirm"}
        text={ask ? `${askRows.length} payout${askRows.length === 1 ? "" : "s"} totalling ${money(askRows.reduce((a, p) => a + p.amount, 0))} ${askRows.length === 1 ? `for ${sellerName(db, askRows[0].seller)} ` : ""}will be updated. Sellers get a notification.` : ""}
        onConfirm={() => ask && run(ask.ids, ask.action)} />
    </div>
  );
}
