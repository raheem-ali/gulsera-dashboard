"use client";

import { useMemo, useState } from "react";
import { Banknote, Download, Percent, ShoppingBag, TrendingUp, Users } from "lucide-react";
import { useDb } from "@/lib/db";
import { METRICS, metricSeries, sellerShares, yearTotal, type Metric } from "@/lib/analytics";
import { delta, RANGES, sum, type Range } from "@/lib/data/series";
import { compact, money, moneyShort, num } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader, StatCard } from "@/components/ui/Surface";
import { Segmented } from "@/components/ui/Form";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { AreaChart, BarChart, CHART, Donut, RankBars, SERIES } from "@/components/charts/Charts";
import { useDemoLoading, Skeleton, useToast } from "@/components/ui/Feedback";
import { stagger } from "@/components/ui/Bits";
import { downloadCsv, logAudit } from "@/components/admin2/helpers";

type Row = { label: string; sales: number; orders: number; commission: number; buyers: number };

export default function ReportsPage() {
  const db = useDb();
  const toast = useToast();
  const loading = useDemoLoading(450);
  const [range, setRange] = useState<Range>("6m");
  const [metric, setMetric] = useState<Metric>("gmv");
  const m = METRICS[metric];

  const series = useMemo(() => ({
    gmv: metricSeries(db, "gmv", range), orders: metricSeries(db, "orders", range), commission: metricSeries(db, "commission", range), buyers: metricSeries(db, "buyers", range),
  }), [db, range]);
  const pts = series[metric];
  const rows: Row[] = series.gmv.map((p, i) => ({ label: p.label, sales: p.value, orders: series.orders[i].value, commission: series.commission[i].value, buyers: series.buyers[i].value }));
  const total = sum(pts);
  const best = pts.reduce((a, b) => (b.value > a.value ? b : a), pts[0]);
  const gmvYear = yearTotal(db, "gmv");

  const categories = useMemo(() => {
    const c: Record<string, number> = {};
    db.orders.forEach((o) => o.subs.forEach((s) => { if (["cancelled", "returned"].includes(s.status)) return; s.lines.forEach((l) => { const p = db.products.find((x) => x.id === l.productId); const k = p?.category ?? "other"; c[k] = (c[k] ?? 0) + l.price * l.qty; }); }));
    const t = Object.values(c).reduce((a, b) => a + b, 0) || 1;
    return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v], i) => ({ name: db.categories.find((x) => x.slug === k)?.name ?? k, value: Math.round((v / t) * sum(series.gmv)), color: SERIES[i % SERIES.length] }));
  }, [db, series.gmv]);

  const shares = useMemo(() => sellerShares(db).filter((x) => x.share > 0).sort((a, b) => b.share - a.share), [db]);
  const cities = useMemo(() => {
    const c: Record<string, number> = {};
    db.orders.forEach((o) => { c[o.customer.city] = (c[o.customer.city] ?? 0) + o.total; });
    const t = Object.values(c).reduce((a, b) => a + b, 0) || 1;
    return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => ({ label: k, value: Math.round((v / t) * sum(series.gmv)) }));
  }, [db.orders, series.gmv]);

  const columns: Column<Row>[] = [
    { key: "label", header: "Period", sortable: true, value: (r) => r.label, cell: (r) => <b className="font-semibold">{r.label}</b> },
    { key: "sales", header: "Sales", align: "right", sortable: true, value: (r) => r.sales, cell: (r) => <span className="tabular-nums">{money(r.sales)}</span> },
    { key: "orders", header: "Orders", align: "right", sortable: true, value: (r) => r.orders, cell: (r) => <span className="tabular-nums">{num(r.orders)}</span> },
    { key: "commission", header: "Commission", align: "right", hide: "md", sortable: true, value: (r) => r.commission, cell: (r) => <span className="tabular-nums text-gs-muted">{money(r.commission)}</span> },
    { key: "buyers", header: "New buyers", align: "right", hide: "lg", cell: (r) => <span className="tabular-nums">{num(r.buyers)}</span> },
  ];

  const exportCsv = () => {
    downloadCsv(`gulsera-sales-${range}.csv`, ["Period", "Sales (PKR)", "Orders", "Commission (PKR)", "New buyers"], rows.map((r) => [r.label, r.sales, r.orders, r.commission, r.buyers]));
    logAudit("Exported report", `Sales ${RANGES.find((x) => x.key === range)?.label}`);
    toast({ title: "CSV downloaded", body: `${rows.length} rows exported.` });
  };

  return (
    <div>
      <PageHeader title="Reports" description="Sales, orders and commission for any period. Export what you see as a CSV."
        actions={<><Segmented id="rep-range" value={range} onChange={setRange} options={RANGES} /><Button icon={<Download className="h-4 w-4" />} onClick={exportCsv}>Export CSV</Button></>} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2  xl:grid-cols-4">
        <StatCard label="Sales" value={sum(series.gmv)} format={moneyShort} delta={delta(series.gmv)} icon={Banknote} tone="pink" className="animate-fade-up" spark={series.gmv.map((p) => p.value)} />
        <StatCard label="Commission earned" value={sum(series.commission)} format={moneyShort} delta={delta(series.commission)} icon={Percent} tone="rose" className="animate-fade-up" style={stagger(1)} spark={series.commission.map((p) => p.value)} />
        <StatCard label="Orders" value={sum(series.orders)} format={num} delta={delta(series.orders)} icon={ShoppingBag} tone="green" className="animate-fade-up" style={stagger(2)} spark={series.orders.map((p) => p.value)} />
        <StatCard label="New buyers" value={sum(series.buyers)} format={num} delta={delta(series.buyers)} icon={Users} tone="sky" className="animate-fade-up" style={stagger(3)} spark={series.buyers.map((p) => p.value)} />
      </div>

      <Card className="mt-6">
        <CardHeader title={`${m.label} over time`} subtitle={<span>Best period: <b className="text-gs-ink">{best.label}</b> with {m.fmt(best.value)}. Total {m.fmt(total)}.</span>}
          action={<Segmented id="rep-metric" size="sm" value={metric} onChange={setMetric} options={(Object.keys(METRICS) as Metric[]).map((k) => ({ key: k, label: METRICS[k].label }))} />} />
        {loading ? <Skeleton className="h-[300px]" /> : <AreaChart key={`${metric}-${range}`} labels={pts.map((p) => p.label)} series={[{ name: m.label, color: CHART.pink, values: pts.map((p) => p.value) }]} height={300} format={compact} />}
      </Card>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Orders and new buyers" subtitle="Per period, same scale on one axis family" />
          <BarChart key={range} labels={rows.map((r) => r.label)} series={[{ name: "Orders", color: CHART.pink, values: rows.map((r) => r.orders) }, { name: "New buyers", color: CHART.burgundy, values: rows.map((r) => r.buyers) }]} height={260} />
        </Card>
        <Card>
          <CardHeader title="Sales by category" subtitle="Share for the period" />
          <Donut parts={categories} centerLabel="in sales" size={168} format={compact} />
          <ul className="mt-5 space-y-2">{categories.map((c) => <li key={c.name} className="flex items-center justify-between text-[13px]"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />{c.name}</span><b className="tabular-nums">{moneyShort(c.value)}</b></li>)}</ul>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card><CardHeader title="Top sellers" subtitle="Sales for the period" /><RankBars rows={shares.map((x) => ({ label: x.seller.name, sub: `${x.seller.commission}% commission`, value: Math.round(x.share * sum(series.gmv)) }))} format={moneyShort} /></Card>
        <Card><CardHeader title="Top cities" subtitle="Where orders were delivered" /><RankBars rows={cities} format={moneyShort} color={CHART.burgundy} /></Card>
      </div>

      <Card pad={false} className="mt-6 pt-5">
        <div className="px-5 md:px-6"><CardHeader title="Period summary" subtitle="The same rows are included in the CSV export." /></div>
        <DataTable rows={rows} columns={columns} rowKey={(r) => r.label} pageSize={12} loading={loading} />
      </Card>

      <Card className="mt-6">
        <CardHeader title="Commission by seller" subtitle={`Estimated for the year, on ${moneyShort(gmvYear)} of sales`} action={<span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-gs-green"><TrendingUp className="h-4 w-4" />Take rate {((yearTotal(db, "commission") / gmvYear) * 100).toFixed(1)}%</span>} />
        <div className="thin-scroll overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-[13.5px]">
            <thead><tr className="border-b border-gs-line text-[12px] font-semibold text-gs-muted"><th className="py-2.5">Seller</th><th className="py-2.5 text-right">Rate</th><th className="py-2.5 text-right">Sales</th><th className="py-2.5 text-right">Commission</th></tr></thead>
            <tbody>
              {shares.map((x) => { const sales = x.share * gmvYear; return (
                <tr key={x.seller.id} className="border-b border-gs-line/70 last:border-0"><td className="py-3 font-medium">{x.seller.name}</td><td className="py-3 text-right tabular-nums">{x.seller.commission}%</td><td className="py-3 text-right tabular-nums">{money(sales)}</td><td className="py-3 text-right font-semibold tabular-nums">{money(sales * (x.seller.commission / 100))}</td></tr>
              ); })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
