"use client";

import { useMemo, useState } from "react";
import { Bell, BellOff, CheckCheck, CreditCard, Package, RotateCcw, Star, Sparkles, type LucideIcon } from "lucide-react";
import { commit, markNoticesRead, setDb, useDb } from "@/lib/db";
import { api } from "@/lib/api";
import type { Notice } from "@/lib/types";
import { cn, relTime } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Surface";
import { EmptyState, Skeleton, useDemoLoading, useToast } from "@/components/ui/Feedback";
import { stagger } from "@/components/ui/Bits";

const KIND: Record<Notice["kind"], { icon: LucideIcon; tint: string }> = {
  order: { icon: Package, tint: "bg-gs-blush text-gs-pink" },
  money: { icon: CreditCard, tint: "bg-gs-greenSoft text-gs-green" },
  review: { icon: Star, tint: "bg-gs-amberSoft text-gs-amber" },
  return: { icon: RotateCcw, tint: "bg-gs-skySoft text-gs-sky" },
  stock: { icon: Package, tint: "bg-gs-amberSoft text-gs-amber" },
  seller: { icon: Sparkles, tint: "bg-gs-blush text-gs-pink" },
  system: { icon: Bell, tint: "bg-gs-ivory text-gs-muted" },
};
const FILTERS = [
  { key: "all", label: "All" },
  { key: "unread", label: "Unread" },
  { key: "order", label: "Orders" },
  { key: "money", label: "Offers and refunds" },
  { key: "review", label: "Reviews" },
] as const;

export default function BuyerNotifications() {
  const db = useDb();
  const toast = useToast();
  const loading = useDemoLoading(400);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const list = db.notices.buyer;
  const unread = list.filter((n) => n.unread).length;
  const shown = useMemo(() => list.filter((n) => (filter === "all" ? true : filter === "unread" ? n.unread : n.kind === filter)), [list, filter]);
  const read = (id: string) => { setDb((d) => ({ ...d, notices: { ...d.notices, buyer: d.notices.buyer.map((n) => (n.id === id ? { ...n, unread: false } : n)) } })); void commit(() => api("POST", `/notifications/${id}/read`)); };

  return (
    <div>
      <PageHeader title="Notifications" description="Order updates, price drops on saved items and replies from support."
        actions={<Button variant="secondary" icon={<CheckCheck className="h-4 w-4" />} disabled={unread === 0} onClick={() => { markNoticesRead("buyer"); toast({ title: "All caught up", body: "Every notification is marked as read." }); }}>Mark all read</Button>} />

      <div className="no-scrollbar mb-4 flex gap-1.5 overflow-x-auto">
        {FILTERS.map((f) => {
          const on = f.key === filter;
          const n = f.key === "all" ? list.length : f.key === "unread" ? unread : list.filter((x) => x.kind === f.key).length;
          return (
            <button key={f.key} onClick={() => setFilter(f.key)} aria-pressed={on} className={cn("flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-medium outline-none transition focus-visible:ring-2 focus-visible:ring-gs-pink/40", on ? "border-gs-pink bg-gs-blush text-gs-pink" : "border-gs-border bg-white text-gs-muted hover:border-gs-ink hover:text-gs-ink")}>
              {f.label}<span className={cn("text-[11.5px] font-semibold", on ? "text-gs-pink" : "text-gs-faint")}>{n}</span>
            </button>
          );
        })}
      </div>

      <Card pad={false}>
        {loading ? <div className="space-y-3 p-5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 rounded-2xl" />)}</div> : shown.length === 0 ? (
          <EmptyState icon={BellOff} title={filter === "unread" ? "Nothing new" : "No notifications here"} text={filter === "unread" ? "You have read everything. New updates will show up here." : "Updates about this topic will appear here."} />
        ) : (
          <ul className="divide-y divide-gs-line/70">
            {shown.map((n, i) => {
              const k = KIND[n.kind];
              return (
                <li key={n.id} style={stagger(i, 55)} className="animate-fade-up">
                  <button onClick={() => read(n.id)} className={cn("flex w-full items-start gap-3.5 px-4 py-4 text-left transition hover:bg-gs-blush/30 sm:px-6", n.unread && "bg-gs-blush/25")}>
                    <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-2xl", k.tint)}><k.icon className="h-5 w-5" strokeWidth={1.8} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-3"><span className="text-[14.5px] font-semibold text-gs-ink">{n.title}</span><span className="shrink-0 text-[12px] text-gs-faint">{relTime(n.at)}</span></span>
                      <span className="mt-0.5 block text-[13.5px] text-gs-muted">{n.body}</span>
                    </span>
                    {n.unread && <span aria-label="Unread" className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-gs-pink" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
