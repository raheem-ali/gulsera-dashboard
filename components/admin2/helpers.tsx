"use client";

import { add, uid } from "@/lib/db";
import { NOW } from "@/lib/utils";
import { Avatar } from "@/components/ui/Bits";

/** Writes an entry to the audit log as the signed-in admin. API: POST /audit (done server-side in Laravel). */
export function logAudit(action: string, target: string) {
  add("audit", { id: uid("a"), actor: "Amina Rahman", role: "Super admin", action, target, at: new Date(NOW).toISOString(), ip: "39.40.12.100" });
}

/** Downloads a real CSV file from rows of cells. */
export function downloadCsv(filename: string, header: string[], rows: (string | number)[][]) {
  const esc = (v: string | number) => {
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const body = [header, ...rows].map((r) => r.map(esc).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([body], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function PersonCell({ name, sub }: { name: string; sub?: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <Avatar name={name} size={32} />
      <span className="min-w-0"><span className="block truncate font-medium">{name}</span>{sub && <span className="block truncate text-[12px] text-gs-muted">{sub}</span>}</span>
    </span>
  );
}

export const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Product pictures available to pick from in the CMS (files in /public/gulsera). */
export const IMAGE_CHOICES = [
  { v: "/gulsera/hero-lawn.jpg", l: "Lawn hero" }, { v: "/gulsera/camp-festive.jpg", l: "Festive campaign" }, { v: "/gulsera/camp-everyday.jpg", l: "Everyday campaign" },
  { v: "/gulsera/women-banner.jpg", l: "Women banner" }, { v: "/gulsera/col-modest.jpg", l: "Modest wear" }, { v: "/gulsera/col-lawn.jpg", l: "Lawn collection" }, { v: "/gulsera/col-summer.jpg", l: "Summer collection" },
  { v: "/gulsera/cat-kurtis.jpg", l: "Kurtis" }, { v: "/gulsera/cat-coords.jpg", l: "Co-ords" }, { v: "/gulsera/cat-dresses.jpg", l: "Dresses" }, { v: "/gulsera/cat-abayas.jpg", l: "Abayas" }, { v: "/gulsera/cat-eastern.jpg", l: "Eastern wear" }, { v: "/gulsera/cat-winter.jpg", l: "Winter wear" },
];
