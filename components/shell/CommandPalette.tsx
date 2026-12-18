"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { CornerDownLeft, ExternalLink, LogOut, Search, UserRound } from "lucide-react";
import type { Role } from "@/lib/types";
import { useAuth } from "@/lib/auth";
import { cn, SITE_URL } from "@/lib/utils";
import { ROLE_LABEL } from "./nav";

type Cmd = { id: string; label: string; hint: string; run: () => void; icon: React.ReactNode };

export function CommandPalette({ open, onClose, role, items }: { open: boolean; onClose: () => void; role: Role; items: { label: string; href: string }[] }) {
  const router = useRouter();
  const { signOut, adopt } = useAuth();
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const cmds = useMemo<Cmd[]>(() => {
    const go = (href: string) => () => { router.push(href); };
    const list: Cmd[] = items.map((i) => ({ id: i.href, label: i.label, hint: "Go to page", run: go(i.href), icon: <CornerDownLeft className="h-4 w-4" /> }));
    list.push({ id: "store", label: "Open Gulsera store", hint: "New tab", run: () => window.open(SITE_URL, "_blank"), icon: <ExternalLink className="h-4 w-4" /> });
    (["buyer", "seller", "admin"] as Role[]).filter((r) => r !== role).forEach((r) => list.push({ id: `as-${r}`, label: `Preview as ${ROLE_LABEL[r]}`, hint: "Switch dashboard", run: () => { adopt(r); router.push(`/${r}`); }, icon: <UserRound className="h-4 w-4" /> }));
    list.push({ id: "out", label: "Sign out", hint: "End session", run: signOut, icon: <LogOut className="h-4 w-4" /> });
    return list;
  }, [items, role, router, signOut, adopt]);

  const shown = cmds.filter((c) => c.label.toLowerCase().includes(q.trim().toLowerCase()));
  useEffect(() => { if (open) { setQ(""); setIdx(0); setTimeout(() => input.current?.focus(), 30); } }, [open]);
  useEffect(() => setIdx(0), [q]);
  const run = (c?: Cmd) => { if (!c) return; onClose(); c.run(); };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[95] grid place-items-start justify-items-center px-4 pt-[14vh]">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-gs-ink/40 backdrop-blur-[3px]" />
          <motion.div role="dialog" aria-modal="true" aria-label="Jump to" initial={{ opacity: 0, y: -16, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.98 }} transition={{ type: "spring", stiffness: 420, damping: 34 }}
            className="relative w-full max-w-xl overflow-hidden rounded-3xl bg-white shadow-pop"
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(shown.length - 1, i + 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); }
              if (e.key === "Enter") run(shown[idx]);
            }}>
            <div className="flex items-center gap-3 border-b border-gs-line px-5">
              <Search className="h-5 w-5 text-gs-faint" />
              <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a page or action" aria-label="Search pages and actions" className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-gs-faint" />
              <kbd className="rounded-md border border-gs-border bg-gs-ivory px-1.5 py-0.5 text-[11px] text-gs-muted">Esc</kbd>
            </div>
            <ul className="max-h-[50vh] overflow-y-auto p-2">
              {shown.length === 0 && <li className="px-4 py-10 text-center text-[13.5px] text-gs-muted">Nothing matches “{q}”.</li>}
              {shown.map((c, i) => (
                <li key={c.id}>
                  <button onMouseEnter={() => setIdx(i)} onClick={() => run(c)} className={cn("flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors", i === idx ? "bg-gs-blush text-gs-pink" : "text-gs-ink")}>
                    <span className={cn("grid h-8 w-8 place-items-center rounded-xl", i === idx ? "bg-white" : "bg-gs-ivory text-gs-muted")}>{c.icon}</span>
                    <span className="flex-1 text-[14px] font-medium">{c.label}</span>
                    <span className="text-[12px] text-gs-muted">{c.hint}</span>
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
