"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronRight, Heart, Star, Trash2 } from "lucide-react";
import { add, uid, useDb } from "@/lib/db";
import { ME } from "@/lib/data/mock";
import { orderStatus } from "@/lib/derive";
import type { Order, OrderLine, ProductRow, ReturnRequest, ReturnStatus, SubOrder } from "@/lib/types";
import { DAY, NOW, cn, fmtDate, money } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Overlay";
import { Field, Select, Textarea } from "@/components/ui/Form";
import { StatusBadge, useToast } from "@/components/ui/Feedback";
import { Thumb, stagger } from "@/components/ui/Bits";

/** All orders placed by the signed-in buyer, newest first. API: GET /buyer/orders */
export function useMyOrders() {
  const db = useDb();
  return useMemo(() => db.orders.filter((o) => o.buyerId === ME.buyer), [db.orders]);
}

export const ACTIVE = ["placed", "confirmed", "packed", "shipped"];
export const isActive = (o: Order) => !["delivered", "cancelled", "returned"].includes(orderStatus(o));
export const sellerNameOf = (sellers: { id: string; name: string }[], id: string) => sellers.find((s) => s.id === id)?.name ?? id;
export const payLabel = (o: Order) => (o.payment === "cod" ? "Cash on delivery" : "Card on delivery");

export type ReturnState = "eligible" | "requested" | "closed";
/** A delivered item can be returned within the return window, once. */
export function returnState(order: Order, sub: SubOrder, line: OrderLine, returns: ReturnRequest[], windowDays: number): { state: ReturnState; daysLeft: number } {
  if (sub.status !== "delivered") return { state: "closed", daysLeft: 0 };
  if (returns.some((r) => r.orderId === order.id && r.productId === line.productId)) return { state: "requested", daysLeft: 0 };
  const at = sub.history.find((h) => h.status === "delivered")?.at ?? order.createdAt;
  const daysLeft = Math.ceil(windowDays - (NOW - new Date(at).getTime()) / DAY);
  return { state: daysLeft > 0 ? "eligible" : "closed", daysLeft };
}

export const RETURN_REASONS = ["Size too small", "Size too large", "Colour not as shown", "Damaged on arrival", "Wrong item received", "Changed my mind"];

export function ReturnModal({ open, onClose, order, sub, line }: { open: boolean; onClose: () => void; order: Order; sub: SubOrder; line: OrderLine }) {
  const toast = useToast();
  const [type, setType] = useState<"return" | "exchange">("return");
  const [reason, setReason] = useState(RETURN_REASONS[0]);
  const [note, setNote] = useState("");
  const submit = () => {
    add("returns", { id: `RT-${uid("").slice(0, 4).toUpperCase()}`, orderId: order.id, productId: line.productId, productName: line.name, image: line.image, seller: sub.seller, buyerId: ME.buyer, buyerName: order.customer.name, reason, type, amount: line.price * line.qty, status: "requested", createdAt: new Date(NOW).toISOString(), note: note || undefined });
    toast({ title: type === "return" ? "Return requested" : "Exchange requested", body: "The shop will respond within 2 working days." });
    onClose();
    setNote("");
  };
  return (
    <Modal open={open} onClose={onClose} title="Return or exchange" description={`${line.name}, size ${line.size}`}
      footer={<div className="flex justify-end gap-2.5"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={submit}>Send request</Button></div>}>
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-2xl bg-gs-ivory p-3"><Thumb src={line.image} /><div className="min-w-0"><p className="truncate text-[14px] font-medium">{line.name}</p><p className="text-[12.5px] text-gs-muted">{money(line.price * line.qty)} · order {order.id}</p></div></div>
        <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Request type">
          {(["return", "exchange"] as const).map((t) => (
            <button key={t} role="radio" aria-checked={type === t} onClick={() => setType(t)} className={cn("rounded-2xl border px-4 py-3 text-left transition", type === t ? "border-gs-pink bg-gs-blush/50 ring-4 ring-gs-pink/10" : "border-gs-border hover:border-gs-faint")}>
              <span className="block text-[14px] font-semibold">{t === "return" ? "Return for refund" : "Exchange"}</span>
              <span className="block text-[12px] text-gs-muted">{t === "return" ? "Refund after the shop receives it" : "Swap for another size or colour"}</span>
            </button>
          ))}
        </div>
        <Field label="Reason"><Select value={reason} onChange={(e: { target: { value: string } }) => setReason(e.target.value)}>{RETURN_REASONS.map((r) => <option key={r}>{r}</option>)}</Select></Field>
        <Field label="Details (optional)" hint="Tell the shop what went wrong so they can help faster."><Textarea value={note} onChange={(e: { target: { value: string } }) => setNote(e.target.value)} placeholder="For example, the seam on the left sleeve is open." /></Field>
      </div>
    </Modal>
  );
}

