"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn, compact } from "@/lib/utils";

// Brand chart palette, in fixed order (never cycled). Text always uses ink tokens, never these colours.
export const CHART = { pink: "#D81B60", burgundy: "#790D36", rose: "#F48FB1", ink: "#111111", green: "#15803D", grey: "#B8B1B4" };
export const SERIES = [CHART.pink, CHART.burgundy, CHART.rose, CHART.ink, CHART.green, CHART.grey];

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

function niceMax(max: number): { step: number; max: number } {
  if (max <= 0) return { step: 0.25, max: 1 };
  const raw = max / 4;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / pow;
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * pow;
  return { step, max: step * Math.ceil(max / step) };
}

/** Monotone cubic path through points (no overshoot between data points). */
function monotone(pts: [number, number][]) {
  const n = pts.length;
  if (n < 2) return "";
  const dx: number[] = [], m: number[] = [], t: number[] = [];
  for (let i = 0; i < n - 1; i += 1) { dx[i] = pts[i + 1][0] - pts[i][0]; m[i] = (pts[i + 1][1] - pts[i][1]) / (dx[i] || 1); }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i += 1) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  for (let i = 0; i < n - 1; i += 1) {
    if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue; }
    const a = t[i] / m[i], b = t[i + 1] / m[i], s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
  }
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i += 1) {
    const h = dx[i] / 3;
    d += `C${(pts[i][0] + h).toFixed(1)},${(pts[i][1] + t[i] * h).toFixed(1)} ${(pts[i + 1][0] - h).toFixed(1)},${(pts[i + 1][1] - t[i + 1] * h).toFixed(1)} ${pts[i + 1][0].toFixed(1)},${pts[i + 1][1].toFixed(1)}`;
  }
  return d;
}

export type ChartSeries = { name: string; color: string; values: number[] };

export function Legend({ items }: { items: { name: string; color: string; value?: string }[] }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
      {items.map((s) => (
        <li key={s.name} className="flex items-center gap-2 text-[12.5px] text-gs-muted">
          <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
          <span className="text-gs-ink">{s.name}</span>
          {s.value && <span className="font-semibold text-gs-ink">{s.value}</span>}
        </li>
      ))}
    </ul>
  );
}

function Tip({ x, w, label, rows, top = 6 }: { x: number; w: number; label: string; rows: { name: string; color: string; value: string }[]; top?: number }) {
  const W = 168;
  const left = Math.min(Math.max(x - W / 2, 4), Math.max(4, w - W - 4));
  return (
    <div role="status" className="pointer-events-none absolute z-10 animate-scale-in rounded-2xl border border-gs-blushDeep bg-gradient-to-br from-white to-gs-blush px-3 py-2 shadow-lift" style={{ left, top, width: W }}>
      <p className="mb-1 text-[11.5px] font-semibold text-gs-muted">{label}</p>
      {rows.map((r) => (
        <p key={r.name} className="flex items-center justify-between gap-3 text-[12.5px]">
          <span className="flex items-center gap-1.5 text-gs-ink"><span aria-hidden className="h-2 w-2 rounded-full" style={{ background: r.color }} />{r.name}</span>
          <b className="tabular-nums text-gs-ink">{r.value}</b>
        </p>
      ))}
    </div>
  );
}

const PAD = { l: 44, r: 14, t: 14, b: 28 };

