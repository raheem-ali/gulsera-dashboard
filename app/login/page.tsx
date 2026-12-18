"use client";

import { useState } from "react";
import { ArrowRight, Package, ShieldCheck, Store } from "lucide-react";
import type { Role } from "@/lib/types";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Form";

const ROLES: { key: Role; title: string; text: string; icon: typeof Package; email: string }[] = [
  { key: "buyer", title: "Shopper", text: "Track orders, returns and saved items", icon: Package, email: "ayesha.malik@example.com" },
  { key: "seller", title: "Seller", text: "Manage your shop, stock and payouts", icon: Store, email: "hello@noor-atelier.example" },
  { key: "admin", title: "Admin", text: "Run the marketplace end to end", icon: ShieldCheck, email: "amina@gulsera.example" },
];

export default function Login() {
  const { signIn } = useAuth();
  const [role, setRole] = useState<Role>("seller");
  const [busy, setBusy] = useState(false);
  const cur = ROLES.find((r) => r.key === role)!;

  return (
    <div className="grid grid-cols-1 min-h-screen  lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#8E1241] via-gs-burgundy to-[#4A0622] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <span aria-hidden className="dots-light absolute inset-0 opacity-30" />
        <span aria-hidden className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-gs-pink/30 blur-3xl" />
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/gulsera/gulsera-wordmark.png" alt="Gulsera" className="h-12 w-auto brightness-0 invert" />
        </div>
        <div className="relative">
          <h1 className="font-promo text-[52px] font-medium leading-[1.05]">One place for every<br />boutique, order and parcel.</h1>
          <p className="mt-5 max-w-md text-[16px] leading-relaxed text-white/75">Orders arrive by email, payouts follow delivery, and every city has its own delivery charge. This is where it all comes together.</p>
        </div>
        <div className="relative flex items-end gap-4">
          {["p1.jpg", "p2.jpg", "p3.jpg"].map((f, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={f} src={`/gulsera/${f}`} alt="" className={cn("w-40 animate-floaty rounded-3xl object-cover object-top shadow-pop ring-4 ring-white/10", i === 1 ? "h-56" : "h-44")} style={{ animationDelay: `${i * 0.8}s` }} />
          ))}
        </div>
      </aside>

      <main className="grid place-items-center bg-gs-canvas px-5 py-12">
        <div className="w-full max-w-md animate-fade-up">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/gulsera/gulsera-wordmark.png" alt="Gulsera" className="mb-8 h-10 w-auto lg:hidden" />
          <h2 className="text-[28px] font-semibold tracking-tight">Sign in to your dashboard</h2>
          <p className="mt-1 text-[14px] text-gs-muted">Preview mode: pick who you want to sign in as. No password is checked yet.</p>

          <div className="mt-7 grid gap-2.5" role="radiogroup" aria-label="Sign in as">
            {ROLES.map((r) => {
              const on = r.key === role;
              return (
                <button key={r.key} role="radio" aria-checked={on} onClick={() => setRole(r.key)} className={cn("flex items-center gap-4 rounded-2xl border bg-white p-4 text-left outline-none transition duration-200 focus-visible:ring-2 focus-visible:ring-gs-pink/40", on ? "border-gs-pink shadow-glow ring-4 ring-gs-pink/10" : "border-gs-line hover:border-gs-faint")}>
                  <span className={cn("grid h-11 w-11 place-items-center rounded-2xl transition", on ? "bg-gradient-to-br from-gs-pinkSoft to-gs-pink text-white" : "bg-gs-ivory text-gs-muted")}><r.icon className="h-5 w-5" strokeWidth={1.8} /></span>
                  <span className="flex-1"><span className="block text-[15px] font-semibold">{r.title}</span><span className="block text-[13px] text-gs-muted">{r.text}</span></span>
                  <span className={cn("grid h-5 w-5 place-items-center rounded-full border-2 transition", on ? "border-gs-pink" : "border-gs-border")}><span className={cn("h-2.5 w-2.5 rounded-full bg-gs-pink transition", on ? "scale-100" : "scale-0")} /></span>
                </button>
              );
            })}
          </div>

          <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); setBusy(true); setTimeout(() => signIn(role), 500); }}>
            <Field label="Email"><Input key={role} type="email" defaultValue={cur.email} autoComplete="username" /></Field>
            <Field label="Password"><Input type="password" defaultValue="preview-only" autoComplete="current-password" /></Field>
            <Button type="submit" size="lg" full loading={busy} iconRight={<ArrowRight className="h-4 w-4" />}>Continue as {cur.title.toLowerCase()}</Button>
          </form>
          <p className="mt-6 text-center text-[12.5px] text-gs-muted">Sign-in will use Laravel Sanctum once the backend is connected.</p>
        </div>
      </main>
    </div>
  );
}
