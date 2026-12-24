"use client";

import { useLoaded } from "@/lib/db";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, XCircle, type LucideIcon } from "lucide-react";
import { cn, titleCase } from "@/lib/utils";
import { Button } from "./Button";

// ───────────────────────── badges
type BadgeTone = "green" | "amber" | "red" | "sky" | "pink" | "gray" | "burgundy";
const badgeTones: Record<BadgeTone, string> = {
  green: "bg-gs-greenSoft text-gs-green",
  amber: "bg-gs-amberSoft text-gs-amber",
  red: "bg-gs-redSoft text-gs-red",
  sky: "bg-gs-skySoft text-gs-sky",
  pink: "bg-gs-blush text-gs-pink",
  gray: "bg-gs-ivory text-gs-muted",
  burgundy: "bg-[#F3DCE5] text-gs-burgundy",
};
const statusTone: Record<string, BadgeTone> = {
  // orders
  placed: "amber", confirmed: "sky", packed: "sky", shipped: "pink", delivered: "green", cancelled: "red", returned: "burgundy",
  // generic
  active: "green", live: "green", published: "green", paid: "green", verified: "green", resolved: "green", refunded: "green", collected: "green", remitted: "green", subscribed: "green", visible: "green",
  pending: "amber", draft: "gray", scheduled: "sky", processing: "sky", requested: "amber", invited: "sky", open: "pink", paused: "amber", approved: "sky", received: "pink",
  suspended: "red", flagged: "red", failed: "red", rejected: "red", blocked: "red", hidden: "gray", expired: "gray", ended: "gray", unsubscribed: "gray",
  cod: "amber", card_on_delivery: "sky", high: "red", normal: "gray", low: "gray",
};
const statusLabel: Record<string, string> = { card_on_delivery: "Card on delivery", cod: "Cash on delivery", placed: "New" };

export function Badge({ children, tone = "gray", dot = true, className }: { children: React.ReactNode; tone?: BadgeTone; dot?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-semibold", badgeTones[tone], className)}>
      {dot && <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return <Badge tone={statusTone[status] ?? "gray"}>{label ?? statusLabel[status] ?? titleCase(status)}</Badge>;
}

// ───────────────────────── skeleton / progress / empty
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-shimmer rounded-lg bg-[linear-gradient(90deg,#f0eced_25%,#f8f6f7_37%,#f0eced_63%)] bg-[length:800px_100%]", className)} />;
}

export function Progress({ value, tone = "pink", className }: { value: number; tone?: "pink" | "green" | "amber" | "red"; className?: string }) {
  const c = { pink: "from-gs-pinkSoft to-gs-pink", green: "from-[#4CAF73] to-gs-green", amber: "from-[#E8A94B] to-gs-amber", red: "from-[#E57373] to-gs-red" }[tone];
  return (
    <div role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} className={cn("h-2 overflow-hidden rounded-full bg-gs-ivory", className)}>
      <div style={{ width: `${Math.min(100, Math.max(0, value))}%` }} className={cn("h-full origin-left animate-grow-x rounded-full bg-gradient-to-r", c)} />
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="grid place-items-center px-6 py-14 text-center">
      <div className="relative mb-4">
        <span aria-hidden className="absolute inset-0 -m-3 rounded-full bg-gs-blush/70 blur-xl" />
        <span className="relative grid h-16 w-16 animate-floaty place-items-center rounded-3xl bg-white text-gs-pink shadow-lift"><Icon className="h-7 w-7" strokeWidth={1.6} /></span>
      </div>
      <p className="text-[16px] font-semibold text-gs-ink">{title}</p>
      <p className="mt-1 max-w-sm text-[13.5px] text-gs-muted">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Callout({ tone = "info", title, children, action }: { tone?: "info" | "warn" | "danger" | "success"; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  const m = { info: ["bg-gs-skySoft text-gs-sky", Info], warn: ["bg-gs-amberSoft text-gs-amber", AlertTriangle], danger: ["bg-gs-redSoft text-gs-red", XCircle], success: ["bg-gs-greenSoft text-gs-green", CheckCircle2] } as const;
  const [cls, Icon] = m[tone];
  return (
    <div className={cn("flex items-start gap-3 rounded-2xl p-4", cls)}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="min-w-0 flex-1 text-gs-ink">
        <p className="text-[13.5px] font-semibold">{title}</p>
        {children && <div className="mt-0.5 text-[13px] text-gs-muted">{children}</div>}
      </div>
      {action}
    </div>
  );
}

// ───────────────────────── toasts
type ToastInput = { title: string; body?: string; tone?: "success" | "error" | "info" };
type ToastItem = ToastInput & { id: number };
const ToastCtx = createContext<(t: ToastInput) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const push = useCallback((t: ToastInput) => {
    const id = Date.now() + Math.random();
    setItems((s) => [...s.slice(-3), { ...t, id }]);
    setTimeout(() => setItems((s) => s.filter((x) => x.id !== id)), 3800);
  }, []);
  useEffect(() => {
    const h = (e: Event) => push({ title: "That did not save", body: (e as CustomEvent<string>).detail, tone: "error" });
    window.addEventListener("gs-api-error", h);
    return () => window.removeEventListener("gs-api-error", h);
  }, [push]);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[90] flex w-[min(92vw,360px)] flex-col gap-2">
        <AnimatePresence initial={false}>
          {items.map((t) => (
            <motion.div key={t.id} layout initial={{ opacity: 0, y: 24, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 40, scale: 0.95 }} transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-gs-line bg-white p-3.5 shadow-pop">
              <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-xl", t.tone === "error" ? "bg-gs-redSoft text-gs-red" : t.tone === "info" ? "bg-gs-skySoft text-gs-sky" : "bg-gs-greenSoft text-gs-green")}>
                {t.tone === "error" ? <XCircle className="h-[18px] w-[18px]" /> : t.tone === "info" ? <Info className="h-[18px] w-[18px]" /> : <CheckCircle2 className="h-[18px] w-[18px]" />}
              </span>
              <div className="min-w-0 pt-0.5"><p className="text-[13.5px] font-semibold text-gs-ink">{t.title}</p>{t.body && <p className="mt-0.5 text-[12.5px] text-gs-muted">{t.body}</p>}</div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

// ───────────────────────── tooltip + loading gate
export function Tooltip({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <span className="group/tip relative inline-flex">
      {children}
      <span role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-lg bg-gs-ink px-2.5 py-1.5 text-[11.5px] font-medium text-white opacity-0 shadow-pop transition duration-150 group-hover/tip:translate-y-0 group-hover/tip:opacity-100">{text}</span>
    </span>
  );
}

/** True until the first live load finishes. */
/** True until the first load from the server has finished. */
export function useDemoLoading(_ms?: number) {
  return !useLoaded();
}

export function ConfirmFooter({ onCancel, onConfirm, confirmLabel, danger, loading }: { onCancel: () => void; onConfirm: () => void; confirmLabel: string; danger?: boolean; loading?: boolean }) {
  return (
    <div className="flex justify-end gap-2.5">
      <Button variant="secondary" onClick={onCancel}>Cancel</Button>
      <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
    </div>
  );
}