export function AreaChart({ labels, series, height = 280, format = compact, legend }: { labels: string[]; series: ChartSeries[]; height?: number; format?: (n: number) => string; legend?: boolean }) {
  const [ref, w] = useWidth();
  const uid = useId().replace(/:/g, "");
  const [hi, setHi] = useState<number | null>(null);
  const n = labels.length;
  const all = series.flatMap((s) => s.values);
  const { max, step } = useMemo(() => niceMax(Math.max(...all, 4)), [all]);
  const W = Math.max(w, 280);
  const iw = W - PAD.l - PAD.r, ih = height - PAD.t - PAD.b;
  const x = (i: number) => PAD.l + (n === 1 ? iw / 2 : (i / (n - 1)) * iw);
  const y = (v: number) => PAD.t + ih - (v / max) * ih;
  const ticks: number[] = [];
  for (let v = 0; v <= max + 1e-6; v += step) ticks.push(v);
  const every = Math.ceil(n / Math.max(2, Math.floor(iw / 62)));
  const paths = series.map((s) => {
    const pts = s.values.map((v, i) => [x(i), y(v)] as [number, number]);
    const line = monotone(pts);
    return { line, area: `${line}L${x(n - 1)},${PAD.t + ih}L${x(0)},${PAD.t + ih}Z` };
  });
  const move = (e: React.PointerEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left + PAD.l;
    setHi(Math.min(n - 1, Math.max(0, Math.round(((px - PAD.l) / iw) * (n - 1)))));
  };
  return (
    <div>
      <div ref={ref} className="relative w-full" style={{ height }}>
        {w > 0 && (
          <svg width={W} height={height} role="img" aria-label={`${series.map((s) => s.name).join(", ")} over time`} className="block overflow-visible">
            <defs>
              {series.map((s, i) => (
                <linearGradient key={i} id={`${uid}g${i}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={s.color} stopOpacity={0.22} /><stop offset="100%" stopColor={s.color} stopOpacity={0} /></linearGradient>
              ))}
              <pattern id={`${uid}dots`} width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.2" r="0.9" fill={series[0]?.color} opacity="0.55" /></pattern>
              <linearGradient id={`${uid}fade`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#fff" stopOpacity="0.9" /><stop offset="85%" stopColor="#fff" stopOpacity="0" /></linearGradient>
              <mask id={`${uid}mask`}><rect x="0" y="0" width={W} height={height} fill={`url(#${uid}fade)`} /></mask>
              <linearGradient id={`${uid}cross`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={series[0]?.color} stopOpacity="0.9" /><stop offset="100%" stopColor={series[0]?.color} stopOpacity="0.05" /></linearGradient>
            </defs>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="#EEE9EB" strokeDasharray={t === 0 ? undefined : "3 5"} />
                <text x={PAD.l - 10} y={y(t) + 4} textAnchor="end" className="fill-gs-faint text-[11px]">{format(t)}</text>
              </g>
            ))}
            {labels.map((l, i) => i % every === 0 && (
              <text key={i} x={x(i)} y={height - 6} textAnchor="middle" className={cn("text-[11px]", hi === i ? "fill-gs-ink font-semibold" : "fill-gs-faint")}>{l}</text>
            ))}
            {paths.map((p, i) => (
              <g key={i}>
                {i === 0 && <path d={p.area} fill={`url(#${uid}dots)`} mask={`url(#${uid}mask)`} className="animate-fade-in" style={{ animationDelay: "500ms" }} />}
                <path d={p.area} fill={`url(#${uid}g${i})`} className="animate-fade-in" style={{ animationDelay: "400ms" }} />
                <path d={p.line} fill="none" stroke={series[i].color} strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} className="animate-draw" style={{ animationDelay: `${i * 140}ms` }} />
              </g>
            ))}
            {hi !== null && (
              <g pointerEvents="none">
                <line x1={x(hi)} x2={x(hi)} y1={PAD.t} y2={PAD.t + ih} stroke={`url(#${uid}cross)`} strokeWidth={1.5} />
                {series.map((s, i) => <circle key={i} cx={x(hi)} cy={y(s.values[hi])} r={5} fill="#fff" stroke={s.color} strokeWidth={2.5} />)}
              </g>
            )}
            <rect x={PAD.l} y={0} width={iw} height={height} fill="transparent" onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHi(null)} style={{ touchAction: "pan-y" }} />
          </svg>
        )}
        {hi !== null && w > 0 && <Tip x={x(hi)} w={W} label={labels[hi]} rows={series.map((s) => ({ name: s.name, color: s.color, value: format(s.values[hi]) }))} />}
      </div>
      {(legend ?? series.length > 1) && <div className="mt-3"><Legend items={series.map((s) => ({ name: s.name, color: s.color }))} /></div>}
    </div>
  );
}

export function BarChart({ labels, series, height = 260, format = compact, stacked, legend }: { labels: string[]; series: ChartSeries[]; height?: number; format?: (n: number) => string; stacked?: boolean; legend?: boolean }) {
  const [ref, w] = useWidth();
  const [hi, setHi] = useState<number | null>(null);
  const n = labels.length;
  const totals = labels.map((_, i) => (stacked ? series.reduce((a, s) => a + s.values[i], 0) : Math.max(...series.map((s) => s.values[i]))));
  const { max, step } = niceMax(Math.max(...totals, 4));
  const W = Math.max(w, 280);
  const iw = W - PAD.l - PAD.r, ih = height - PAD.t - PAD.b;
  const slot = iw / n;
  const group = Math.min(slot * 0.62, 52);
  const bw = stacked ? group : Math.max(4, (group - (series.length - 1) * 3) / series.length);
  const y = (v: number) => PAD.t + ih - (v / max) * ih;
  const ticks: number[] = [];
  for (let v = 0; v <= max + 1e-6; v += step) ticks.push(v);
  const every = Math.ceil(n / Math.max(2, Math.floor(iw / 48)));
  return (
    <div>
      <div ref={ref} className="relative w-full" style={{ height }}>
        {w > 0 && (
          <svg width={W} height={height} role="img" aria-label="Bar chart" className="block overflow-visible">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="#EEE9EB" strokeDasharray={t === 0 ? undefined : "3 5"} />
                <text x={PAD.l - 10} y={y(t) + 4} textAnchor="end" className="fill-gs-faint text-[11px]">{format(t)}</text>
              </g>
            ))}
            {labels.map((l, i) => {
              const cx = PAD.l + slot * i + slot / 2;
              let acc = 0;
              return (
                <g key={i} opacity={hi === null || hi === i ? 1 : 0.45} style={{ transition: "opacity .15s" }}>
                  {hi === i && <rect x={cx - slot / 2 + 2} y={PAD.t} width={slot - 4} height={ih} rx={10} fill="#FCE4EC" opacity={0.55} />}
                  {series.map((s, si) => {
                    const v = s.values[i];
                    const h = Math.max(0, (v / max) * ih);
                    const bx = stacked ? cx - bw / 2 : cx - group / 2 + si * (bw + 3);
                    const by = stacked ? y(acc + v) : y(v);
                    acc += v;
                    const gap = stacked && si < series.length - 1 ? 2 : 0;
                    return <rect key={si} x={bx} y={by} width={bw} height={Math.max(0, h - gap)} rx={Math.min(4, bw / 2)} fill={s.color} className="animate-grow-y" style={{ transformOrigin: "50% 100%", transformBox: "fill-box", animationDelay: `${i * 35 + si * 60}ms` }} />;
                  })}
                  {i % every === 0 && <text x={cx} y={height - 6} textAnchor="middle" className={cn("text-[11px]", hi === i ? "fill-gs-ink font-semibold" : "fill-gs-faint")}>{l}</text>}
                  <rect x={cx - slot / 2} y={0} width={slot} height={height} fill="transparent" onPointerEnter={() => setHi(i)} onPointerMove={() => setHi(i)} onPointerLeave={() => setHi(null)} />
                </g>
              );
            })}
          </svg>
        )}
        {hi !== null && w > 0 && <Tip x={PAD.l + slot * hi + slot / 2} w={W} label={labels[hi]} rows={series.map((s) => ({ name: s.name, color: s.color, value: format(s.values[hi]) }))} />}
      </div>
      {(legend ?? series.length > 1) && <div className="mt-3"><Legend items={series.map((s) => ({ name: s.name, color: s.color }))} /></div>}
    </div>
  );
}

