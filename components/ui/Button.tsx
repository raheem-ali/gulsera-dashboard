"use client";

import Link from "next/link";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type Variant = "primary" | "secondary" | "ghost" | "soft" | "danger" | "dark";
type Size = "sm" | "md" | "lg";

const base = "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold outline-none transition duration-200 focus-visible:ring-2 focus-visible:ring-gs-pink/40 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[.97]";
const variants: Record<Variant, string> = {
  primary: "overflow-hidden bg-gradient-to-b from-[#E8246E] to-[#C2185B] text-white shadow-[0_6px_16px_-6px_rgba(216,27,96,.75),inset_0_1px_0_rgba(255,255,255,.28)] hover:-translate-y-px hover:shadow-glow",
  secondary: "border border-gs-border bg-white text-gs-ink hover:border-gs-ink hover:bg-gs-ivory",
  ghost: "text-gs-ink hover:bg-gs-ink/5",
  soft: "bg-gs-blush text-gs-pink hover:bg-gs-blushDeep",
  danger: "border border-gs-red/20 bg-gs-redSoft text-gs-red hover:bg-gs-red hover:text-white",
  dark: "bg-gs-ink text-white hover:bg-black",
};
const sizes: Record<Size, string> = { sm: "h-8 px-3 text-[12.5px]", md: "h-10 px-4 text-[13.5px]", lg: "h-12 px-6 text-[15px]" };

type Props = {
  variant?: Variant;
  size?: Size;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  loading?: boolean;
  full?: boolean;
  href?: string;
  external?: boolean;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className"> & { className?: string };

export function Button({ variant = "primary", size = "md", icon, iconRight, loading, full, href, external, className, children, disabled, ...rest }: Props) {
  const cls = cn(base, variants[variant], sizes[size], full && "w-full", className);
  const inner = (
    <>
      {variant === "primary" && <span aria-hidden className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/25 opacity-0 transition group-hover:opacity-100" />}
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
      {iconRight}
    </>
  );
  if (href) {
    return external ? (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cn(cls, "group")}>{inner}</a>
    ) : (
      <Link href={href} className={cn(cls, "group")}>{inner}</Link>
    );
  }
  return (
    <button {...rest} disabled={disabled || loading} className={cn(cls, "group")}>
      {inner}
    </button>
  );
}

export function IconButton({ label, children, className, tone = "plain", ...rest }: { label: string; tone?: "plain" | "soft" } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      aria-label={label}
      title={label}
      className={cn("relative grid h-10 w-10 shrink-0 place-items-center rounded-xl text-gs-ink outline-none transition focus-visible:ring-2 focus-visible:ring-gs-pink/40 active:scale-95", tone === "soft" ? "bg-gs-ivory hover:bg-gs-blush hover:text-gs-pink" : "hover:bg-gs-ink/5", className)}
    >
      {children}
    </button>
  );
}
