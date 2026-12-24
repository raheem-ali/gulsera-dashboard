"use client";

import { useState } from "react";
import { Bell, KeyRound, Percent, RotateCcw, Save, Settings2, ShieldCheck, Smartphone } from "lucide-react";
import { commit, useDb } from "@/lib/db";
import { api } from "@/lib/api";
import type { DB } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader } from "@/components/ui/Surface";
import { Field, Input, Select, Tabs, Toggle } from "@/components/ui/Form";
import { Callout, useToast } from "@/components/ui/Feedback";
import { logAudit } from "@/components/admin2/helpers";

type Settings = DB["settings"];
type Tab = "general" | "commerce" | "security";
const TABS: { key: Tab; label: string }[] = [{ key: "general", label: "General" }, { key: "commerce", label: "Commerce" }, { key: "security", label: "Password" }];

function Group({ icon: Icon, title, text, children }: { icon: typeof Bell; title: string; text: string; children: React.ReactNode }) {
  return (
    <Card>
      <div className="mb-5 flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gs-blush text-gs-pink"><Icon className="h-5 w-5" strokeWidth={1.8} /></span><div><h2 className="text-[16px] font-semibold tracking-tight">{title}</h2><p className="text-[13px] text-gs-muted">{text}</p></div></div>
      <div className="space-y-5">{children}</div>
    </Card>
  );
}

export default function SettingsPage() {
  const db = useDb();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("general");
  const [draft, setDraft] = useState<Settings>(db.settings);
  const [pw, setPw] = useState({ current: "", next: "", again: "" });
  const dirty = JSON.stringify(draft) !== JSON.stringify(db.settings);
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const num = (v: string) => (v === "" ? 0 : Number(v));

  const save = () => {
    if (!draft.siteName.trim() || !/^\S+@\S+\.\S+$/.test(draft.supportEmail)) { toast({ title: "Check the general settings", body: "Add a store name and a valid support email.", tone: "error" }); setTab("general"); return; }
    void commit(() => api("PUT", "/admin/settings", {
      site_name: draft.siteName, support_email: draft.supportEmail, commission_default: draft.defaultCommission, return_window_days: draft.returnWindowDays, min_payout: draft.minPayout,
      payout_schedule: draft.payoutSchedule, auto_approve_products: draft.autoApproveProducts, cod_enabled: draft.cod, card_on_delivery_enabled: draft.cardOnDelivery,
      jazzcash_enabled: draft.jazzcash, easypaisa_enabled: draft.easypaisa, cod_fee: draft.codFee,
    }));
    toast({ title: "Settings saved", body: "New orders will use these values." });
  };

  return (
    <div className="pb-24">
      <PageHeader title="Settings" description="Store details, how orders are paid and how the team is notified." />
      <Tabs id="settings" value={tab} onChange={setTab} tabs={TABS} />
      <div className="mt-6 grid max-w-4xl gap-6">
        {tab === "general" && (
          <Group icon={Settings2} title="Store details" text="Shown in emails, invoices and the storefront footer.">
            <div className="grid grid-cols-1 gap-4  sm:grid-cols-2">
              <Field label="Store name"><Input value={draft.siteName} onChange={(e) => set("siteName", e.target.value)} /></Field>
              <Field label="Support email" hint="Shoppers and sellers write to this address"><Input type="email" value={draft.supportEmail} onChange={(e) => set("supportEmail", e.target.value)} /></Field>
              <Field label="Currency" hint="All prices are in Pakistani rupees"><Select value={draft.currency} onChange={(e) => set("currency", e.target.value)}><option value="PKR">PKR, Pakistani rupee</option></Select></Field>
              <Field label="Return window (days)" hint="After delivery, shoppers can request a return"><Input type="number" min={0} value={draft.returnWindowDays} onChange={(e) => set("returnWindowDays", num(e.target.value))} /></Field>
            </div>
          </Group>
        )}

        {tab === "commerce" && (
          <>
            <Group icon={Percent} title="Commission and payouts" text="What Gulsera keeps from each sale and when sellers are paid.">
              <div className="grid grid-cols-1 gap-4  sm:grid-cols-2">
                <Field label="Default commission (%)" hint="New sellers start here. Change per seller on their page."><Input type="number" min={0} max={50} value={draft.defaultCommission} onChange={(e) => set("defaultCommission", num(e.target.value))} /></Field>
                <Field label="Payout schedule"><Select value={draft.payoutSchedule} onChange={(e) => set("payoutSchedule", e.target.value)}><option>Every 7 days</option><option>Every 15 days</option><option>Every 30 days</option></Select></Field>
                <Field label="Minimum payout (PKR)" hint="Smaller balances roll into the next payout"><Input type="number" min={0} value={draft.minPayout} onChange={(e) => set("minPayout", num(e.target.value))} /></Field>
                <Field label="Cash on delivery fee (PKR)" hint="Added at checkout. Use 0 for none."><Input type="number" min={0} value={draft.codFee} onChange={(e) => set("codFee", num(e.target.value))} /></Field>
              </div>
            </Group>
            <Group icon={RotateCcw} title="Payment methods" text="What shoppers can choose at checkout.">
              <Toggle label="Cash on delivery" description="Pay the courier when the parcel arrives" checked={draft.cod} onChange={(v) => set("cod", v)} />
              <Toggle label="Card on delivery" description="Courier brings a card machine" checked={draft.cardOnDelivery} onChange={(v) => set("cardOnDelivery", v)} />
              <Toggle label="JazzCash" description="Needs a merchant account. Not connected yet." checked={draft.jazzcash} onChange={(v) => set("jazzcash", v)} />
              <Toggle label="Easypaisa" description="Needs a merchant account. Not connected yet." checked={draft.easypaisa} onChange={(v) => set("easypaisa", v)} />
              {!draft.cod && !draft.cardOnDelivery && <Callout tone="warn" title="Shoppers will have no way to pay">Turn on at least one payment method before saving.</Callout>}
            </Group>
            <Group icon={ShieldCheck} title="Catalogue rules" text="How new products reach the storefront.">
              <Toggle label="Approve new products automatically" description="When off, every new listing waits for review in Products" checked={draft.autoApproveProducts} onChange={(v) => set("autoApproveProducts", v)} />
            </Group>
          </>
        )}


        {tab === "security" && (
          <Group icon={KeyRound} title="Change your password" text="Use at least 8 characters.">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Current password" className="sm:col-span-2"><Input type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field>
              <Field label="New password"><Input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
              <Field label="Confirm new password"><Input type="password" autoComplete="new-password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} /></Field>
            </div>
            <Button variant="secondary" disabled={pw.next.length < 8 || pw.next !== pw.again || !pw.current} onClick={() => api("POST", "/password", { current: pw.current, password: pw.next, password_confirmation: pw.again }).then(() => { setPw({ current: "", next: "", again: "" }); toast({ title: "Password updated" }); }).catch((e: Error) => toast({ title: "Password not changed", body: e.message, tone: "error" }))}>Update password</Button>
          </Group>
        )}
      </div>

      {dirty && (
        <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4"><div className="flex w-full max-w-xl animate-fade-up items-center justify-between gap-4 rounded-2xl bg-gs-ink px-5 py-3 text-white shadow-pop">
          <span className="text-[13.5px] font-medium">You have unsaved changes</span>
          <div className="flex gap-2"><Button size="sm" variant="ghost" className="!text-white hover:!bg-white/10" onClick={() => setDraft(db.settings)}>Discard</Button><Button size="sm" icon={<Save className="h-4 w-4" />} onClick={save}>Save changes</Button></div>
        </div></div>
      )}
    </div>
  );
}
