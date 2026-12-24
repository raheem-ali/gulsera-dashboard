"use client";

import { ME } from "@/lib/db";
import { useState } from "react";
import { ArrowDownToLine, Banknote, Clock, Download, Landmark, Wallet } from "lucide-react";
import { add, uid } from "@/lib/db";
import { NOW, fmtDate, money, moneyShort, num } from "@/lib/utils";
import type { Payout } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { BrandPanel, Card, CardHeader, PageHeader, StatCard } from "@/components/ui/Surface";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Field, Input } from "@/components/ui/Form";
import { Modal } from "@/components/ui/Overlay";
import { KeyValue } from "@/components/ui/Bits";
import { Skeleton, StatusBadge, useDemoLoading, useToast } from "@/components/ui/Feedback";
import { Donut, CHART } from "@/components/charts/Charts";
import { useMine } from "@/components/seller/common";

export default function SellerEarnings() {
  const { db, seller, stats } = useMine();
  const toast = useToast();
  const loading = useDemoLoading(450);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const mine = db.payouts.filter((p) => p.seller === ME.seller);
  const paid = mine.filter((p) => p.status === "paid").reduce((n, p) => n + p.amount, 0);
  const inFlight = mine.filter((p) => p.status !== "paid" && p.status !== "failed").reduce((n, p) => n + p.amount, 0);
  const available = Math.max(0, Math.round(stats.net * 0.62) - inFlight);
  const min = db.settings.minPayout;
  const amt = Number(amount);
  const valid = amt >= min && amt <= available;

  const request = () => {
    if (!valid) return;
    add("payouts", { id: uid("PO-"), seller: ME.seller, amount: amt, fee: 0, status: "pending", method: seller.payoutMethod, period: "On request", createdAt: new Date(NOW).toISOString(), orders: 0 });
    toast({ title: "Payout requested", body: `${money(amt)} will be sent to ${seller.payoutMethod}.` });
    setOpen(false); setAmount("");
  };

  const cols: Column<Payout>[] = [
    { key: "id", header: "Payout", sortable: true, value: (p) => p.id, cell: (p) => <div><p className="font-semibold">{p.id}</p><p className="text-[12px] text-gs-muted">{p.period}</p></div> },
    { key: "date", header: "Requested", sortable: true, value: (p) => p.createdAt, hide: "md", cell: (p) => fmtDate(p.createdAt) },
    { key: "orders", header: "Orders", hide: "lg", align: "right", cell: (p) => <span className="tabular-nums">{p.orders || "–"}</span> },
    { key: "method", header: "Sent to", hide: "md", cell: (p) => p.method },
    { key: "fee", header: "Commission", hide: "lg", align: "right", cell: (p) => <span className="tabular-nums text-gs-muted">{money(p.fee)}</span> },
    { key: "amount", header: "You receive", align: "right", sortable: true, value: (p) => p.amount, cell: (p) => <span className="font-semibold tabular-nums">{money(p.amount)}</span> },
    { key: "status", header: "Status", cell: (p) => <StatusBadge status={p.status} /> },
  ];

  return (
    <div>
      <PageHeader title="Earnings" description={`Gulsera pays you ${db.settings.payoutSchedule.toLowerCase()} once orders are delivered and cash is collected.`}
        actions={<><Button variant="secondary" icon={<Download className="h-4 w-4" />} onClick={() => toast({ title: "Statement is on its way", body: "We will email a PDF to " + seller.email, tone: "info" })}>Download statement</Button><Button icon={<ArrowDownToLine className="h-4 w-4" />} onClick={() => setOpen(true)}>Request payout</Button></>} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2  xl:grid-cols-4">
        {loading ? [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[132px] rounded-3xl" />) : <>
          <StatCard label="Available to withdraw" value={available} format={money} hint="delivered orders" icon={Wallet} tone="burgundy" className="animate-fade-up" />
          <StatCard label="Cash still with couriers" value={stats.pendingCod} format={moneyShort} hint="COD on open orders" icon={Clock} tone="amber" className="animate-fade-up" style={{ animationDelay: "60ms" }} />
          <StatCard label="Being paid out" value={inFlight} format={moneyShort} hint="pending or processing" icon={Banknote} tone="sky" className="animate-fade-up" style={{ animationDelay: "120ms" }} />
          <StatCard label="Paid to you" value={paid} format={moneyShort} hint="all time" icon={Landmark} tone="green" className="animate-fade-up" style={{ animationDelay: "180ms" }} />
        </>}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1fr_380px]">
        <Card pad={false} className="pt-5 md:pt-6"><div className="px-5 md:px-6"><CardHeader title="Payout history" /></div>
          <DataTable rows={mine} rowKey={(p) => p.id} columns={cols} loading={loading} pageSize={6} tabs={[{ key: "all", label: "All", match: () => true }, { key: "open", label: "Open", match: (p) => p.status === "pending" || p.status === "processing" }, { key: "paid", label: "Paid", match: (p) => p.status === "paid" }]} empty={{ icon: Wallet, title: "No payouts yet", text: "Your first payout appears after your first delivered order." }} /></Card>

        <div className="space-y-6">
          <Card><CardHeader title="Where each order goes" subtitle="Based on your delivered orders" />
            <Donut parts={[{ name: "You keep", value: stats.net, color: CHART.pink }, { name: "Gulsera commission", value: stats.fee, color: CHART.burgundy }]} centerLabel="gross sales" total={stats.gross} size={160} />
            <div className="mt-5"><KeyValue rows={[["Gross sales", money(stats.gross)], [`Commission (${seller.commission}%)`, `− ${money(stats.fee)}`], ["Net earnings", money(stats.net)]]} /></div></Card>
          <BrandPanel>
            <p className="font-promo text-[22px] leading-tight">Payout account</p>
            <p className="mt-2 text-[13.5px] text-white/80">{seller.payoutMethod}</p><p className="text-[15px] font-semibold tracking-wide">{seller.payoutAccount}</p>
            <p className="mt-3 text-[12.5px] text-white/65">Change it in Shop profile. Minimum payout is {money(min)}.</p>
          </BrandPanel>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Request a payout" description={`Available now: ${money(available)}`}
        footer={<div className="flex justify-end gap-2.5"><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={request} disabled={!valid}>Request payout</Button></div>}>
        <Field label="Amount (PKR)" hint={`Between ${money(min)} and ${money(available)}`} error={amount && !valid ? `Enter an amount from ${money(min)} to ${money(available)}.` : undefined}>
          <Input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} placeholder={String(min)} autoFocus />
        </Field>
        <p className="mt-4 text-[13px] text-gs-muted">We send it to <b className="text-gs-ink">{seller.payoutMethod}</b> ({seller.payoutAccount}) within 2 working days.</p>
        <button onClick={() => setAmount(String(available))} className="mt-3 text-[13px] font-semibold text-gs-pink hover:underline">Withdraw everything ({num(available)})</button>
      </Modal>
    </div>
  );
}
