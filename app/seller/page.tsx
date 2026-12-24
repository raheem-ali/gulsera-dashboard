"use client";

import { useAuth } from "@/lib/auth";
import { ME } from "@/lib/db";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, Boxes, ExternalLink, Landmark, Package, PackageCheck, Plus, ShoppingBag, Star, Truck, Wallet } from "lucide-react";
import { metricSeries, yearTotal, delta, sum, type Metric } from "@/lib/analytics";
import { RANGES, type Range } from "@/lib/data/series";
import { NEXT_LABEL, NEXT_STATUS } from "@/lib/derive";
import { cn, compact, fmtDate, money, moneyShort, num, relTime, SITE_URL, greeting } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { BrandPanel, Card, CardHeader, PageHeader, StatCard } from "@/components/ui/Surface";
import { Segmented } from "@/components/ui/Form";
import { AreaChart, CHART, RankBars } from "@/components/charts/Charts";
import { Skeleton, StatusBadge, useDemoLoading, useToast } from "@/components/ui/Feedback";
import { Avatar, Stars, Thumb, stagger } from "@/components/ui/Bits";
import { stockLabel, updateSub, useMine } from "@/components/seller/common";

export default function SellerOverview() {
  const { me } = useAuth();
  const { db, seller, products, rows, stats, share } = useMine();
  const toast = useToast();
  const loading = useDemoLoading();
  const [metric, setMetric] = useState<"gmv" | "orders">("gmv");
  const [range, setRange] = useState<Range>("year");

  const pts = useMemo(() => metricSeries(db, metric as Metric, range, ME.seller), [db, metric, range]);
  const total = sum(pts);
  const salesYear = yearTotal(db, "gmv", ME.seller);
  const net = Math.round(salesYear * (1 - seller.commission / 100));
  const spark = (m: Metric) => metricSeries(db, m, "6m", ME.seller).map((p) => p.value);
  const lowStock = products.filter((p) => p.stock <= 5).sort((a, b) => a.stock - b.stock);
  const live = products.filter((p) => p.status === "active").length;
  const myReviews = db.reviews.filter((r) => r.seller === ME.seller && r.status === "published");
  const todo = rows.filter((r) => ["placed", "confirmed", "packed"].includes(r.sub.status)).slice(0, 5);
  const top = [...products].filter((p) => p.status === "active").sort((a, b) => b.sold * b.price - a.sold * a.price).slice(0, 5);
  const nextPayout = db.payouts.find((p) => p.seller === ME.seller && p.status !== "paid");

  const cards = [
    { label: "Sales this year", value: salesYear, format: moneyShort, delta: delta(metricSeries(db, "gmv", "year", ME.seller)), hint: "YTD", icon: Wallet, tone: "pink" as const, spark: spark("gmv") },
    { label: "Net earnings", value: net, format: moneyShort, hint: `after ${seller.commission}% commission`, icon: Landmark, tone: "rose" as const },
    { label: "New orders", value: stats.newOrders, format: num, hint: "waiting for you to confirm", icon: ShoppingBag, tone: "amber" as const },
    { label: "Ready to ship", value: stats.toShip, format: num, hint: "confirmed or packed", icon: PackageCheck, tone: "green" as const },
    { label: "Cash to collect", value: stats.pendingCod, format: moneyShort, hint: "COD on open orders", icon: Truck, tone: "sky" as const },
    { label: "Live products", value: live, format: num, hint: `${products.length - live} not live`, icon: Package, tone: "ink" as const },
    { label: "Low stock", value: lowStock.length, format: num, hint: "5 or fewer left", icon: Boxes, tone: "amber" as const },
    { label: "Shop rating", value: seller.rating, format: (n: number) => n.toFixed(1), hint: `${myReviews.length} published reviews`, icon: Star, tone: "pink" as const },
  ];

  return (
    <div>
      <PageHeader title={greeting(me?.name)} description={`${seller.name} · ${fmtDate(Date.now(), { weekday: "long", day: "numeric", month: "long" })}`}
        actions={<><Button variant="secondary" href={`${SITE_URL}/brand/${seller.id}`} external icon={<ExternalLink className="h-4 w-4" />}>View my shop</Button><Button href="/seller/products/new" icon={<Plus className="h-4 w-4" />}>Add product</Button></>} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c, i) => loading ? <Skeleton key={c.label} className="h-[132px] rounded-3xl" /> : <StatCard key={c.label} {...c} style={stagger(i, 60)} className="animate-fade-up" />)}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title={metric === "gmv" ? "Sales" : "Orders"}
            subtitle={<span className="flex items-baseline gap-2"><b className="text-[22px] font-semibold tracking-tight text-gs-ink tabular-nums">{metric === "gmv" ? money(total) : num(total)}</b><span className={cn("text-[12.5px] font-semibold", delta(pts) >= 0 ? "text-gs-green" : "text-gs-red")}>{delta(pts) >= 0 ? "+" : ""}{delta(pts)}% vs earlier</span></span>}
            action={<div className="flex flex-wrap items-center gap-2.5"><Segmented id="s-metric" size="sm" value={metric} onChange={setMetric} options={[{ key: "gmv", label: "Sales" }, { key: "orders", label: "Orders" }]} /><Segmented id="s-range" size="sm" value={range} onChange={setRange} options={RANGES} /></div>} />
          {loading ? <Skeleton className="h-[300px]" /> : <AreaChart key={`${metric}-${range}`} labels={pts.map((p) => p.label)} series={[{ name: metric === "gmv" ? "Sales" : "Orders", color: CHART.pink, values: pts.map((p) => p.value) }]} height={300} format={compact} />}
        </Card>

        <div className="flex flex-col gap-6">
          <BrandPanel>
            <p className="text-[13px] text-white/75">{nextPayout ? "Next payout" : "Payouts"}</p>
            <p className="mt-1 text-[30px] font-semibold tracking-tight tabular-nums">{nextPayout ? money(nextPayout.amount) : "All paid up"}</p>
            <p className="mt-1 text-[13px] text-white/75">{nextPayout ? `${nextPayout.period} · ${nextPayout.method}, ${nextPayout.status}` : "Nothing is waiting to be paid out."}</p>
            {db.settings.payoutSchedule && <p className="mt-5 font-promo text-[19px] leading-snug">Payout schedule: {db.settings.payoutSchedule.toLowerCase()}, after delivery.</p>}
            <Link href="/seller/earnings" className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-gs-burgundy transition hover:bg-gs-blush">Open earnings<ArrowRight className="h-4 w-4" /></Link>
          </BrandPanel>
          <Card className="flex-1">
            <CardHeader title="Low stock" action={<Link href="/seller/inventory" className="text-[13px] font-semibold text-gs-pink hover:underline">Inventory</Link>} />
            {lowStock.length === 0 ? <p className="text-[13.5px] text-gs-muted">Every product has more than 5 in stock.</p> : (
              <ul className="space-y-3">
                {lowStock.slice(0, 4).map((p) => (
                  <li key={p.id} className="flex items-center gap-3"><Thumb src={p.images[0]} className="h-12 w-9" /><div className="min-w-0 flex-1"><p className="truncate text-[13.5px] font-medium">{p.name}</p><p className="flex items-center gap-1.5 text-[12px] text-gs-amber"><AlertTriangle className="h-3.5 w-3.5" />{stockLabel(p.stock)}</p></div><Link href={`/seller/products/${p.id}`} className="text-[12.5px] font-semibold text-gs-pink hover:underline">Restock</Link></li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card pad={false} className="xl:col-span-2">
          <div className="p-5 pb-3 md:p-6 md:pb-3"><CardHeader className="!mb-0" title="Orders to handle" subtitle="Confirm, pack and hand over to the courier" action={<Link href="/seller/orders" className="text-[13px] font-semibold text-gs-pink hover:underline">View all orders</Link>} /></div>
          {todo.length === 0 ? <p className="px-6 pb-6 text-[13.5px] text-gs-muted">You are all caught up. New orders appear here.</p> : (
            <ul>
              {todo.map(({ sub, order }, i) => (
                <li key={sub.id} style={stagger(i, 60)} className="flex animate-fade-up flex-wrap items-center gap-3 border-t border-gs-line/70 px-6 py-3.5 transition hover:bg-gs-blush/30">
                  <span className="flex -space-x-2">{sub.lines.slice(0, 2).map((l, k) => <Thumb key={k} src={l.image} className="h-11 w-9 ring-2 ring-white" />)}</span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/seller/orders/${order.id}`} className="text-[13.5px] font-semibold hover:text-gs-pink">{order.id}</Link>
                    <p className="truncate text-[12.5px] text-gs-muted">{order.customer.name} · {order.customer.city} · {relTime(order.createdAt)}</p>
                  </div>
                  <span className="text-[13.5px] font-semibold tabular-nums">{money(sub.subtotal)}</span>
                  <StatusBadge status={sub.status} />
                  {NEXT_STATUS[sub.status] && sub.status !== "packed" && <Button size="sm" variant="soft" onClick={() => { updateSub(order.id, sub.id, NEXT_STATUS[sub.status]!); toast({ title: `${order.id} updated`, body: NEXT_LABEL[sub.status] }); }}>{NEXT_LABEL[sub.status]}</Button>}
                  {sub.status === "packed" && <Button size="sm" variant="soft" href={`/seller/orders/${order.id}`}>Hand to courier</Button>}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="Best sellers" subtitle="By sales value" />
            <RankBars rows={top.map((p) => ({ label: p.name, sub: `${p.sold} sold`, value: p.sold * p.price, image: p.images[0] }))} format={moneyShort} />
          </Card>
          <Card>
            <CardHeader title="Latest reviews" action={<Link href="/seller/reviews" className="text-[13px] font-semibold text-gs-pink hover:underline">View all</Link>} />
            <ul className="space-y-4">
              {myReviews.slice(0, 3).map((r) => (
                <li key={r.id} className="flex gap-3"><Avatar name={r.buyerName} size={34} /><div className="min-w-0"><div className="flex items-center gap-2"><span className="text-[13px] font-semibold">{r.buyerName}</span><Stars value={r.rating} size={12} /></div><p className="line-clamp-2 text-[13px] text-gs-muted">{r.text}</p></div></li>
              ))}
              {myReviews.length === 0 && <p className="text-[13.5px] text-gs-muted">No reviews yet.</p>}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
