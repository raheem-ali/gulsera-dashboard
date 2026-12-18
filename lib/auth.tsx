"use client";

// Preview sign-in. The login page stores the chosen role in this browser.
// Phase 2: Laravel Sanctum issues the session and /api/me returns the real user.

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Role } from "@/lib/types";
import { ME } from "@/lib/data/mock";

export type Me = { role: Role; name: string; email: string; subtitle: string; id: string };

export const IDENTITIES: Record<Role, Me> = {
  buyer: { role: "buyer", id: ME.buyer, name: "Ayesha Malik", email: "ayesha.malik@example.com", subtitle: "Gulsera member since 2025" },
  seller: { role: "seller", id: ME.seller, name: "Noor Fatima", email: "hello@noor-atelier.example", subtitle: "Noor Atelier · Karachi" },
  admin: { role: "admin", id: "s1", name: "Amina Rahman", email: "amina@gulsera.example", subtitle: "Super admin" },
};

const KEY = "gs_dash_role";
type Ctx = { me: Me | null; signIn: (r: Role) => void; signOut: () => void; adopt: (r: Role) => void; ready: boolean };
const AuthCtx = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<Role | null>(null);
  const [ready, setReady] = useState(false);
  const router = useRouter();
  useEffect(() => {
    try {
      const r = localStorage.getItem(KEY) as Role | null;
      if (r && IDENTITIES[r]) setRole(r);
    } catch { /* storage blocked */ }
    setReady(true);
  }, []);
  const value = useMemo<Ctx>(() => ({
    me: role ? IDENTITIES[role] : null,
    ready,
    signIn: (r) => { try { localStorage.setItem(KEY, r); } catch { /* ignore */ } setRole(r); router.push(`/${r}`); },
    adopt: (r) => { try { localStorage.setItem(KEY, r); } catch { /* ignore */ } setRole(r); },
    signOut: () => { try { localStorage.removeItem(KEY); } catch { /* ignore */ } setRole(null); router.push("/login"); },
  }), [role, ready, router]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
export function useAuth() {
  const c = useContext(AuthCtx);
  if (!c) throw new Error("useAuth must be used inside AuthProvider");
  return c;
}
