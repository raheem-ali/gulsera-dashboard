"use client";

import { ME } from "@/lib/db";
import { useEffect, useMemo, useState } from "react";
import { Check, MapPin, Save, Truck } from "lucide-react";
import { patch } from "@/lib/db";
import { CITIES, OTHER_CITY, quote, type DeliverySettings } from "@/lib/data/delivery";
import { cn, money } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader } from "@/components/ui/Surface";
import { Field, Input, Select, Toggle } from "@/components/ui/Form";
import { Callout, Skeleton, useDemoLoading, useToast } from "@/components/ui/Feedback";
import { useMine } from "@/components/seller/common";

// Same rules as the storefront's seller delivery page: a charge for each city,
// one for every other city, optional free delivery over an amount, and a time promise.
// API: PUT /seller/delivery

type Row = { on: boolean; fee: string };
const toRows = (d: DeliverySettings) =>
  Object.fromEntries(CITIES.map((c) => {
    const listed = Object.prototype.hasOwnProperty.call(d.rates, c);
    const v = listed ? d.rates[c] : d.otherCities;
    return [c, { on: v !== null && v !== undefined, fee: v === null || v === undefined ? "" : String(v) }];
  })) as Record<string, Row>;
const digits = (v: string) => v.replace(/\D/g, "").slice(0, 6);
const parse = (v: string) => (/^\d+$/.test(v.trim()) ? Number(v.trim()) : NaN);

