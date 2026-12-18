"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Eye, EyeOff, LayoutGrid, List, MoreHorizontal, Pencil, Plus, Shirt, Trash2 } from "lucide-react";
import { add, patch, remove, uid } from "@/lib/db";
import { NOW, cn, money, num } from "@/lib/utils";
import type { ProductRow } from "@/lib/types";
import { Card, PageHeader } from "@/components/ui/Surface";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { EmptyState, StatusBadge, useDemoLoading, useToast, Skeleton } from "@/components/ui/Feedback";
import { Select, SearchInput } from "@/components/ui/Form";
import { ConfirmDialog, Menu, type MenuItem } from "@/components/ui/Overlay";
import { Thumb, stagger } from "@/components/ui/Bits";
import { stockLabel, stockState, useMine } from "@/components/seller/common";

const TABS = [
  { key: "all", label: "All", match: (_p: ProductRow) => true },
  { key: "active", label: "Live", match: (p: ProductRow) => p.status === "active" },
  { key: "pending", label: "In review", match: (p: ProductRow) => p.status === "pending" },
  { key: "draft", label: "Drafts", match: (p: ProductRow) => p.status === "draft" },
  { key: "hidden", label: "Hidden", match: (p: ProductRow) => p.status === "hidden" || p.status === "flagged" },
];

