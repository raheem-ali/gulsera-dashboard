"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, SearchX, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { SearchInput, Checkbox, Select } from "./Form";
import { EmptyState, Skeleton } from "./Feedback";

export type Column<T> = {
  key: string;
  header: string;
  cell: (r: T) => React.ReactNode;
  sortable?: boolean;
  value?: (r: T) => string | number;
  align?: "right" | "center";
  className?: string;
  hide?: "sm" | "md" | "lg";
};
export type TableTab<T> = { key: string; label: string; match: (r: T) => boolean };
export type TableFilter<T> = { key: string; label: string; options: { value: string; label: string }[]; match: (r: T, v: string) => boolean };

const hideCls = { sm: "hidden sm:table-cell", md: "hidden md:table-cell", lg: "hidden lg:table-cell" };

export function DataTable<T>({
  rows, columns, rowKey, search, searchPlaceholder = "Search", tabs, filters = [], pageSize = 8, selectable, bulk, onRowClick, toolbar, loading, empty, initialSort,
}: {
  rows: T[]; columns: Column<T>[]; rowKey: (r: T) => string; search?: (r: T) => string; searchPlaceholder?: string;
  tabs?: TableTab<T>[]; filters?: TableFilter<T>[]; pageSize?: number; selectable?: boolean;
  bulk?: (ids: string[], clear: () => void) => React.ReactNode; onRowClick?: (r: T) => void; toolbar?: React.ReactNode; loading?: boolean;
  empty?: { icon?: LucideIcon; title: string; text: string; action?: React.ReactNode }; initialSort?: { key: string; dir: 1 | -1 };
}) {
  const [q, setQ] = useState("");
  const [tab, setTab] = useState(tabs?.[0]?.key ?? "");
  const [fv, setFv] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(initialSort ?? null);
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState<string[]>([]);

  const byTab = useMemo(() => (tabs ? tabs.find((t) => t.key === tab) : undefined), [tabs, tab]);
  const data = useMemo(() => {
    let r = rows;
    if (byTab) r = r.filter(byTab.match);
    const t = q.trim().toLowerCase();
    if (t && search) r = r.filter((x) => search(x).toLowerCase().includes(t));
    filters.forEach((f) => { const v = fv[f.key]; if (v) r = r.filter((x) => f.match(x, v)); });
    if (sort) {
      const c = columns.find((c) => c.key === sort.key);
      const val = c?.value;
      if (val) r = [...r].sort((a, b) => { const A = val(a), B = val(b); return (A > B ? 1 : A < B ? -1 : 0) * sort.dir; });
    }
    return r;
  }, [rows, byTab, q, search, filters, fv, sort, columns]);

  const pages = Math.max(1, Math.ceil(data.length / pageSize));
  const cur = Math.min(page, pages);
  const start = (cur - 1) * pageSize;
  const shown = data.slice(start, start + pageSize);
  const shownIds = shown.map(rowKey);
  const allOn = shownIds.length > 0 && shownIds.every((id) => sel.includes(id));
  const reset = () => { setPage(1); setSel([]); };

  return (
    <div>
      {(tabs || search || filters.length > 0 || toolbar) && (
        <div className="flex flex-wrap items-center gap-3 px-5 pb-4 md:px-6">
          {tabs && (
            <div className="no-scrollbar flex max-w-full gap-1.5 overflow-x-auto">
              {tabs.map((t) => {
                const n = rows.filter(t.match).length;
                const on = t.key === tab;
                return (
                  <button key={t.key} onClick={() => { setTab(t.key); reset(); }} aria-pressed={on}
                    className={cn("flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-medium outline-none transition focus-visible:ring-2 focus-visible:ring-gs-pink/40", on ? "border-gs-pink bg-gs-blush text-gs-pink" : "border-gs-border bg-white text-gs-muted hover:border-gs-ink hover:text-gs-ink")}>
                    {t.label}<span className={cn("text-[11.5px] font-semibold", on ? "text-gs-pink" : "text-gs-faint")}>{n}</span>
                  </button>
                );
              })}
            </div>
          )}
          <div className="ml-auto flex flex-wrap items-center gap-2.5">
            {search && <SearchInput value={q} onChange={(v) => { setQ(v); reset(); }} placeholder={searchPlaceholder} className="w-64 [&_input]:h-10" />}
            {filters.map((f) => (
              <div key={f.key} className="w-40">
                <Select aria-label={f.label} value={fv[f.key] ?? ""} onChange={(e) => { setFv({ ...fv, [f.key]: e.target.value }); reset(); }} className="h-10 text-[13px]">
                  <option value="">{f.label}: all</option>
                  {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </Select>
              </div>
            ))}
            {toolbar}
          </div>
        </div>
      )}

      {sel.length > 0 && bulk && (
        <div className="mx-5 mb-3 flex animate-scale-in flex-wrap items-center gap-3 rounded-2xl bg-gs-ink px-4 py-2.5 text-white md:mx-6">
          <span className="text-[13px] font-medium">{sel.length} selected</span>
          <div className="flex flex-wrap items-center gap-2">{bulk(sel, () => setSel([]))}</div>
          <button onClick={() => setSel([])} className="ml-auto text-[12.5px] text-white/70 hover:text-white">Clear</button>
        </div>
      )}

      <div className="thin-scroll overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-[13.5px]">
          <thead>
            <tr className="border-y border-gs-line bg-gs-canvas/70 text-[12px] font-semibold text-gs-muted">
              {selectable && <th className="w-12 py-3 pl-5 md:pl-6"><Checkbox checked={allOn} indeterminate={!allOn && shownIds.some((id) => sel.includes(id))} onChange={() => setSel(allOn ? sel.filter((id) => !shownIds.includes(id)) : [...new Set([...sel, ...shownIds])])} label="Select all on this page" /></th>}
              {columns.map((c, i) => (
                <th key={c.key} scope="col" aria-sort={sort?.key === c.key ? (sort.dir === 1 ? "ascending" : "descending") : undefined}
                  className={cn("px-4 py-3 font-semibold first:pl-5 last:pr-5 md:first:pl-6 md:last:pr-6", c.align === "right" && "text-right", c.align === "center" && "text-center", c.hide && hideCls[c.hide], selectable && i === 0 && "!pl-1")}>
                  {c.sortable && c.value ? (
                    <button className="inline-flex items-center gap-1 outline-none transition hover:text-gs-ink focus-visible:text-gs-pink" onClick={() => setSort(sort?.key === c.key ? { key: c.key, dir: sort.dir === 1 ? -1 : 1 } : { key: c.key, dir: 1 })}>
                      {c.header}
                      {sort?.key === c.key ? (sort.dir === 1 ? <ChevronUp className="h-3.5 w-3.5 text-gs-pink" /> : <ChevronDown className="h-3.5 w-3.5 text-gs-pink" />) : <ChevronDown className="h-3.5 w-3.5 opacity-30" />}
                    </button>
                  ) : c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody key={`${cur}-${tab}-${sort?.key}-${sort?.dir}`}>
            {loading
              ? Array.from({ length: 5 }, (_, i) => (
                  <tr key={i} className="border-b border-gs-line/70">
                    {selectable && <td className="py-4 pl-5"><Skeleton className="h-4 w-4" /></td>}
                    {columns.map((c) => <td key={c.key} className={cn("px-4 py-4 first:pl-5 md:first:pl-6", c.hide && hideCls[c.hide])}><Skeleton className="h-4 w-full max-w-[140px]" /></td>)}
                  </tr>
                ))
              : shown.map((r, i) => {
                  const id = rowKey(r);
                  const on = sel.includes(id);
                  return (
                    <tr key={id} style={{ animationDelay: `${i * 28}ms` }} onClick={onRowClick ? () => onRowClick(r) : undefined}
                      className={cn("animate-fade-in border-b border-gs-line/70 transition-colors last:border-0", onRowClick && "cursor-pointer", on ? "bg-gs-blush/50" : "hover:bg-gs-blush/30")}>
                      {selectable && <td className="py-3.5 pl-5 md:pl-6" onClick={(e) => e.stopPropagation()}><Checkbox checked={on} onChange={() => setSel(on ? sel.filter((x) => x !== id) : [...sel, id])} label="Select row" /></td>}
                      {columns.map((c, ci) => (
                        <td key={c.key} className={cn("px-4 py-3.5 align-middle text-gs-ink first:pl-5 last:pr-5 md:first:pl-6 md:last:pr-6", c.align === "right" && "text-right", c.align === "center" && "text-center", c.hide && hideCls[c.hide], selectable && ci === 0 && "!pl-1", c.className)}>{c.cell(r)}</td>
                      ))}
                    </tr>
                  );
                })}
          </tbody>
        </table>
      </div>

      {!loading && data.length === 0 && <EmptyState icon={empty?.icon ?? SearchX} title={empty?.title ?? "Nothing matches"} text={empty?.text ?? "Try a different search or clear the filters."} action={empty?.action} />}

      {!loading && data.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gs-line px-5 py-3.5 text-[13px] text-gs-muted md:px-6">
          <span>Showing <b className="font-semibold text-gs-ink">{start + 1}–{Math.min(start + pageSize, data.length)}</b> of {data.length}</span>
          {pages > 1 && (
            <div className="flex items-center gap-1">
              <button aria-label="Previous page" disabled={cur === 1} onClick={() => { setPage(cur - 1); setSel([]); }} className="grid h-9 w-9 place-items-center rounded-xl border border-gs-border transition hover:border-gs-ink disabled:opacity-40 disabled:hover:border-gs-border"><ChevronLeft className="h-4 w-4" /></button>
              {Array.from({ length: pages }, (_, i) => i + 1).filter((p) => p === 1 || p === pages || Math.abs(p - cur) <= 1).map((p, i, arr) => (
                <span key={p} className="flex items-center">
                  {i > 0 && arr[i - 1] !== p - 1 && <span className="px-1">…</span>}
                  <button onClick={() => { setPage(p); setSel([]); }} aria-current={p === cur ? "page" : undefined} className={cn("h-9 min-w-9 rounded-xl px-2 text-[13px] font-medium transition", p === cur ? "bg-gs-pink text-white shadow-glow" : "hover:bg-gs-ivory")}>{p}</button>
                </span>
              ))}
              <button aria-label="Next page" disabled={cur === pages} onClick={() => { setPage(cur + 1); setSel([]); }} className="grid h-9 w-9 place-items-center rounded-xl border border-gs-border transition hover:border-gs-ink disabled:opacity-40 disabled:hover:border-gs-border"><ChevronRight className="h-4 w-4" /></button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
