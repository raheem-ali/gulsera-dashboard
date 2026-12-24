export function cn(...v: (string | false | null | undefined)[]) {
  return v.filter(Boolean).join(" ");
}

export const CURRENCY = "PKR";
export const money = (n: number) => `${CURRENCY} ${Math.round(n).toLocaleString("en-US")}`;
export const compact = (n: number) => {
  const a = Math.abs(n);
  if (a >= 1e9) return `${(n / 1e9).toFixed(a >= 1e10 ? 0 : 1).replace(/\.0$/, "")}B`;
  if (a >= 1e6) return `${(n / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(/\.0$/, "")}M`;
  if (a >= 1e3) return `${(n / 1e3).toFixed(a >= 1e4 ? 0 : 1).replace(/\.0$/, "")}k`;
  return String(Math.round(n));
};
export const moneyShort = (n: number) => `${CURRENCY} ${compact(n)}`;
export const num = (n: number) => Math.round(n).toLocaleString("en-US");

/** Current time, read once when the page loads. */
export const NOW = Date.now();
export const DAY = 86_400_000;

export function fmtDate(iso: string | number, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  return new Date(iso).toLocaleDateString("en-GB", { timeZone: "UTC", ...opts });
}
export function fmtTime(iso: string | number) {
  return new Date(iso).toLocaleTimeString("en-GB", { timeZone: "UTC", hour: "2-digit", minute: "2-digit" });
}
export function relTime(iso: string | number) {
  const d = NOW - new Date(iso).getTime();
  const m = Math.round(d / 60_000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  const days = Math.round(h / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  const mo = Math.round(days / 30);
  if (mo < 12) return `${mo} mo ago`;
  return fmtDate(iso);
}
export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join("");
}
export function titleCase(s: string) {
  return s.replace(/[_-]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
export function hash(id: string) {
  return [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
}
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

/** "Good morning, Syed", using the signed-in person's first name and local time. */
export const greeting = (name?: string) => {
  const h = new Date().getHours();
  const first = name?.trim().split(/\s+/)[0];
  return `Good ${h < 12 ? "morning" : h < 17 ? "afternoon" : "evening"}${first ? `, ${first}` : ""}`;
};
