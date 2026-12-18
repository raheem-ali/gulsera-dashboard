"use client";

import { useMemo, useState } from "react";
import { Eye, Percent, ShoppingBag, UserPlus } from "lucide-react";
import { delta, metricSeries, sum, heat } from "@/lib/analytics";
import { RANGES, type Range } from "@/lib/data/series";
import { cn, compact, num } from "@/lib/utils";
import { Card, CardHeader, PageHeader, StatCard } from "@/components/ui/Surface";
import { Segmented } from "@/components/ui/Form";
import { AreaChart, BarChart, CHART, Donut, Heatmap, RankBars } from "@/components/charts/Charts";
import { Progress, Skeleton, useDemoLoading } from "@/components/ui/Feedback";
import { stagger } from "@/components/ui/Bits";
import { useMine } from "@/components/seller/common";

export default function SellerAnalytics() {
  const { db, products, rows, share } = useMine();
  const loading = useDemoLoading(500);
  const [range, setRange] = useState<Range>("6m");

  const orders = useMemo(() => metricSeries("orders", range, share, 5), [range, share]);
  const visits = useMemo(() => orders.map((p, i) => ({ label: p.label, value: Math.round(p.value * (34 + ((i * 7) % 9))) })), [orders]);
  const buyers = useMemo(() => metricSeries("buyers", range, share, 5), [range, share]);
  const conv = (sum(orders) / Math.max(1, sum(visits))) * 100;

  const byCat = useMemo(() => {
    const m: Record<string, number> = {};
    rows.forEach((r) => r.sub.lines.forEach((l) => { const c = db.products.find((p) => p.id === l.productId)?.category ?? "other"; m[c] = (m[c] ?? 0) + l.price * l.qty; }));
    const palette = [CHART.pink, CHART.burgundy, CHART.rose, CHART.ink, CHART.green, CHART.grey];
    return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v], i) => ({ name: db.categories.find((c) => c.slug === k)?.name ?? k, value: v, color: palette[i] }));
  }, [rows, db]);
  const byCity = useMemo(() => {
    const m: Record<string, number> = {};
    rows.forEach((r) => { m[r.order.customer.city] = (m[r.order.customer.city] ?? 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, value]) => ({ label, value }));
  }, [rows]);
  const topViewed = [...products].sort((a, b) => b.views - a.views).slice(0, 5);
  const h = useMemo(() => heat(31), []);
  const totalViews = sum(visits);
  const funnel = [{ label: "Product views", v: totalViews }, { label: "Added to bag", v: Math.round(totalViews * 0.092) }, { label: "Reached checkout", v: Math.round(totalViews * 0.041) }, { label: "Orders placed", v: sum(orders) }];

  return (
    <div>
      <PageHeader title="Analytics" description="See what shoppers look at, what they buy and where they are." actions={<Segmented id="ar" value={range} onChange={setRange} options={RANGES} />} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2  xl:grid-cols-4">
        {loading ? [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[132px] rounded-3xl" />) : <>
          <StatCard label="Shop visits" value={totalViews} format={compact} delta={delta(visits)} hint="in range" icon={Eye} tone="pink" spark={visits.map((p) => p.value)} className="animate-fade-up" />
          <StatCard label="Orders" value={sum(orders)} format={num} delta={delta(orders)} hint="in range" icon={ShoppingBag} tone="green" spark={orders.map((p) => p.value)} style={stagger(1, 60)} className="animate-fade-up" />
          <StatCard label="Conversion" value={conv} format={(n) => `${n.toFixed(1)}%`} hint="visits that order" icon={Percent} tone="rose" style={stagger(2, 60)} className="animate-fade-up" />
          <StatCard label="New customers" value={sum(buyers)} format={num} delta={delta(buyers)} hint="first-time buyers" icon={UserPlus} tone="sky" spark={buyers.map((p) => p.value)} style={stagger(3, 60)} className="animate-fade-up" />
        </>}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2"><CardHeader title="Shop visits" subtitle="People who opened your shop or a product" />
          {loading ? <Skeleton className="h-[280px]" /> : <AreaChart key={range} labels={visits.map((p) => p.label)} series={[{ name: "Visits", color: CHART.pink, values: visits.map((p) => p.value) }]} height={280} />}</Card>
        <Card><CardHeader title="Sales by category" subtitle="Share of your sales" />
          {loading ? <Skeleton className="h-[220px]" /> : <><Donut parts={byCat} centerLabel="PKR sold" size={172} />
            <ul className="mt-5 space-y-2">{byCat.map((p) => <li key={p.name} className="flex items-center justify-between text-[13px]"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />{p.name}</span><b className="tabular-nums">{compact(p.value)}</b></li>)}</ul></>}</Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <Card><CardHeader title="Orders over time" />{loading ? <Skeleton className="h-[240px]" /> : <BarChart key={range} labels={orders.map((p) => p.label)} series={[{ name: "Orders", color: CHART.burgundy, values: orders.map((p) => p.value) }]} height={240} />}</Card>
        <Card><CardHeader title="Where orders go" subtitle="Orders by city" /><RankBars rows={byCity} format={num} color={CHART.burgundy} /></Card>
        <Card className="lg:col-span-2 xl:col-span-1"><CardHeader title="Shopper journey" subtitle="From first look to order" />
          <ul className="space-y-4">{funnel.map((f, i) => <li key={f.label}><div className="mb-1.5 flex justify-between text-[13px]"><span>{f.label}</span><b className="tabular-nums">{compact(f.v)}</b></div><Progress value={(f.v / funnel[0].v) * 100} tone={i === funnel.length - 1 ? "green" : "pink"} /></li>)}</ul></Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card><CardHeader title="Most viewed products" /><RankBars rows={topViewed.map((p) => ({ label: p.name, sub: `${num(p.sold)} sold`, value: p.views, image: p.images[0] }))} format={num} /></Card>
        <Card><CardHeader title="When your shoppers order" subtitle="Busiest times for packing and replies" /><Heatmap rows={h.days} cols={h.cols} values={h.values} /></Card>
      </div>
    </div>
  );
}
