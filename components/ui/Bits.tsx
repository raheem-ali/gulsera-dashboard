"use client";

import { Check, Star, X } from "lucide-react";
import { cn, fmtDate, fmtTime, initials, hash, titleCase } from "@/lib/utils";
import type { OrderStatus, SubOrder } from "@/lib/types";
import { ORDER_FLOW } from "@/lib/types";

export const stagger = (i: number, step = 55): React.CSSProperties => ({ animationDelay: `${i * step}ms` });

const avatarTints = [
  ["#FCE4EC", "#D81B60"], ["#F3DCE5", "#790D36"], ["#E3F4E8", "#15803D"], ["#FDF1DC", "#B45309"], ["#E4EEF9", "#2563A8"], ["#EFE7F7", "#6B3FA0"],
];
export function Avatar({ name, size = 36, src }: { name: string; size?: number; src?: string }) {
  const [bg, fg] = avatarTints[hash(name) % avatarTints.length];
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" width={size} height={size} style={{ width: size, height: size }} className="shrink-0 rounded-full object-cover object-top" />;
  }
  return (
    <span aria-hidden style={{ width: size, height: size, background: bg, color: fg, fontSize: size * 0.38 }} className="grid shrink-0 place-items-center rounded-full font-semibold">{initials(name)}</span>
  );
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} style={{ width: size, height: size }} className={n <= Math.round(value) ? "fill-gs-pink text-gs-pink" : "fill-gs-border text-gs-border"} />
      ))}
    </span>
  );
}

export function Thumb({ src, alt = "", className }: { src: string; alt?: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" className={cn("shrink-0 rounded-xl border border-gs-line bg-gs-ivory object-cover object-top", className ?? "h-14 w-11")} />;
}

export function KeyValue({ rows, className }: { rows: [string, React.ReactNode][]; className?: string }) {
  return (
    <dl className={cn("divide-y divide-gs-line", className)}>
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-start justify-between gap-6 py-2.5 text-[13.5px]">
          <dt className="shrink-0 text-gs-muted">{k}</dt>
          <dd className="text-right font-medium text-gs-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Section({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("py-4 first:pt-0", className)}>
      <h3 className="mb-2.5 text-[12.5px] font-semibold text-gs-muted">{title}</h3>
      {children}
    </div>
  );
}

const STEP_LABEL: Record<string, string> = { placed: "Order placed", confirmed: "Confirmed by shop", packed: "Packed", shipped: "Out with courier", delivered: "Delivered" };

/** Order tracker for one shipment. */
export function Tracker({ sub, layout = "vertical" }: { sub: SubOrder; layout?: "vertical" | "horizontal" }) {
  const cancelled = sub.status === "cancelled";
  const at = (s: OrderStatus) => sub.history.find((h) => h.status === s)?.at;
  const idx = ORDER_FLOW.indexOf(sub.status === "returned" ? "delivered" : sub.status);
  const steps = cancelled ? ORDER_FLOW.slice(0, 2) : ORDER_FLOW;
  if (layout === "horizontal") {
    return (
      <ol className="relative grid" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0,1fr))` }}>
        {steps.map((s, i) => {
          const done = !cancelled && i <= idx;
          const cur = !cancelled && i === idx;
          return (
            <li key={s} className="relative flex flex-col items-center text-center">
              {i > 0 && <span aria-hidden className={cn("absolute right-1/2 top-[15px] h-0.5 w-full origin-left animate-grow-x", done ? "bg-gs-pink" : "bg-gs-border")} style={stagger(i, 120)} />}
              <span className={cn("relative z-10 grid h-8 w-8 place-items-center rounded-full border-2 text-[12px] font-semibold", done ? "border-gs-pink bg-gs-pink text-white" : "border-gs-border bg-white text-gs-faint", cur && "shadow-[0_0_0_5px_rgba(216,27,96,.15)]")}>
                {done ? <Check className="h-4 w-4" strokeWidth={3} /> : i + 1}
              </span>
              <span className={cn("mt-2 text-[12px] font-medium", done ? "text-gs-ink" : "text-gs-faint")}>{STEP_LABEL[s]}</span>
              {at(s) && <span className="text-[11px] text-gs-muted">{fmtDate(at(s)!, { day: "numeric", month: "short" })}</span>}
            </li>
          );
        })}
      </ol>
    );
  }
  return (
    <ol className="relative">
      {steps.map((s, i) => {
        const done = !cancelled && i <= idx;
        const cur = !cancelled && i === idx;
        const last = i === steps.length - 1 && !cancelled;
        return (
          <li key={s} className="relative flex gap-3.5 pb-5 last:pb-0">
            {!last && <span aria-hidden className={cn("absolute left-[13px] top-7 h-[calc(100%-1.5rem)] w-0.5 origin-top", done && i < idx ? "bg-gs-pink" : "bg-gs-border")} />}
            <span className={cn("relative z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full border-2", done ? "border-gs-pink bg-gs-pink text-white" : "border-gs-border bg-white text-gs-faint", cur && "shadow-[0_0_0_5px_rgba(216,27,96,.15)]")}>
              {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
            </span>
            <div className="min-w-0 pt-0.5">
              <p className={cn("text-[13.5px] font-medium", done ? "text-gs-ink" : "text-gs-faint")}>{STEP_LABEL[s]}</p>
              {at(s) ? <p className="text-[12px] text-gs-muted">{fmtDate(at(s)!, { day: "numeric", month: "short" })} · {fmtTime(at(s)!)}</p> : <p className="text-[12px] text-gs-faint">Waiting</p>}
              {s === "shipped" && sub.courier && done && <p className="mt-0.5 text-[12px] text-gs-muted">{sub.courier} · {sub.tracking}</p>}
            </div>
          </li>
        );
      })}
      {cancelled && (
        <li className="relative flex gap-3.5 pt-5">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-gs-red bg-gs-red text-white"><X className="h-3.5 w-3.5" strokeWidth={3} /></span>
          <div className="pt-0.5"><p className="text-[13.5px] font-medium text-gs-red">Cancelled</p><p className="text-[12px] text-gs-muted">{at("cancelled") ? fmtDate(at("cancelled")!) : ""}</p></div>
        </li>
      )}
    </ol>
  );
}

export const label = (s: string) => titleCase(s);
