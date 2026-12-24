"use client";

import { ME } from "@/lib/db";
import { useState } from "react";
import { ExternalLink, Mail, Save, ShieldCheck } from "lucide-react";
import { patch } from "@/lib/db";
import { CITIES, cheapest } from "@/lib/data/delivery";
import { SITE_URL, fmtDate, money } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { BrandPanel, Card, CardHeader, PageHeader } from "@/components/ui/Surface";
import { Field, Input, Select, Textarea } from "@/components/ui/Form";
import { Badge, StatusBadge, useToast } from "@/components/ui/Feedback";
import { Stars, Thumb } from "@/components/ui/Bits";
import { useMine } from "@/components/seller/common";

export default function SellerShop() {
  const { seller, products } = useMine();
  const toast = useToast();
  const [f, setF] = useState({ name: seller.name, logoText: seller.logoText, city: seller.city, about: seller.about, orderEmail: seller.orderEmail, phone: seller.phone, payoutAccount: seller.payoutAccount });
  const [payout, setPayout] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF((s) => ({ ...s, [k]: v }));
  const dirty = (Object.keys(f) as (keyof typeof f)[]).some((k) => f[k] !== (seller as Record<string, unknown>)[k]);
  const emailOk = /^\S+@\S+\.\S+$/.test(f.orderEmail);
  const from = cheapest(seller.delivery);

  const save = () => {
    if (!f.name.trim() || !emailOk) return;
    patch("sellers", ME.seller, { ...f, name: f.name.trim(), logoText: f.logoText.trim().toUpperCase().slice(0, 12) });
    toast({ title: "Shop profile saved" });
  };

  return (
    <div>
      <PageHeader title="Shop profile" description="This is how your shop looks to shoppers, and where your orders are sent."
        actions={<><Button variant="secondary" href={`${SITE_URL}/brand/${ME.seller}`} external icon={<ExternalLink className="h-4 w-4" />}>View public shop</Button><Button onClick={save} disabled={!dirty || !emailOk} icon={<Save className="h-4 w-4" />}>Save changes</Button></>} />
      <div className="grid grid-cols-1 gap-6  xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="About your shop" />
            <div className="grid grid-cols-1 gap-4  sm:grid-cols-2">
              <Field label="Shop name"><Input value={f.name} onChange={(e) => set("name", e.target.value)} /></Field>
              <Field label="Logo text" hint="Up to 12 characters, shown on your shop badge"><Input value={f.logoText} maxLength={12} onChange={(e) => set("logoText", e.target.value)} /></Field>
              <Field label="City"><Select value={f.city} onChange={(e) => set("city", e.target.value)}>{CITIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
              <Field label="Phone"><Input value={f.phone} inputMode="tel" onChange={(e) => set("phone", e.target.value)} /></Field>
              <Field label="About" className="sm:col-span-2" hint={`${f.about.length}/200`}><Textarea maxLength={200} value={f.about} onChange={(e) => set("about", e.target.value)} /></Field>
            </div>
          </Card>
          <Card>
            <CardHeader title="Where orders are sent" subtitle="Every new order is emailed here with the customer's address" />
            <Field label="Order email" error={!emailOk ? "Enter a valid email address." : undefined} hint="Use an inbox your packing team checks"><div className="relative"><Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gs-faint" /><Input className="pl-10" type="email" value={f.orderEmail} onChange={(e) => set("orderEmail", e.target.value)} /></div></Field>
          </Card>
          <Card>
            <CardHeader title="Payout account" subtitle="Where Gulsera sends your earnings" action={<Badge tone="green"><ShieldCheck className="h-3.5 w-3.5" />Verified</Badge>} />
            {!payout ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gs-ivory p-4"><div><p className="text-[13px] text-gs-muted">{seller.payoutMethod}</p><p className="text-[15px] font-semibold tracking-wide">{seller.payoutAccount}</p></div><Button variant="secondary" size="sm" onClick={() => setPayout(true)}>Change account</Button></div>
            ) : (
              <div className="space-y-4"><Field label="Account or wallet number" hint="Changing it may pause payouts for 24 hours while we verify it"><Input value={f.payoutAccount === seller.payoutAccount ? "" : f.payoutAccount} placeholder="PK00 BANK 0000 0000" onChange={(e) => set("payoutAccount", e.target.value)} /></Field><Button variant="secondary" size="sm" onClick={() => { setPayout(false); set("payoutAccount", seller.payoutAccount); }}>Cancel</Button></div>
            )}
          </Card>
        </div>

        <div className="space-y-6 xl:sticky xl:top-24 xl:self-start">
          <Card pad={false} className="overflow-hidden">
            <BrandPanel className="!rounded-none !rounded-t-3xl !p-6">
              <div className="flex items-center gap-4"><span className="grid h-16 w-16 place-items-center rounded-2xl bg-white text-center text-[12px] font-bold leading-tight tracking-wide text-gs-burgundy">{f.logoText || "LOGO"}</span><div className="min-w-0"><p className="truncate font-promo text-[26px] leading-tight">{f.name || "Shop name"}</p><p className="text-[13px] text-white/75">{f.city}</p></div></div>
            </BrandPanel>
            <div className="p-5">
              <p className="text-[13.5px] leading-relaxed text-gs-muted">{f.about || "Tell shoppers what makes your shop special."}</p>
              <div className="mt-4 flex items-center justify-between text-[13px]"><span className="flex items-center gap-2"><Stars value={seller.rating} /><b>{seller.rating.toFixed(1)}</b></span><span className="text-gs-muted">Joined {fmtDate(seller.joined, { month: "short", year: "numeric" })}</span></div>
              <p className="mt-3 text-[12.5px] text-gs-muted">{from !== null ? `Delivery from ${money(from)}` : "Delivery not set"} · {seller.delivery.days}</p>
              <div className="mt-4 flex -space-x-2">{products.slice(0, 5).map((p) => <Thumb key={p.id} src={p.images[0]} className="h-14 w-11 ring-2 ring-white" />)}</div>
              <div className="mt-4"><StatusBadge status={seller.status} /></div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
