"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function CatalogueIndex() {
  const router = useRouter();
  useEffect(() => { router.replace("/admin/catalogue/categories"); }, [router]);
  return <div className="py-20 text-center text-[14px] text-gs-muted">Opening categories…</div>;
}