export function Donut({ parts, total, centerLabel, size = 176, format = compact }: { parts: { name: string; value: number; color: string }[]; total?: number; centerLabel?: string; size?: number; format?: (n: number) => string }) {
  const uid = useId().replace(/:/g, "");
  const [hi, setHi] = useState<number | null>(null);
  const real = parts.reduce((a, p) => a + p.value, 0);
  const sum = real || 1;
  const r = size / 2 - 14;
  const gap = 0.012; // fraction of the ring left as a surface-coloured gap between fills
  let acc = 0;
  const segs = parts.map((p) => { const f = p.value / sum; const s = { ...p, from: acc, f }; acc += f; return s; });
  const c = size / 2;
  const shown = hi !== null ? parts[hi] : null;
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <svg width={size} height={size} role="img" aria-label="Breakdown" className="-rotate-90">
        <defs><mask id={`${uid}m`}><circle cx={c} cy={c} r={r} fill="none" stroke="#fff" strokeWidth={size} pathLength={1} strokeDasharray={1} className="animate-draw" /></mask></defs>
        <circle cx={c} cy={c} r={r} fill="none" stroke="#F3EFF1" strokeWidth={18} />
        <g mask={`url(#${uid}m)`}>
          {segs.map((s, i) => (
            <circle key={s.name} cx={c} cy={c} r={r} fill="none" stroke={s.color} strokeWidth={hi === i ? 22 : 18} strokeLinecap="butt" pathLength={1}
              strokeDasharray={`${Math.max(0, s.f - gap)} ${1 - Math.max(0, s.f - gap)}`} strokeDashoffset={-s.from} style={{ transition: "stroke-width .2s", opacity: hi === null || hi === i ? 1 : 0.4 }}
              onPointerEnter={() => setHi(i)} onPointerLeave={() => setHi(null)} />
          ))}
        </g>
      </svg>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="text-[22px] font-semibold leading-none tracking-tight text-gs-ink tabular-nums">{shown ? format(shown.value) : format(total ?? real)}</p>
          <p className="mt-1 max-w-[90px] text-[11.5px] leading-tight text-gs-muted">{shown ? shown.name : centerLabel ?? "Total"}</p>
        </div>
      </div>
    </div>
  );
}

