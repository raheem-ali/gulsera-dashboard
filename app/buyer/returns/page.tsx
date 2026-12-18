"use client";

import Link from "next/link";
import { useState } from "react";
import { PackageCheck, RotateCcw } from "lucide-react";
import { useDb } from "@/lib/db";
import { ME } from "@/lib/data/mock";
import type { Order, OrderLine, SubOrder } from "@/lib/types";
import { fmtDate, money } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader } from "@/components/ui/Surface";
import { Callout, EmptyState, Skeleton, StatusBadge, useDemoLoading } from "@/components/ui/Feedback";
import { Thumb, stagger } from "@/components/ui/Bits";
import { ReturnModal, ReturnSteps, returnState, sellerNameOf, useMyOrders } from "@/components/buyer/parts";

export default function BuyerReturns() {
  const db = useDb();
  const orders = useMyOrders();
  const loading = useDemoLoading(450);
  const [pick, setPick] = useState<{ order: Order; sub: SubOrder; line: OrderLine } | null>(null);
  const mine = db.returns.filter((r) => r.buyerId === ME.buyer);
  const days = db.settings.returnWindowDays;

  const eligible = orders.flatMap((o) => o.subs.flatMap((s) => s.lines.map((l) => ({ order: o, sub: s, line: l, ...returnState(o, s, l, db.returns, days) })))).filter((x) => x.state === "eligible");

  return (
    <div>
      <PageHeader title="Returns and exchanges" description={`You can return or exchange a delivered item within ${days} days.`} />
      <div className="grid grid-cols-1 gap-6  xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          {loading ? [0, 1].map((i) => <Skeleton key={i} className="h-40 rounded-3xl" />) : mine.length === 0 ? (
            <Card><EmptyState icon={RotateCcw} title="No returns yet" text="If something does not fit or arrives damaged, start a return from the delivered order." action={<Button href="/buyer/orders" variant="secondary">View my orders</Button>} /></Card>
          ) : mine.map((r, i) => (
            <div key={r.id} style={stagger(i, 70)} className="animate-fade-up">
              <Card>
                <div className="flex gap-4">
                  <Thumb src={r.image} className="h-24 w-[76px]" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0"><p className="truncate text-[15px] font-semibold">{r.productName}</p><p className="text-[12.5px] text-gs-muted">{sellerNameOf(db.sellers, r.seller)} · order <Link href={`/buyer/orders/${r.orderId}`} className="font-medium text-gs-ink hover:text-gs-pink">{r.orderId}</Link></p></div>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="mt-2 text-[13px] text-gs-muted">{r.type === "exchange" ? "Exchange" : "Return"} · {r.reason} · {fmtDate(r.createdAt)}</p>
                    {r.note && <p className="mt-1 text-[12.5px] italic text-gs-muted">“{r.note}”</p>}
                    <p className="mt-1.5 text-[13.5px] font-semibold tabular-nums">{money(r.amount)}</p>
                  </div>
                </div>
                <div className="mt-4 border-t border-gs-line pt-4"><ReturnSteps status={r.status} /></div>
                {r.status === "refunded" && <p className="mt-3 text-[12.5px] text-gs-green">Refund sent to you. It can take 2 working days to show in your account.</p>}
              </Card>
            </div>
          ))}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Can be returned now" subtitle={`Delivered in the last ${days} days`} />
            {loading ? <Skeleton className="h-24" /> : eligible.length === 0 ? <p className="rounded-2xl bg-gs-canvas/70 p-4 text-[13px] text-gs-muted"><PackageCheck className="mb-1.5 h-5 w-5 text-gs-pink" strokeWidth={1.6} />Nothing is inside the return window right now.</p> : (
              <ul className="space-y-3">
                {eligible.map((x, i) => (
                  <li key={`${x.order.id}-${i}`} className="flex items-center gap-3 rounded-2xl bg-gs-canvas/70 p-3">
                    <Thumb src={x.line.image} className="h-14 w-11" />
                    <div className="min-w-0 flex-1"><p className="truncate text-[13.5px] font-medium">{x.line.name}</p><p className="text-[12px] text-gs-muted">{x.daysLeft} day{x.daysLeft === 1 ? "" : "s"} left</p></div>
                    <Button size="sm" variant="soft" onClick={() => setPick({ order: x.order, sub: x.sub, line: x.line })}>Start</Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Callout tone="info" title="How returns work">Pack the item with its tags. The shop approves the request, a courier collects it, and the refund follows once the shop receives it.</Callout>
        </div>
      </div>
      {pick && <ReturnModal open onClose={() => setPick(null)} order={pick.order} sub={pick.sub} line={pick.line} />}
    </div>
  );
}
