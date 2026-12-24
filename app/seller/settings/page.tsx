"use client";

import { ME } from "@/lib/db";
import { useState } from "react";
import { KeyRound, Save, Store } from "lucide-react";
import { patch } from "@/lib/db";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader } from "@/components/ui/Surface";
import { Field, Input, Segmented, Toggle } from "@/components/ui/Form";
import { Callout, useToast } from "@/components/ui/Feedback";
import { ConfirmDialog } from "@/components/ui/Overlay";
import { useMine } from "@/components/seller/common";

const NOTIFY = [
  { k: "order", label: "New orders", text: "Email me the moment an order arrives" },
  { k: "stock", label: "Low stock", text: "Tell me when a product has 5 or fewer left" },
  { k: "review", label: "New reviews", text: "Let me know when a shopper reviews my products" },
  { k: "returns", label: "Return requests", text: "Alert me when a shopper asks to return or exchange" },
  { k: "payout", label: "Payout updates", text: "Updates when a payout is approved or sent" },
  { k: "weekly", label: "Weekly summary", text: "A Monday email with last week's sales" },
] as const;

export default function SellerSettings() {
  const { seller } = useMine();
  const toast = useToast();
  const [n, setN] = useState<Record<string, boolean>>({ order: true, stock: true, review: true, returns: true, payout: true, weekly: false });
  const [digest, setDigest] = useState("instant");
  const [pw, setPw] = useState({ cur: "", next: "", again: "" });
  const [pause, setPause] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const pwOk = pw.next.length >= 8 && pw.next === pw.again && pw.cur.length > 0;

  const change = (fn: () => void) => { fn(); setDirty(true); };
  const save = () => { setDirty(false); toast({ title: "Settings saved" }); };

  return (
    <div>
      <PageHeader title="Settings" description="Alerts, password and shop availability." />
      <div className="grid max-w-5xl gap-6">
        <Card>
          <CardHeader title="Notifications" subtitle={`Sent to ${seller.orderEmail}`} />
          <div className="divide-y divide-gs-line/70">{NOTIFY.map((x) => <div key={x.k} className="py-3.5 first:pt-0 last:pb-0"><Toggle checked={n[x.k]} onChange={(v) => change(() => setN({ ...n, [x.k]: v }))} label={x.label} description={x.text} /></div>)}</div>
          <div className="mt-5 border-t border-gs-line pt-5"><p className="mb-2 text-[13px] font-medium">Order emails</p><Segmented id="dg" value={digest} onChange={(v) => change(() => setDigest(v))} options={[{ key: "instant", label: "Each order, instantly" }, { key: "hourly", label: "Hourly digest" }, { key: "daily", label: "Daily digest" }]} /></div>
        </Card>

        <Card>
          <CardHeader title="Shop availability" subtitle="Going away? Pause new orders without hiding your shop" />
          <Toggle checked={pause} onChange={(v) => change(() => setPause(v))} label="Pause new orders" description="Shoppers can still see your products but cannot add them to the bag" />
          {pause && <div className="mt-4 animate-scale-in"><Callout tone="warn" title="Your shop is paused when you save">Open orders still need to be packed and shipped. Remember to turn this off when you are back.</Callout></div>}
        </Card>

        <Card>
          <CardHeader title="Password" subtitle="Use at least 8 characters" />
          <div className="grid grid-cols-1 gap-4  sm:grid-cols-3">
            <Field label="Current password"><Input type="password" autoComplete="current-password" value={pw.cur} onChange={(e) => setPw({ ...pw, cur: e.target.value })} /></Field>
            <Field label="New password"><Input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
            <Field label="Repeat new password" error={pw.again && pw.again !== pw.next ? "Passwords do not match." : undefined}><Input type="password" autoComplete="new-password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} /></Field>
          </div>
          <div className="mt-4"><Button variant="secondary" icon={<KeyRound className="h-4 w-4" />} disabled={!pwOk} onClick={() => { setPw({ cur: "", next: "", again: "" }); toast({ title: "Password updated" }); }}>Update password</Button></div>
        </Card>

        <Card className="border-gs-red/20">
          <CardHeader title="Close your shop" subtitle="Hides every product and stops new orders. Pending payouts are still paid." />
          <Button variant="danger" icon={<Store className="h-4 w-4" />} onClick={() => setConfirm(true)}>Deactivate shop</Button>
        </Card>
      </div>

      <div className={`pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 transition duration-300 ${dirty ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"}`}>
        <div className="pointer-events-auto flex items-center gap-4 rounded-2xl bg-gs-ink px-5 py-3 text-white shadow-pop">
          <span className="text-[13.5px]">You have unsaved changes</span>
          <Button size="sm" icon={<Save className="h-4 w-4" />} onClick={save}>Save settings</Button>
        </div>
      </div>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} danger title="Deactivate your shop?" text="Shoppers will no longer see your products. You can reactivate any time by contacting support." confirmLabel="Deactivate shop"
        onConfirm={() => { patch("sellers", ME.seller, { status: "suspended" }); toast({ title: "Shop deactivated", tone: "info" }); }} />
    </div>
  );
}
