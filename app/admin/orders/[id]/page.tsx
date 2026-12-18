"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Banknote, MapPin, Phone, Printer, Store, XCircle } from "lucide-react";
import { patch, useDb } from "@/lib/db";
import { NEXT_LABEL, NEXT_STATUS, orderStatus } from "@/lib/derive";
import { fmtDate, fmtTime, money } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader } from "@/components/ui/Surface";
import { StatusBadge, EmptyState, useToast } from "@/components/ui/Feedback";
import { Avatar, KeyValue, Thumb, Tracker } from "@/components/ui/Bits";
import { ConfirmDialog } from "@/components/ui/Overlay";
import { logAudit, setSubStatus } from "@/components/admin/helpers";
import { ShoppingBag } from "lucide-react";

export default function AdminOrderDetail({ params }: { params: { id: string } }) {
  const db = useDb();
  const toast = useToast();
  const [cancel, setCancel] = useState<string | null>(null);
  const o = db.orders.find((x) => x.id === params.id);
  const back = <Link href="/admin/orders" className="mb-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-gs-muted hover:text-gs-pink"><ArrowLeft className="h-4 w-4" />All orders</Link>;
  if (!o) return <div>{back}<Card><EmptyState icon={ShoppingBag} title="Order not found" text="It may have been removed, or the link is wrong." action={<Button href="/admin/orders">Back to orders</Button>} /></Card></div>;
  const status = orderStatus(o);

  return (
    <div>
      <PageHeader back={back} title={o.id} description={`Placed ${fmtDate(o.createdAt)} at ${fmtTime(o.createdAt)}`}
        actions={<><StatusBadge status={status} /><Button variant="secondary" icon={<Printer className="h-4 w-4" />} onClick={() => window.print()}>Print</Button></>} />
      <div className="grid grid-cols-1 gap-6  xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          {o.subs.map((s, i) => {
            const seller = db.sellers.find((x) => x.id === s.seller);
            const next = NEXT_STATUS[s.status];
            return (
              <Card key={s.id} className="animate-fade-up" >
                <CardHeader title={<span className="flex items-center gap-2"><Store className="h-[18px] w-[18px] text-gs-pink" />{seller?.name}</span>} subtitle={`Shipment ${s.id}${s.courier ? ` · ${s.courier} ${s.tracking}` : ""}`} action={<StatusBadge status={s.status} />} />
                <div className="grid grid-cols-1 gap-6  lg:grid-cols-[1fr_260px]">
                  <ul className="divide-y divide-gs-line">
                    {s.lines.map((l, k) => (
                      <li key={k} className="flex items-center gap-3 py-3 first:pt-0">
                        <Thumb src={l.image} className="h-16 w-12" />
                        <div className="min-w-0 flex-1"><p className="truncate text-[14px] font-medium">{l.name}</p><p className="text-[12.5px] text-gs-muted">Size {l.size}{l.color && ` · ${l.color}`} · Qty {l.qty}</p></div>
                        <p className="text-[14px] font-semibold tabular-nums">{money(l.price * l.qty)}</p>
                      </li>
                    ))}
                    <li className="flex justify-between pt-3 text-[13px] text-gs-muted"><span>Delivery fee</span><span className="tabular-nums">{money(s.deliveryFee)}</span></li>
                  </ul>
                  <div className="rounded-2xl bg-gs-ivory p-4"><Tracker sub={s} /></div>
                </div>
                {!["delivered", "cancelled", "returned"].includes(s.status) && (
                  <div className="mt-5 flex flex-wrap justify-end gap-2.5 border-t border-gs-line pt-4">
                    <Button variant="danger" size="sm" icon={<XCircle className="h-4 w-4" />} onClick={() => setCancel(s.id)}>Cancel shipment</Button>
                    {next && <Button size="sm" onClick={() => { setSubStatus(o.id, s.id, next); logAudit("Moved shipment forward", `${s.id} to ${next}`); toast({ title: "Shipment updated", body: `${s.id} is now ${next}.` }); }}>{NEXT_LABEL[s.status]} for shop</Button>}
                  </div>
                )}
                <ConfirmDialog open={cancel === s.id} onClose={() => setCancel(null)} danger title="Cancel this shipment?" confirmLabel="Cancel shipment" text={`${seller?.name} will be told by email and the buyer will not be charged for these items.`} onConfirm={() => { setSubStatus(o.id, s.id, "cancelled"); logAudit("Cancelled shipment", s.id); toast({ title: "Shipment cancelled", tone: "info" }); }} />
              </Card>
            );
          })}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Customer" />
            <div className="mb-4 flex items-center gap-3"><Avatar name={o.customer.name} size={44} /><div><p className="font-semibold">{o.customer.name}</p><p className="text-[13px] text-gs-muted">{o.customer.email}</p></div></div>
            <p className="flex items-start gap-2.5 text-[13.5px] text-gs-muted"><MapPin className="mt-0.5 h-4 w-4 shrink-0" />{o.customer.line1}, {o.customer.area}, {o.customer.city}</p>
            <p className="mt-2 flex items-center gap-2.5 text-[13.5px] text-gs-muted"><Phone className="h-4 w-4" />{o.customer.phone}</p>
            {o.notes && <p className="mt-3 rounded-xl bg-gs-amberSoft p-3 text-[13px] text-gs-amber">Note from customer: {o.notes}</p>}
            <Button variant="secondary" size="sm" full className="mt-4" href={`/admin/buyers`}>View buyer</Button>
          </Card>
          <Card>
            <CardHeader title="Payment" action={<StatusBadge status={o.paymentStatus} />} />
            <KeyValue rows={[["Method", <StatusBadge key="m" status={o.payment} />], ["Items", money(o.subtotal)], ["Delivery", money(o.deliveryFee)], ["Total to collect", <b key="t" className="text-[16px]">{money(o.total)}</b>]]} />
            {o.paymentStatus !== "remitted" && (
              <Button variant="soft" full className="mt-4" icon={<Banknote className="h-4 w-4" />} onClick={() => { patch("orders", o.id, { paymentStatus: o.paymentStatus === "pending" ? "collected" : "remitted" }); logAudit(o.paymentStatus === "pending" ? "Marked cash collected" : "Marked cash remitted", o.id); toast({ title: o.paymentStatus === "pending" ? "Cash marked as collected" : "Cash marked as remitted" }); }}>
                {o.paymentStatus === "pending" ? "Mark cash collected" : "Mark remitted to Gulsera"}
              </Button>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