export default function SellerProducts() {
  const { db, products } = useMine();
  const router = useRouter();
  const toast = useToast();
  const loading = useDemoLoading(450);
  const [view, setView] = useState<"grid" | "table">("grid");
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [del, setDel] = useState<ProductRow | null>(null);

  const filtered = useMemo(() => {
    const t = TABS.find((x) => x.key === tab)!;
    return products.filter((p) => t.match(p) && (!cat || p.category === cat) && (!q.trim() || `${p.name} ${p.sku}`.toLowerCase().includes(q.trim().toLowerCase())));
  }, [products, tab, q, cat]);

  const menu = (p: ProductRow): MenuItem[] => [
    { label: "Edit", icon: <Pencil className="h-4 w-4" />, onClick: () => router.push(`/seller/products/${p.id}`) },
    { label: "Duplicate", icon: <Copy className="h-4 w-4" />, onClick: () => { add("products", { ...p, id: uid("g"), slug: `${p.slug}-copy`, name: `${p.name} (copy)`, status: "draft", sold: 0, views: 0, createdAt: NOW, sku: `${p.sku}-C` }); toast({ title: "Duplicated as a draft" }); } },
    p.status === "hidden" || p.status === "draft"
      ? { label: p.status === "draft" ? "Publish" : "Show in shop", icon: <Eye className="h-4 w-4" />, onClick: () => { patch("products", p.id, { status: db.settings.autoApproveProducts || p.status === "hidden" ? "active" : "pending" }); toast({ title: p.status === "hidden" ? "Product is visible again" : "Sent for review" }); } }
      : { label: "Hide from shop", icon: <EyeOff className="h-4 w-4" />, onClick: () => { patch("products", p.id, { status: "hidden" }); toast({ title: "Product hidden", body: "Shoppers can no longer see it.", tone: "info" }); } },
    { label: "Delete", icon: <Trash2 className="h-4 w-4" />, danger: true, divider: true, onClick: () => setDel(p) },
  ];
  const dots = (p: ProductRow) => <Menu label={`Actions for ${p.name}`} items={menu(p)} trigger={<span className="grid h-9 w-9 place-items-center rounded-xl hover:bg-gs-ivory"><MoreHorizontal className="h-5 w-5" /></span>} />;

  const cols: Column<ProductRow>[] = [
    { key: "p", header: "Product", sortable: true, value: (p) => p.name, cell: (p) => <Link href={`/seller/products/${p.id}`} className="flex items-center gap-3"><Thumb src={p.images[0]} className="h-14 w-11" /><span><span className="block font-medium hover:text-gs-pink">{p.name}</span><span className="block text-[12px] text-gs-muted">{p.sku}</span></span></Link> },
    { key: "price", header: "Price", sortable: true, value: (p) => p.price, cell: (p) => <span className="tabular-nums"><b className="font-semibold">{money(p.price)}</b>{p.compareAt && <span className="ml-2 text-[12px] text-gs-faint line-through">{money(p.compareAt)}</span>}</span> },
    { key: "stock", header: "Stock", sortable: true, value: (p) => p.stock, hide: "sm", cell: (p) => <span className={cn("text-[13px]", stockState(p.stock) === "ok" ? "text-gs-ink" : stockState(p.stock) === "low" ? "font-medium text-gs-amber" : "font-medium text-gs-red")}>{stockLabel(p.stock)}</span> },
    { key: "sold", header: "Sold", sortable: true, value: (p) => p.sold, hide: "md", align: "right", cell: (p) => <span className="tabular-nums">{num(p.sold)}</span> },
    { key: "status", header: "Status", cell: (p) => <StatusBadge status={p.status} label={p.status === "pending" ? "In review" : p.status === "active" ? "Live" : undefined} /> },
    { key: "a", header: "", align: "right", cell: dots },
  ];

  const toolbar = (
    <>
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
        {TABS.map((t) => { const n = products.filter(t.match).length; const on = tab === t.key; return <button key={t.key} aria-pressed={on} onClick={() => setTab(t.key)} className={cn("flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition", on ? "border-gs-pink bg-gs-blush text-gs-pink" : "border-gs-border bg-white text-gs-muted hover:border-gs-ink hover:text-gs-ink")}>{t.label}<span className={cn("text-[11.5px] font-semibold", on ? "text-gs-pink" : "text-gs-faint")}>{n}</span></button>; })}
      </div>
      <div className="ml-auto flex flex-wrap items-center gap-2.5">
        <SearchInput value={q} onChange={setQ} placeholder="Search products" className="w-52 [&_input]:h-10" />
        <div className="w-40"><Select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)} className="h-10 text-[13px]"><option value="">Category: all</option>{db.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></div>
        <div className="inline-flex rounded-xl bg-gs-ivory p-1" role="group" aria-label="View">
          {([["grid", LayoutGrid, "Grid view"], ["table", List, "Table view"]] as const).map(([k, Icon, l]) => <button key={k} aria-label={l} aria-pressed={view === k} onClick={() => setView(k)} className={cn("grid h-8 w-9 place-items-center rounded-lg transition", view === k ? "bg-white text-gs-pink shadow-sm" : "text-gs-muted hover:text-gs-ink")}><Icon className="h-4 w-4" /></button>)}
        </div>
      </div>
    </>
  );

  return (
    <div>
      <PageHeader title="Products" description={`${products.length} products in your shop. Edit prices and photos any time.`} actions={<Button href="/seller/products/new" icon={<Plus className="h-4 w-4" />}>Add product</Button>} />
      <Card pad={false} className="pt-5">
        <div className="flex flex-wrap items-center gap-3 px-5 pb-4 md:px-6">{toolbar}</div>
        {view === "table" ? (
          <DataTable rows={filtered} columns={cols} rowKey={(p) => p.id} loading={loading} pageSize={8} empty={{ icon: Shirt, title: "No products match", text: "Try another tab or clear your search.", action: <Button href="/seller/products/new">Add product</Button> }} />
        ) : loading ? (
          <div className="grid grid-cols-2 gap-5 p-5 md:grid-cols-3 md:p-6 xl:grid-cols-4 2xl:grid-cols-5">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="aspect-[4/5] rounded-2xl" />)}</div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={Shirt} title="No products match" text="Try another tab or clear your search." action={<Button href="/seller/products/new">Add product</Button>} />
        ) : (
          <div className="grid grid-cols-2 gap-x-5 gap-y-7 p-5 pt-2 md:grid-cols-3 md:p-6 xl:grid-cols-4 2xl:grid-cols-5">
            {filtered.map((p, i) => (
              <div key={p.id} style={stagger(i % 12, 40)} className="group animate-fade-up">
                <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-gs-ivory">
                  <Link href={`/seller/products/${p.id}`} aria-label={`Edit ${p.name}`}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={p.images[0]} alt="" loading="lazy" className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105" /></Link>
                  <div className="absolute left-2.5 top-2.5"><StatusBadge status={p.status} label={p.status === "pending" ? "In review" : p.status === "active" ? "Live" : undefined} /></div>
                  <div className="absolute right-2 top-2 rounded-xl bg-white/95 shadow-sm">{dots(p)}</div>
                  {p.stock <= 5 && <span className={cn("absolute bottom-2.5 left-2.5 rounded-md px-2 py-1 text-[11px] font-semibold", p.stock === 0 ? "bg-gs-red text-white" : "bg-white text-gs-amber")}>{stockLabel(p.stock)}</span>}
                </div>
                <div className="mt-2.5 px-0.5">
                  <Link href={`/seller/products/${p.id}`} className="block truncate text-[14px] font-medium hover:text-gs-pink">{p.name}</Link>
                  <p className="mt-0.5 flex items-baseline gap-2 text-[13.5px]"><b className="font-semibold">{money(p.price)}</b>{p.compareAt && <span className="text-[12px] text-gs-faint line-through">{money(p.compareAt)}</span>}</p>
                  <p className="text-[12px] text-gs-muted">{num(p.sold)} sold · {num(p.views)} views</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} danger title="Delete this product?" confirmLabel="Delete product" text={`${del?.name ?? "This product"} will be removed from your shop. Past orders keep their details. This cannot be undone.`} onConfirm={() => { if (del) { remove("products", del.id); toast({ title: "Product deleted", tone: "info" }); } }} />
    </div>
  );
}
