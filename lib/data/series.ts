import { mulberry32, NOW, DAY } from "@/lib/utils";

export type Range = "today" | "15d" | "6m" | "year";
export const RANGES: { key: Range; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "15d", label: "15 days" },
  { key: "6m", label: "6 months" },
  { key: "year", label: "This year" },
];
export type Pt = { label: string; value: number };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * Demo time series. `scale` is the typical value of one point at the monthly
 * level; the other ranges are scaled from it. Replace with the analytics
 * endpoint (GET /analytics/timeseries?metric=&range=) when Laravel is ready.
 */
export function timeSeries(range: Range, scale: number, seed: number, growth = 0.55): Pt[] {
  const r = mulberry32(seed * 7919 + (range === "today" ? 1 : range === "15d" ? 2 : range === "6m" ? 3 : 4));
  const now = new Date(NOW);
  const out: Pt[] = [];
  if (range === "today") {
    for (let h = 0; h < 24; h += 1) {
      const wave = 0.35 + 0.65 * Math.sin(((h - 6) / 24) * Math.PI * 2 * 0.95 + 0.4) ** 2;
      out.push({ label: `${String(h).padStart(2, "0")}:00`, value: Math.round((scale / 30) * wave * (0.7 + r() * 0.6)) });
    }
  } else if (range === "15d") {
    for (let i = 14; i >= 0; i -= 1) {
      const d = new Date(NOW - i * DAY);
      const weekend = [5, 6].includes(d.getUTCDay()) ? 1.25 : 1;
      out.push({ label: `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`, value: Math.round((scale / 30) * weekend * (0.75 + r() * 0.55) * (1 + (14 - i) * 0.012)) });
    }
  } else if (range === "6m") {
    for (let i = 5; i >= 0; i -= 1) {
      const m = (now.getUTCMonth() - i + 12) % 12;
      out.push({ label: MONTHS[m], value: Math.round(scale * (0.8 + r() * 0.35) * (1 + (5 - i) * 0.06) * seasonal(m)) });
    }
  } else {
    for (let m = 0; m < 12; m += 1) {
      out.push({ label: MONTHS[m], value: Math.round(scale * (0.45 + (m / 11) * growth * 1.4 + r() * 0.3) * seasonal(m)) });
    }
  }
  return out;
}

/** Eid, wedding season and winter launches lift Pakistani fashion demand. */
function seasonal(m: number) {
  return [0.95, 0.9, 1.15, 1.2, 1.0, 1.05, 0.95, 1.0, 1.05, 1.1, 1.25, 1.3][m];
}

export const sum = (p: Pt[]) => p.reduce((a, b) => a + b.value, 0);
export function delta(p: Pt[]) {
  const half = Math.floor(p.length / 2);
  const a = sum(p.slice(0, half));
  const b = sum(p.slice(half));
  return a === 0 ? 0 : Math.round(((b - a) / a) * 1000) / 10;
}
