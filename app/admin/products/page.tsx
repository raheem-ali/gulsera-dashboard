"use client";

import { useState } from "react";
import { BadgeCheck, EyeOff, Flag, Star, Shirt, Sparkles } from "lucide-react";
import { patch, useDb } from "@/lib/db";
import { money, num } from "@/lib/utils";
import type { ProductRow } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Card, PageHeader, StatCard } from "@/components/ui/Surface";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge, StatusBadge, useDemoLoading, useToast } from "@/components/ui/Feedback";
import { Drawer, Menu } from "@/components/ui/Overlay";
import { KeyValue, Stars, Thumb, stagger } from "@/components/ui/Bits";
import { logAudit } from "@/components/admin/helpers";

export default function AdminProducts() {
  const db = useDb();
  const toast = useToast();
  const loading = useDemoLoading();
  const [open, setOpen] = useState<string | null>(null);
  const cur = db.products.find((p) => p.id === open);
  const shop = (id: string) => db.sellers.find((s) => s.id === id)?.name ?? id;
  const setStatus = (p: ProductRow, status: ProductRow["status"], msg: string) => { patch("products", p.id, { status }); logAudit(msg, p.name); toast({ title: msg, body: p.name, tone: status === "active" ? "success" : "info" }); };

  const columns: Column<ProductRow>[] = [
    { key: "p", header: "Product", sortable: true, value: (p) => p.name, cell: (p) => <span className="flex items-center gap-3"><Thumb src={p.images[0]} className="h-14 w-11" /><span className="min-w-0"><span className="block max-w-[260px] truncate font-semibold">{p.name}</span><span className="block text-[12px] text-gs-muted">{p.sku} · {shop(p.seller)}</span></span></span> },
    { key: "cat", header: "Category", hide: "lg", cell: (p) => { const main = db.categories.find((c) => c.slug === p.category)?.name ?? p.category; const s = db.subcategories.find((c) => c.slug === p.subcategory)?.name; return s ? `${main} / ${s}` : main; } },
    { key: "price", header: "Price", align: "right", sortable: true, value: (p) => p.price, cell: (p) => <div className="tabular-nums"><p className="font-semibold">{money(p.price)}</p>{p.compareAt && <p className="text-[12px] text-gs-faint line-through">{money(p.compareAt)}</p>}</div> },
    { key: "stock", header: "Stock", hide: "md", align: "right", sortable: true, value: (p) => p.stock, cell: (p) => p.stock === 0 ? <Badge tone="red">Sold out</Badge> : <span className={p.stock <= 3 ? "font-semibold text-gs-amber" : "tabular-nums"}>{p.stock}</span> },
    { key: "feat", header: "Featured", hide: "lg", align: "center", cell: (p) => <button aria-label={p.featured ? "Remove from featured" : "Feature on storefront"} onClick={(e) => { e.stopPropagation(); patch("products", p.id, { featured: !p.featured }); toast({ title: p.featured ? "Removed from featured" : "Featured on the storefront" }); }} className="rounded-lg p-1.5 hover:bg-gs-blush"><Star className={p.featured ? "h-[18px] w-[18px] fill-gs-pink text-gs-pink" : "h-[18px] w-[18px] text-gs-faint"} /></button> },
    { key: "status", header: "Status", cell: (p) => <StatusBadge status={p.status} /> },
    { key: "a", header: "", align: "right", cell: (p) => <Menu label="Product actions" trigger={<span className="grid h-8 w-8 place-items-center rounded-lg text-gs-muted hover:bg-gs-ivory">⋯</span>} items={[
      ...(p.status !== "active" ? [{ label: "Approve and publish", icon: <BadgeCheck className="h-4 w-4" />, onClick: () => setStatus(p, "active", "Approved product") }] : []),
      ...(p.status !== "flagged" ? [{ label: "Flag for review", icon: <Flag className="h-4 w-4" />, onClick: () => setStatus(p, "flagged", "Flagged product") }] : []),
      ...(p.status !== "hidden" ? [{ label: "Hide from storefront", icon: <EyeOff className="h-4 w-4" />, danger: true, divider: true, onClick: () => setStatus(p, "hidden", "Hid product") }] : []),
    ]} /> },
  ];

  const n = (s: ProductRow["status"]) => db.products.filter((p) => p.status === s).length;
  return (
    <div>
      <PageHeader title="Products" description="Approve new listings and keep the catalogue clean. Sellers manage prices and stock themselves." />
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Live products" value={n("active")} format={num} icon={Shirt} tone="green" className="animate-fade-up" style={stagger(0)} />
        <StatCard label="Waiting for approval" value={n("pending")} format={num} icon={Sparkles} tone="amber" className="animate-fade-up" style={stagger(1)} />
        <StatCard label="Flagged" value={n("flagged")} format={num} icon={Flag} tone="rose" className="animate-fade-up" style={stagger(2)} />
        <StatCard label="Featured" value={db.products.filter((p) => p.featured).length} format={num} icon={Star} tone="pink" className="animate-fade-up" style={stagger(3)} />
      </div>
      <Card pad={false} className="pt-5">
        <DataTable rows={db.products} columns={columns} rowKey={(p) => p.id} loading={loading} selectable pageSize={10} onRowClick={(p) => setOpen(p.id)} search={(p) => `${p.name} ${p.sku} ${shop(p.seller)}`} searchPlaceholder="Search products or shops"
          tabs={[{ key: "all", label: "All", match: () => true }, { key: "pending", label: "Pending", match: (p) => p.status === "pending" }, { key: "flagged", label: "Flagged", match: (p) => p.status === "flagged" }, { key: "active", label: "Live", match: (p) => p.status === "active" }, { key: "hidden", label: "Hidden or draft", match: (p) => ["hidden", "draft"].includes(p.status) }]}
          filters={[{ key: "seller", label: "Shop", options: db.sellers.filter((s) => s.status === "active").map((s) => ({ value: s.id, label: s.name })), match: (p, v) => p.seller === v }, { key: "cat", label: "Category", options: db.categories.map((c) => ({ value: c.slug, label: c.name })), match: (p, v) => p.category === v }]}
          bulk={(ids, clear) => <><Button size="sm" variant="secondary" onClick={() => { ids.forEach((id) => patch("products", id, { status: "active" })); logAudit("Approved products in bulk", `${ids.length} products`); toast({ title: `${ids.length} products published` }); clear(); }}>Approve</Button><Button size="sm" variant="secondary" onClick={() => { ids.forEach((id) => patch("products", id, { status: "hidden" })); logAudit("Hid products in bulk", `${ids.length} products`); toast({ title: `${ids.length} products hidden`, tone: "info" }); clear(); }}>Hide</Button></>} />
      </Card>

      <Drawer open={!!cur} onClose={() => setOpen(null)} title={cur?.name ?? ""} subtitle={cur ? `${cur.sku} · ${shop(cur.seller)}` : ""}
        footer={cur && <div className="flex flex-wrap justify-end gap-2.5">{cur.status !== "hidden" && <Button variant="danger" onClick={() => setStatus(cur, "hidden", "Hid product")}>Hide</Button>}{cur.status !== "active" && <Button onClick={() => setStatus(cur, "active", "Approved product")}>Approve and publish</Button>}</div>}>
        {cur && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-2.5">{cur.images.slice(0, 3).map((src, i) => <Thumb key={i} src={src} className="!h-auto aspect-[4/5] w-full !rounded-2xl" />)}</div>
            <div className="flex items-center justify-between"><StatusBadge status={cur.status} /><span className="flex items-center gap-2 text-[13px] text-gs-muted"><Stars value={cur.rating} size={13} />{cur.rating} ({cur.reviews})</span></div>
            <p className="text-[14px] leading-relaxed text-gs-muted">{cur.description}</p>
            <KeyValue rows={[["Price", money(cur.price)], ["Fabric", cur.fabric], ["Sizes", cur.sizes.join(", ")], ["Colours", cur.colors.map((c) => c.name).join(", ")], ["In stock", String(cur.stock)], ["Units sold", num(cur.sold)], ["Views", num(cur.views)]]} />
          </div>
        )}
      </Drawer>
    </div>
  );
}
