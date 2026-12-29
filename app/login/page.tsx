"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { get } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Form";
import { Callout } from "@/components/ui/Feedback";

export default function Login() {
  const { login, signUp } = useAuth();
  const [mode, setMode] = useState<"in" | "up">("in");
  const kind = "seller" as const; // sign-up here is for sellers only; shoppers register on the website
  const [cities, setCities] = useState<string[]>([]);
  const [err, setErr] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  // Cities a shop can be based in (public list from the server).
  useEffect(() => { get<{ cities: { name: string }[] }>("/storefront").then((r) => setCities(r.cities.map((c) => c.name))).catch(() => {}); }, []);

  const up = mode === "up";
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setErr(""); setFields({}); setBusy(true);
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    try {
      if (!up) await login(v("email"), String(f.get("password")));
      else await signUp({ kind, name: v("name"), email: v("email"), phone: v("phone"), password: String(f.get("password")), shop_name: v("shop_name"), city: v("city") });
    } catch (x) {
      const er = x as Error & { fields?: Record<string, string[]> };
      const fe = Object.fromEntries(Object.entries(er.fields ?? {}).map(([k, v]) => [k, v[0]]));
      if (Object.keys(fe).length) setFields(fe); else setErr(er.message);
      setBusy(false);
    }
  };

  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden px-5 py-12">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/gulsera/women-banner.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
      <span aria-hidden className="absolute inset-0 bg-gradient-to-br from-[#4A0622]/90 via-gs-burgundy/80 to-[#1b0610]/90" />
      <span aria-hidden className="dots-light absolute inset-0 opacity-20" />

      <main className="relative w-full max-w-[440px] animate-fade-up rounded-[28px] border border-white/20 bg-white p-8 shadow-pop sm:p-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/gulsera/gulsera-wordmark.png" alt="Gulsera" className="mx-auto h-11 w-auto" />
        <h1 className="mt-7 text-center text-[24px] font-semibold tracking-tight">{up ? "Become a seller" : "Sign in"}</h1>
        <p className="mt-1 text-center text-[13.5px] text-gs-muted">{up ? "Tell us about your shop. We review new shops before they go live." : "Use the email and password for your Gulsera account."}</p>

        <form className="mt-6 space-y-4" onSubmit={submit}>
          {err && <Callout tone="danger" title={up ? "Could not send your application" : "Could not sign in"}>{err}</Callout>}
          {up && <Field label="Your name" error={fields.name}><Input name="name" required autoComplete="name" /></Field>}
          {up && <Field label="Shop name" error={fields.shop_name}><Input name="shop_name" required /></Field>}
          <Field label="Email" error={fields.email}><Input name="email" type="email" required autoComplete={up ? "email" : "username"} autoFocus={!up} /></Field>
          {up && <Field label="Phone" error={fields.phone}><Input name="phone" type="tel" required autoComplete="tel" /></Field>}
          {up && (
            <Field label="City" error={fields.city}>
              <select name="city" required defaultValue="" className="h-11 w-full rounded-xl border border-gs-border bg-white px-3 text-[14px] outline-none focus:border-gs-pink">
                <option value="" disabled>Choose a city</option>
                {cities.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
          )}
          <Field label="Password" error={fields.password} hint={up ? "At least 8 characters." : undefined}><Input name="password" type="password" required minLength={up ? 8 : undefined} autoComplete={up ? "new-password" : "current-password"} /></Field>
          <Button type="submit" size="lg" full loading={busy} iconRight={<ArrowRight className="h-4 w-4" />}>{up ? "Apply to sell" : "Sign in"}</Button>
          {up && <p className="text-center text-[12.5px] text-gs-muted">New shops are reviewed by our team, usually within 3 working days.</p>}
        </form>

        <p className="mt-6 text-center text-[13.5px] text-gs-muted">
          {up ? "Already have a seller account? " : "Want to sell on Gulsera? "}
          <button type="button" onClick={() => { setMode(up ? "in" : "up"); setErr(""); setFields({}); }} className="font-semibold text-gs-pink underline">{up ? "Sign in" : "Become a seller"}</button>
        </p>
      </main>
    </div>
  );
}
