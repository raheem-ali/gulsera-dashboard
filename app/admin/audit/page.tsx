"use client";

import { useMemo, useState } from "react";
import { Download, Globe, ScrollText, ShieldCheck, UserRound } from "lucide-react";
import { useDb } from "@/lib/db";
import type { AuditLog } from "@/lib/types";
import { fmtDate, fmtTime, relTime } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card, PageHeader, StatCard } from "@/components/ui/Surface";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Segmented } from "@/components/ui/Form";
import { Badge, EmptyState, useToast, useDemoLoading } from "@/components/ui/Feedback";
import { Avatar, stagger } from "@/components/ui/Bits";
import { downloadCsv } from "@/components/admin2/helpers";

export default function AuditPage() {
  const db = useDb();
  const toast = useToast();
  const loading = useDemoLoading(450);
  const [view, setView] = useState<"table" | "timeline">("table");
  const rows = db.audit;
  const actors = [...new Set(rows.map((r) => r.actor))];
  const roles = [...new Set(rows.map((r) => r.role))];

  const days = useMemo(() => {
    const m = new Map<string, AuditLog[]>();
    rows.forEach((r) => { const k = fmtDate(r.at, { weekday: "long", day: "numeric", month: "long" }); m.set(k, [...(m.get(k) ?? []), r]); });
    return [...m.entries()];
  }, [rows]);

  const exportCsv = () => { downloadCsv("gulsera-audit-log.csv", ["Time", "Actor", "Role", "Action", "Target", "IP address"], rows.map((r) => [r.at, r.actor, r.role, r.action, r.target, r.ip])); toast({ title: "CSV downloaded", body: `${rows.length} entries exported.` }); };

  const columns: Column<AuditLog>[] = [
    { key: "at", header: "When", sortable: true, value: (r) => r.at, cell: (r) => <span>{relTime(r.at)}<span className="block text-[12px] text-gs-muted">{fmtDate(r.at, { day: "numeric", month: "short" })}, {fmtTime(r.at)}</span></span> },
    { key: "actor", header: "Who", sortable: true, value: (r) => r.actor, cell: (r) => <span className="flex items-center gap-2.5"><Avatar name={r.actor} size={30} /><span><span className="block font-medium">{r.actor}</span><span className="block text-[12px] text-gs-muted">{r.role}</span></span></span> },
    { key: "action", header: "Action", cell: (r) => <span className="font-medium">{r.action}</span> },
    { key: "target", header: "On", cell: (r) => <Badge tone="gray" dot={false}>{r.target}</Badge> },
    { key: "ip", header: "IP address", hide: "lg", cell: (r) => <span className="font-mono text-[12.5px] text-gs-muted">{r.ip}</span> },
  ];

  return (
    <div>
      <PageHeader title="Audit log" description="Every change made in the admin dashboard, with who did it and from where."
        actions={<><Segmented id="audit-view" value={view} onChange={setView} options={[{ key: "table", label: "Table" }, { key: "timeline", label: "Timeline" }]} /><Button variant="secondary" icon={<Download className="h-4 w-4" />} onClick={exportCsv}>Export CSV</Button></>} />
      <div className="grid grid-cols-1 gap-4  sm:grid-cols-3">
        <StatCard label="Entries" value={rows.length} format={(n) => String(Math.round(n))} icon={ScrollText} tone="pink" hint="recent activity" className="animate-fade-up" />
        <StatCard label="People" value={actors.length} format={(n) => String(Math.round(n))} icon={UserRound} tone="rose" hint="made changes" className="animate-fade-up" style={stagger(1)} />
        <StatCard label="Roles" value={roles.length} format={(n) => String(Math.round(n))} icon={ShieldCheck} tone="green" hint="involved" className="animate-fade-up" style={stagger(2)} />
      </div>

      {view === "table" ? (
        <Card pad={false} className="mt-6 pt-5">
          <DataTable rows={rows} columns={columns} rowKey={(r) => r.id} loading={loading} pageSize={10} search={(r) => `${r.actor} ${r.action} ${r.target} ${r.ip}`} searchPlaceholder="Search the log"
            filters={[{ key: "actor", label: "Person", options: actors.map((a) => ({ value: a, label: a })), match: (r, v) => r.actor === v }, { key: "role", label: "Role", options: roles.map((a) => ({ value: a, label: a })), match: (r, v) => r.role === v }]}
            initialSort={{ key: "at", dir: -1 }} empty={{ icon: ScrollText, title: "No entries match", text: "Try a different person or search." }} />
        </Card>
      ) : (
        <Card className="mt-6">
          {days.length === 0 ? <EmptyState icon={ScrollText} title="No activity yet" text="Changes made by your team will show up here." /> : days.map(([day, list]) => (
            <div key={day} className="mb-6 last:mb-0">
              <h3 className="mb-3 text-[13px] font-semibold text-gs-muted">{day}</h3>
              <ol className="relative ml-4 border-l-2 border-gs-line pl-6">
                {list.map((r, i) => (
                  <li key={r.id} className="relative animate-fade-up pb-5 last:pb-0" style={stagger(i, 45)}>
                    <span className="absolute -left-[33px] top-1 grid h-4 w-4 place-items-center rounded-full border-2 border-gs-pink bg-white"><span className="h-1.5 w-1.5 rounded-full bg-gs-pink" /></span>
                    <p className="text-[14px]"><b className="font-semibold">{r.actor}</b> <span className="text-gs-muted">({r.role})</span> {r.action.toLowerCase()} <b className="font-semibold">{r.target}</b></p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[12px] text-gs-muted"><span>{fmtTime(r.at)}</span><span className="inline-flex items-center gap-1"><Globe className="h-3 w-3" />{r.ip}</span></p>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
