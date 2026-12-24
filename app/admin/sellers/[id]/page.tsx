"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Ban, BadgeCheck, ExternalLink, Percent, ShoppingBag, Star, Store, Wallet } from "lucide-react";
import { patch, useDb } from "@/lib/db";
import { sellerStats } from "@/lib/derive";
import { sellerShares, yearTotal } from "@/lib/analytics";
import { CITIES } from "@/lib/data/delivery";
import { fmtDate, money, moneyShort, num, SITE_URL } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader, StatCard } from "@/components/ui/Surface";
import { EmptyState, StatusBadge, useToast } from "@/components/ui/Feedback";
import { Field, Input } from "@/components/ui/Form";
import { Avatar, KeyValue, Thumb, stagger } from "@/components/ui/Bits";
import { ConfirmDialog } from "@/components/ui/Overlay";
import { logAudit } from "@/components/admin/helpers";

export default function AdminSellerDetail({ params }: { params: { id: string } }) {
  const db = useDb();
  const toast = useToast();
  const [confirm, setConfirm] = useState<"suspend" | null>(null);
  const s = db.sellers.find((x) => x.id === params.id);
  const back = <Link href="/admin/sellers" className="mb-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-gs-muted hover:text-gs-pink"><ArrowLeft className="h-4 w-4" />All sellers</Link>;
  if (!s) return <div>{back}<Card><EmptyState icon={Store} title="Shop not found" text="It may have been removed." action={<Button href="/admin/sellers">Back to sellers</Button>} /></Card></div>;

  const st = sellerStats(db, s.id);
  const products = db.products.filter((p) => p.seller === s.id);
  const gmv = Math.round((sellerShares(db).find((x) => x.seller.id === s.id)?.share ?? 0) * yearTotal(db, "gmv"));
  const [commission, setCommission] = [s.commission, (n: number) => patch("sellers", s.id, { commission: n })];
  const cities = CITIES.filter((c) => typeof s.delivery.rates[c] === "number");

  return (
    <div>
      <PageHeader back={back} title={s.name} description={`${s.city} · owned by ${s.ownerName} · joined ${fmtDate(s.joined)}`}
        actions={<>
          <StatusBadge status={s.status} />
          <Button variant="secondary" href={SITE_URL} external icon={<ExternalLink className="h-4 w-4" />}>View storefront</Button>
          {s.status === "pending" && <Button icon={<BadgeCheck className="h-4 w-4" />} onClick={() => { patch("sellers", s.id, { status: "active", kyc: "verified" }); logAudit("Approved seller", s.name); toast({ title: `${s.name} approved` }); }}>Approve shop</Button>}
          {s.status === "active" && <Button variant="danger" icon={<Ban className="h-4 w-4" />} onClick={() => setConfirm("suspend")}>Suspend</Button>}
          {s.status === "suspended" && <Button onClick={() => { patch("sellers", s.id, { status: "active" }); logAudit("Reactivated seller", s.name); toast({ title: `${s.name} is active again` }); }}>Reactivate</Button>}
        </>} />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Sales this year" value={gmv} format={moneyShort} icon={Wallet} tone="pink" className="animate-fade-up" style={stagger(0)} />
        <StatCard label="Orders" value={st.orders} format={num} icon={ShoppingBag} tone="green" hint={`${st.newOrders} new`} className="animate-fade-up" style={stagger(1)} />
        <StatCard label="Products" value={products.length} format={num} icon={Store} tone="rose" hint={`${products.filter((p) => p.stock <= 3).length} low on stock`} className="animate-fade-up" style={stagger(2)} />
        <StatCard label="Rating" value={s.rating} format={(n) => n.toFixed(1)} icon={Star} tone="amber" className="animate-fade-up" style={stagger(3)} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader title="Recent orders" subtitle="Shipments from this shop" />
            {st.rows.length === 0 ? <EmptyState icon={ShoppingBag} title="No orders yet" text="Orders will show up here once shoppers buy from this shop." /> : (
              <ul className="divide-y divide-gs-line">
                {st.rows.slice(0, 6).map(({ sub, order }) => (
                  <li key={sub.id}><Link href={`/admin/orders/${order.id}`} className="flex items-center gap-3 py-3 transition hover:bg-gs-blush/30">
                    <span className="flex -space-x-2">{sub.lines.slice(0, 2).map((l, i) => <Thumb key={i} src={l.image} className="h-10 w-8 !rounded-lg ring-2 ring-white" />)}</span>
                    <div className="min-w-0 flex-1"><p className="font-medium">{sub.id}</p><p className="text-[12.5px] text-gs-muted">{order.customer.name}, {order.customer.city}</p></div>
                    <span className="font-semibold tabular-nums">{money(sub.subtotal)}</span><StatusBadge status={sub.status} />
                  </Link></li>
                ))}
              </ul>
            )}
          </Card>
          <Card>
            <CardHeader title="Delivery charges set by this shop" subtitle={`${s.delivery.days} · other cities ${s.delivery.otherCities === null ? "not delivered" : money(s.delivery.otherCities)}`} />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {cities.map((c) => <div key={c} className="rounded-2xl bg-gs-ivory p-3.5"><p className="text-[12.5px] text-gs-muted">{c}</p><p className="text-[16px] font-semibold tabular-nums">{money(s.delivery.rates[c] as number)}</p></div>)}
              {cities.length === 0 && <p className="col-span-full text-[13.5px] text-gs-muted">No city rates yet. {s.delivery.otherCities === null ? "The shop does not deliver outside its listed cities." : `The shop will charge ${money(s.delivery.otherCities)} everywhere.`}</p>}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Commission" subtitle="Gulsera keeps this share of each sale" />
            <div className="flex items-end gap-3"><Field label="Rate" className="flex-1"><Input type="number" min={0} max={40} value={commission} onChange={(e) => setCommission(Number(e.target.value))} /></Field><span className="mb-3 grid h-5 place-items-center text-gs-muted"><Percent className="h-4 w-4" /></span></div>
            <Button className="mt-4" full variant="soft" onClick={() => { logAudit("Changed commission", `${s.name} to ${s.commission}%`); toast({ title: "Commission saved", body: `${s.name} now pays ${s.commission}% on new orders.` }); }}>Save rate</Button>
          </Card>
          <Card>
            <CardHeader title="Shop details" />
            <div className="mb-3 flex items-center gap-3"><Avatar name={s.ownerName} size={42} /><div><p className="font-semibold">{s.ownerName}</p><p className="text-[12.5px] text-gs-muted">{s.phone}</p></div></div>
            <KeyValue rows={[["Order email", s.orderEmail], ["Documents", <StatusBadge key="k" status={s.kyc} />], ["Payout method", s.payoutMethod], ["Payout account", s.payoutAccount], ["Pending cash", money(st.pendingCod)]]} />
            {s.note && <p className="mt-3 rounded-xl bg-gs-amberSoft p-3 text-[12.5px] text-gs-amber">{s.note}</p>}
          </Card>
        </div>
      </div>
      <ConfirmDialog open={confirm === "suspend"} onClose={() => setConfirm(null)} danger title={`Suspend ${s.name}?`} confirmLabel="Suspend shop" text="Their products are hidden from the storefront and new orders stop. Open orders still need to be fulfilled." onConfirm={() => { patch("sellers", s.id, { status: "suspended" }); logAudit("Suspended seller", s.name); toast({ title: `${s.name} suspended`, tone: "info" }); }} />
    </div>
  );
}
