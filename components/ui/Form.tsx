"use client";

import { upload } from "@/lib/api";

import { useId, useState } from "react";
import { motion } from "framer-motion";
import { Check, ChevronDown, ImagePlus, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export const inputCls = "h-11 w-full rounded-xl border border-gs-border bg-white px-3.5 text-[14px] text-gs-ink outline-none transition placeholder:text-gs-faint hover:border-gs-faint focus:border-gs-pink focus:ring-4 focus:ring-gs-pink/10 disabled:bg-gs-ivory disabled:text-gs-muted";

export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-[13px] font-medium text-gs-ink">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-[12px] text-gs-red">{error}</span> : hint ? <span className="mt-1 block text-[12px] text-gs-muted">{hint}</span> : null}
    </label>
  );
}
export function Input({ className, prefix, ...p }: React.InputHTMLAttributes<HTMLInputElement> & { prefix?: string }) {
  if (prefix) {
    return (
      <div className="relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] text-gs-muted">{prefix}</span>
        <input {...p} className={cn(inputCls, "pl-12", className)} />
      </div>
    );
  }
  return <input {...p} className={cn(inputCls, className)} />;
}
export function Textarea({ className, ...p }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...p} className={cn(inputCls, "h-auto min-h-[96px] py-3 leading-relaxed", className)} />;
}
export function Select({ className, children, ...p }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select {...p} className={cn(inputCls, "cursor-pointer appearance-none pr-10", className)}>{children}</select>
      <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gs-muted" />
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = "Search", className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <label className={cn("relative block", className)}>
      <span className="sr-only">{placeholder}</span>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gs-faint" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={cn(inputCls, "pl-10", value && "pr-9")} />
      {value && <button type="button" aria-label="Clear search" onClick={() => onChange("")} className="absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full hover:bg-gs-ivory"><X className="h-3.5 w-3.5" /></button>}
    </label>
  );
}

export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label?: string; description?: string }) {
  const sw = (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={cn("relative h-6 w-11 shrink-0 rounded-full outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-gs-pink/40 focus-visible:ring-offset-2", checked ? "bg-gradient-to-r from-gs-pinkSoft to-gs-pink" : "bg-gs-border")}>
      <span className={cn("absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-300 ease-[cubic-bezier(.34,1.56,.64,1)]", checked && "translate-x-5")} />
    </button>
  );
  if (!label) return sw;
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0"><p className="text-[14px] font-medium text-gs-ink">{label}</p>{description && <p className="text-[12.5px] text-gs-muted">{description}</p>}</div>
      {sw}
    </div>
  );
}

export function Checkbox({ checked, onChange, label, indeterminate }: { checked: boolean; onChange: (v: boolean) => void; label?: string; indeterminate?: boolean }) {
  return (
    <button type="button" role="checkbox" aria-checked={indeterminate ? "mixed" : checked} aria-label={label ?? "Select"} onClick={(e) => { e.stopPropagation(); onChange(!checked); }}
      className={cn("grid h-[18px] w-[18px] shrink-0 place-items-center rounded-md border outline-none transition focus-visible:ring-2 focus-visible:ring-gs-pink/40", checked || indeterminate ? "border-gs-pink bg-gs-pink text-white" : "border-gs-border bg-white hover:border-gs-pink")}>
      {indeterminate ? <span className="h-0.5 w-2 rounded bg-white" /> : checked ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
    </button>
  );
}

export function Segmented<T extends string>({ value, onChange, options, id, size = "md" }: { value: T; onChange: (v: T) => void; options: { key: T; label: string }[]; id?: string; size?: "sm" | "md" }) {
  const gid = useId();
  return (
    <div role="tablist" className="inline-flex rounded-xl bg-gs-ivory p-1">
      {options.map((o) => {
        const on = o.key === value;
        return (
          <button key={o.key} role="tab" aria-selected={on} onClick={() => onChange(o.key)} className={cn("relative rounded-lg font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-gs-pink/40", size === "sm" ? "px-3 py-1 text-[12px]" : "px-3.5 py-1.5 text-[13px]", on ? "text-gs-pink" : "text-gs-muted hover:text-gs-ink")}>
            {on && <motion.span layoutId={`seg-${id ?? gid}`} transition={{ type: "spring", stiffness: 500, damping: 36 }} className="absolute inset-0 rounded-lg bg-white shadow-[0_1px_3px_rgba(17,17,17,.12)]" />}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, tabs, id }: { value: T; onChange: (v: T) => void; tabs: { key: T; label: string; count?: number }[]; id?: string }) {
  const gid = useId();
  return (
    <div role="tablist" className="no-scrollbar flex gap-1 overflow-x-auto border-b border-gs-line">
      {tabs.map((t) => {
        const on = t.key === value;
        return (
          <button key={t.key} role="tab" aria-selected={on} onClick={() => onChange(t.key)} className={cn("relative flex shrink-0 items-center gap-2 px-4 py-3 text-[13.5px] font-medium outline-none transition-colors focus-visible:bg-gs-blush/50", on ? "text-gs-pink" : "text-gs-muted hover:text-gs-ink")}>
            {t.label}
            {t.count !== undefined && <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold transition-colors", on ? "bg-gs-blush text-gs-pink" : "bg-gs-ivory text-gs-muted")}>{t.count}</span>}
            {on && <motion.span layoutId={`tab-${id ?? gid}`} transition={{ type: "spring", stiffness: 500, damping: 38 }} className="absolute inset-x-2 -bottom-px h-[3px] rounded-full bg-gs-pink" />}
          </button>
        );
      })}
    </div>
  );
}

export function ChipSelect({ options, value, onChange, multiple = true }: { options: { key: string; label: string; swatch?: string }[]; value: string[]; onChange: (v: string[]) => void; multiple?: boolean }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o.key);
        return (
          <button key={o.key} type="button" aria-pressed={on} onClick={() => onChange(multiple ? (on ? value.filter((v) => v !== o.key) : [...value, o.key]) : [o.key])}
            className={cn("inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-medium outline-none transition focus-visible:ring-2 focus-visible:ring-gs-pink/40", on ? "border-gs-pink bg-gs-blush text-gs-pink" : "border-gs-border bg-white text-gs-ink hover:border-gs-ink")}>
            {o.swatch && <span className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ background: o.swatch }} />}
            {o.label}
            {on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
          </button>
        );
      })}
    </div>
  );
}

