"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { useMemo, useState } from "react";
import { ArrowRight, BadgeCheck, Banknote, Download, LifeBuoy, Percent, RotateCcw, ShoppingBag, Shirt, Star, Store, Users, Wallet } from "lucide-react";
import { useDb } from "@/lib/db";
import { METRICS, heat, metricSeries, sellerShares, yearTotal, type Metric } from "@/lib/analytics";
import { delta, RANGES, sum, type Range } from "@/lib/data/series";
import { orderStatus, platformStats } from "@/lib/derive";
import { cn, compact, fmtDate, money, moneyShort, num, relTime, greeting } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader, StatCard } from "@/components/ui/Surface";
import { Segmented } from "@/components/ui/Form";
import { AreaChart, CHART, Donut, Heatmap, Legend, RankBars } from "@/components/charts/Charts";
import { StatusBadge, useToast, useDemoLoading, Skeleton } from "@/components/ui/Feedback";
import { Avatar, Thumb, stagger } from "@/components/ui/Bits";
import type { OrderStatus } from "@/lib/types";

const STATUS_COLORS: Record<string, string> = { delivered: CHART.pink, shipped: CHART.burgundy, packed: CHART.rose, confirmed: CHART.ink, placed: CHART.green, cancelled: CHART.grey };

export default function AdminOverview() {
  const { me } = useAuth();
  const db = useDb();
  const toast = useToast();
  const loading = useDemoLoading();
  const [metric, setMetric] = useState<Metric>("gmv");
  const [range, setRange] = useState<Range>("year");

  const m = METRICS[metric];
  const pts = useMemo(() => metricSeries(db, metric, range), [db, metric, range]);
  const total = sum(pts);
  const ps = platformStats(db);
  const gmvYear = yearTotal(db, "gmv");
  const spark = (k: Metric) => metricSeries(db, k, "6m").map((p) => p.value);

  const byStatus = useMemo(() => {
    const c: Record<string, number> = {};
    db.orders.forEach((o) => { const s = orderStatus(o); c[s] = (c[s] ?? 0) + 1; });
    return (["delivered", "shipped", "packed", "confirmed", "placed", "cancelled"] as OrderStatus[]).map((s) => ({ name: s === "placed" ? "New" : s[0].toUpperCase() + s.slice(1), value: c[s] ?? 0, color: STATUS_COLORS[s] }));
  }, [db.orders]);

  const shares = useMemo(() => sellerShares(db).filter((x) => x.share > 0).sort((a, b) => b.share - a.share), [db]);
  const cities = useMemo(() => {
    const c: Record<string, number> = {};
    db.orders.forEach((o) => { c[o.customer.city] = (c[o.customer.city] ?? 0) + o.total; });
    const t = Object.values(c).reduce((a, b) => a + b, 0) || 1;
    return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => ({ label: k, value: Math.round((v / t) * gmvYear) }));
  }, [db.orders, gmvYear]);
  const topProducts = useMemo(() => [...db.products].filter((p) => p.status === "active").sort((a, b) => b.sold * b.price - a.sold * a.price).slice(0, 5), [db.products]);
  const heatData = useMemo(() => heat(db), [db]);

  const pendingSellers = db.sellers.filter((s) => s.status === "pending");
  const attention = [
    { label: "Seller applications", n: pendingSellers.length, href: "/admin/sellers", icon: Store },
    { label: "Products awaiting review", n: db.products.filter((p) => p.status === "pending").length, href: "/admin/products", icon: Shirt },
    { label: "Payouts to approve", n: db.payouts.filter((p) => p.status === "pending").length, href: "/admin/payouts", icon: Wallet },
    { label: "Return requests", n: db.returns.filter((r) => r.status === "requested").length, href: "/admin/returns", icon: RotateCcw },
    { label: "Flagged reviews", n: db.reviews.filter((r) => r.status === "flagged").length, href: "/admin/reviews", icon: Star },
    { label: "Open support tickets", n: db.tickets.filter((t) => t.status === "open").length, href: "/admin/support", icon: LifeBuoy },
  ];
  const recent = db.orders.slice(0, 6);
  const codHeld = db.orders.filter((o) => o.paymentStatus === "collected").reduce((a, o) => a + o.total, 0);

  const stats = [
    { label: "Total sales", value: gmvYear, format: moneyShort, delta: delta(metricSeries(db, "gmv", "year")), hint: "YTD", icon: Banknote, tone: "pink" as const, spark: spark("gmv") },
    { label: "Gulsera commission", value: yearTotal(db, "commission"), format: moneyShort, delta: delta(metricSeries(db, "commission", "year")), hint: "YTD", icon: Percent, tone: "rose" as const, spark: spark("commission") },
    { label: "Orders", value: yearTotal(db, "orders"), format: num, delta: delta(metricSeries(db, "orders", "year")), hint: "YTD", icon: ShoppingBag, tone: "green" as const, spark: spark("orders") },
    { label: "New buyers", value: yearTotal(db, "buyers"), format: num, delta: delta(metricSeries(db, "buyers", "year")), hint: "YTD", icon: Users, tone: "sky" as const, spark: spark("buyers") },
    { label: "Active sellers", value: db.sellers.filter((s) => s.status === "active").length, format: num, hint: `${pendingSellers.length} waiting for approval`, icon: BadgeCheck, tone: "amber" as const },
    { label: "Average order value", value: Math.round(ps.gmv / Math.max(1, ps.live)), format: money, hint: "after delivery fees", icon: ShoppingBag, tone: "ink" as const },
    { label: "Cash with couriers", value: codHeld, format: moneyShort, hint: "to be remitted", icon: Wallet, tone: "pink" as const },
    { label: "Return rate", value: Math.round((db.returns.length / Math.max(1, db.orders.filter((o) => orderStatus(o) === "delivered").length)) * 1000) / 10, format: (n: number) => `${n.toFixed(1)}%`, hint: "of delivered orders", icon: RotateCcw, tone: "rose" as const },
  ];

  return (
    <div>
      <PageHeader title={greeting(me?.name)} description={`Here is how Gulsera is doing today, ${fmtDate(Date.now(), { weekday: "long", day: "numeric", month: "long" })}.`}
        actions={<><Button variant="secondary" icon={<Download className="h-4 w-4" />} onClick={() => toast({ title: "Report is being prepared", body: "We will email the CSV when it is ready.", tone: "info" })}>Export report</Button><Button href="/admin/reports" iconRight={<ArrowRight className="h-4 w-4" />}>Open reports</Button></>} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s, i) => loading
          ? <Skeleton key={s.label} className="h-[132px] rounded-3xl" />
          : <StatCard key={s.label} {...s} style={stagger(i, 60)} className="animate-fade-up" />)}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title={`${m.label} statistics`} subtitle={<span className="flex items-baseline gap-2"><b className="text-[22px] font-semibold tracking-tight text-gs-ink tabular-nums">{m.fmt(total)}</b><span className={cn("text-[12.5px] font-semibold", delta(pts) >= 0 ? "text-gs-green" : "text-gs-red")}>{delta(pts) >= 0 ? "+" : ""}{delta(pts)}% vs earlier</span></span>}
            action={<div className="flex flex-wrap items-center gap-2.5"><Segmented id="metric" size="sm" value={metric} onChange={setMetric} options={(Object.keys(METRICS) as Metric[]).map((k) => ({ key: k, label: METRICS[k].label }))} /><Segmented id="range" size="sm" value={range} onChange={setRange} options={RANGES} /></div>} />
          {loading ? <Skeleton className="h-[300px]" /> : <AreaChart key={`${metric}-${range}`} labels={pts.map((p) => p.label)} series={[{ name: m.label, color: CHART.pink, values: pts.map((p) => p.value) }]} height={300} format={m.short === moneyShort ? compact : compact} />}
        </Card>

        <Card>
          <CardHeader title="Orders by status" subtitle={`${db.orders.length} orders`} />
          <Donut parts={byStatus} total={db.orders.length} centerLabel="orders" size={188} />
          <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2.5">
            {byStatus.map((p) => <div key={p.name} className="flex items-center justify-between text-[13px]"><span className="flex items-center gap-2 text-gs-ink"><span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />{p.name}</span><b className="tabular-nums">{p.value}</b></div>)}
          </div>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardHeader title="Needs your attention" subtitle="Clear these to keep sellers and shoppers happy" />
          <ul className="-mx-2 space-y-1">
            {attention.map((a) => (
              <li key={a.label}>
                <Link href={a.href} className="group flex items-center gap-3 rounded-2xl px-2 py-2.5 transition hover:bg-gs-blush/50">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-gs-blush text-gs-pink transition group-hover:scale-105"><a.icon className="h-[19px] w-[19px]" strokeWidth={1.8} /></span>
                  <span className="flex-1 text-[14px] font-medium">{a.label}</span>
                  <span className={cn("grid h-7 min-w-7 place-items-center rounded-full px-2 text-[12.5px] font-bold", a.n ? "bg-gs-pink text-white" : "bg-gs-ivory text-gs-faint")}>{a.n}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Top sellers" subtitle="Share of sales this year" action={<Link href="/admin/sellers" className="text-[13px] font-semibold text-gs-pink hover:underline">View all</Link>} />
          <RankBars rows={shares.slice(0, 5).map((x) => ({ label: x.seller.name, sub: x.seller.city, value: Math.round(x.share * gmvYear) }))} format={moneyShort} />
        </Card>

        <Card>
          <CardHeader title="Sales by city" subtitle="Where shoppers are ordering from" />
          <RankBars rows={cities} format={moneyShort} color={CHART.burgundy} />
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card pad={false} className="xl:col-span-2">
          <div className="p-5 pb-3 md:p-6 md:pb-3"><CardHeader className="!mb-0" title="Recent orders" action={<Link href="/admin/orders" className="text-[13px] font-semibold text-gs-pink hover:underline">View all</Link>} /></div>
          <div className="thin-scroll overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[13.5px]">
              <tbody>
                {recent.map((o) => (
                  <tr key={o.id} className="border-t border-gs-line/70 transition hover:bg-gs-blush/30">
                    <td className="py-3 pl-6"><Link href={`/admin/orders/${o.id}`} className="font-semibold text-gs-ink hover:text-gs-pink">{o.id}</Link><p className="text-[12px] text-gs-muted">{relTime(o.createdAt)}</p></td>
                    <td className="px-3 py-3"><span className="flex items-center gap-2.5"><Avatar name={o.customer.name} size={30} /><span><span className="block font-medium">{o.customer.name}</span><span className="block text-[12px] text-gs-muted">{o.customer.city}</span></span></span></td>
                    <td className="hidden px-3 py-3 md:table-cell"><span className="flex -space-x-2">{o.subs.flatMap((s) => s.lines).slice(0, 3).map((l, i) => <Thumb key={i} src={l.image} className="h-9 w-7 !rounded-lg ring-2 ring-white" />)}</span></td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums">{money(o.total)}</td>
                    <td className="py-3 pl-3 pr-6 text-right"><StatusBadge status={orderStatus(o)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHeader title="Best selling pieces" action={<Link href="/admin/products" className="text-[13px] font-semibold text-gs-pink hover:underline">View all</Link>} />
          <ul className="space-y-3.5">
            {topProducts.map((p, i) => (
              <li key={p.id} className="flex items-center gap-3" style={stagger(i, 70)}>
                <Thumb src={p.images[0]} className="h-14 w-11" />
                <div className="min-w-0 flex-1"><p className="truncate text-[13.5px] font-medium">{p.name}</p><p className="truncate text-[12px] text-gs-muted">{db.sellers.find((s) => s.id === p.seller)?.name}</p></div>
                <div className="text-right"><p className="text-[13.5px] font-semibold tabular-nums">{p.sold} sold</p><p className="text-[12px] text-gs-muted">{moneyShort(p.sold * p.price)}</p></div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="When shoppers order" subtitle="Orders by weekday and time of day" action={<Legend items={[{ name: "Busier = deeper pink", color: CHART.pink }]} />} />
        <Heatmap rows={heatData.days} cols={heatData.cols} values={heatData.values} />
      </Card>
    </div>
  );
}
