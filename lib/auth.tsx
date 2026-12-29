"use client";

// Session comes from the Laravel API (Sanctum cookie). Nothing is stored in the browser.

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Role } from "@/lib/types";
import { get, post } from "@/lib/api";
import { ME, resetDb } from "@/lib/db";

export type Me = { role: Role; id: string; name: string; email: string; subtitle: string; phone: string; city: string; sellerId?: string; sellerStatus?: string; marketing: boolean };

type ApiUser = {
  id: number; role: Role; name: string; email: string; phone?: string | null; city?: string | null; admin_role?: string | null; subscribed?: boolean;
  seller?: { slug: string; name: string; status?: string } | null;
};

const toMe = (u: ApiUser): Me => { ME.role = u.role; ME.buyer = u.role === "buyer" ? String(u.id) : ""; ME.seller = u.seller?.slug ?? ""; return toMe2(u); };
const toMe2 = (u: ApiUser): Me => ({
  role: u.role, id: String(u.id), name: u.name, email: u.email, phone: u.phone ?? "", city: u.city ?? "", marketing: !!u.subscribed, sellerId: u.seller?.slug, sellerStatus: u.seller?.status,
  subtitle: u.role === "admin" ? (u.admin_role ?? "Admin").replace("_", " ") : u.role === "seller" ? `${u.seller?.name ?? "Your shop"}${u.city ? " · " + u.city : ""}` : u.city ? `Shopper · ${u.city}` : "Gulsera shopper",
});

export type SignUp = { kind: "seller"; name: string; email: string; phone: string; password: string; shop_name?: string; city?: string };

type Ctx = { me: Me | null; ready: boolean; login: (email: string, password: string) => Promise<void>; signUp: (v: SignUp) => Promise<void>; signOut: () => void; refreshMe: () => Promise<void> };
const AuthCtx = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);
  const router = useRouter();
  const load = () => get<{ user: ApiUser }>("/me").then((r) => setMe(toMe(r.user))).catch(() => setMe(null));
  useEffect(() => { load().finally(() => setReady(true)); }, []);
  const value = useMemo<Ctx>(() => ({
    me, ready, refreshMe: async () => { await load(); },
    login: async (email, password) => {
      const r = await post<{ user: ApiUser }>("/login", { email, password });
      const m = toMe(r.user); setMe(m); router.push(`/${m.role}`);
    },
    signUp: async (v) => {
      const r = await post<{ user: ApiUser }>("/sellers/apply", { name: v.name, email: v.email, phone: v.phone, password: v.password, shop_name: v.shop_name, city: v.city });
      const m = toMe(r.user); setMe(m); router.push(`/${m.role}`);
    },
    signOut: () => { post("/logout").catch(() => {}); resetDb(); setMe(null); router.push("/login"); },
  }), [me, ready, router]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const c = useContext(AuthCtx);
  if (!c) throw new Error("useAuth must be used inside AuthProvider");
  return c;
}
