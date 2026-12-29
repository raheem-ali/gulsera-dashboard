"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, Bell, CheckCircle2, Heart, Package, Truck, Wallet } from "lucide-react";
import { useDb } from "@/lib/db";
import { orderStatus } from "@/lib/derive";
import { cn, compact, fmtDate, money, moneyShort, num, relTime } from "@/lib/utils";
import { Card, CardHeader, PageHeader, StatCard, BrandPanel } from "@/components/ui/Surface";
import { Button } from "@/components/ui/Button";
import { Skeleton, StatusBadge, useDemoLoading } from "@/components/ui/Feedback";
import { Thumb, Tracker, stagger } from "@/components/ui/Bits";
import { BarChart, CHART } from "@/components/charts/Charts";
import { ProductTile, isActive, payLabel, sellerNameOf, useMyOrders } from "@/components/buyer/parts";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function BuyerOverview() {
  const db = useDb();
  const orders = useMyOrders();
  const loading = useDemoLoading();

  const inProgress = orders.filter(isActive);
  const delivered = orders.filter((o) => orderStatus(o) === "delivered");
  const spent = orders.filter((o) => !["cancelled", "returned"].includes(orderStatus(o))).reduce((n, o) => n + o.total, 0);
  const active = inProgress[0];
  const saved = db.saved.map((id) => db.products.find((p) => p.id === id)).filter(Boolean) as typeof db.products;
  const recommended = useMemo(() => db.products.filter((p) => p.status === "active" && p.stock > 0 && !db.saved.includes(p.id)).sort((a, b) => b.rating - a.rating || b.createdAt - a.createdAt).slice(0, 6), [db.products, db.saved]);
  const notices = db.notices.buyer.slice(0, 3);
  const unread = db.notices.buyer.filter((n) => n.unread).length;

  // Spending by month for the last six months, from real orders.
  const spend = useMemo(() => {
    const now = new Date(Date.UTC(2026, 11, 17));
    const buckets = Array.from({ length: 6 }, (_, i) => { const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (5 - i), 1)); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), v: 0 }; });
    orders.filter((o) => !["cancelled", "returned"].includes(orderStatus(o))).forEach((o) => { const d = new Date(o.createdAt); const b = buckets.find((x) => x.y === d.getUTCFullYear() && x.m === d.getUTCMonth()); if (b) b.v += o.total; });
    return buckets;
  }, [orders]);

  const stats = [
    { label: "Orders on the way", value: inProgress.length, format: num, hint: inProgress.length ? "Track below" : "Nothing pending", icon: Truck, tone: "pink" as const },
    { label: "Delivered", value: delivered.length, format: num, hint: "orders so far", icon: CheckCircle2, tone: "green" as const },
    { label: "Saved items", value: db.saved.length, format: num, hint: "in your list", icon: Heart, tone: "rose" as const },
    { label: "Total spent", value: spent, format: moneyShort, hint: "excl. cancelled", icon: Wallet, tone: "amber" as const, spark: spend.map((b) => b.v) },
  ];

  return (
    <div>
      <PageHeader title="Hello, Ayesha" description="Your orders, returns and saved pieces in one place." actions={<Button href="/buyer/orders" variant="secondary">All orders</Button>} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s, i) => loading ? <Skeleton key={s.label} className="h-[132px] rounded-3xl" /> : <StatCard key={s.label} {...s} style={stagger(i, 60)} className="animate-fade-up" />)}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader title={active ? `Order ${active.id} is on its way` : "No orders on the way"} subtitle={active ? `Placed ${fmtDate(active.createdAt)} · ${payLabel(active)}` : "When you place an order you can follow it here."} action={active && <Button href={`/buyer/orders/${active.id}`} variant="soft" size="sm" iconRight={<ArrowRight className="h-4 w-4" />}>Details</Button>} />
            {loading ? <Skeleton className="h-40" /> : active ? (
              <div className="space-y-6">
                {active.subs.filter((s) => s.status !== "cancelled").map((s) => (
                  <div key={s.id} className="rounded-2xl bg-gs-canvas/70 p-4">
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3"><Thumb src={s.lines[0].image} className="h-12 w-10" /><div className="min-w-0"><p className="truncate text-[14px] font-semibold">{sellerNameOf(db.sellers, s.seller)}</p><p className="truncate text-[12.5px] text-gs-muted">{s.lines.map((l) => l.name).join(", ")}</p></div></div>
                      <StatusBadge status={s.status} />
                    </div>
                    <div className="hidden sm:block"><Tracker sub={s} layout="horizontal" /></div>
                    <div className="sm:hidden"><Tracker sub={s} /></div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl bg-gs-canvas/70 p-8 text-center text-[13.5px] text-gs-muted"><Package className="mx-auto mb-2 h-7 w-7 text-gs-pink" strokeWidth={1.6} />Nothing is on its way right now.</div>
            )}
          </Card>

          <Card pad={false}>
            <div className="p-5 pb-3 md:p-6 md:pb-3"><CardHeader className="!mb-0" title="Recent orders" action={<Link href="/buyer/orders" className="text-[13px] font-semibold text-gs-pink hover:underline">View all</Link>} /></div>
            {orders.length === 0 && !loading && <p className="px-6 pb-6 text-[13.5px] text-gs-muted">You have not placed an order yet.</p>}
            <ul>
              {(loading ? [] : orders.slice(0, 4)).map((o, i) => (
                <li key={o.id} style={stagger(i, 60)} className="animate-fade-up border-t border-gs-line/70">
                  <Link href={`/buyer/orders/${o.id}`} className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-gs-blush/30 md:px-6">
                    <span className="flex -space-x-2.5">{o.subs.flatMap((s) => s.lines).slice(0, 3).map((l, k) => <Thumb key={k} src={l.image} className="h-12 w-10 ring-2 ring-white" />)}</span>
                    <div className="min-w-0 flex-1"><p className="text-[14px] font-semibold">{o.id}</p><p className="truncate text-[12.5px] text-gs-muted">{fmtDate(o.createdAt)} · {o.subs.flatMap((s) => s.lines).map((l) => l.name).join(", ")}</p></div>
                    <div className="text-right"><p className="text-[13.5px] font-semibold tabular-nums">{money(o.total)}</p><div className="mt-1"><StatusBadge status={orderStatus(o)} /></div></div>
                  </Link>
                </li>
              ))}
              {loading && Array.from({ length: 3 }, (_, i) => <li key={i} className="border-t border-gs-line/70 px-6 py-4"><Skeleton className="h-12" /></li>)}
            </ul>
          </Card>
        </div>

        <div className="space-y-6">
          <BrandPanel>
            <p className="font-promo text-[28px] leading-tight">Sell on Gulsera</p>
            <p className="mt-2 text-[13.5px] leading-relaxed text-white/80">Open your own shop. Orders reach you by email and you set the delivery charge for every city.</p>
            <Link href="/buyer/settings#seller" className="mt-4 inline-flex rounded-full bg-white px-5 py-2 text-[13px] font-semibold text-gs-burgundy transition hover:bg-gs-blush">Become a seller</Link>
          </BrandPanel>

          <Card>
            <CardHeader title="Your spending" subtitle="Last six months, delivery included" />
            <BarChart labels={spend.map((b) => MONTHS[b.m])} series={[{ name: "Spent", color: CHART.pink, values: spend.map((b) => b.v) }]} height={190} format={compact} />
          </Card>

          <Card>
            <CardHeader title="Notifications" subtitle={unread ? `${unread} unread` : "All caught up"} action={<Link href="/buyer/notifications" className="text-[13px] font-semibold text-gs-pink hover:underline">See all</Link>} />
            <ul className="space-y-3.5">
              {notices.map((n) => (
                <li key={n.id} className="flex gap-3"><span className={cn("mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl", n.unread ? "bg-gs-blush text-gs-pink" : "bg-gs-ivory text-gs-faint")}><Bell className="h-4 w-4" /></span><div className="min-w-0"><p className="text-[13.5px] font-medium">{n.title}</p><p className="text-[12.5px] text-gs-muted">{n.body}</p><p className="mt-0.5 text-[11.5px] text-gs-faint">{relTime(n.at)}</p></div></li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      {saved.length > 0 && (
        <Card className="mt-6">
          <CardHeader title="Saved for later" subtitle={`${saved.length} pieces you liked`} action={<Link href="/buyer/saved" className="text-[13px] font-semibold text-gs-pink hover:underline">View all</Link>} />
          <div className="no-scrollbar -mx-1 flex gap-4 overflow-x-auto px-1 pb-1">
            {saved.slice(0, 8).map((p, i) => <div key={p.id} className="w-[150px] shrink-0 sm:w-[180px]"><ProductTile p={p} sellerName={sellerNameOf(db.sellers, p.seller)} index={i} /></div>)}
          </div>
        </Card>
      )}

      <Card className="mt-6">
        <CardHeader title="Recommended for you" subtitle="Highly rated pieces from our boutiques" />
        <div className="no-scrollbar -mx-1 flex gap-4 overflow-x-auto px-1 pb-1">
          {recommended.map((p, i) => <div key={p.id} className="w-[150px] shrink-0 sm:w-[180px]"><ProductTile p={p} sellerName={sellerNameOf(db.sellers, p.seller)} index={i} /></div>)}
        </div>
      </Card>
    </div>
  );
}

