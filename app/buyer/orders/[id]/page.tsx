"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, FileText, LifeBuoy, MapPin, Phone, RotateCcw, ShoppingBag, Truck, XCircle } from "lucide-react";
import { patch, useDb } from "@/lib/db";
import { ME } from "@/lib/data/mock";
import { orderStatus } from "@/lib/derive";
import type { OrderLine, SubOrder } from "@/lib/types";
import { NOW, fmtDate, money } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader } from "@/components/ui/Surface";
import { ConfirmDialog } from "@/components/ui/Overlay";
import { Callout, EmptyState, StatusBadge, useToast } from "@/components/ui/Feedback";
import { KeyValue, Thumb, Tracker, stagger } from "@/components/ui/Bits";
import { ReturnModal, payLabel, returnState, sellerNameOf } from "@/components/buyer/parts";
import { PackageX } from "lucide-react";

export default function BuyerOrderDetail({ params }: { params: { id: string } }) {
  const db = useDb();
  const toast = useToast();
  const order = db.orders.find((o) => o.id === params.id && o.buyerId === ME.buyer);
  const [cancel, setCancel] = useState<SubOrder | null>(null);
  const [ret, setRet] = useState<{ sub: SubOrder; line: OrderLine } | null>(null);

  const back = <Link href="/buyer/orders" className="mb-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-gs-muted hover:text-gs-pink"><ArrowLeft className="h-4 w-4" />My orders</Link>;
  if (!order) return <div>{back}<Card><EmptyState icon={PackageX} title="We could not find that order" text="It may belong to another account or the link is out of date." action={<Button href="/buyer/orders">Back to my orders</Button>} /></Card></div>;

  const status = orderStatus(order);
  const doCancel = () => {
    if (!cancel) return;
    patch("orders", order.id, (o) => ({ subs: o.subs.map((s) => (s.id === cancel.id ? { ...s, status: "cancelled" as const, history: [...s.history, { status: "cancelled" as const, at: new Date(NOW).toISOString() }] } : s)) }));
    toast({ title: "Shipment cancelled", body: `${sellerNameOf(db.sellers, cancel.seller)} has been told.` });
  };

  return (
    <div>
      <PageHeader back={back} title={`Order ${order.id}`} description={`Placed on ${fmtDate(order.createdAt)}`}
        actions={<><StatusBadge status={status} label={status === "placed" ? "Order placed" : undefined} /><Button variant="secondary" icon={<FileText className="h-4 w-4" />} onClick={() => window.print()}>Invoice</Button><Button variant="secondary" icon={<ShoppingBag className="h-4 w-4" />} onClick={() => toast({ title: "Items added to your bag", body: "Open Gulsera to check out.", tone: "info" })}>Order again</Button></>} />

      <div className="grid grid-cols-1 gap-6  lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {order.subs.length > 1 && <Callout tone="info" title={`Your order ships in ${order.subs.length} parcels`}>Each shop packs and sends its own items, so parcels can arrive on different days.</Callout>}
          {order.subs.map((s, si) => {
            const canCancel = s.status === "placed" || s.status === "confirmed";
            return (
              <div key={s.id} style={stagger(si, 80)} className="animate-fade-up"><Card>
                <CardHeader title={sellerNameOf(db.sellers, s.seller)} subtitle={`Shipment ${s.id}`} action={<StatusBadge status={s.status} />} />
                <div className="grid grid-cols-1 gap-6  md:grid-cols-[1.2fr_1fr]">
                  <div>
                    <ul className="space-y-3">
                      {s.lines.map((l, i) => {
                        const rs = returnState(order, s, l, db.returns, db.settings.returnWindowDays);
                        return (
                          <li key={i} className="flex gap-3 rounded-2xl bg-gs-canvas/70 p-3">
                            <Thumb src={l.image} className="h-20 w-16" />
                            <div className="min-w-0 flex-1">
                              <p className="text-[14px] font-medium leading-snug">{l.name}</p>
                              <p className="mt-0.5 text-[12.5px] text-gs-muted">Size {l.size} · {l.color} · Qty {l.qty}</p>
                              <p className="mt-1 text-[13.5px] font-semibold tabular-nums">{money(l.price * l.qty)}</p>
                              {s.status === "delivered" && (
                                rs.state === "eligible" ? <button onClick={() => setRet({ sub: s, line: l })} className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-gs-pink hover:underline"><RotateCcw className="h-3.5 w-3.5" />Return or exchange · {rs.daysLeft} day{rs.daysLeft === 1 ? "" : "s"} left</button>
                                : rs.state === "requested" ? <Link href="/buyer/returns" className="mt-2 inline-block text-[12.5px] font-semibold text-gs-green hover:underline">Return requested, view status</Link>
                                : <p className="mt-2 text-[12px] text-gs-faint">Return window closed</p>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                    <div className="mt-4 space-y-1.5 border-t border-gs-line pt-3 text-[13.5px]">
                      <div className="flex justify-between text-gs-muted"><span>Items</span><span className="tabular-nums">{money(s.subtotal)}</span></div>
                      <div className="flex justify-between text-gs-muted"><span>Delivery from this shop</span><span className="tabular-nums">{s.deliveryFee ? money(s.deliveryFee) : "Free"}</span></div>
                      <div className="flex justify-between font-semibold"><span>Shipment total</span><span className="tabular-nums">{money(s.subtotal + s.deliveryFee)}</span></div>
                    </div>
                    {s.courier && <p className="mt-3 flex items-center gap-2 rounded-xl bg-gs-blush/60 px-3 py-2 text-[12.5px] text-gs-ink"><Truck className="h-4 w-4 text-gs-pink" />{s.courier} · tracking {s.tracking}</p>}
                    {canCancel && <Button variant="danger" size="sm" className="mt-4" icon={<XCircle className="h-4 w-4" />} onClick={() => setCancel(s)}>Cancel this shipment</Button>}
                  </div>
                  <div className="rounded-2xl border border-gs-line p-4"><Tracker sub={s} /></div>
                </div>
              </Card></div>
            );
          })}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Payment" />
            <KeyValue rows={[["Method", payLabel(order)], ["Status", <StatusBadge key="p" status={order.paymentStatus === "pending" ? "pending" : "paid"} label={order.paymentStatus === "pending" ? "Pay on delivery" : "Paid"} />], ["Items", money(order.subtotal)], ["Delivery", order.deliveryFee ? money(order.deliveryFee) : "Free"]]} />
            <div className="mt-2 flex items-center justify-between border-t border-gs-line pt-3"><span className="text-[14px] font-semibold">Total</span><span className="text-[20px] font-semibold tabular-nums">{money(order.total)}</span></div>
            {order.paymentStatus === "pending" && status !== "cancelled" && <p className="mt-3 text-[12.5px] text-gs-muted">Keep {money(order.total)} ready for the courier.</p>}
          </Card>
          <Card>
            <CardHeader title="Delivery address" />
            <div className="space-y-2 text-[13.5px]">
              <p className="flex gap-2.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gs-pink" /><span><b className="font-semibold">{order.customer.name}</b><br />{order.customer.line1}, {order.customer.area}<br />{order.customer.city}</span></p>
              <p className="flex items-center gap-2.5 text-gs-muted"><Phone className="h-4 w-4 shrink-0 text-gs-pink" />{order.customer.phone}</p>
              {order.notes && <p className="rounded-xl bg-gs-ivory px-3 py-2 text-[12.5px] text-gs-muted">Note to courier: {order.notes}</p>}
            </div>
          </Card>
          <Card>
            <CardHeader title="Need help?" subtitle="Our team replies within a day." />
            <Button href="/buyer/support" variant="secondary" full icon={<LifeBuoy className="h-4 w-4" />}>Contact support about this order</Button>
          </Card>
        </div>
      </div>

      <ConfirmDialog open={!!cancel} onClose={() => setCancel(null)} onConfirm={doCancel} danger title="Cancel this shipment?" confirmLabel="Cancel shipment" text="The shop has not packed it yet, so you will not be charged. This cannot be undone." />
      {ret && <ReturnModal open onClose={() => setRet(null)} order={order} sub={ret.sub} line={ret.line} />}
    </div>
  );
}
