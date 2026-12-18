"use client";

import { useState } from "react";
import { Eye, EyeOff, Flag, MessageSquare, Send, Star as StarIcon, ThumbsUp } from "lucide-react";
import { patch, useDb } from "@/lib/db";
import type { Review } from "@/lib/types";
import { fmtDate, num, relTime } from "@/lib/utils";
import { productOf, sellerName } from "@/lib/derive";
import { Button } from "@/components/ui/Button";
import { Card, PageHeader, StatCard } from "@/components/ui/Surface";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Field, Textarea } from "@/components/ui/Form";
import { Drawer } from "@/components/ui/Overlay";
import { StatusBadge, useToast, useDemoLoading } from "@/components/ui/Feedback";
import { Avatar, KeyValue, Stars, Thumb, stagger } from "@/components/ui/Bits";
import { logAudit } from "@/components/admin2/helpers";

export default function ReviewsPage() {
  const db = useDb();
  const toast = useToast();
  const loading = useDemoLoading(450);
  const [openId, setOpenId] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const open = db.reviews.find((r) => r.id === openId) ?? null;

  const setStatus = (ids: string[], status: Review["status"]) => {
    ids.forEach((id) => patch("reviews", id, { status }));
    logAudit(status === "published" ? "Published reviews" : "Hid reviews", `${ids.length} review${ids.length === 1 ? "" : "s"}`);
    toast({ title: status === "published" ? "Review published" : "Review hidden", body: `${ids.length} review${ids.length === 1 ? "" : "s"} updated.` });
  };

  const avg = db.reviews.length ? db.reviews.reduce((a, r) => a + r.rating, 0) / db.reviews.length : 0;
  const columns: Column<Review>[] = [
    { key: "review", header: "Review", cell: (r) => {
      const p = productOf(db, r.productId);
      return (
        <span className="flex items-center gap-3">
          {p ? <Thumb src={p.images[0]} className="h-12 w-9" /> : <Avatar name={r.buyerName} />}
          <span className="min-w-0 max-w-[340px]"><span className="flex items-center gap-2"><Stars value={r.rating} size={13} /><span className="truncate text-[12px] text-gs-muted">{r.buyerName}</span></span><span className="mt-0.5 block truncate text-[13.5px]">{r.text}</span></span>
        </span>
      );
    } },
    { key: "product", header: "Product", hide: "lg", cell: (r) => <span className="line-clamp-1 max-w-[180px]">{productOf(db, r.productId)?.name ?? "Removed product"}</span> },
    { key: "seller", header: "Seller", hide: "md", cell: (r) => sellerName(db, r.seller) },
    { key: "rating", header: "Rating", sortable: true, value: (r) => r.rating, hide: "sm", cell: (r) => <span className="font-semibold tabular-nums">{r.rating}.0</span> },
    { key: "date", header: "Posted", sortable: true, value: (r) => +new Date(r.date), hide: "md", cell: (r) => <span className="text-gs-muted">{relTime(r.date)}</span> },
    { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div>
      <PageHeader title="Reviews" description="Keep reviews honest. Publish genuine feedback, hide anything abusive or off topic." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2  xl:grid-cols-4">
        <StatCard label="All reviews" value={db.reviews.length} format={num} icon={MessageSquare} tone="pink" hint="across the store" className="animate-fade-up" />
        <StatCard label="Average rating" value={Math.round(avg * 10) / 10} format={(n) => n.toFixed(1)} icon={StarIcon} tone="amber" hint="out of 5" className="animate-fade-up" style={stagger(1)} />
        <StatCard label="Flagged for review" value={db.reviews.filter((r) => r.status === "flagged").length} format={num} icon={Flag} tone="rose" hint="needs a decision" className="animate-fade-up" style={stagger(2)} />
        <StatCard label="Seller replies" value={db.reviews.filter((r) => r.reply).length} format={num} icon={ThumbsUp} tone="green" hint="shop owners answered" className="animate-fade-up" style={stagger(3)} />
      </div>

      <Card pad={false} className="mt-6 pt-5">
        <DataTable rows={db.reviews} columns={columns} rowKey={(r) => r.id} loading={loading} selectable pageSize={8} search={(r) => `${r.text} ${r.buyerName} ${productOf(db, r.productId)?.name ?? ""}`} searchPlaceholder="Search reviews"
          tabs={[{ key: "all", label: "All", match: () => true }, { key: "published", label: "Published", match: (r) => r.status === "published" }, { key: "flagged", label: "Flagged", match: (r) => r.status === "flagged" }, { key: "hidden", label: "Hidden", match: (r) => r.status === "hidden" }]}
          filters={[{ key: "rating", label: "Rating", options: [5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} stars` })), match: (r, v) => r.rating === Number(v) }]}
          bulk={(ids, clear) => (<><Button size="sm" variant="soft" icon={<Eye className="h-4 w-4" />} onClick={() => { setStatus(ids, "published"); clear(); }}>Publish</Button><Button size="sm" variant="secondary" icon={<EyeOff className="h-4 w-4" />} onClick={() => { setStatus(ids, "hidden"); clear(); }}>Hide</Button></>)}
          onRowClick={(r) => { setOpenId(r.id); setReply(r.reply ?? ""); }}
          empty={{ icon: MessageSquare, title: "No reviews here", text: "Reviews that match these filters will show up in this list." }} />
      </Card>

      <Drawer open={!!open} onClose={() => setOpenId(null)} title="Review details" subtitle={open ? `Posted ${fmtDate(open.date)}` : undefined}
        footer={open && (
          <div className="flex flex-wrap justify-end gap-2.5">
            {open.status !== "hidden" && <Button variant="secondary" icon={<EyeOff className="h-4 w-4" />} onClick={() => setStatus([open.id], "hidden")}>Hide review</Button>}
            {open.status !== "published" && <Button icon={<Eye className="h-4 w-4" />} onClick={() => setStatus([open.id], "published")}>Publish review</Button>}
          </div>
        )}>
        {open && (() => {
          const p = productOf(db, open.productId);
          return (
            <div className="space-y-5">
              {p && (
                <div className="flex items-center gap-3 rounded-2xl bg-gs-ivory p-3">
                  <Thumb src={p.images[0]} className="h-16 w-12" />
                  <div className="min-w-0"><p className="truncate text-[14px] font-semibold">{p.name}</p><p className="text-[12.5px] text-gs-muted">{sellerName(db, open.seller)}</p></div>
                </div>
              )}
              <div>
                <div className="flex items-center gap-3"><Avatar name={open.buyerName} size={40} /><div><p className="text-[14px] font-semibold">{open.buyerName}</p><Stars value={open.rating} /></div><span className="ml-auto"><StatusBadge status={open.status} /></span></div>
                <p className="mt-3 rounded-2xl bg-gs-blush/40 p-4 text-[14px] leading-relaxed">{open.text}</p>
              </div>
              <KeyValue rows={[["Seller", sellerName(db, open.seller)], ["Product price", p ? `PKR ${p.price.toLocaleString("en-US")}` : "Not available"], ["Review id", open.id]]} />
              <div>
                <Field label="Reply as Gulsera" hint="Shown under the review on the product page."><Textarea rows={3} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Thank you for your feedback." /></Field>
                <div className="mt-3 flex justify-end"><Button size="sm" icon={<Send className="h-4 w-4" />} disabled={!reply.trim() || reply === open.reply} onClick={() => { patch("reviews", open.id, { reply: reply.trim() }); toast({ title: "Reply saved" }); logAudit("Replied to review", open.id); }}>Save reply</Button></div>
              </div>
            </div>
          );
        })()}
      </Drawer>
    </div>
  );
}
