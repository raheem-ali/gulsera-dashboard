"use client";

import { useState } from "react";
import { Check, KeyRound, ShieldAlert, Store, UserRound } from "lucide-react";
import { patch, useDb } from "@/lib/db";
import { ME } from "@/lib/data/mock";
import { CITIES } from "@/lib/data/delivery";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { BrandPanel, Card, CardHeader, PageHeader } from "@/components/ui/Surface";
import { ConfirmDialog, Modal } from "@/components/ui/Overlay";
import { Field, Input, Select, Textarea, Toggle } from "@/components/ui/Form";
import { Avatar } from "@/components/ui/Bits";
import { Callout, useToast } from "@/components/ui/Feedback";

export default function BuyerSettings() {
  const db = useDb();
  const toast = useToast();
  const me = db.buyers.find((b) => b.id === ME.buyer)!;
  const [profile, setProfile] = useState({ name: me.name, email: me.email, phone: me.phone, city: me.city });
  const [lang, setLang] = useState("English");
  const [prefs, setPrefs] = useState({ orders: true, delivery: true, offers: me.marketing, reviews: false, whatsapp: false });
  const [pw, setPw] = useState({ current: "", next: "", again: "" });
  const [pwErr, setPwErr] = useState<Record<string, string>>({});
  const [seller, setSeller] = useState(false);
  const [applied, setApplied] = useState(false);
  const [del, setDel] = useState(false);
  const [pe, setPe] = useState<Record<string, string>>({});

  const saveProfile = () => {
    const e: Record<string, string> = {};
    if (!profile.name.trim()) e.name = "Enter your name";
    if (!/^\S+@\S+\.\S+$/.test(profile.email)) e.email = "Enter a valid email address";
    if (!/^03\d{9}$/.test(profile.phone.replace(/[\s-]/g, ""))) e.phone = "Use a mobile number like 03001234567";
    setPe(e);
    if (Object.keys(e).length) return;
    patch("buyers", me.id, { ...profile, marketing: prefs.offers });
    toast({ title: "Profile saved", body: "Your details are up to date." });
  };
  const savePw = () => {
    const e: Record<string, string> = {};
    if (!pw.current) e.current = "Enter your current password";
    if (pw.next.length < 8) e.next = "Use at least 8 characters";
    if (pw.next !== pw.again) e.again = "Passwords do not match";
    setPwErr(e);
    if (Object.keys(e).length) return;
    setPw({ current: "", next: "", again: "" });
    toast({ title: "Password changed", body: "Use your new password next time you sign in." });
  };
  const setP = (k: keyof typeof prefs) => (v: boolean) => setPrefs((p) => ({ ...p, [k]: v }));

  return (
    <div>
      <PageHeader title="Settings" description="Your details, how we contact you and how your account is protected." />
      <div className="grid grid-cols-1 gap-6  xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader title="Profile" subtitle="Used for delivery updates and receipts" />
            <div className="mb-5 flex items-center gap-4"><Avatar name={profile.name || me.name} size={64} /><div><p className="text-[16px] font-semibold">{profile.name || me.name}</p><p className="text-[13px] text-gs-muted">Gulsera member since 2025</p></div></div>
            <div className="grid grid-cols-1 gap-4  sm:grid-cols-2">
              <Field label="Full name" error={pe.name}><Input value={profile.name} onChange={(e: { target: { value: string } }) => setProfile({ ...profile, name: e.target.value })} autoComplete="name" /></Field>
              <Field label="Email" error={pe.email}><Input type="email" value={profile.email} onChange={(e: { target: { value: string } }) => setProfile({ ...profile, email: e.target.value })} autoComplete="email" /></Field>
              <Field label="Mobile number" error={pe.phone}><Input value={profile.phone} inputMode="tel" onChange={(e: { target: { value: string } }) => setProfile({ ...profile, phone: e.target.value })} autoComplete="tel" /></Field>
              <Field label="Default city" hint="Delivery charges are shown for this city"><Select value={profile.city} onChange={(e: { target: { value: string } }) => setProfile({ ...profile, city: e.target.value })}>{CITIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
              <Field label="Language" hint="Applies to this dashboard only" className="sm:col-span-2"><Select value={lang} onChange={(e: { target: { value: string } }) => { setLang(e.target.value); toast({ title: e.target.value === "English" ? "Language set to English" : "Urdu is coming soon", tone: "info" }); }}><option>English</option><option>اردو (Urdu)</option></Select></Field>
            </div>
            <div className="mt-5 flex justify-end"><Button icon={<Check className="h-4 w-4" />} onClick={saveProfile}>Save profile</Button></div>
          </Card>

          <Card>
            <CardHeader title="Notifications" subtitle="Choose what we send you" />
            <div className="space-y-4">
              <Toggle checked={prefs.orders} onChange={setP("orders")} label="Order updates" description="Confirmed, shipped and delivered." />
              <Toggle checked={prefs.delivery} onChange={setP("delivery")} label="Delivery reminders" description="A heads-up on the day the courier is coming." />
              <Toggle checked={prefs.offers} onChange={setP("offers")} label="Offers and price drops" description="Sales, new arrivals and drops on saved items." />
              <Toggle checked={prefs.reviews} onChange={setP("reviews")} label="Review reminders" description="A nudge a few days after delivery." />
              <Toggle checked={prefs.whatsapp} onChange={setP("whatsapp")} label="Also send updates by text message" description="Standard SMS rates may apply." />
            </div>
            <div className="mt-5 flex justify-end"><Button variant="secondary" onClick={() => { patch("buyers", me.id, { marketing: prefs.offers }); toast({ title: "Notification choices saved" }); }}>Save choices</Button></div>
          </Card>

          <Card>
            <CardHeader title="Password" subtitle="Use a password you do not use anywhere else" />
            <div className="grid grid-cols-1 gap-4  sm:grid-cols-3">
              <Field label="Current password" error={pwErr.current}><Input type="password" autoComplete="current-password" value={pw.current} onChange={(e: { target: { value: string } }) => setPw({ ...pw, current: e.target.value })} /></Field>
              <Field label="New password" error={pwErr.next}><Input type="password" autoComplete="new-password" value={pw.next} onChange={(e: { target: { value: string } }) => setPw({ ...pw, next: e.target.value })} /></Field>
              <Field label="Repeat new password" error={pwErr.again}><Input type="password" autoComplete="new-password" value={pw.again} onChange={(e: { target: { value: string } }) => setPw({ ...pw, again: e.target.value })} /></Field>
            </div>
            <div className="mt-5 flex justify-end"><Button variant="secondary" icon={<KeyRound className="h-4 w-4" />} onClick={savePw}>Change password</Button></div>
          </Card>
        </div>

        <div className="space-y-6">
          <BrandPanel>
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/15"><Store className="h-5 w-5" strokeWidth={1.8} /></span>
            <p className="mt-4 font-promo text-[26px] leading-tight">Open your own shop on Gulsera</p>
            <p className="mt-2 text-[13.5px] leading-relaxed text-white/80">List your pieces, set a delivery charge for each city and receive every order by email. We review applications within 3 working days.</p>
            <button onClick={() => setSeller(true)} disabled={applied} className={cn("mt-5 inline-flex rounded-full px-5 py-2 text-[13.5px] font-semibold transition", applied ? "bg-white/20 text-white" : "bg-white text-gs-burgundy hover:bg-gs-blush")}>{applied ? "Application sent" : "Become a seller"}</button>
          </BrandPanel>

          <Card>
            <CardHeader title="Your account" />
            <dl className="divide-y divide-gs-line text-[13.5px]">
              <div className="flex justify-between py-2.5"><dt className="text-gs-muted">Orders placed</dt><dd className="font-semibold">{db.orders.filter((o) => o.buyerId === ME.buyer).length}</dd></div>
              <div className="flex justify-between py-2.5"><dt className="text-gs-muted">Saved items</dt><dd className="font-semibold">{db.saved.length}</dd></div>
              <div className="flex justify-between py-2.5"><dt className="text-gs-muted">Addresses</dt><dd className="font-semibold">{db.addresses.length}</dd></div>
            </dl>
          </Card>

          <Card className="border-gs-red/20">
            <CardHeader title="Delete account" subtitle="This removes your orders history and saved items." />
            <Button variant="danger" icon={<ShieldAlert className="h-4 w-4" />} onClick={() => setDel(true)}>Delete my account</Button>
          </Card>
        </div>
      </div>

      <Modal open={seller} onClose={() => setSeller(false)} title="Tell us about your shop" description="This is a preview. Real applications will be reviewed by the Gulsera team."
        footer={<div className="flex justify-end gap-2.5"><Button variant="secondary" onClick={() => setSeller(false)}>Cancel</Button><Button onClick={() => { setSeller(false); setApplied(true); toast({ title: "Application sent", body: "We will email you within 3 working days." }); }}>Send application</Button></div>}>
        <div className="space-y-4">
          <Field label="Shop name"><Input placeholder="For example, Noor Atelier" /></Field>
          <Field label="City"><Select defaultValue={profile.city}>{CITIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
          <Field label="What do you sell?"><Textarea placeholder="Kurtis, co-ords, abayas, winter wear…" /></Field>
          <Callout tone="info" title="You will need">A CNIC copy, a bank or JazzCash account for payouts and 5 product photos.</Callout>
        </div>
      </Modal>
      <ConfirmDialog open={del} onClose={() => setDel(false)} onConfirm={() => toast({ title: "Preview only", body: "Account deletion will work once the backend is connected.", tone: "info" })} danger title="Delete your account?" confirmLabel="Delete account" text="Your orders history, saved items and addresses will be permanently removed. Open orders must be delivered or cancelled first." />
    </div>
  );
}
