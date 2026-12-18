"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

export default function Home() {
  const { me, ready } = useAuth();
  const router = useRouter();
  useEffect(() => { if (ready) router.replace(me ? `/${me.role}` : "/login"); }, [ready, me, router]);
  return <div className="grid min-h-screen place-items-center text-[14px] text-gs-muted">Loading your dashboard…</div>;
}
