"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Boxes, PackageX, Save } from "lucide-react";
import { patch, setDb } from "@/lib/db";
import { num } from "@/lib/utils";
import type { ProductRow } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Card, PageHeader, StatCard } from "@/components/ui/Surface";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Progress, Skeleton, useDemoLoading, useToast } from "@/components/ui/Feedback";
import { Thumb, stagger } from "@/components/ui/Bits";
import { stockLabel, stockState, useMine } from "@/components/seller/common";

export default function SellerInventory() {
  const { products } = useMine();
  const toast = useToast();
  const loading = useDemoLoading(450);
  const [edits, setEdits] = useState<Record<string, string>>({});

  const dirty = Object.entries(edits).filter(([id, v]) => /^\d+$/.test(v) && Number(v) !== products.find((p) => p.id === id)?.stock);
  const units = products.reduce((n, p) => n + p.stock, 0);
  const low = products.filter((p) => stockState(p.stock) === "low").length;
  const out = products.filter((p) => p.stock === 0).length;
  const max = useMemo(() => Math.max(20, ...products.map((p) => p.stock)), [products]);

  const saveRow = (id: string) => {
    const v = edits[id];
    if (!/^\d+$/.test(v ?? "")) return;
    patch("products", id, { stock: Number(v) });
    setEdits(({ [id]: _drop, ...rest }) => rest);
    toast({ title: "Stock updated" });
  };
  const saveAll = () => {
    setDb((d) => ({ ...d, products: d.products.map((p) => (edits[p.id] !== undefined && /^\d+$/.test(edits[p.id]) ? { ...p, stock: Number(edits[p.id]) } : p)) }));
    toast({ title: `${dirty.length} products updated` });
    setEdits({});
  };

  const cols: Column<ProductRow>[] = [
    { key: "name", header: "Product", sortable: true, value: (p) => p.name, cell: (p) => (
      <div className="flex items-center gap-3"><Thumb src={p.images[0]} /><div className="min-w-0"><p className="truncate font-medium">{p.name}</p><p className="text-[12px] text-gs-muted">{p.sku}</p></div></div>
    ) },
    { key: "level", header: "Stock level", hide: "md", className: "w-[200px]", cell: (p) => {
      const s = stockState(p.stock);
      return <div><Progress value={(p.stock / max) * 100} tone={s === "out" ? "red" : s === "low" ? "amber" : "green"} /><p className={`mt-1 text-[12px] ${s === "ok" ? "text-gs-muted" : s === "low" ? "text-gs-amber" : "text-gs-red"}`}>{stockLabel(p.stock)}</p></div>;
    } },
    { key: "sold", header: "Sold", sortable: true, value: (p) => p.sold, hide: "lg", align: "right", cell: (p) => <span className="tabular-nums">{num(p.sold)}</span> },
    { key: "stock", header: "Units", sortable: true, value: (p) => p.stock, align: "right", cell: (p) => {
      const v = edits[p.id] ?? String(p.stock);
      const changed = edits[p.id] !== undefined && Number(edits[p.id]) !== p.stock;
      return (
        <div className="flex items-center justify-end gap-2">
          <input aria-label={`Units in stock for ${p.name}`} inputMode="numeric" value={v} onClick={(e) => e.stopPropagation()}
            onChange={(e) => setEdits({ ...edits, [p.id]: e.target.value.replace(/\D/g, "").slice(0, 4) })}
            onKeyDown={(e) => { if (e.key === "Enter") saveRow(p.id); }}
            className={`h-9 w-20 rounded-lg border px-2 text-right text-[14px] tabular-nums outline-none transition focus:border-gs-pink focus:ring-4 focus:ring-gs-pink/10 ${changed ? "border-gs-pink bg-gs-blush/40" : "border-gs-border"}`} />
          {changed && <button onClick={(e) => { e.stopPropagation(); saveRow(p.id); }} className="grid h-9 w-9 animate-scale-in place-items-center rounded-lg bg-gs-pink text-white shadow-glow" aria-label="Save stock"><Save className="h-4 w-4" /></button>}
        </div>
      );
    } },
  ];

  return (
    <div>
      <PageHeader title="Inventory" description="Keep stock accurate so shoppers never order something you cannot send."
        actions={dirty.length > 0 ? <Button icon={<Save className="h-4 w-4" />} onClick={saveAll}>Save {dirty.length} changes</Button> : undefined} />
      <div className="grid grid-cols-1 gap-4  sm:grid-cols-3">
        {loading ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-[112px] rounded-3xl" />) : <>
          <StatCard label="Units in stock" value={units} format={num} hint={`across ${products.length} products`} icon={Boxes} tone="green" className="animate-fade-up" />
          <StatCard label="Running low" value={low} format={num} hint="5 or fewer left" icon={AlertTriangle} tone="amber" style={stagger(1, 60)} className="animate-fade-up" />
          <StatCard label="Sold out" value={out} format={num} hint="hidden from shoppers" icon={PackageX} tone="rose" style={stagger(2, 60)} className="animate-fade-up" />
        </>}
      </div>
      <Card pad={false} className="mt-6 pt-5 md:pt-6">
        <DataTable rows={products} rowKey={(p) => p.id} columns={cols} loading={loading} search={(p) => `${p.name} ${p.sku}`} searchPlaceholder="Search products" pageSize={8} selectable
          tabs={[
            { key: "all", label: "All", match: () => true },
            { key: "low", label: "Running low", match: (p) => stockState(p.stock) === "low" },
            { key: "out", label: "Sold out", match: (p) => p.stock === 0 },
            { key: "ok", label: "Healthy", match: (p) => stockState(p.stock) === "ok" },
          ]}
          bulk={(ids, clear) => (
            <Button size="sm" variant="secondary" onClick={() => { setDb((d) => ({ ...d, products: d.products.map((p) => (ids.includes(p.id) ? { ...p, stock: p.stock + 10 } : p)) })); toast({ title: `Added 10 units to ${ids.length} products` }); clear(); }}>Add 10 units</Button>
          )}
          empty={{ title: "Nothing here", text: "No products match this stock level." }} />
      </Card>
    </div>
  );
}
