"use client";

import { useState } from "react";
import { Check, KeyRound, ShieldAlert } from "lucide-react";
import { ME, commit, useDb } from "@/lib/db";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { CITIES } from "@/lib/data/delivery";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader } from "@/components/ui/Surface";
import { Modal } from "@/components/ui/Overlay";
import { Field, Input, Select, Toggle } from "@/components/ui/Form";
import { Avatar } from "@/components/ui/Bits";
import { useToast } from "@/components/ui/Feedback";

export default function BuyerSettings() {
  const db = useDb();
  const toast = useToast();
  const { me, refreshMe, signOut } = useAuth();
  const [profile, setProfile] = useState({ name: me!.name, email: me!.email, phone: me!.phone, city: me!.city });
  const [offers, setOffers] = useState(me!.marketing);
  const [pw, setPw] = useState({ current: "", next: "", again: "" });
  const [pwErr, setPwErr] = useState<Record<string, string>>({});
  const [delPw, setDelPw] = useState("");
  const [del, setDel] = useState(false);
  const [pe, setPe] = useState<Record<string, string>>({});

  const saveProfile = () => {
    const e: Record<string, string> = {};
    if (!profile.name.trim()) e.name = "Enter your name";
    if (!/^03\d{9}$/.test(profile.phone.replace(/[\s-]/g, ""))) e.phone = "Use a mobile number like 03001234567";
    setPe(e);
    if (Object.keys(e).length) return;
    void commit(() => api("PATCH", "/profile", { name: profile.name.trim(), phone: profile.phone.replace(/[\s-]/g, ""), city: profile.city || null, subscribed: offers }).then(refreshMe).then(() => toast({ title: "Profile saved", body: "Your details are up to date." })));
  };
  const savePw = () => {
    const e: Record<string, string> = {};
    if (!pw.current) e.current = "Enter your current password";
    if (pw.next.length < 8) e.next = "Use at least 8 characters";
    if (pw.next !== pw.again) e.again = "Passwords do not match";
    setPwErr(e);
    if (Object.keys(e).length) return;
    api("POST", "/password", { current: pw.current, password: pw.next, password_confirmation: pw.again }).then(() => { setPw({ current: "", next: "", again: "" }); toast({ title: "Password changed", body: "Use your new password next time you sign in." }); }).catch((x: Error) => setPwErr({ current: x.message }));
  };

  return (
    <div>
      <PageHeader title="Settings" description="Your details, how we contact you and how your account is protected." />
      <div className="grid grid-cols-1 gap-6  xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader title="Profile" subtitle="Used for delivery updates and receipts" />
            <div className="mb-5 flex items-center gap-4"><Avatar name={profile.name || me!.name} size={64} /><div><p className="text-[16px] font-semibold">{profile.name || me!.name}</p><p className="text-[13px] text-gs-muted">{me!.email}</p></div></div>
            <div className="grid grid-cols-1 gap-4  sm:grid-cols-2">
              <Field label="Full name" error={pe.name}><Input value={profile.name} onChange={(e: { target: { value: string } }) => setProfile({ ...profile, name: e.target.value })} autoComplete="name" /></Field>
              <Field label="Email" hint="Contact support to change your email"><Input type="email" value={profile.email} disabled autoComplete="email" /></Field>
              <Field label="Mobile number" error={pe.phone}><Input value={profile.phone} inputMode="tel" onChange={(e: { target: { value: string } }) => setProfile({ ...profile, phone: e.target.value })} autoComplete="tel" /></Field>
              <Field label="Default city" hint="Delivery charges are shown for this city"><Select value={profile.city} onChange={(e: { target: { value: string } }) => setProfile({ ...profile, city: e.target.value })}>{CITIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
            </div>
            <div className="mt-5 flex justify-end"><Button icon={<Check className="h-4 w-4" />} onClick={saveProfile}>Save profile</Button></div>
          </Card>

          <Card>
            <CardHeader title="Emails" subtitle="Order updates always reach you. Choose the rest." />
            <div className="space-y-4">
              <Toggle checked={offers} onChange={setOffers} label="Offers and newsletter" description="Sales, new arrivals and price drops by email." />
            </div>
            <div className="mt-5 flex justify-end"><Button variant="secondary" onClick={saveProfile}>Save choices</Button></div>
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

      <Modal open={del} onClose={() => setDel(false)} title="Delete your account?" width="max-w-md"
        footer={<div className="flex justify-end gap-2.5"><Button variant="secondary" onClick={() => setDel(false)}>Cancel</Button><Button variant="danger" disabled={!delPw} onClick={() => api("DELETE", "/buyer/account", { password: delPw }).then(() => signOut()).catch((e: Error) => toast({ title: "Account not deleted", body: e.message, tone: "error" }))}>Delete account</Button></div>}>
        <p className="mb-4 text-[14px] leading-relaxed text-gs-muted">Your account will be closed and you will be signed out. Orders already placed stay on record so shops can finish them.</p>
        <Field label="Enter your password to confirm"><Input type="password" value={delPw} onChange={(e) => setDelPw(e.target.value)} autoComplete="current-password" /></Field>
      </Modal>
    </div>
  );
}
