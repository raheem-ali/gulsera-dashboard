"use client";

import { useEffect, useState } from "react";
import { LifeBuoy, Plus, Send } from "lucide-react";
import { add, patch, uid } from "@/lib/db";
import { NOW, fmtDate, fmtTime, relTime } from "@/lib/utils";
import type { Ticket } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Surface";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Field, Input, Select, Textarea } from "@/components/ui/Form";
import { Drawer, Modal } from "@/components/ui/Overlay";
import { StatusBadge, useDemoLoading, useToast } from "@/components/ui/Feedback";
import { Avatar } from "@/components/ui/Bits";
import { useMine } from "@/components/seller/common";

const TOPICS = ["Payouts", "Orders", "Catalogue", "Delivery", "Returns", "Seller help", "Other"];
let seeded = false;

export default function SellerSupport() {
  const { db, seller } = useMine();
  const toast = useToast();
  const loading = useDemoLoading(450);
  const mine = db.tickets.filter((t) => t.role === "seller" && t.requester === seller.name);
  const [open, setOpen] = useState<string | null>(null);
  const [create, setCreate] = useState(false);
  const [reply, setReply] = useState("");
  const [f, setF] = useState({ subject: "", topic: "Orders", text: "" });
  const cur = mine.find((t) => t.id === open);

  // Demo only: give this shop one conversation so the inbox is not empty on first visit.
  useEffect(() => {
    if (seeded || mine.length) return;
    seeded = true;
    const at = new Date(NOW - 0.6 * 86_400_000).toISOString();
    add("tickets", { id: "TK-505", subject: "When is the next payout?", topic: "Payouts", role: "seller", requester: seller.name, status: "pending", priority: "normal", createdAt: at, assignee: "Sidra (Support)", messages: [{ from: "customer", name: seller.ownerName, text: "Our festive orders were delivered last week. When will they be in the next payout?", at }, { from: "support", name: "Sidra (Support)", text: "Delivered orders are added to the payout run on the 31st. You can also request one from Earnings.", at: new Date(NOW - 0.4 * 86_400_000).toISOString() }] });
  }, [mine.length, seller.name, seller.ownerName]);

  const submit = () => {
    if (!f.subject.trim() || !f.text.trim()) return;
    const at = new Date(NOW).toISOString();
    add("tickets", { id: uid("TK-"), subject: f.subject.trim(), topic: f.topic, role: "seller", requester: seller.name, status: "open", priority: "normal", createdAt: at, messages: [{ from: "customer", name: seller.ownerName, text: f.text.trim(), at }] });
    toast({ title: "Ticket sent", body: "Our team usually replies within a few hours." });
    setCreate(false); setF({ subject: "", topic: "Orders", text: "" });
  };
  const send = () => {
    if (!cur || !reply.trim()) return;
    patch("tickets", cur.id, { status: "open", messages: [...cur.messages, { from: "customer", name: seller.ownerName, text: reply.trim(), at: new Date(NOW).toISOString() }] });
    setReply(""); toast({ title: "Reply sent" });
  };

  const cols: Column<Ticket>[] = [
    { key: "s", header: "Subject", cell: (t) => <div><p className="font-medium">{t.subject}</p><p className="text-[12px] text-gs-muted">{t.id} · {t.topic}</p></div> },
    { key: "u", header: "Last update", hide: "md", sortable: true, value: (t) => t.messages[t.messages.length - 1].at, cell: (t) => relTime(t.messages[t.messages.length - 1].at) },
    { key: "st", header: "Status", cell: (t) => <StatusBadge status={t.status} /> },
  ];

  return (
    <div>
      <PageHeader title="Support" description="Ask Gulsera about payouts, orders or your catalogue." actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => setCreate(true)}>New ticket</Button>} />
      <Card pad={false} className="pt-5 md:pt-6">
        <DataTable rows={mine} rowKey={(t) => t.id} columns={cols} loading={loading} onRowClick={(t) => setOpen(t.id)} search={(t) => `${t.id} ${t.subject}`} searchPlaceholder="Search tickets" initialSort={{ key: "u", dir: -1 }}
          tabs={[{ key: "all", label: "All", match: () => true }, { key: "open", label: "Open", match: (t) => t.status !== "resolved" }, { key: "done", label: "Resolved", match: (t) => t.status === "resolved" }]}
          empty={{ icon: LifeBuoy, title: "No tickets", text: "Need a hand? Start a ticket and we will get back to you.", action: <Button size="sm" onClick={() => setCreate(true)}>New ticket</Button> }} />
      </Card>

      <Drawer open={!!cur} onClose={() => setOpen(null)} title={cur?.subject ?? ""} subtitle={cur ? `${cur.id} · ${fmtDate(cur.createdAt)}` : undefined}
        footer={cur && <div className="flex items-end gap-2.5"><Textarea aria-label="Your reply" rows={2} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Write a reply" className="min-h-[56px]" /><Button onClick={send} disabled={!reply.trim()} icon={<Send className="h-4 w-4" />} className="shrink-0">Send</Button></div>}>
        {cur && <ul className="space-y-4">{cur.messages.map((m, i) => (
          <li key={i} className={`flex gap-3 ${m.from === "customer" ? "flex-row-reverse" : ""}`}><Avatar name={m.name} size={34} /><div className={`max-w-[80%] rounded-2xl px-4 py-3 text-[13.5px] leading-relaxed ${m.from === "customer" ? "bg-gs-pink text-white" : "bg-gs-ivory"}`}><p>{m.text}</p><p className={`mt-1 text-[11px] ${m.from === "customer" ? "text-white/70" : "text-gs-muted"}`}>{m.name} · {fmtTime(m.at)}</p></div></li>
        ))}</ul>}
      </Drawer>

      <Modal open={create} onClose={() => setCreate(false)} title="New support ticket"
        footer={<div className="flex justify-end gap-2.5"><Button variant="secondary" onClick={() => setCreate(false)}>Cancel</Button><Button onClick={submit} disabled={!f.subject.trim() || !f.text.trim()}>Send ticket</Button></div>}>
        <div className="space-y-4">
          <Field label="Topic"><Select value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })}>{TOPICS.map((t) => <option key={t}>{t}</option>)}</Select></Field>
          <Field label="Subject"><Input value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} placeholder="What do you need help with?" /></Field>
          <Field label="Details"><Textarea value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} placeholder="Include order numbers if you have them" /></Field>
        </div>
      </Modal>
    </div>
  );
}
