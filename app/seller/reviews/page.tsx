"use client";

import { ME } from "@/lib/db";
import { useMemo, useState } from "react";
import { MessageSquare, Star } from "lucide-react";
import { patch } from "@/lib/db";
import { relTime } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader } from "@/components/ui/Surface";
import { Segmented, Textarea } from "@/components/ui/Form";
import { EmptyState, Progress, Skeleton, useDemoLoading, useToast } from "@/components/ui/Feedback";
import { Avatar, Stars, Thumb, stagger } from "@/components/ui/Bits";
import { CountUp } from "@/components/ui/Surface";
import { useMine } from "@/components/seller/common";

export default function SellerReviews() {
  const { db, seller } = useMine();
  const toast = useToast();
  const loading = useDemoLoading(450);
  const [filter, setFilter] = useState("all");
  const [replying, setReplying] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const all = useMemo(() => db.reviews.filter((r) => r.seller === ME.seller && r.status === "published"), [db.reviews]);
  const avg = all.length ? all.reduce((n, r) => n + r.rating, 0) / all.length : 0;
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: all.filter((r) => r.rating === n).length }));
  const shown = all.filter((r) => filter === "all" || (filter === "unanswered" ? !r.reply : r.rating === Number(filter)));

  const send = (id: string) => {
    if (!draft.trim()) return;
    patch("reviews", id, { reply: draft.trim() });
    setReplying(null); setDraft("");
    toast({ title: "Reply posted", body: "Shoppers can see it under the review." });
  };

  return (
    <div>
      <PageHeader title="Reviews" description="A quick, kind reply builds trust with the next shopper." />
      <div className="grid grid-cols-1 gap-6  lg:grid-cols-[320px_1fr]">
        <Card className="self-start">
          {loading ? <Skeleton className="h-[240px]" /> : <>
            <p className="text-[56px] font-semibold leading-none tracking-tight tabular-nums"><CountUp value={avg} format={(n) => n.toFixed(1)} /></p>
            <div className="mt-2 flex items-center gap-2"><Stars value={avg} size={18} /><span className="text-[13px] text-gs-muted">{all.length} reviews</span></div>
            <ul className="mt-5 space-y-2.5">
              {dist.map((d) => (
                <li key={d.n} className="flex items-center gap-3 text-[13px]"><span className="flex w-8 items-center gap-1 text-gs-muted">{d.n}<Star className="h-3 w-3 fill-gs-pink text-gs-pink" /></span><Progress value={all.length ? (d.c / all.length) * 100 : 0} className="flex-1" /><span className="w-6 text-right tabular-nums text-gs-muted">{d.c}</span></li>
              ))}
            </ul>
            <p className="mt-5 text-[12.5px] text-gs-muted">Shop rating shown on Gulsera: <b className="text-gs-ink">{seller.rating.toFixed(1)}</b></p>
          </>}
        </Card>

        <div>
          <div className="mb-4 overflow-x-auto"><Segmented id="rf" value={filter} onChange={setFilter} options={[{ key: "all", label: "All" }, { key: "unanswered", label: "Needs reply" }, { key: "5", label: "5 stars" }, { key: "4", label: "4" }, { key: "3", label: "3" }, { key: "2", label: "2 or less" }]} /></div>
          {loading ? <div className="space-y-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-32 rounded-3xl" />)}</div>
            : shown.length === 0 ? <Card><EmptyState icon={MessageSquare} title="No reviews here" text="Try another filter. New reviews appear as soon as shoppers post them." /></Card>
            : <ul className="space-y-4">
              {shown.map((r, i) => {
                const p = db.products.find((x) => x.id === r.productId);
                return (
                  <li key={r.id} style={stagger(i, 50)} className="animate-fade-up">
                    <Card>
                      <div className="flex gap-4">
                        <Avatar name={r.buyerName} size={42} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-semibold">{r.buyerName}</p><Stars value={r.rating} /></div><span className="text-[12.5px] text-gs-muted">{relTime(r.date)}</span></div>
                          <p className="mt-2.5 text-[14px] leading-relaxed">{r.text}</p>
                          {p && <div className="mt-3 flex items-center gap-2.5 text-[12.5px] text-gs-muted"><Thumb src={p.images[0]} className="h-9 w-7 !rounded-md" />{p.name}</div>}
                          {r.reply && replying !== r.id && <div className="mt-4 rounded-2xl bg-gs-blush/50 p-3.5"><p className="text-[12px] font-semibold text-gs-burgundy">Your reply</p><p className="mt-0.5 text-[13.5px]">{r.reply}</p></div>}
                          {replying === r.id ? (
                            <div className="mt-4 space-y-3"><Textarea autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Thank them or help them out" aria-label="Your reply" /><div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setReplying(null)}>Cancel</Button><Button size="sm" onClick={() => send(r.id)}>Post reply</Button></div></div>
                          ) : <button onClick={() => { setReplying(r.id); setDraft(r.reply ?? ""); }} className="mt-3 text-[13px] font-semibold text-gs-pink hover:underline">{r.reply ? "Edit reply" : "Reply"}</button>}
                        </div>
                      </div>
                    </Card>
                  </li>
                );
              })}
            </ul>}
        </div>
      </div>
    </div>
  );
}
