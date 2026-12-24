"use client";

import { useAuth } from "@/lib/auth";
import { useState } from "react";
import { MessageSquareText, PenLine } from "lucide-react";
import { ME, add, uid, useDb } from "@/lib/db";
import { NOW, fmtDate } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Surface";
import { Modal } from "@/components/ui/Overlay";
import { Field, Tabs, Textarea } from "@/components/ui/Form";
import { EmptyState, Skeleton, StatusBadge, useDemoLoading, useToast } from "@/components/ui/Feedback";
import { Stars, Thumb, stagger } from "@/components/ui/Bits";
import { StarPicker, sellerNameOf, useMyOrders } from "@/components/buyer/parts";

type ToReview = { productId: string; name: string; image: string; seller: string; orderId: string };

export default function BuyerReviews() {
  const db = useDb();
  const MY_NAME = useAuth().me!.name;
  const orders = useMyOrders();
  const toast = useToast();
  const loading = useDemoLoading(450);
  const [tab, setTab] = useState<"todo" | "mine">("todo");
  const [target, setTarget] = useState<ToReview | null>(null);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");

  const mine = db.reviews.filter((r) => r.buyerName === MY_NAME).sort((a, b) => +new Date(b.date) - +new Date(a.date));
  const reviewed = new Set(mine.map((r) => r.productId));
  const seen = new Set<string>();
  const todo: ToReview[] = orders.flatMap((o) => o.subs.filter((s) => s.status === "delivered").flatMap((s) => s.lines.map((l) => ({ productId: l.productId, name: l.name, image: l.image, seller: s.seller, orderId: o.id })))).filter((x) => !reviewed.has(x.productId) && !seen.has(x.productId) && !!seen.add(x.productId));

  const open = (t: ToReview) => { setTarget(t); setRating(5); setText(""); };
  const submit = () => {
    if (!target) return;
    add("reviews", { id: uid("r"), productId: target.productId, seller: target.seller, buyerName: MY_NAME, rating, text: text.trim() || "Loved it.", date: new Date(NOW).toISOString(), status: "published" });
    toast({ title: "Review posted", body: "Thank you, it helps other shoppers." });
    setTarget(null);
    setTab("mine");
  };

  return (
    <div>
      <PageHeader title="My reviews" description="Share how your pieces fit and feel. Reviews are shown with your first name only." />
      <Card pad={false}>
        <Tabs id="reviews" value={tab} onChange={setTab} tabs={[{ key: "todo", label: "To review", count: todo.length }, { key: "mine", label: "My reviews", count: mine.length }]} />
        <div className="p-4 sm:p-6">
          {loading ? <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div> : tab === "todo" ? (
            todo.length === 0 ? <EmptyState icon={PenLine} title="You are all caught up" text="Delivered items that still need a review will appear here." /> : (
              <ul className="grid grid-cols-1 gap-3  md:grid-cols-2">
                {todo.map((t, i) => (
                  <li key={t.productId} style={stagger(i, 60)} className="flex animate-fade-up items-center gap-3.5 rounded-2xl border border-gs-line p-3.5">
                    <Thumb src={t.image} className="h-20 w-16" />
                    <div className="min-w-0 flex-1"><p className="truncate text-[14px] font-semibold">{t.name}</p><p className="truncate text-[12.5px] text-gs-muted">{sellerNameOf(db.sellers, t.seller)} · order {t.orderId}</p><Button size="sm" variant="soft" className="mt-2.5" icon={<PenLine className="h-3.5 w-3.5" />} onClick={() => open(t)}>Write a review</Button></div>
                  </li>
                ))}
              </ul>
            )
          ) : mine.length === 0 ? <EmptyState icon={MessageSquareText} title="No reviews yet" text="Once you review a piece it shows up here." /> : (
            <ul className="space-y-3">
              {mine.map((r, i) => {
                const p = db.products.find((x) => x.id === r.productId);
                return (
                  <li key={r.id} style={stagger(i, 50)} className="flex animate-fade-up gap-3.5 rounded-2xl border border-gs-line p-4">
                    {p && <Thumb src={p.images[0]} className="h-20 w-16" />}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2"><p className="truncate text-[14px] font-semibold">{p?.name ?? "Product"}</p><StatusBadge status={r.status} /></div>
                      <div className="mt-1 flex items-center gap-2"><Stars value={r.rating} /><span className="text-[12px] text-gs-muted">{fmtDate(r.date)}</span></div>
                      <p className="mt-2 text-[13.5px] leading-relaxed text-gs-ink">{r.text}</p>
                      {r.reply && <div className="mt-3 rounded-xl bg-gs-blush/60 px-3.5 py-2.5 text-[12.5px]"><b className="font-semibold">{sellerNameOf(db.sellers, r.seller)} replied:</b> <span className="text-gs-muted">{r.reply}</span></div>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Card>

      <Modal open={!!target} onClose={() => setTarget(null)} title="Write a review" description={target?.name}
        footer={<div className="flex justify-end gap-2.5"><Button variant="secondary" onClick={() => setTarget(null)}>Cancel</Button><Button onClick={submit}>Post review</Button></div>}>
        <div className="space-y-5">
          <div><p className="mb-1 text-[13px] font-medium">Your rating</p><StarPicker value={rating} onChange={setRating} /><p className="mt-1 text-[12.5px] text-gs-muted">{["", "Poor", "Fair", "Good", "Very good", "Excellent"][rating]}</p></div>
          <Field label="Your review" hint="Mention the fabric, fit and colour compared to the photos."><Textarea value={text} onChange={(e: { target: { value: string } }) => setText(e.target.value)} placeholder="What did you like or dislike?" /></Field>
        </div>
      </Modal>
    </div>
  );
}

export type { ToReview };
