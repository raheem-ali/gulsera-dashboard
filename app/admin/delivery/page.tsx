"use client";

import { useState } from "react";
import { Banknote, Clock, MapPin, Truck } from "lucide-react";
import { patch, useDb } from "@/lib/db";
import { CITIES } from "@/lib/data/delivery";
import { cn, money, num } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader, StatCard } from "@/components/ui/Surface";
import { Input, Toggle } from "@/components/ui/Form";
import { Badge, useToast } from "@/components/ui/Feedback";
import { stagger } from "@/components/ui/Bits";
import { RankBars } from "@/components/charts/Charts";
import { logAudit } from "@/components/admin2/helpers";


export default function DeliveryPage() {
  const db = useDb();
  const toast = useToast();
  const couriers = db.couriers;

  const sellers = db.sellers.filter((s) => s.status === "active");
  const served = db.cities.filter((c) => c.active).length;
  const cod = db.cities.filter((c) => c.active && c.cod).length;
  const rate = (s: (typeof sellers)[number], city: string) => (Object.prototype.hasOwnProperty.call(s.delivery.rates, city) ? s.delivery.rates[city] : s.delivery.otherCities);
  const avg = (() => { const v = sellers.flatMap((s) => CITIES.map((c) => rate(s, c))).filter((x): x is number => typeof x === "number"); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; })();

  const toggleCity = (id: string, name: string, key: "active" | "cod", value: boolean) => {
    patch("cities", id, { [key]: value });
    logAudit(key === "active" ? (value ? "Opened city for delivery" : "Closed city for delivery") : (value ? "Enabled COD in city" : "Disabled COD in city"), name);
    toast({ title: key === "active" ? (value ? `${name} is open for orders` : `${name} is closed for orders`) : (value ? `Cash on delivery on in ${name}` : `Cash on delivery off in ${name}`) });
  };

  return (
    <div>
      <PageHeader title="Delivery and cities" description="Choose where Gulsera delivers and where cash on delivery is available. Each seller sets their own charge per city." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2  xl:grid-cols-4">
        <StatCard label="Cities served" value={served} format={num} icon={MapPin} tone="pink" hint={`of ${db.cities.length} listed`} className="animate-fade-up" />
        <StatCard label="Cash on delivery cities" value={cod} format={num} icon={Banknote} tone="green" hint="shoppers can pay on arrival" className="animate-fade-up" style={stagger(1)} />
        <StatCard label="Average charge" value={Math.round(avg)} format={money} icon={Truck} tone="amber" hint="across sellers and cities" className="animate-fade-up" style={stagger(2)} />
        <StatCard label="Active couriers" value={couriers.filter((c) => c.on).length} format={num} icon={Clock} tone="sky" hint="working with Gulsera" className="animate-fade-up" style={stagger(3)} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card pad={false} className="xl:col-span-2">
          <div className="p-5 pb-3 md:p-6 md:pb-3"><CardHeader className="!mb-0" title="Service area" subtitle="Turn a city off to stop new orders there." /></div>
          <div className="thin-scroll overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-[13.5px]">
              <thead><tr className="border-y border-gs-line bg-gs-canvas/70 text-[12px] font-semibold text-gs-muted"><th className="py-3 pl-6">City</th><th className="px-4 py-3">Orders</th><th className="px-4 py-3">Delivery</th><th className="py-3 pr-6">Cash on delivery</th></tr></thead>
              <tbody>
                {db.cities.map((c, i) => (
                  <tr key={c.id} className="animate-fade-in border-b border-gs-line/70 last:border-0 hover:bg-gs-blush/30" style={stagger(i, 30)}>
                    <td className="py-3 pl-6"><span className="flex items-center gap-3"><span className={cn("grid h-9 w-9 place-items-center rounded-xl", c.active ? "bg-gs-blush text-gs-pink" : "bg-gs-ivory text-gs-faint")}><MapPin className="h-[18px] w-[18px]" strokeWidth={1.8} /></span><b className="font-semibold">{c.name}</b>{!c.active && <Badge tone="gray" dot={false}>Closed</Badge>}</span></td>
                    <td className="px-4 py-3 tabular-nums text-gs-muted">{num(c.orders)}</td>
                    <td className="px-4 py-3"><Toggle checked={c.active} onChange={(v) => toggleCity(c.id, c.name, "active", v)} label={undefined} /></td>
                    <td className="py-3 pr-6"><span className={cn(!c.active && "opacity-40")}><Toggle checked={c.cod && c.active} onChange={(v) => c.active && toggleCity(c.id, c.name, "cod", v)} /></span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Couriers" subtitle="Used when sellers hand over parcels" />
            <ul className="space-y-1">
              {couriers.map((c) => (
                <li key={c.name} className="flex items-center justify-between gap-3 rounded-2xl px-2 py-2.5 hover:bg-gs-blush/40">
                  <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-gs-ivory text-[12px] font-bold text-gs-ink">{c.name.slice(0, 2).toUpperCase()}</span><div><p className="text-[14px] font-semibold">{c.name}</p></div></div>
                  <Toggle checked={c.on} onChange={(v) => { patch("couriers", c.id, { on: v }); toast({ title: v ? `${c.name} enabled` : `${c.name} disabled` }); }} />
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <Card className="mt-6">
        <CardHeader title="What sellers charge" subtitle="Charge per city set by each active seller. A dash means the shop does not deliver there." />
        <div className="thin-scroll overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-[13px]">
            <thead><tr className="border-b border-gs-line text-[12px] font-semibold text-gs-muted"><th className="sticky left-0 bg-white py-2.5 pr-4">Seller</th>{CITIES.map((c) => <th key={c} className="px-2 py-2.5 text-right">{c}</th>)}<th className="px-2 py-2.5 text-right">Free from</th></tr></thead>
            <tbody>
              {sellers.map((s) => (
                <tr key={s.id} className="border-b border-gs-line/70 last:border-0 hover:bg-gs-blush/30">
                  <td className="sticky left-0 bg-white py-3 pr-4 font-medium">{s.name}<span className="block text-[11.5px] font-normal text-gs-muted">{s.delivery.days}</span></td>
                  {CITIES.map((c) => { const r = rate(s, c); return <td key={c} className="px-2 py-3 text-right tabular-nums">{r === null || r === undefined ? <span className="text-gs-faint">–</span> : r === 0 ? <span className="font-semibold text-gs-green">Free</span> : num(r)}</td>; })}
                  <td className="px-2 py-3 text-right tabular-nums text-gs-muted">{s.delivery.freeFrom ? num(s.delivery.freeFrom) : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[12px] text-gs-muted">Amounts are in PKR. Sellers edit these in their own dashboard under Delivery charges.</p>
      </Card>

      <Card className="mt-6">
        <CardHeader title="Busiest cities" subtitle="Orders by delivery city" />
        <RankBars rows={[...db.cities].sort((a, b) => b.orders - a.orders).slice(0, 6).map((c) => ({ label: c.name, value: c.orders }))} format={num} />
      </Card>
    </div>
  );
}
