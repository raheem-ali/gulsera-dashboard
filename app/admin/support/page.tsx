"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Inbox, LifeBuoy, Send } from "lucide-react";
import { patch, useDb } from "@/lib/db";
import type { Ticket } from "@/lib/types";
import { cn, fmtDate, fmtTime, NOW, relTime } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Surface";
import { SearchInput, Select, Textarea } from "@/components/ui/Form";
import { Badge, EmptyState, StatusBadge, useToast, useDemoLoading, Skeleton } from "@/components/ui/Feedback";
import { Avatar, stagger } from "@/components/ui/Bits";
import { logAudit } from "@/components/admin2/helpers";

type Tab = "open" | "pending" | "resolved" | "all";
const TABS: { key: Tab; label: string }[] = [{ key: "open", label: "Open" }, { key: "pending", label: "Waiting" }, { key: "resolved", label: "Resolved" }, { key: "all", label: "All" }];

export default function SupportPage() {
  const db = useDb();
  const { me } = useAuth();
  const toast = useToast();
  const loading = useDemoLoading(450);
  const [tab, setTab] = useState<Tab>("open");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const [mobileThread, setMobileThread] = useState(false);
  const [reply, setReply] = useState("");
  const end = useRef<HTMLDivElement>(null);

  const list = useMemo(() => db.tickets.filter((t) => (tab === "all" || t.status === tab) && `${t.subject} ${t.requester} ${t.id}`.toLowerCase().includes(q.toLowerCase())).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)), [db.tickets, tab, q]);
  const cur = db.tickets.find((t) => t.id === sel) ?? list[0] ?? null;
  const support = db.staff.filter((s) => s.role === "Support" || s.role === "Super admin");
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [cur?.id, cur?.messages.length]);

  const send = () => {
    if (!cur || !reply.trim()) return;
    const msg = { from: "support" as const, name: me!.name, text: reply.trim(), at: new Date(NOW).toISOString() };
    patch("tickets", cur.id, (t) => ({ messages: [...t.messages, msg], status: (t.status === "resolved" ? "resolved" : "pending") as "resolved" | "pending", assignee: t.assignee }));
    logAudit("Replied to ticket", cur.id);
    setReply("");
    toast({ title: "Reply sent", body: `${cur.requester} will get it by email.` });
  };
  const set = (t: Ticket, change: Partial<Ticket>, label: string) => { patch("tickets", t.id, change); logAudit(label, t.id); toast({ title: label, body: t.id }); };
  const count = (k: Tab) => (k === "all" ? db.tickets.length : db.tickets.filter((t) => t.status === k).length);

  return (
    <div>
      <PageHeader title="Support" description="Questions from shoppers and sellers. Replies go to their email and show in their dashboard." />
      <Card pad={false} className="overflow-hidden">
        <div className="grid grid-cols-1 min-h-[620px]  lg:grid-cols-[380px_1fr]">
          <div className={cn("flex flex-col border-gs-line lg:border-r", mobileThread && "hidden lg:flex")}>
            <div className="space-y-3 border-b border-gs-line p-4">
              <SearchInput value={q} onChange={setQ} placeholder="Search tickets" />
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
                {TABS.map((t) => (
                  <button key={t.key} onClick={() => setTab(t.key)} aria-pressed={tab === t.key} className={cn("flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition", tab === t.key ? "border-gs-pink bg-gs-blush text-gs-pink" : "border-gs-border text-gs-muted hover:border-gs-ink hover:text-gs-ink")}>{t.label}<span className="text-[11px] font-semibold">{count(t.key)}</span></button>
                ))}
              </div>
            </div>
            <ul className="thin-scroll flex-1 overflow-y-auto">
              {loading && Array.from({ length: 5 }, (_, i) => <li key={i} className="border-b border-gs-line/70 p-4"><Skeleton className="mb-2 h-4 w-2/3" /><Skeleton className="h-3 w-1/2" /></li>)}
              {!loading && list.length === 0 && <li><EmptyState icon={Inbox} title="Inbox is clear" text="No tickets match this view." /></li>}
              {!loading && list.map((t, i) => {
                const on = cur?.id === t.id;
                return (
                  <li key={t.id} className="animate-fade-in" style={stagger(i, 30)}>
                    <button onClick={() => { setSel(t.id); setMobileThread(true); }} className={cn("flex w-full gap-3 border-b border-gs-line/70 p-4 text-left transition", on ? "bg-gs-blush/60" : "hover:bg-gs-blush/30")}>
                      <Avatar name={t.requester} size={38} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2"><span className="truncate text-[13.5px] font-semibold">{t.subject}</span><span className="shrink-0 text-[11.5px] text-gs-faint">{relTime(t.createdAt)}</span></span>
                        <span className="mt-0.5 block truncate text-[12.5px] text-gs-muted">{t.requester} · {t.topic}</span>
                        <span className="mt-2 flex items-center gap-1.5"><StatusBadge status={t.status} label={t.status === "pending" ? "Waiting" : undefined} /><Badge tone={t.role === "seller" ? "burgundy" : "sky"} dot={false}>{t.role === "seller" ? "Seller" : "Shopper"}</Badge>{t.priority === "high" && <Badge tone="red" dot={false}>High</Badge>}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className={cn("flex min-w-0 flex-col", !mobileThread && "hidden lg:flex")}>
            {!cur ? <EmptyState icon={LifeBuoy} title="Pick a ticket" text="Select a conversation on the left to read and reply." /> : (
              <>
                <div className="border-b border-gs-line p-4 md:p-5">
                  <button onClick={() => setMobileThread(false)} className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-gs-pink lg:hidden"><ArrowLeft className="h-4 w-4" />All tickets</button>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0"><h2 className="text-[17px] font-semibold tracking-tight">{cur.subject}</h2><p className="mt-0.5 text-[13px] text-gs-muted">{cur.id} · {cur.requester} · opened {fmtDate(cur.createdAt)}{cur.orderId && <> · <Link href={`/admin/orders/${cur.orderId}`} className="font-semibold text-gs-pink hover:underline">{cur.orderId}</Link></>}</p></div>
                    {cur.status !== "resolved" ? <Button size="sm" variant="soft" onClick={() => set(cur, { status: "resolved" }, "Ticket resolved")}>Mark resolved</Button> : <Button size="sm" variant="secondary" onClick={() => set(cur, { status: "open" }, "Ticket reopened")}>Reopen</Button>}
                  </div>
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <label className="block"><span className="mb-1 block text-[12px] font-medium text-gs-muted">Status</span><Select value={cur.status} onChange={(e) => set(cur, { status: e.target.value as Ticket["status"] }, "Status changed")} className="!h-10 text-[13px]"><option value="open">Open</option><option value="pending">Waiting for requester</option><option value="resolved">Resolved</option></Select></label>
                    <label className="block"><span className="mb-1 block text-[12px] font-medium text-gs-muted">Priority</span><Select value={cur.priority} onChange={(e) => set(cur, { priority: e.target.value as Ticket["priority"] }, "Priority changed")} className="!h-10 text-[13px]"><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option></Select></label>
                    <label className="block"><span className="mb-1 block text-[12px] font-medium text-gs-muted">Assigned to</span><Select value={cur.assignee ?? ""} onChange={(e) => set(cur, { assignee: e.target.value || undefined }, "Ticket assigned")} className="!h-10 text-[13px]"><option value="">Unassigned</option>{support.map((s) => <option key={s.id}>{s.name}</option>)}{cur.assignee && !support.some((s) => s.name === cur.assignee) && <option>{cur.assignee}</option>}</Select></label>
                  </div>
                </div>
                <div className="thin-scroll flex-1 space-y-4 overflow-y-auto bg-gs-canvas/50 p-4 md:p-5">
                  {cur.messages.map((m, i) => {
                    const me = m.from === "support";
                    return (
                      <div key={i} className={cn("flex gap-3", me && "flex-row-reverse")}>
                        <Avatar name={m.name} size={34} />
                        <div className={cn("max-w-[78%] rounded-2xl px-4 py-3 text-[13.5px] leading-relaxed shadow-card", me ? "rounded-tr-md bg-gradient-to-br from-[#E8246E] to-gs-pink text-white" : "rounded-tl-md bg-white text-gs-ink")}>
                          <p>{m.text}</p>
                          <p className={cn("mt-1.5 text-[11px]", me ? "text-white/75" : "text-gs-faint")}>{m.name} · {fmtDate(m.at, { day: "numeric", month: "short" })}, {fmtTime(m.at)}</p>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={end} />
                </div>
                <div className="border-t border-gs-line p-4">
                  <Textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={3} placeholder={`Reply to ${cur.requester}`} aria-label="Reply" onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") send(); }} />
                  <div className="mt-3 flex items-center justify-between gap-3"><span className="text-[12px] text-gs-muted">Press Ctrl and Enter to send</span><Button icon={<Send className="h-4 w-4" />} onClick={send} disabled={!reply.trim()}>Send reply</Button></div>
                </div>
              </>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
