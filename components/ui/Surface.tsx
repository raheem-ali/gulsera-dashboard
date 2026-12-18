"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sparkline } from "@/components/charts/Charts";

export function Card({ children, className, pad = true, hover = false }: { children: React.ReactNode; className?: string; pad?: boolean; hover?: boolean }) {
  return (
    <section className={cn("rounded-3xl border border-gs-line bg-white shadow-card", pad && "p-5 md:p-6", hover && "transition duration-300 hover:-translate-y-0.5 hover:shadow-lift", className)}>
      {children}
    </section>
  );
}

export function CardHeader({ title, subtitle, action, className }: { title: React.ReactNode; subtitle?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <header className={cn("mb-4 flex flex-wrap items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        <h2 className="text-[16px] font-semibold tracking-tight text-gs-ink">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[13px] text-gs-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

export function PageHeader({ title, description, actions, back }: { title: string; description?: string; actions?: React.ReactNode; back?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back}
        <h1 className="text-[24px] font-semibold tracking-tight text-gs-ink md:text-[28px]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-[14px] text-gs-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

/** Eases a number up from 0 once, when it first appears. */
export function CountUp({ value, format, duration = 1100 }: { value: number; format: (n: number) => string; duration?: number }) {
  const [v, setV] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setV(value); from.current = value; return; }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const e = 1 - Math.pow(1 - p, 4);
      setV(a + (value - a) * e);
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <span className="tabular-nums">{format(v)}</span>;
}

export type Tone = "pink" | "rose" | "green" | "amber" | "sky" | "ink" | "burgundy";
const tones: Record<Tone, { bg: string; chip: string; line: string }> = {
  pink: { bg: "from-gs-blush via-[#FDF0F4] to-white", chip: "text-gs-pink", line: "#D81B60" },
  rose: { bg: "from-[#F9E7EE] via-[#FCF3F6] to-white", chip: "text-gs-burgundy", line: "#790D36" },
  green: { bg: "from-[#E3F4E8] via-[#F1FAF4] to-white", chip: "text-gs-green", line: "#15803D" },
  amber: { bg: "from-[#FDF1DC] via-[#FEF8EC] to-white", chip: "text-gs-amber", line: "#B45309" },
  sky: { bg: "from-[#E4EEF9] via-[#F1F6FC] to-white", chip: "text-gs-sky", line: "#2563A8" },
  ink: { bg: "from-[#ECEAEB] via-[#F6F5F6] to-white", chip: "text-gs-ink", line: "#111111" },
  burgundy: { bg: "from-[#8E1241] via-gs-burgundy to-[#5E0929]", chip: "text-gs-burgundy", line: "#F8C9D9" },
};

export function StatCard({ label, value, format, delta, hint, icon: Icon, tone = "pink", spark, className, style }: {
  label: string; value: number; format: (n: number) => string; delta?: number; hint?: string; icon: LucideIcon; tone?: Tone; spark?: number[]; className?: string; style?: React.CSSProperties;
}) {
  const t = tones[tone];
  const dark = tone === "burgundy";
  return (
    <div
      style={style}
      className={cn("group relative overflow-hidden rounded-3xl border p-4 shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-lift md:p-5", dark ? "border-gs-burgundy text-white" : "border-white/80 text-gs-ink", `bg-gradient-to-br ${t.bg}`, className)}
    >
      <span aria-hidden className={cn("pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full opacity-60 blur-2xl", dark ? "bg-gs-pink/40" : "bg-white")} />
      <div className="relative flex items-center gap-3">
        <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white shadow-[0_4px_12px_-4px_rgba(17,17,17,.18)] transition duration-300 group-hover:scale-105 group-hover:-rotate-3", t.chip)}>
          <Icon className="h-[22px] w-[22px]" strokeWidth={1.8} />
        </span>
        <div className="min-w-0">
          <p className={cn("truncate text-[12.5px] font-medium", dark ? "text-white/75" : "text-gs-muted")}>{label}</p>
          <p className="truncate text-[22px] font-semibold leading-tight tracking-tight md:text-[24px]"><CountUp value={value} format={format} /></p>
        </div>
      </div>
      <div className="relative mt-3 flex items-end justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 text-[12px]">
          {delta !== undefined && (
            <span className={cn("inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-semibold", delta >= 0 ? (dark ? "bg-white/15 text-white" : "bg-white text-gs-green") : (dark ? "bg-white/15 text-white" : "bg-white text-gs-red"))}>
              {delta >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
              {Math.abs(delta)}%
            </span>
          )}
          {hint && <span className={cn("truncate", dark ? "text-white/70" : "text-gs-muted")}>{hint}</span>}
        </div>
        {spark && <Sparkline data={spark} color={t.line} />}
      </div>
    </div>
  );
}

/** Dark brand panel (the one place burgundy leads). */
export function BrandPanel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#8E1241] via-gs-burgundy to-[#4F0723] p-5 text-white shadow-lift", className)}>
      <span aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-gs-pink/35 blur-3xl" />
      <span aria-hidden className="pointer-events-none absolute -bottom-12 -left-8 h-36 w-36 rounded-full bg-gs-rose/20 blur-3xl" />
      <div className="relative">{children}</div>
    </div>
  );
}
