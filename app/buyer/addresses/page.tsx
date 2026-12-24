"use client";

import { useState } from "react";
import { Building2, Home, MapPin, Pencil, Plus, Trash2, Users } from "lucide-react";
import { add, commit, patch, remove, setDb, uid, useDb } from "@/lib/db";
import { api } from "@/lib/api";
import { CITIES } from "@/lib/data/delivery";
import type { Address } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Surface";
import { ConfirmDialog, Modal } from "@/components/ui/Overlay";
import { Field, Input, Select, Toggle } from "@/components/ui/Form";
import { Badge, EmptyState, Skeleton, useDemoLoading, useToast } from "@/components/ui/Feedback";
import { stagger } from "@/components/ui/Bits";

const blank: Address = { id: "", label: "Home", name: "", phone: "", line1: "", area: "", city: "", isDefault: false };
const iconFor = (l: string) => (/office|work/i.test(l) ? Building2 : /home/i.test(l) ? Home : Users);

export default function BuyerAddresses() {
  const db = useDb();
  const toast = useToast();
  const loading = useDemoLoading(450);
  const [form, setForm] = useState<Address | null>(null);
  const [del, setDel] = useState<Address | null>(null);
  const [err, setErr] = useState<Record<string, string>>({});
  const set = (k: keyof Address, v: string | boolean) => setForm((f) => (f ? { ...f, [k]: v } : f));

  const makeDefault = (id: string) => { setDb((d) => ({ ...d, addresses: d.addresses.map((a) => ({ ...a, isDefault: a.id === id })) })); void commit(() => api("POST", `/buyer/addresses/${id}/default`)); toast({ title: "Default address updated" }); };
  const save = () => {
    if (!form) return;
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = "Enter the receiver's name";
    if (!/^03\d{9}$/.test(form.phone.replace(/[\s-]/g, ""))) e.phone = "Use a mobile number like 03001234567";
    if (!form.line1.trim()) e.line1 = "Enter house, street or flat";
    if (!form.area.trim()) e.area = "Enter the area or neighbourhood";
    setErr(e);
    if (Object.keys(e).length) return;
    if (form.id) { patch("addresses", form.id, form); } else { add("addresses", { ...form, id: uid("ad") }); }
    if (form.isDefault) setTimeout(() => makeDefault(form.id || ""), 0);
    toast({ title: form.id ? "Address updated" : "Address added", body: `${form.label}, ${form.city}` });
    setForm(null);
  };
  const doDelete = () => { if (!del) return; remove("addresses", del.id); toast({ title: "Address deleted", body: del.label }); };

  return (
    <div>
      <PageHeader title="Addresses" description="Choose where your parcels go. Delivery charges depend on the city and are set by each shop." actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => { setErr({}); setForm({ ...blank, isDefault: db.addresses.length === 0 }); }}>Add address</Button>} />
      {loading ? <div className="grid grid-cols-1 gap-4 md:grid-cols-2  xl:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-48 rounded-3xl" />)}</div> : db.addresses.length === 0 ? (
        <Card><EmptyState icon={MapPin} title="No saved addresses" text="Add an address to check out faster." action={<Button onClick={() => setForm({ ...blank, isDefault: true })}>Add address</Button>} /></Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2  xl:grid-cols-3">
          {db.addresses.map((a, i) => {
            const Icon = iconFor(a.label);
            return (
              <div key={a.id} style={stagger(i, 60)} className="animate-fade-up">
                <div className={cn("flex h-full flex-col rounded-3xl border bg-white p-5 shadow-card transition hover:shadow-lift", a.isDefault ? "border-gs-pink/50 ring-4 ring-gs-pink/10" : "border-gs-line")}>
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex items-center gap-2.5"><span className="grid h-10 w-10 place-items-center rounded-xl bg-gs-blush text-gs-pink"><Icon className="h-5 w-5" strokeWidth={1.8} /></span><span className="text-[15px] font-semibold">{a.label}</span></span>
                    {a.isDefault && <Badge tone="pink">Default</Badge>}
                  </div>
                  <div className="mt-4 flex-1 text-[13.5px] leading-relaxed"><p className="font-medium">{a.name}</p><p className="text-gs-muted">{a.line1}, {a.area}<br />{a.city}<br />{a.phone}</p></div>
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-gs-line pt-3.5">
                    {!a.isDefault && <Button size="sm" variant="soft" onClick={() => makeDefault(a.id)}>Make default</Button>}
                    <Button size="sm" variant="ghost" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => { setErr({}); setForm(a); }}>Edit</Button>
                    <Button size="sm" variant="ghost" className="ml-auto !text-gs-red hover:!bg-gs-redSoft" aria-label={`Delete ${a.label}`} icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setDel(a)}>Delete</Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "Edit address" : "Add address"} footer={<div className="flex justify-end gap-2.5"><Button variant="secondary" onClick={() => setForm(null)}>Cancel</Button><Button onClick={save}>Save address</Button></div>}>
        {form && (
          <div className="grid grid-cols-1 gap-4  sm:grid-cols-2">
            <Field label="Label" hint="For example Home, Office or Parents"><Input value={form.label} onChange={(e: { target: { value: string } }) => set("label", e.target.value)} /></Field>
            <Field label="Receiver's name" error={err.name}><Input value={form.name} onChange={(e: { target: { value: string } }) => set("name", e.target.value)} autoComplete="name" /></Field>
            <Field label="Mobile number" error={err.phone} className="sm:col-span-2"><Input value={form.phone} onChange={(e: { target: { value: string } }) => set("phone", e.target.value)} inputMode="tel" placeholder="03001234567" autoComplete="tel" /></Field>
            <Field label="House, street or flat" error={err.line1} className="sm:col-span-2"><Input value={form.line1} onChange={(e: { target: { value: string } }) => set("line1", e.target.value)} autoComplete="address-line1" /></Field>
            <Field label="Area" error={err.area}><Input value={form.area} onChange={(e: { target: { value: string } }) => set("area", e.target.value)} /></Field>
            <Field label="City"><Select value={form.city} onChange={(e: { target: { value: string } }) => set("city", e.target.value)}>{CITIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
            <div className="sm:col-span-2"><Toggle checked={form.isDefault} onChange={(v) => set("isDefault", v)} label="Use as my default address" description="We will pre-fill this at checkout." /></div>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} onConfirm={doDelete} danger title="Delete this address?" confirmLabel="Delete" text={`${del?.label ?? "This address"} will be removed from your account. Orders already placed are not affected.`} />
    </div>
  );
}
