"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Form";
import { Callout } from "@/components/ui/Feedback";

export default function Login() {
  const { login, me, ready } = useAuth();
  const router = useRouter();
  useEffect(() => { if (ready && me) router.replace(`/${me.role}`); }, [ready, me, router]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden px-5 py-12">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/gulsera/women-banner.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
      <span aria-hidden className="absolute inset-0 bg-gradient-to-br from-[#4A0622]/90 via-gs-burgundy/80 to-[#1b0610]/90" />
      <span aria-hidden className="dots-light absolute inset-0 opacity-20" />

      <main className="relative w-full max-w-[420px] animate-fade-up rounded-[28px] border border-white/20 bg-white p-8 shadow-pop sm:p-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/gulsera/gulsera-wordmark.png" alt="Gulsera" className="mx-auto h-16 w-auto" />
        <h1 className="mt-7 text-center text-[24px] font-semibold tracking-tight">Sign in</h1>
        <p className="mt-1 text-center text-[13.5px] text-gs-muted">Use the email and password for your Gulsera account.</p>

        <form
          className="mt-7 space-y-4"
          onSubmit={(e) => {
            e.preventDefault(); setErr(""); setBusy(true);
            const f = new FormData(e.currentTarget);
            login(String(f.get("email")).trim(), String(f.get("password"))).catch((x: Error) => { setErr(x.message); setBusy(false); });
          }}
        >
          {err && <Callout tone="danger" title="Could not sign in">{err}</Callout>}
          <Field label="Email"><Input name="email" type="email" required autoComplete="username" autoFocus /></Field>
          <Field label="Password"><Input name="password" type="password" required autoComplete="current-password" /></Field>
          <Button type="submit" size="lg" full loading={busy} iconRight={<ArrowRight className="h-4 w-4" />}>Sign in</Button>
        </form>
      </main>
    </div>
  );
}