export default function SellerDelivery() {
  const { seller } = useMine();
  const toast = useToast();
  const loading = useDemoLoading(400);
  const [rows, setRows] = useState<Record<string, Row>>(() => toRows(seller.delivery));
  const [other, setOther] = useState<Row>({ on: seller.delivery.otherCities !== null, fee: seller.delivery.otherCities === null ? "" : String(seller.delivery.otherCities) });
  const [freeFrom, setFreeFrom] = useState(seller.delivery.freeFrom ? String(seller.delivery.freeFrom) : "");
  const [days, setDays] = useState(seller.delivery.days);
  const [error, setError] = useState("");
  const [dirty, setDirty] = useState(false);
  const [city, setCity] = useState("Lahore");
  const [basket, setBasket] = useState("6500");

  useEffect(() => { setDirty(false); }, []);
  const touch = () => { setDirty(true); setError(""); };

  const draft = useMemo<DeliverySettings>(() => {
    const rates: Record<string, number | null> = {};
    for (const c of CITIES) rates[c] = rows[c]?.on && !Number.isNaN(parse(rows[c].fee)) ? parse(rows[c].fee) : null;
    return { rates, otherCities: other.on && !Number.isNaN(parse(other.fee)) ? parse(other.fee) : null, freeFrom: freeFrom.trim() && !Number.isNaN(parse(freeFrom)) ? parse(freeFrom) : null, days: days.trim() || "2–4 days" };
  }, [rows, other, freeFrom, days]);
  const q = quote(draft, city, Number(basket) || 0);

  const save = () => {
    for (const c of CITIES) if (rows[c]?.on && Number.isNaN(parse(rows[c].fee))) return setError(`Enter a charge for ${c} (0 for free), or turn it off.`);
    if (other.on && Number.isNaN(parse(other.fee))) return setError("Enter a charge for other cities, or turn it off.");
    if (freeFrom.trim() && Number.isNaN(parse(freeFrom))) return setError("Free delivery amount must be a number.");
    if (!days.trim()) return setError("Enter your delivery time, for example 2–4 days.");
    patch("sellers", ME.seller, { delivery: draft });
    setDirty(false);
    toast({ title: "Delivery charges saved", body: "Shoppers see the new charges in their bag." });
  };

  const line = (label: string, r: Row, set: (r: Row) => void, i: number) => (
    <div key={label} style={{ animationDelay: `${i * 30}ms` }} className="flex animate-fade-in items-center gap-3 border-b border-gs-line/70 py-2.5 last:border-0">
      <Toggle checked={r.on} onChange={(on) => { set({ ...r, on }); touch(); }} label={undefined} />
      <span className={cn("flex-1 text-[14px] font-medium", !r.on && "text-gs-faint")}>{label}</span>
      {r.on ? (
        <div className="w-36"><Input prefix="PKR" inputMode="numeric" aria-label={`Delivery charge for ${label}`} value={r.fee} placeholder="0" className="h-10 text-right" onChange={(e) => { set({ ...r, fee: digits(e.target.value) }); touch(); }} /></div>
      ) : <span className="w-36 text-right text-[12.5px] text-gs-faint">Not delivering</span>}
    </div>
  );

  return (
    <div>
      <PageHeader title="Delivery charges" description="Set your own charge for every city. Shoppers see it in the bag and at checkout. Use 0 for free delivery." />
      {loading ? <Skeleton className="h-[480px] rounded-3xl" /> : (
        <div className="grid grid-cols-1 gap-6  xl:grid-cols-[1fr_400px]">
          <Card>
            <CardHeader title="City by city" subtitle="Turn a city off if you do not deliver there" />
            <div>{CITIES.map((c, i) => rows[c] && line(c, rows[c], (r) => setRows({ ...rows, [c]: r }), i))}{line("All other cities", other, setOther, CITIES.length)}</div>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Free delivery over (optional)" hint="Orders from your shop above this amount ship free"><Input prefix="PKR" inputMode="numeric" value={freeFrom} placeholder="10000" onChange={(e) => { setFreeFrom(digits(e.target.value)); touch(); }} /></Field>
              <Field label="Delivery time" hint="Shown on your products"><Input value={days} placeholder="2–4 days" onChange={(e) => { setDays(e.target.value); touch(); }} /></Field>
            </div>
            {error && <div className="mt-4" role="alert"><Callout tone="danger" title={error} /></div>}
          </Card>

          <div className="space-y-6 xl:sticky xl:top-24 xl:self-start">
            <Card>
              <CardHeader title="What a shopper pays" subtitle="Try a city and a basket value" />
              <div className="grid grid-cols-2 gap-3">
                <Field label="City"><Select value={city} onChange={(e) => setCity(e.target.value)}>{[...CITIES, OTHER_CITY].map((c) => <option key={c}>{c}</option>)}</Select></Field>
                <Field label="Basket (PKR)"><Input inputMode="numeric" value={basket} onChange={(e) => setBasket(digits(e.target.value))} /></Field>
              </div>
              <div className={cn("mt-5 rounded-2xl p-5 transition-colors", q.available ? "bg-gs-blush/60" : "bg-gs-ivory")}>
                {q.available ? (
                  <div key={`${city}-${basket}-${q.fee}`} className="animate-scale-in">
                    <p className="flex items-center gap-2 text-[13px] text-gs-muted"><Truck className="h-4 w-4 text-gs-pink" />Delivery to {city}</p>
                    <p className="mt-1 text-[28px] font-semibold tracking-tight tabular-nums">{q.free ? "Free" : money(q.fee)}</p>
                    <p className="mt-0.5 text-[12.5px] text-gs-muted">{q.free ? "Basket is above your free delivery amount · " : ""}Arrives in {q.days}</p>
                  </div>
                ) : <div className="animate-scale-in"><p className="flex items-center gap-2 text-[13px] text-gs-muted"><MapPin className="h-4 w-4" />Delivery to {city}</p><p className="mt-1 text-[16px] font-semibold">You do not deliver here</p><p className="text-[12.5px] text-gs-muted">Shoppers in this city will not be able to order from your shop.</p></div>}
              </div>
            </Card>
            <div className={cn("sticky bottom-4 z-10 flex items-center justify-between gap-3 rounded-2xl border bg-white p-3.5 shadow-lift transition", dirty ? "border-gs-pink/40" : "border-gs-line")}>
              <p className="text-[13px] text-gs-muted">{dirty ? "You have unsaved changes" : <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-gs-green" />All changes saved</span>}</p>
              <Button onClick={save} disabled={!dirty} icon={<Save className="h-4 w-4" />}>Save charges</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
