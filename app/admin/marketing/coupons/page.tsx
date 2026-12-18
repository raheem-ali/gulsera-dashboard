"use client";

import { useState } from "react";
import { BadgePercent, MoreHorizontal, Pause, Pencil, Play, Plus, Tag, Ticket, Trash2 } from "lucide-react";
import { add, patch, remove, uid, useDb } from "@/lib/db";
import type { Coupon } from "@/lib/types";
import { fmtDate, money, num, NOW } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card, PageHeader, StatCard } from "@/components/ui/Surface";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Field, Input, Select } from "@/components/ui/Form";
import { ConfirmDialog, Menu, Modal } from "@/components/ui/Overlay";
import { Progress, StatusBadge, useToast, useDemoLoading } from "@/components/ui/Feedback";
import { stagger } from "@/components/ui/Bits";
import { logAudit } from "@/components/admin2/helpers";

const blank = (): Coupon => ({ id: "", code: "", kind: "percent", value: 10, minSpend: 3000, uses: 0, limit: null, status: "active", scope: "All stores", ends: new Date(NOW + 30 * 86_400_000).toISOString() });
const off = (c: Coupon) => (c.kind === "percent" ? `${c.value}% off` : `${money(c.value)} off`);

export default function CouponsPage() {
  const db = useDb();
  const toast = useToast();
  const loading = useDemoLoading(450);
  const [edit, setEdit] = useState<Coupon | null>(null);
  const [del, setDel] = useState<Coupon | null>(null);
  const isNew = edit && !edit.id;
  const scopes = ["All stores", ...db.categories.map((c) => c.name), ...db.sellers.filter((s) => s.status === "active").map((s) => s.name)];

  const save = () => {
    if (!edit) return;
    const code = edit.code.trim().toUpperCase();
    if (!code) { toast({ title: "Add a coupon code", body: "Shoppers type this at checkout.", tone: "error" }); return; }
    if (isNew && db.coupons.some((c) => c.code === code)) { toast({ title: "That code is taken", body: "Pick a different code.", tone: "error" }); return; }
    if (isNew) { add("coupons", { ...edit, id: uid("c"), code }); logAudit("Created coupon", code); toast({ title: "Coupon created", body: `${code} is ${edit.status === "active" ? "live" : "saved"}.` }); }
    else { patch("coupons", edit.id, { ...edit, code }); logAudit("Edited coupon", code); toast({ title: "Coupon saved" }); }
    setEdit(null);
  };
  const toggle = (c: Coupon) => {
    const next = c.status === "paused" ? "active" : "paused";
    patch("coupons", c.id, { status: next });
    logAudit(next === "paused" ? "Paused coupon" : "Resumed coupon", c.code);
    toast({ title: next === "paused" ? "Coupon paused" : "Coupon resumed", body: c.code });
  };

  const columns: Column<Coupon>[] = [
    { key: "code", header: "Coupon", sortable: true, value: (c) => c.code, cell: (c) => <span className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-gs-blush text-gs-pink"><Tag className="h-[18px] w-[18px]" strokeWidth={1.8} /></span><span><b className="font-semibold tracking-wide">{c.code}</b><span className="block text-[12px] text-gs-muted">{off(c)} · min {money(c.minSpend)}</span></span></span> },
    { key: "scope", header: "Applies to", hide: "md", cell: (c) => <span>{c.scope}</span> },
    { key: "usage", header: "Used", hide: "sm", sortable: true, value: (c) => c.uses, cell: (c) => <div className="w-36"><p className="mb-1 flex justify-between text-[12px] text-gs-muted"><span className="tabular-nums text-gs-ink">{num(c.uses)}</span><span>{c.limit ? `of ${num(c.limit)}` : "no limit"}</span></p><Progress value={c.limit ? (c.uses / c.limit) * 100 : Math.min(100, c.uses / 10)} tone={c.limit && c.uses / c.limit > 0.85 ? "amber" : "pink"} /></div> },
    { key: "ends", header: "Ends", hide: "lg", sortable: true, value: (c) => c.ends, cell: (c) => fmtDate(c.ends) },
    { key: "status", header: "Status", cell: (c) => <StatusBadge status={c.status} /> },
    { key: "act", header: "", align: "right", cell: (c) => (
      <Menu label={`Actions for ${c.code}`} trigger={<span className="grid h-9 w-9 place-items-center rounded-xl hover:bg-gs-ivory"><MoreHorizontal className="h-5 w-5" /></span>}
        items={[{ label: "Edit coupon", icon: <Pencil className="h-4 w-4" />, onClick: () => setEdit(c) }, ...(c.status === "active" || c.status === "paused" ? [{ label: c.status === "paused" ? "Resume" : "Pause", icon: c.status === "paused" ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />, onClick: () => toggle(c) }] : []), { label: "Delete", icon: <Trash2 className="h-4 w-4" />, danger: true, divider: true, onClick: () => setDel(c) }]} />
    ) },
  ];

  const active = db.coupons.filter((c) => c.status === "active");
  const redemptions = db.coupons.reduce((a, c) => a + c.uses, 0);
  const given = db.coupons.reduce((a, c) => a + c.uses * (c.kind === "flat" ? c.value : Math.round(c.minSpend * 1.4 * (c.value / 100))), 0);

  return (
    <div>
      <PageHeader title="Coupons" description="Discount codes shoppers can use at checkout. Sellers can also create codes for their own shop."
        actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => setEdit(blank())}>New coupon</Button>} />
      <div className="grid grid-cols-1 gap-4  sm:grid-cols-3">
        <StatCard label="Live coupons" value={active.length} format={num} icon={Ticket} tone="pink" hint={`${db.coupons.length} in total`} className="animate-fade-up" />
        <StatCard label="Redemptions" value={redemptions} format={num} icon={BadgePercent} tone="green" hint="all time" className="animate-fade-up" style={stagger(1)} />
        <StatCard label="Discount given" value={given} format={(n) => money(n)} icon={Tag} tone="amber" hint="estimated" className="animate-fade-up" style={stagger(2)} />
      </div>
      <Card pad={false} className="mt-6 pt-5">
        <DataTable rows={db.coupons} columns={columns} rowKey={(c) => c.id} loading={loading} search={(c) => `${c.code} ${c.scope}`} searchPlaceholder="Search coupons" pageSize={8}
          tabs={[{ key: "all", label: "All", match: () => true }, { key: "active", label: "Active", match: (c) => c.status === "active" }, { key: "scheduled", label: "Scheduled", match: (c) => c.status === "scheduled" }, { key: "paused", label: "Paused", match: (c) => c.status === "paused" }, { key: "expired", label: "Expired", match: (c) => c.status === "expired" }]}
          empty={{ icon: Ticket, title: "No coupons yet", text: "Create a code to bring shoppers back.", action: <Button icon={<Plus className="h-4 w-4" />} onClick={() => setEdit(blank())}>New coupon</Button> }} />
      </Card>

      <Modal open={!!edit} onClose={() => setEdit(null)} title={isNew ? "New coupon" : `Edit ${edit?.code}`} description="Changes apply to new checkouts straight away."
        footer={<div className="flex justify-end gap-2.5"><Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button onClick={save}>{isNew ? "Create coupon" : "Save changes"}</Button></div>}>
        {edit && (
          <div className="grid grid-cols-1 gap-4  sm:grid-cols-2">
            <Field label="Code" hint="Letters and numbers, no spaces" className="sm:col-span-2"><Input value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value.toUpperCase().replace(/\s/g, "") })} placeholder="WINTER15" disabled={!isNew} /></Field>
            <Field label="Discount type"><Select value={edit.kind} onChange={(e) => setEdit({ ...edit, kind: e.target.value as Coupon["kind"] })}><option value="percent">Percentage off</option><option value="flat">Fixed amount off</option></Select></Field>
            <Field label={edit.kind === "percent" ? "Percent off" : "Amount off (PKR)"}><Input type="number" min={1} value={edit.value} onChange={(e) => setEdit({ ...edit, value: Number(e.target.value) })} /></Field>
            <Field label="Minimum spend (PKR)"><Input type="number" min={0} value={edit.minSpend} onChange={(e) => setEdit({ ...edit, minSpend: Number(e.target.value) })} /></Field>
            <Field label="Usage limit" hint="Leave empty for no limit"><Input type="number" min={1} value={edit.limit ?? ""} onChange={(e) => setEdit({ ...edit, limit: e.target.value ? Number(e.target.value) : null })} /></Field>
            <Field label="Applies to"><Select value={edit.scope} onChange={(e) => setEdit({ ...edit, scope: e.target.value })}>{scopes.map((s) => <option key={s}>{s}</option>)}</Select></Field>
            <Field label="Ends on"><Input type="date" value={edit.ends.slice(0, 10)} onChange={(e) => e.target.value && setEdit({ ...edit, ends: new Date(e.target.value).toISOString() })} /></Field>
            <Field label="Status" className="sm:col-span-2"><Select value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value as Coupon["status"] })}><option value="active">Active</option><option value="scheduled">Scheduled</option><option value="paused">Paused</option><option value="expired">Expired</option></Select></Field>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} danger confirmLabel="Delete coupon" title={`Delete ${del?.code}?`} text="Shoppers will no longer be able to use this code. Past orders are not affected." onConfirm={() => { if (del) { remove("coupons", del.id); logAudit("Deleted coupon", del.code); toast({ title: "Coupon deleted", body: del.code }); } }} />
    </div>
  );
}