/** One order as a tappable card. */
export function OrderCard({ order, index = 0 }: { order: Order; index?: number }) {
  const db = useDb();
  const status = orderStatus(order);
  return (
    <Link href={`/buyer/orders/${order.id}`} style={stagger(index, 50)} className="group block animate-fade-up rounded-3xl border border-gs-line bg-white p-4 shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-lift sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><p className="text-[15px] font-semibold text-gs-ink">{order.id}</p><p className="text-[12.5px] text-gs-muted">Placed {fmtDate(order.createdAt)}</p></div>
        <StatusBadge status={status} label={status === "placed" ? "Order placed" : undefined} />
      </div>
      <ul className="mt-4 space-y-3">
        {order.subs.map((s) => (
          <li key={s.id} className="rounded-2xl bg-gs-canvas/70 p-3">
            <div className="mb-2.5 flex items-center justify-between gap-2 text-[12.5px]"><span className="font-semibold text-gs-ink">{sellerNameOf(db.sellers, s.seller)}</span><StatusBadge status={s.status} /></div>
            <div className="space-y-2">
              {s.lines.map((l, i) => (
                <div key={i} className="flex items-center gap-3"><Thumb src={l.image} className="h-14 w-11" /><div className="min-w-0 flex-1"><p className="truncate text-[13.5px] font-medium">{l.name}</p><p className="text-[12px] text-gs-muted">Size {l.size} · {l.color} · Qty {l.qty}</p></div><p className="text-[13px] font-semibold tabular-nums">{money(l.price * l.qty)}</p></div>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-gs-line pt-3.5">
        <div className="text-[12.5px] text-gs-muted">{payLabel(order)}<span className="mx-1.5">·</span>incl. {money(order.deliveryFee)} delivery</div>
        <div className="flex items-center gap-2"><span className="text-[16px] font-semibold tabular-nums">{money(order.total)}</span><ChevronRight className="h-4 w-4 text-gs-faint transition group-hover:translate-x-0.5 group-hover:text-gs-pink" /></div>
      </div>
    </Link>
  );
}

/** Product card in the Gulsera style (image first, quiet details). */
export function ProductTile({ p, sellerName, saved, onToggle, onRemove, index = 0 }: { p: ProductRow; sellerName: string; saved?: boolean; onToggle?: () => void; onRemove?: () => void; index?: number }) {
  const off = p.compareAt ? Math.round((1 - p.price / p.compareAt) * 100) : 0;
  return (
    <div style={stagger(index, 45)} className="group animate-fade-up">
      <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-gs-ivory">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.images[0]} alt={p.name} loading="lazy" className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105" />
        {off > 0 && <span className="absolute left-3 top-3 rounded-full bg-gs-pink px-2.5 py-1 text-[11.5px] font-semibold text-white">{off}% off</span>}
        {p.stock === 0 && <span className="absolute left-3 top-3 rounded-full bg-white px-2.5 py-1 text-[11.5px] font-semibold text-gs-red">Sold out</span>}
        {onRemove && <button onClick={onRemove} aria-label={`Remove ${p.name} from saved`} className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/95 text-gs-muted shadow transition hover:text-gs-red active:scale-90"><Trash2 className="h-4 w-4" /></button>}
        {onToggle && <button onClick={onToggle} aria-label={saved ? "Remove from saved" : "Save item"} aria-pressed={saved} className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/95 shadow transition active:scale-90"><Heart className={cn("h-4 w-4 transition", saved ? "fill-gs-pink text-gs-pink" : "text-gs-ink")} /></button>}
      </div>
      <div className="px-1 pt-3">
        <p className="truncate text-[12px] text-gs-muted">{sellerName}</p>
        <p className="truncate text-[14px] font-medium text-gs-ink">{p.name}</p>
        <p className="mt-0.5 flex items-center gap-2 text-[14px]"><b className="font-semibold tabular-nums">{money(p.price)}</b>{p.compareAt && <s className="text-[12.5px] text-gs-faint">{money(p.compareAt)}</s>}</p>
      </div>
    </div>
  );
}

export function StarPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div role="radiogroup" aria-label="Rating" className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => onChange(n)} className="rounded-lg p-1 outline-none transition active:scale-90 focus-visible:ring-2 focus-visible:ring-gs-pink/40">
          <Star className={cn("h-8 w-8 transition", n <= value ? "fill-gs-pink text-gs-pink" : "fill-gs-border text-gs-border")} />
        </button>
      ))}
    </div>
  );
}

const RSTEPS: { key: ReturnStatus; label: string }[] = [{ key: "requested", label: "Requested" }, { key: "approved", label: "Approved" }, { key: "received", label: "Received" }, { key: "refunded", label: "Refunded" }];
export function ReturnSteps({ status }: { status: ReturnStatus }) {
  if (status === "rejected") return <p className="rounded-xl bg-gs-redSoft px-3 py-2 text-[12.5px] text-gs-red">The shop could not accept this request. Contact support if you disagree.</p>;
  const idx = RSTEPS.findIndex((s) => s.key === status);
  return (
    <ol className="grid grid-cols-4 gap-1.5">
      {RSTEPS.map((s, i) => (
        <li key={s.key}>
          <div className="h-1.5 overflow-hidden rounded-full bg-gs-border"><div className={cn("h-full origin-left rounded-full bg-gs-pink", i <= idx ? "animate-grow-x" : "w-0")} style={stagger(i, 140)} /></div>
          <p className={cn("mt-1.5 text-[11.5px]", i <= idx ? "font-semibold text-gs-ink" : "text-gs-faint")}>{s.label}</p>
        </li>
      ))}
    </ol>
  );
}