export function Sparkline({ data, color = CHART.pink, width = 84, height = 34 }: { data: number[]; color?: string; width?: number; height?: number }) {
  const uid = useId().replace(/:/g, "");
  if (data.length < 2) return null;
  const mx = Math.max(...data), mn = Math.min(...data);
  const pts = data.map((v, i) => [(i / (data.length - 1)) * (width - 4) + 2, height - 4 - ((v - mn) / (mx - mn || 1)) * (height - 8)] as [number, number]);
  const line = monotone(pts);
  return (
    <svg width={width} height={height} aria-hidden className="shrink-0">
      <defs><linearGradient id={uid} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity=".28" /><stop offset="100%" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <path d={`${line}L${width - 2},${height}L2,${height}Z`} fill={`url(#${uid})`} className="animate-fade-in" style={{ animationDelay: "500ms" }} />
      <path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" pathLength={1} strokeDasharray={1} className="animate-draw" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r={2.8} fill="#fff" stroke={color} strokeWidth={2} />
    </svg>
  );
}

export function RankBars({ rows, format = compact, color = CHART.pink }: { rows: { label: string; sub?: string; value: number; image?: string }[]; format?: (n: number) => string; color?: string }) {
  const mx = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="space-y-3.5">
      {rows.map((r, i) => (
        <li key={r.label} className="group">
          <div className="mb-1.5 flex items-center justify-between gap-3 text-[13px]">
            <span className="flex min-w-0 items-center gap-2.5">
              {r.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={r.image} alt="" className="h-9 w-7 shrink-0 rounded-md object-cover object-top" />}
              <span className="min-w-0"><span className="block truncate font-medium text-gs-ink">{r.label}</span>{r.sub && <span className="block truncate text-[11.5px] text-gs-muted">{r.sub}</span>}</span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums text-gs-ink">{format(r.value)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-gs-ivory">
            <div className="h-full origin-left animate-grow-x rounded-full transition-[filter] group-hover:brightness-110" style={{ width: `${(r.value / mx) * 100}%`, background: `linear-gradient(90deg, ${color}, ${color}CC)`, animationDelay: `${i * 70}ms` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Orders by weekday and hour (single hue, light to dark). */
export function Heatmap({ rows, cols, values, unit = "orders" }: { rows: string[]; cols: string[]; values: number[][]; unit?: string }) {
  const mx = Math.max(...values.flat(), 1);
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[420px]">
        <div className="grid gap-1" style={{ gridTemplateColumns: `38px repeat(${cols.length}, minmax(0,1fr))` }}>
          <span />
          {cols.map((c) => <span key={c} className="text-center text-[10.5px] text-gs-faint">{c}</span>)}
          {rows.map((r, ri) => (
            <div key={r} className="contents">
              <span className="self-center text-[11.5px] text-gs-muted">{r}</span>
              {cols.map((c, ci) => {
                const v = values[ri][ci];
                return <span key={c} title={`${r} ${c}: ${v} ${unit}`} className="aspect-square animate-scale-in rounded-md transition hover:scale-125 hover:ring-2 hover:ring-white" style={{ background: `rgba(216,27,96,${0.06 + (v / mx) * 0.86})`, animationDelay: `${(ri * cols.length + ci) * 6}ms` }} />;
              })}
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-end gap-2 text-[11px] text-gs-muted">Less<span className="h-2.5 w-24 rounded-full" style={{ background: "linear-gradient(90deg, rgba(216,27,96,.06), rgba(216,27,96,.92))" }} />More</div>
      </div>
    </div>
  );
}

export function Ring({ value, size = 96, label, color = CHART.pink }: { value: number; size?: number; label?: string; color?: string }) {
  const r = size / 2 - 8;
  const c = size / 2;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={c} cy={c} r={r} fill="none" stroke="#F3EFF1" strokeWidth={9} />
        <circle cx={c} cy={c} r={r} fill="none" stroke={color} strokeWidth={9} strokeLinecap="round" pathLength={1} strokeDasharray={`${value / 100} 1`} className="animate-draw" style={{ strokeDashoffset: 0 }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center"><div><p className="text-[20px] font-semibold leading-none tabular-nums text-gs-ink">{Math.round(value)}%</p>{label && <p className="mt-0.5 text-[10.5px] text-gs-muted">{label}</p>}</div></div>
    </div>
  );
}
