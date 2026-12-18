"use client";

import { useState } from "react";
import { BadgePercent, Pause, Play, Plus, Tag, TicketPercent } from "lucide-react";
import { add, patch, setDb, uid } from "@/lib/db";
import { NOW, cn, fmtDate, money, num } from "@/lib/utils";
import type { Coupon, ProductRow } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { BrandPanel, Card, CardHeader, PageHeader } from "@/components/ui/Surface";
import { ChipSelect, Field, Input, Segmented, Select } from "@/components/ui/Form";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Modal } from "@/components/ui/Overlay";
import { Progress, StatusBadge, useDemoLoading, useToast } from "@/components/ui/Feedback";
import { Thumb } from "@/components/ui/Bits";
import { SELLER, useMine } from "@/components/seller/common";

const pct = (p: ProductRow) => (p.compareAt && p.compareAt > p.price ? Math.round(((p.compareAt - p.price) / p.compareAt) * 100) : 0);

export default function SellerPromotions() {
  const { db, products } = useMine();
  const toast = useToast();
  const loading = useDemoLoading(450);
  const [saleOpen, setSaleOpen] = useState(false);
  const [couponOpen, setCouponOpen] = useState(false);
  const [pick, setPick] = useState<string[]>([]);
  const [off, setOff] = useState("20");
  const [c, setC] = useState({ code: "", kind: "percent" as Coupon["kind"], value: "10", minSpend: "3000", limit: "100" });
  const coupons = db.coupons.filter((x) => x.seller === SELLER);
  const onSale = products.filter((p) => pct(p) > 0);

  const startSale = () => {
    const n = Number(off);
    if (!pick.length || !(n > 0 && n < 90)) return;
    setDb((d) => ({ ...d, products: d.products.map((p) => (pick.includes(p.id) ? { ...p, compareAt: p.compareAt && p.compareAt > p.price ? p.compareAt : p.price, price: Math.round((((p.compareAt && p.compareAt > p.price ? p.compareAt : p.price) * (1 - n / 100)) / 10)) * 10 } : p)) }));
    toast({ title: `${n}% off on ${pick.length} products`, body: "Shoppers see the old price crossed out." });
    setSaleOpen(false); setPick([]);
  };
  const endSale = (p: ProductRow) => { patch("products", p.id, { price: p.compareAt ?? p.price, compareAt: undefined }); toast({ title: "Sale ended", body: p.name, tone: "info" }); };
  const makeCoupon = () => {
    const code = c.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (code.length < 4 || !(Number(c.value) > 0)) return;
    add("coupons", { id: uid("c"), code, kind: c.kind, value: Number(c.value), minSpend: Number(c.minSpend) || 0, uses: 0, limit: Number(c.limit) || null, status: "active", scope: seller().name, ends: new Date(NOW + 30 * 86_400_000).toISOString(), seller: SELLER });
    toast({ title: `Coupon ${code} is live` });
    setCouponOpen(false); setC({ code: "", kind: "percent", value: "10", minSpend: "3000", limit: "100" });
  };
  function seller() { return db.sellers.find((s) => s.id === SELLER)!; }

  const saleCols: Column<ProductRow>[] = [
    { key: "p", header: "Product", cell: (p) => <div className="flex items-center gap-3"><Thumb src={p.images[0]} className="h-12 w-9" /><span className="max-w-[220px] truncate font-medium">{p.name}</span></div> },
    { key: "off", header: "Discount", sortable: true, value: pct, cell: (p) => <span className="rounded-md bg-gs-pink px-2 py-1 text-[12px] font-semibold text-white">{pct(p)}% off</span> },
    { key: "price", header: "Price", align: "right", cell: (p) => <span className="tabular-nums"><b>{money(p.price)}</b> <s className="ml-1.5 text-gs-faint">{money(p.compareAt!)}</s></span> },
    { key: "act", header: "", align: "right", cell: (p) => <Button size="sm" variant="secondary" onClick={() => endSale(p)}>End sale</Button> },
  ];
  const couponCols: Column<Coupon>[] = [
    { key: "code", header: "Code", cell: (x) => <span className="inline-flex items-center gap-2 rounded-lg bg-gs-ivory px-2.5 py-1 font-mono text-[13px] font-semibold"><Tag className="h-3.5 w-3.5 text-gs-pink" />{x.code}</span> },
    { key: "v", header: "Offer", cell: (x) => <span>{x.kind === "percent" ? `${x.value}% off` : `${money(x.value)} off`}<span className="block text-[12px] text-gs-muted">Over {money(x.minSpend)}</span></span> },
    { key: "u", header: "Used", hide: "md", className: "w-[160px]", cell: (x) => <div><Progress value={x.limit ? (x.uses / x.limit) * 100 : 8} /><p className="mt-1 text-[12px] text-gs-muted">{num(x.uses)}{x.limit ? ` of ${num(x.limit)}` : " uses"}</p></div> },
    { key: "e", header: "Ends", hide: "lg", cell: (x) => fmtDate(x.ends) },
    { key: "s", header: "Status", cell: (x) => <StatusBadge status={x.status} /> },
    { key: "a", header: "", align: "right", cell: (x) => x.status === "active" || x.status === "paused" ? <button aria-label={x.status === "active" ? "Pause coupon" : "Resume coupon"} onClick={() => { patch("coupons", x.id, { status: x.status === "active" ? "paused" : "active" }); toast({ title: x.status === "active" ? "Coupon paused" : "Coupon resumed", tone: "info" }); }} className="grid h-9 w-9 place-items-center rounded-xl hover:bg-gs-ivory">{x.status === "active" ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</button> : null },
  ];

  return (
    <div>
      <PageHeader title="Promotions" description="Sales and coupons that bring shoppers back. Discounts are funded by your shop."
        actions={<><Button variant="secondary" icon={<TicketPercent className="h-4 w-4" />} onClick={() => setCouponOpen(true)}>New coupon</Button><Button icon={<BadgePercent className="h-4 w-4" />} onClick={() => setSaleOpen(true)}>Start a sale</Button></>} />

      <BrandPanel className="mb-6 !p-7 md:!p-9">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-xl">
            <p className="font-promo text-[34px] leading-[1.1] md:text-[42px]">Festive sale is on across Gulsera</p>
            <p className="mt-2 text-[14.5px] text-white/75">Shops with a visible discount get featured on the festive page. {onSale.length ? `${onSale.length} of your products are on sale right now.` : "None of your products are on sale yet."}</p>
          </div>
          <Button variant="secondary" onClick={() => setSaleOpen(true)} className="!border-0">Add products to the sale</Button>
        </div>
      </BrandPanel>

      <div className="grid grid-cols-1 gap-6  xl:grid-cols-2">
        <Card pad={false} className="pt-5 md:pt-6"><div className="px-5 md:px-6"><CardHeader title="Products on sale" subtitle="Price cuts shoppers can see" /></div>
          <DataTable rows={onSale} rowKey={(p) => p.id} columns={saleCols} loading={loading} pageSize={5} empty={{ icon: BadgePercent, title: "No active sales", text: "Pick products and a discount. The old price is shown crossed out.", action: <Button size="sm" onClick={() => setSaleOpen(true)}>Start a sale</Button> }} /></Card>
        <Card pad={false} className="pt-5 md:pt-6"><div className="px-5 md:px-6"><CardHeader title="Your coupons" subtitle="Codes shoppers enter at checkout" /></div>
          <DataTable rows={coupons} rowKey={(x) => x.id} columns={couponCols} loading={loading} pageSize={5} empty={{ icon: TicketPercent, title: "No coupons yet", text: "Create a code such as NOOR500 for returning customers.", action: <Button size="sm" onClick={() => setCouponOpen(true)}>New coupon</Button> }} /></Card>
      </div>

      <Modal open={saleOpen} onClose={() => setSaleOpen(false)} title="Start a sale" description="Choose products and how much to take off." width="max-w-xl"
        footer={<div className="flex justify-end gap-2.5"><Button variant="secondary" onClick={() => setSaleOpen(false)}>Cancel</Button><Button onClick={startSale} disabled={!pick.length}>Apply to {pick.length || "…"} products</Button></div>}>
        <div className="space-y-5">
          <Field label="Discount"><Segmented id="off" value={off} onChange={setOff} options={["10", "20", "30", "40", "50"].map((k) => ({ key: k, label: `${k}%` }))} /></Field>
          <Field label="Products"><div className="max-h-[300px] space-y-1.5 overflow-y-auto pr-1">
            {products.filter((p) => p.status === "active" && pct(p) === 0).map((p) => { const on = pick.includes(p.id); return (
              <button key={p.id} type="button" onClick={() => setPick(on ? pick.filter((x) => x !== p.id) : [...pick, p.id])} className={cn("flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition", on ? "border-gs-pink bg-gs-blush/50" : "border-gs-line hover:border-gs-faint")}>
                <Thumb src={p.images[0]} className="h-12 w-9" /><span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-medium">{p.name}</span><span className="text-[12px] text-gs-muted">{money(p.price)} → {money(Math.round((p.price * (1 - Number(off) / 100)) / 10) * 10)}</span></span>
                <span className={cn("h-5 w-5 rounded-full border-2", on ? "border-gs-pink bg-gs-pink" : "border-gs-border")} />
              </button>); })}
          </div></Field>
        </div>
      </Modal>

      <Modal open={couponOpen} onClose={() => setCouponOpen(false)} title="New coupon" description="Valid for 30 days on your shop only."
        footer={<div className="flex justify-end gap-2.5"><Button variant="secondary" onClick={() => setCouponOpen(false)}>Cancel</Button><Button onClick={makeCoupon} disabled={c.code.trim().length < 4}>Create coupon</Button></div>}>
        <div className="grid grid-cols-1 gap-4  sm:grid-cols-2">
          <Field label="Code" hint="Letters and numbers, at least 4" className="sm:col-span-2"><Input value={c.code} onChange={(e) => setC({ ...c, code: e.target.value })} placeholder="NOOR500" /></Field>
          <Field label="Type"><Select value={c.kind} onChange={(e) => setC({ ...c, kind: e.target.value as Coupon["kind"] })}><option value="percent">Percent off</option><option value="flat">Fixed amount off</option></Select></Field>
          <Field label={c.kind === "percent" ? "Percent" : "Amount (PKR)"}><Input inputMode="numeric" value={c.value} onChange={(e) => setC({ ...c, value: e.target.value.replace(/\D/g, "") })} /></Field>
          <Field label="Minimum spend (PKR)"><Input inputMode="numeric" value={c.minSpend} onChange={(e) => setC({ ...c, minSpend: e.target.value.replace(/\D/g, "") })} /></Field>
          <Field label="Total uses"><Input inputMode="numeric" value={c.limit} onChange={(e) => setC({ ...c, limit: e.target.value.replace(/\D/g, "") })} /></Field>
        </div>
      </Modal>
    </div>
  );
}