/** Image picker. Each photo is uploaded to the server and the returned address is stored. */
export function ImageDrop({ images, onChange, max = 5 }: { images: string[]; onChange: (v: string[]) => void; max?: number }) {
  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
      {images.map((src, i) => (
        <div key={src + i} className="group relative aspect-[4/5] overflow-hidden rounded-2xl border border-gs-line bg-gs-ivory">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" className="h-full w-full object-cover object-top" />
          {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-md bg-white/95 px-1.5 py-0.5 text-[10px] font-semibold">Cover</span>}
          <button type="button" aria-label="Remove image" onClick={() => onChange(images.filter((_, j) => j !== i))} className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-white/95 opacity-0 shadow transition group-hover:opacity-100 focus:opacity-100"><X className="h-4 w-4" /></button>
        </div>
      ))}
      {images.length < max && (
        <label className="grid aspect-[4/5] cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-gs-border text-center text-gs-muted transition hover:border-gs-pink hover:bg-gs-blush/40 hover:text-gs-pink">
          <input type="file" accept="image/*" multiple className="sr-only" onChange={async (e) => {
            const picked = Array.from(e.target.files ?? []).slice(0, max - images.length); e.currentTarget.value = "";
            const urls: string[] = [];
            for (const file of picked) { const body = new FormData(); body.append("file", file); try { urls.push((await upload(body)).url); } catch { /* the toast from the failed upload is enough */ } }
            onChange([...images, ...urls].slice(0, max));
          }} />
          <span className="flex flex-col items-center gap-1 text-[12px] font-medium"><ImagePlus className="h-6 w-6" strokeWidth={1.5} />Add photo</span>
        </label>
      )}
    </div>
  );
}

/** One picture, uploaded from the person's device. Shows what is set now, with Replace and Remove. */
export function ImageUpload({ label, hint, value, onChange, shape = "square" }: { label: string; hint?: string; value?: string; onChange: (url: string) => void; shape?: "square" | "wide" | "portrait" }) {
  const [busy, setBusy] = useState(false);
  const id = useId();
  const ratio = shape === "wide" ? "aspect-[16/7] max-w-[420px]" : shape === "portrait" ? "aspect-[4/5] max-w-[220px]" : "aspect-square max-w-[220px]";
  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try { const body = new FormData(); body.append("file", file); onChange((await upload(body)).url); } catch { /* the toast from the failed upload is enough */ }
    setBusy(false);
  };
  return (
    <div>
      <p className="mb-1.5 text-[13px] font-medium text-gs-ink">{label}</p>
      <div className={cn("relative w-full overflow-hidden rounded-2xl border border-gs-line bg-gs-ivory", ratio)}>
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-full w-full object-cover object-top" />
        ) : (
          <label htmlFor={id} className="grid h-full w-full cursor-pointer place-items-center border-2 border-dashed border-gs-border text-center text-gs-muted transition hover:border-gs-pink hover:bg-gs-blush/40">
            <span className="flex flex-col items-center gap-1 px-3 text-[12.5px] font-medium"><ImagePlus className="h-6 w-6" strokeWidth={1.5} />{busy ? "Uploading..." : "Upload a photo"}</span>
          </label>
        )}
        {busy && value && <div className="absolute inset-0 grid place-items-center bg-white/70 text-[12.5px] font-medium">Uploading...</div>}
      </div>
      <div className="mt-2 flex items-center gap-3 text-[13px] font-semibold">
        <label htmlFor={id} className="cursor-pointer text-gs-pink hover:underline">{value ? "Replace photo" : "Choose from your device"}</label>
        {value && <button type="button" onClick={() => onChange("")} className="text-gs-muted hover:text-gs-red hover:underline">Remove</button>}
      </div>
      <input id={id} type="file" accept="image/*" className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; e.currentTarget.value = ""; void pick(file); }} />
      {hint && <p className="mt-1 text-[12px] text-gs-muted">{hint}</p>}
    </div>
  );
}
