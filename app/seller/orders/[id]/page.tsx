"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Mail, MapPin, PackageSearch, Phone, Printer, Truck, XCircle } from "lucide-react";
import { Card, CardHeader, PageHeader } from "@/components/ui/Surface";
import { Button } from "@/components/ui/Button";
import { Badge, Callout, EmptyState, StatusBadge, useToast } from "@/components/ui/Feedback";
import { Avatar, KeyValue, Thumb, Tracker } from "@/components/ui/Bits";
import { Field, Input, Select } from "@/components/ui/Form";
import { ConfirmDialog, Modal } from "@/components/ui/Overlay";
import { NEXT_LABEL, NEXT_STATUS } from "@/lib/derive";
import { fmtDate, fmtTime, money } from "@/lib/utils";
import { updateSub, useCouriers, useMine } from "@/components/seller/common";

export default function SellerOrderDetail({ params }: { params: { id: string } }) {
  const { rows } = useMine();
  const toast = useToast();
  const hit = rows.find((r) => r.order.id === params.id);
  const [ship, setShip] = useState(false);
  const [cancel, setCancel] = useState(false);
  const couriers = useCouriers();
  const [courier, setCourier] = useState("");
  const [track, setTrack] = useState("");

  const back = <Link href="/seller/orders" className="mb-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-gs-muted hover:text-gs-pink"><ArrowLeft className="h-4 w-4" />All orders</Link>;
  if (!hit) {
    return <div>{back}<Card><EmptyState icon={PackageSearch} title="We could not find this order" text="It may belong to another shop, or the order number is wrong." action={<Button href="/seller/orders">Back to orders</Button>} /></Card></div>;
  }
  const { sub, order } = hit;
  const next = NEXT_STATUS[sub.status];
  const total = sub.subtotal + sub.deliveryFee;
  const open = ["placed", "confirmed", "packed"].includes(sub.status);
  const cod = order.payment === "cod";
  const otherSellers = order.subs.length - 1;

  const advance = () => {
    if (!next) return;
    if (sub.status === "packed") return setShip(true);
    updateSub(order.id, sub.id, next);
    toast({ title: `${order.id} updated`, body: NEXT_LABEL[sub.status] });
  };

  return (
    <div>
      <PageHeader back={back} title={`Order ${order.id}`} description={`Placed ${fmtDate(order.createdAt)} at ${fmtTime(order.createdAt)}`}
        actions={<>
          <StatusBadge status={sub.status} />
          <Button variant="secondary" icon={<Printer className="h-4 w-4" />} onClick={() => window.print()}>Print slip</Button>
          {open && <Button variant="danger" icon={<XCircle className="h-4 w-4" />} onClick={() => setCancel(true)}>Cancel</Button>}
          {next && <Button onClick={advance} icon={sub.status === "packed" ? <Truck className="h-4 w-4" /> : undefined}>{NEXT_LABEL[sub.status]}</Button>}
        </>} />

      {otherSellers > 0 && <div className="mb-6"><Callout tone="info" title="This order has items from other shops">You only see and handle your own shipment. {otherSellers} other shop{otherSellers === 1 ? "" : "s"} ship{otherSellers === 1 ? "s" : ""} separately.</Callout></div>}

      <div className="grid grid-cols-1 gap-6  xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card pad={false}>
            <div className="p-5 pb-2 md:p-6 md:pb-2"><CardHeader title="Items" subtitle={`Shipment ${sub.id}`} /></div>
            <ul>
              {sub.lines.map((l, i) => (
                <li key={i} className="flex items-center gap-4 border-t border-gs-line/70 px-6 py-4">
                  <Thumb src={l.image} className="h-20 w-16" />
                  <div className="min-w-0 flex-1"><p className="font-medium">{l.name}</p><p className="mt-0.5 text-[13px] text-gs-muted">Size {l.size}{l.color ? ` · ${l.color}` : ""}</p><p className="text-[13px] text-gs-muted">{money(l.price)} × {l.qty}</p></div>
                  <p className="font-semibold tabular-nums">{money(l.price * l.qty)}</p>
                </li>
              ))}
            </ul>
            <div className="border-t border-gs-line bg-gs-canvas/60 px-6 py-4">
              <KeyValue className="!divide-y-0 [&>div]:py-1.5" rows={[["Items", money(sub.subtotal)], ["Delivery charge", sub.deliveryFee === 0 ? "Free" : money(sub.deliveryFee)], ["Order total", <b key="t" className="text-[15px]">{money(total)}</b>]]} />
            </div>
          </Card>

          <Card>
            <CardHeader title="Payment" subtitle="Collected by the courier on delivery" />
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gs-blush/50 p-4">
              <div><Badge tone={cod ? "amber" : "sky"}>{cod ? "Cash on delivery" : "Card on delivery"}</Badge><p className="mt-2 text-[13px] text-gs-muted">{cod ? "The courier collects cash and remits it to Gulsera." : "The courier brings a card machine to the door."}</p></div>
              <div className="text-right"><p className="text-[12.5px] text-gs-muted">Amount to collect</p><p className="text-[22px] font-semibold tabular-nums">{money(total)}</p><StatusBadge status={order.paymentStatus} label={order.paymentStatus === "pending" ? "Not collected yet" : undefined} /></div>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Progress" subtitle={sub.courier ? `${sub.courier} · ${sub.tracking}` : "No courier assigned yet"} />
            <Tracker sub={sub} />
          </Card>
          <Card>
            <CardHeader title="Customer" />
            <div className="flex items-center gap-3"><Avatar name={order.customer.name} size={44} /><div><p className="font-semibold">{order.customer.name}</p><p className="text-[12.5px] text-gs-muted">{order.customer.city}</p></div></div>
            <ul className="mt-4 space-y-2.5 text-[13.5px]">
              <li className="flex items-start gap-2.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gs-faint" /><span>{order.customer.line1}, {order.customer.area}, {order.customer.city}</span></li>
              <li className="flex items-center gap-2.5"><Phone className="h-4 w-4 shrink-0 text-gs-faint" /><a href={`tel:${order.customer.phone}`} className="hover:text-gs-pink">{order.customer.phone}</a></li>
              <li className="flex items-center gap-2.5"><Mail className="h-4 w-4 shrink-0 text-gs-faint" /><span className="truncate">{order.customer.email}</span></li>
            </ul>
            {order.notes && <p className="mt-4 rounded-xl bg-gs-amberSoft px-3.5 py-2.5 text-[13px] text-gs-amber">Customer note: {order.notes}</p>}
          </Card>
        </div>
      </div>

      <Modal open={ship} onClose={() => setShip(false)} title="Hand over to the courier" description="Add the courier and tracking number so the customer can follow the parcel."
        footer={<div className="flex justify-end gap-2.5"><Button variant="secondary" onClick={() => setShip(false)}>Cancel</Button><Button icon={<Truck className="h-4 w-4" />} onClick={() => {
          if (!track.trim()) return toast({ title: "Add a tracking number", body: "The customer sees it in their order.", tone: "error" });
          updateSub(order.id, sub.id, "shipped", { courier, tracking: track.trim() });
          setShip(false);
          toast({ title: "Marked as out with courier", body: `${courier} · ${track.trim()}` });
        }}>Confirm hand-over</Button></div>}>
        <div className="space-y-4">
          <Field label="Courier"><Select value={courier} onChange={(e) => setCourier(e.target.value)}>{couriers.map((c) => <option key={c}>{c}</option>)}</Select></Field>
          <Field label="Tracking number" hint="Printed on the airway bill"><Input value={track} onChange={(e) => setTrack(e.target.value)} placeholder="e.g. TC70123456" /></Field>
        </div>
      </Modal>

      <ConfirmDialog open={cancel} onClose={() => setCancel(false)} danger title="Cancel this order?" confirmLabel="Cancel order"
        text={`${order.customer.name} will be told that ${sub.lines.length === 1 ? "this item is" : "these items are"} no longer on the way. Stock goes back to your inventory. This cannot be undone.`}
        onConfirm={() => { updateSub(order.id, sub.id, "cancelled"); toast({ title: `${order.id} cancelled`, tone: "info" }); }} />
    </div>
  );
}
