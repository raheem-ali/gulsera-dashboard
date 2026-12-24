"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Clock, Store, X } from "lucide-react";
import { patch, useDb } from "@/lib/db";
import { sellerShares, yearTotal } from "@/lib/analytics";
import { fmtDate, moneyShort, relTime } from "@/lib/utils";
import type { SellerAccount } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader } from "@/components/ui/Surface";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge, StatusBadge, useDemoLoading, useToast } from "@/components/ui/Feedback";
import { Avatar, Stars, stagger } from "@/components/ui/Bits";
import { logAudit } from "@/components/admin/helpers";

export default function AdminSellers() {
  const db = useDb();
  const router = useRouter();
  const toast = useToast();
  const loading = useDemoLoading();
  const gmv = yearTotal(db, "gmv");
  const share = new Map(sellerShares(db).map((x) => [x.seller.id, x.share]));
  const pending = db.sellers.filter((s) => s.status === "pending");

  const decide = (s: SellerAccount, ok: boolean) => {
    patch("sellers", s.id, { status: ok ? "active" : "suspended", kyc: ok ? "verified" : "rejected" });
    logAudit(ok ? "Approved seller" : "Rejected seller", s.name);
    toast({ title: ok ? `${s.name} can now sell` : `${s.name} was rejected`, body: ok ? "They will get an email with next steps." : "They will be told why by email.", tone: ok ? "success" : "info" });
  };

  const columns: Column<SellerAccount>[] = [
    { key: "shop", header: "Shop", sortable: true, value: (s) => s.name, cell: (s) => <span className="flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gs-blush text-[10px] font-bold text-gs-burgundy">{s.logoText.slice(0, 5)}</span><span><span className="block font-semibold">{s.name}</span><span className="block text-[12px] text-gs-muted">{s.city} · {s.ownerName}</span></span></span> },
    { key: "products", header: "Products", hide: "md", align: "right", sortable: true, value: (s) => db.products.filter((p) => p.seller === s.id).length, cell: (s) => <span className="tabular-nums">{db.products.filter((p) => p.seller === s.id).length}</span> },
    { key: "sales", header: "Sales this year", hide: "md", align: "right", sortable: true, value: (s) => share.get(s.id) ?? 0, cell: (s) => <span className="font-semibold tabular-nums">{s.status === "active" ? moneyShort(Math.round((share.get(s.id) ?? 0) * gmv)) : "—"}</span> },
    { key: "comm", header: "Commission", hide: "lg", align: "right", sortable: true, value: (s) => s.commission, cell: (s) => <span className="tabular-nums">{s.commission}%</span> },
    { key: "rating", header: "Rating", hide: "lg", cell: (s) => (s.rating ? <span className="flex items-center gap-2"><Stars value={s.rating} size={13} /><span className="text-[12.5px] text-gs-muted">{s.rating}</span></span> : <span className="text-gs-faint">New</span>) },
    { key: "kyc", header: "Documents", hide: "lg", cell: (s) => <StatusBadge status={s.kyc} /> },
    { key: "status", header: "Status", align: "right", cell: (s) => <StatusBadge status={s.status} /> },
  ];

  return (
    <div>
      <PageHeader title="Sellers" description="Approve new boutiques, set commission and keep an eye on shop quality." actions={<Button href="/admin/sellers" variant="secondary" icon={<Store className="h-4 w-4" />}>{db.sellers.length} shops</Button>} />

      {pending.length > 0 && (
        <section className="mb-6" aria-label="Seller applications">
          <h2 className="mb-3 flex items-center gap-2 text-[16px] font-semibold"><Clock className="h-[18px] w-[18px] text-gs-pink" />Applications waiting for review<Badge tone="pink" dot={false}>{pending.length}</Badge></h2>
          <div className="grid grid-cols-1 gap-4  lg:grid-cols-2">
            {pending.map((s, i) => (
              <Card key={s.id} className="animate-fade-up !bg-gradient-to-br from-gs-blush/70 to-white" >
                <div style={stagger(i)} className="flex items-start gap-4">
                  <Avatar name={s.name} size={48} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2"><Link href={`/admin/sellers/${s.id}`} className="text-[16px] font-semibold hover:text-gs-pink">{s.name}</Link><span className="text-[12px] text-gs-muted">Applied {relTime(s.joined)}</span></div>
                    <p className="text-[13px] text-gs-muted">{s.ownerName} · {s.city} · {s.phone}</p>
                    <p className="mt-2 text-[13.5px]">{s.about}</p>
                    {s.note && <p className="mt-2 rounded-xl bg-white/80 p-2.5 text-[12.5px] text-gs-muted">{s.note}</p>}
                    <div className="mt-4 flex flex-wrap gap-2.5"><Button size="sm" icon={<Check className="h-4 w-4" />} onClick={() => decide(s, true)}>Approve</Button><Button size="sm" variant="danger" icon={<X className="h-4 w-4" />} onClick={() => decide(s, false)}>Reject</Button><Button size="sm" variant="ghost" href={`/admin/sellers/${s.id}`}>Open</Button></div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      <Card pad={false} className="pt-5">
        <DataTable rows={db.sellers} columns={columns} rowKey={(s) => s.id} loading={loading} onRowClick={(s) => router.push(`/admin/sellers/${s.id}`)} search={(s) => `${s.name} ${s.city} ${s.ownerName}`} searchPlaceholder="Search shops"
          tabs={[{ key: "all", label: "All", match: () => true }, { key: "active", label: "Active", match: (s) => s.status === "active" }, { key: "pending", label: "Pending", match: (s) => s.status === "pending" }, { key: "suspended", label: "Suspended", match: (s) => s.status === "suspended" }]} />
      </Card>
      <p className="mt-3 text-[12.5px] text-gs-muted">Joined dates: earliest shop joined {fmtDate(db.sellers.map((s) => s.joined).sort()[0])}.</p>
    </div>
  );
}
