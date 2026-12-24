import { NOW } from "@/lib/utils";

export type Range = "today" | "15d" | "6m" | "year";
export const RANGES: { key: Range; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "15d", label: "15 days" },
  { key: "6m", label: "6 months" },
  { key: "year", label: "This year" },
];
export type Pt = { label: string; value: number };
export type Row = { at: string | number; value: number };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const HOUR = 3_600_000, DAY = 24 * HOUR;

/** Group real rows into the chart buckets for a range. Empty buckets are zero, never invented. */
export function bucket(range: Range, rows: Row[]): Pt[] {
  const now = new Date(NOW);
  const pts: { label: string; from: number; to: number; value: number }[] = [];
  if (range === "today") {
    const start = new Date(now); start.setHours(0, 0, 0, 0);
    for (let h = 0; h < 24; h += 2) pts.push({ label: `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? "a" : "p"}`, from: start.getTime() + h * HOUR, to: start.getTime() + (h + 2) * HOUR, value: 0 });
  } else if (range === "15d") {
    const end = new Date(now); end.setHours(0, 0, 0, 0);
    for (let i = 14; i >= 0; i--) { const d = new Date(end.getTime() - i * DAY); pts.push({ label: `${d.getDate()} ${MONTHS[d.getMonth()]}`, from: d.getTime(), to: d.getTime() + DAY, value: 0 }); }
  } else {
    const n = range === "6m" ? 6 : now.getMonth() + 1;
    for (let i = n - 1; i >= 0; i--) {
      const from = new Date(now.getFullYear(), now.getMonth() - i, 1), to = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      pts.push({ label: MONTHS[from.getMonth()], from: from.getTime(), to: to.getTime(), value: 0 });
    }
  }
  for (const r of rows) { const t = new Date(r.at).getTime(); const p = pts.find((x) => t >= x.from && t < x.to); if (p) p.value += r.value; }
  return pts.map(({ label, value }) => ({ label, value }));
}

export const sum = (p: Pt[]) => p.reduce((a, b) => a + b.value, 0);
/** Percent change of the second half of the range against the first half. 0 when there is nothing to compare. */
export function delta(p: Pt[]) {
  const half = Math.floor(p.length / 2);
  const a = sum(p.slice(0, half));
  const b = sum(p.slice(half));
  return a === 0 ? 0 : Math.round(((b - a) / a) * 1000) / 10;
}
