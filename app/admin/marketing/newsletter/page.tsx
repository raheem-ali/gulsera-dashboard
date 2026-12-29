"use client";

import { useState } from "react";
import { Download, Mail, MailX, MoreHorizontal, Send, Trash2, UserCheck, UserPlus } from "lucide-react";
import { patch, remove, useDb } from "@/lib/db";
import type { Subscriber } from "@/lib/types";
import { fmtDate, num, relTime } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader, StatCard } from "@/components/ui/Surface";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Field, Input, Select, Textarea } from "@/components/ui/Form";
import { Menu, Modal } from "@/components/ui/Overlay";
import { StatusBadge, useToast, useDemoLoading } from "@/components/ui/Feedback";
import { Avatar, stagger } from "@/components/ui/Bits";
import { Donut, CHART } from "@/components/charts/Charts";
import { downloadCsv, logAudit } from "@/components/admin2/helpers";

export default function NewsletterPage() {
  const db = useDb();
  const toast = useToast();
  const loading = useDemoLoading(450);
  const [compose, setCompose] = useState(false);
  const [draft, setDraft] = useState({ subject: "", audience: "all", body: "" });

  const subs = db.subscribers;
  const active = subs.filter((s) => s.status === "subscribed");
  const month = active.filter((s) => Date.UTC(2026, 11, 17) - +new Date(s.at) < 30 * 86_400_000).length;
  const sources = ["Footer form", "Checkout", "Sign-up"].map((n, i) => ({ name: n, value: active.filter((s) => s.source === n).length, color: [CHART.pink, CHART.burgundy, CHART.rose][i] }));
  const audience = draft.audience === "all" ? active.length : active.filter((s) => s.source === draft.audience).length;

  const exportCsv = (rows: Subscriber[]) => { downloadCsv("gulsera-subscribers.csv", ["Email", "Source", "Signed up", "Status"], rows.map((s) => [s.email, s.source, s.at.slice(0, 10), s.status])); logAudit("Exported subscribers", `${rows.length} rows`); toast({ title: "CSV downloaded", body: `${rows.length} subscribers exported.` }); };
  const send = () => {
    if (!draft.subject.trim() || !draft.body.trim()) { toast({ title: "Add a subject and a message", tone: "error" }); return; }
    logAudit("Queued newsletter", draft.subject);
    toast({ title: "Campaign queued", body: `Will be sent to ${num(audience)} subscribers once email is connected.`, tone: "info" });
    setCompose(false); setDraft({ subject: "", audience: "all", body: "" });
  };

  const columns: Column<Subscriber>[] = [
    { key: "email", header: "Subscriber", sortable: true, value: (s) => s.email, cell: (s) => <span className="flex items-center gap-2.5"><Avatar name={s.email} size={32} /><span className="font-medium">{s.email}</span></span> },
    { key: "source", header: "Source", hide: "sm", sortable: true, value: (s) => s.source, cell: (s) => s.source },
    { key: "at", header: "Signed up", hide: "md", sortable: true, value: (s) => s.at, cell: (s) => <span>{fmtDate(s.at)}<span className="block text-[12px] text-gs-muted">{relTime(s.at)}</span></span> },
    { key: "status", header: "Status", cell: (s) => <StatusBadge status={s.status} /> },
    { key: "act", header: "", align: "right", cell: (s) => (
      <Menu label={`Actions for ${s.email}`} trigger={<span className="grid h-9 w-9 place-items-center rounded-xl hover:bg-gs-ivory"><MoreHorizontal className="h-5 w-5" /></span>}
        items={[s.status === "subscribed" ? { label: "Unsubscribe", icon: <MailX className="h-4 w-4" />, onClick: () => { patch("subscribers", s.id, { status: "unsubscribed" }); toast({ title: "Unsubscribed", body: s.email }); } } : { label: "Resubscribe", icon: <UserCheck className="h-4 w-4" />, onClick: () => { patch("subscribers", s.id, { status: "subscribed" }); toast({ title: "Resubscribed", body: s.email }); } },
          { label: "Remove from list", icon: <Trash2 className="h-4 w-4" />, danger: true, divider: true, onClick: () => { remove("subscribers", s.id); logAudit("Removed subscriber", s.email); toast({ title: "Removed from list", body: s.email }); } }]} />
    ) },
  ];

  return (
    <div>
      <PageHeader title="Newsletter" description="People who signed up with the “Be first to know” form on the store, at checkout or when creating an account."
        actions={<><Button variant="secondary" icon={<Download className="h-4 w-4" />} onClick={() => exportCsv(subs)}>Export CSV</Button><Button icon={<Send className="h-4 w-4" />} onClick={() => setCompose(true)}>Write campaign</Button></>} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2  xl:grid-cols-4">
        <StatCard label="Subscribers" value={active.length} format={num} icon={Mail} tone="pink" hint="receiving emails" className="animate-fade-up" />
        <StatCard label="Joined this month" value={month} format={num} icon={UserPlus} tone="green" hint="last 30 days" className="animate-fade-up" style={stagger(1)} />
        <StatCard label="Unsubscribed" value={subs.length - active.length} format={num} icon={MailX} tone="amber" hint="opted out" className="animate-fade-up" style={stagger(2)} />
        <StatCard label="Opt-out rate" value={Math.round(((subs.length - active.length) / Math.max(1, subs.length)) * 1000) / 10} format={(n) => `${n.toFixed(1)}%`} icon={UserCheck} tone="rose" hint="of all signups" className="animate-fade-up" style={stagger(3)} />
      </div>
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card pad={false} className="pt-5 xl:col-span-2">
          <DataTable rows={subs} columns={columns} rowKey={(s) => s.id} loading={loading} search={(s) => `${s.email} ${s.source}`} searchPlaceholder="Search email" pageSize={8}
            tabs={[{ key: "all", label: "All", match: () => true }, { key: "subscribed", label: "Subscribed", match: (s) => s.status === "subscribed" }, { key: "unsubscribed", label: "Unsubscribed", match: (s) => s.status === "unsubscribed" }]}
            empty={{ icon: Mail, title: "No subscribers yet", text: "Signups from the store footer appear here." }} />
        </Card>
        <Card>
          <CardHeader title="Where they signed up" subtitle="Active subscribers by source" />
          <Donut parts={sources} centerLabel="subscribers" size={168} />
          <ul className="mt-5 space-y-2.5">{sources.map((p) => <li key={p.name} className="flex items-center justify-between text-[13px]"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />{p.name}</span><b className="tabular-nums">{p.value}</b></li>)}</ul>
        </Card>
      </div>

      <Modal open={compose} onClose={() => setCompose(false)} title="Write a campaign" description="Sending will work once the email service is connected to Laravel." width="max-w-xl"
        footer={<div className="flex items-center justify-between gap-3"><span className="text-[12.5px] text-gs-muted">{num(audience)} recipients</span><div className="flex gap-2.5"><Button variant="secondary" onClick={() => setCompose(false)}>Cancel</Button><Button icon={<Send className="h-4 w-4" />} onClick={send}>Queue campaign</Button></div></div>}>
        <div className="space-y-4">
          <Field label="Audience"><Select value={draft.audience} onChange={(e) => setDraft({ ...draft, audience: e.target.value })}><option value="all">All subscribers</option><option>Footer form</option><option>Checkout</option><option>Sign-up</option></Select></Field>
          <Field label="Subject"><Input value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} placeholder="New festive arrivals are here" /></Field>
          <Field label="Message"><Textarea rows={6} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} placeholder="Write what shoppers should know." /></Field>
        </div>
      </Modal>
    </div>
  );
}
