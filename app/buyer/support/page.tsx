"use client";

import { useMemo, useState } from "react";
import { ChevronDown, LifeBuoy, MessageSquare, Plus, Send } from "lucide-react";
import { add, patch, uid, useDb } from "@/lib/db";
import { ME } from "@/lib/data/mock";
import type { Ticket } from "@/lib/types";
import { NOW, cn, fmtDate, fmtTime, relTime } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader } from "@/components/ui/Surface";
import { Drawer, Modal } from "@/components/ui/Overlay";
import { Field, Input, Select, Textarea } from "@/components/ui/Form";
import { EmptyState, Skeleton, StatusBadge, useDemoLoading, useToast } from "@/components/ui/Feedback";
import { Avatar, stagger } from "@/components/ui/Bits";
import { useMyOrders } from "@/components/buyer/parts";

const ME_NAME = "Ayesha Malik";
const TOPICS = ["Delivery", "Returns", "Payments", "Offers", "My account", "Something else"];
const FAQ = [
  { q: "When will my order arrive?", a: "Each shop ships its own items, so parcels from different shops can arrive on different days. Delivery usually takes 2 to 6 days depending on your city. Open the order to see the courier and tracking number once it ships." },
  { q: "How does cash on delivery work?", a: "Pay the courier in cash when your parcel arrives. Some orders can also be paid by card on delivery. You never pay anything online." },
  { q: "How do I return or exchange something?", a: "Open the order, choose Request return on the delivered item, and tell the shop what went wrong. You have 7 days from delivery. The shop approves the request, collects the parcel and refunds you." },
  { q: "Why are there separate delivery charges?", a: "Every shop sets its own delivery charge for each city. If you buy from two shops in one cart, each shop's charge is added once." },
];

export default function BuyerSupport() {
  const db = useDb();
  const toast = useToast();
  const loading = useDemoLoading(450);
  const orders = useMyOrders();
  const mine = useMemo(() => db.tickets.filter((t) => t.role === "buyer" && t.requester === ME_NAME), [db.tickets]);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = mine.find((t) => t.id === openId) ?? null;
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState({ subject: "", topic: TOPICS[0], orderId: "", text: "" });
  const [err, setErr] = useState<Record<string, string>>({});
  const [reply, setReply] = useState("");
  const [faq, setFaq] = useState<number | null>(0);

  const create = () => {
    const e: Record<string, string> = {};
    if (!draft.subject.trim()) e.subject = "Give your question a short title";
    if (draft.text.trim().length < 10) e.text = "Tell us a little more so we can help";
    setErr(e);
    if (Object.keys(e).length) return;
    const id = `TK-${520 + db.tickets.length}`;
    add("tickets", { id, subject: draft.subject.trim(), topic: draft.topic, role: "buyer", requester: ME_NAME, orderId: draft.orderId || undefined, status: "open", priority: "normal", createdAt: new Date(NOW).toISOString(), messages: [{ from: "customer", name: ME_NAME, text: draft.text.trim(), at: new Date(NOW).toISOString() }] } as Ticket);
    toast({ title: "Question sent", body: `Ticket ${id}. We usually reply within a day.` });
    setCreating(false);
    setDraft({ subject: "", topic: TOPICS[0], orderId: "", text: "" });
    setOpenId(id);
  };
  const send = () => {
    if (!open || !reply.trim()) return;
    patch("tickets", open.id, (t) => ({ status: "open" as const, messages: [...t.messages, { from: "customer" as const, name: ME_NAME, text: reply.trim(), at: new Date(NOW).toISOString() }] }));
    setReply("");
    toast({ title: "Reply sent" });
  };

  return (
    <div>
      <PageHeader title="Support" description="Questions about an order, a refund or your account. We read every message." actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => { setErr({}); setCreating(true); }}>Ask a question</Button>} />

      <div className="grid grid-cols-1 gap-6  xl:grid-cols-5">
        <Card className="xl:col-span-3" pad={false}>
          <div className="p-5 pb-3 md:p-6 md:pb-3"><CardHeader className="!mb-0" title="Your conversations" subtitle={`${mine.length} ticket${mine.length === 1 ? "" : "s"}`} /></div>
          {loading ? <div className="space-y-3 p-5">{[0, 1].map((i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div> : mine.length === 0 ? (
            <EmptyState icon={LifeBuoy} title="No questions yet" text="When you contact us, your conversation will appear here." action={<Button onClick={() => setCreating(true)}>Ask a question</Button>} />
          ) : (
            <ul className="divide-y divide-gs-line/70">
              {mine.map((t, i) => (
                <li key={t.id} style={stagger(i, 60)} className="animate-fade-up">
                  <button onClick={() => setOpenId(t.id)} className="flex w-full items-start gap-3.5 px-5 py-4 text-left transition hover:bg-gs-blush/30 md:px-6">
                    <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gs-blush text-gs-pink"><MessageSquare className="h-[18px] w-[18px]" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2"><span className="truncate text-[14.5px] font-semibold">{t.subject}</span><StatusBadge status={t.status} /></span>
                      <span className="mt-0.5 line-clamp-1 block text-[13px] text-gs-muted">{t.messages[t.messages.length - 1].text}</span>
                      <span className="mt-1 block text-[12px] text-gs-faint">{t.id} · {t.topic}{t.orderId ? ` · Order ${t.orderId}` : ""} · {relTime(t.messages[t.messages.length - 1].at)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title="Quick answers" subtitle="Most questions are answered here" />
          <ul className="-mx-1 space-y-1">
            {FAQ.map((f, i) => {
              const on = faq === i;
              return (
                <li key={f.q} className="rounded-2xl">
                  <button onClick={() => setFaq(on ? null : i)} aria-expanded={on} className="flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-3 text-left text-[14px] font-medium transition hover:bg-gs-blush/40">
                    {f.q}<ChevronDown className={cn("h-4 w-4 shrink-0 text-gs-muted transition duration-300", on && "rotate-180 text-gs-pink")} />
                  </button>
                  <div className={cn("grid transition-[grid-template-rows] duration-300 ease-out", on ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}><div className="overflow-hidden"><p className="px-3 pb-3 text-[13.5px] leading-relaxed text-gs-muted">{f.a}</p></div></div>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <Modal open={creating} onClose={() => setCreating(false)} title="Ask a question" description="Pick the topic and, if it is about an order, choose it so we can look it up."
        footer={<div className="flex justify-end gap-2.5"><Button variant="secondary" onClick={() => setCreating(false)}>Cancel</Button><Button icon={<Send className="h-4 w-4" />} onClick={create}>Send question</Button></div>}>
        <div className="grid grid-cols-1 gap-4  sm:grid-cols-2">
          <Field label="Title" error={err.subject} className="sm:col-span-2"><Input value={draft.subject} onChange={(e: { target: { value: string } }) => setDraft({ ...draft, subject: e.target.value })} placeholder="For example, my parcel has not moved for 3 days" /></Field>
          <Field label="Topic"><Select value={draft.topic} onChange={(e: { target: { value: string } }) => setDraft({ ...draft, topic: e.target.value })}>{TOPICS.map((t) => <option key={t}>{t}</option>)}</Select></Field>
          <Field label="Order (optional)"><Select value={draft.orderId} onChange={(e: { target: { value: string } }) => setDraft({ ...draft, orderId: e.target.value })}><option value="">Not about an order</option>{orders.map((o) => <option key={o.id} value={o.id}>{o.id} · {fmtDate(o.createdAt, { day: "numeric", month: "short" })}</option>)}</Select></Field>
          <Field label="Message" error={err.text} className="sm:col-span-2"><Textarea value={draft.text} onChange={(e: { target: { value: string } }) => setDraft({ ...draft, text: e.target.value })} placeholder="Tell us what happened and what you would like us to do." /></Field>
        </div>
      </Modal>

      <Drawer open={!!open} onClose={() => setOpenId(null)} title={open?.subject ?? ""} subtitle={open ? <span className="flex flex-wrap items-center gap-2">{open.id}<StatusBadge status={open.status} />{open.orderId && <span>Order {open.orderId}</span>}</span> : undefined}
        footer={open && open.status !== "resolved" ? (
          <div className="flex items-end gap-2.5"><Textarea value={reply} onChange={(e: { target: { value: string } }) => setReply(e.target.value)} placeholder="Write a reply" className="!min-h-[48px] flex-1" rows={2} /><Button icon={<Send className="h-4 w-4" />} onClick={send} disabled={!reply.trim()}>Send</Button></div>
        ) : open ? <p className="text-center text-[13px] text-gs-muted">This question is resolved. Ask a new one if you still need help.</p> : undefined}>
        {open && (
          <ol className="space-y-5">
            {open.messages.map((m, i) => {
              const mineMsg = m.from === "customer";
              return (
                <li key={i} className={cn("flex gap-3", mineMsg && "flex-row-reverse")}>
                  <Avatar name={m.name} size={34} />
                  <div className={cn("max-w-[82%]", mineMsg && "text-right")}>
                    <p className="text-[12px] text-gs-muted"><b className="font-semibold text-gs-ink">{mineMsg ? "You" : m.name}</b> · {fmtDate(m.at, { day: "numeric", month: "short" })}, {fmtTime(m.at)}</p>
                    <p className={cn("mt-1 inline-block whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-left text-[13.5px] leading-relaxed", mineMsg ? "rounded-tr-md bg-gs-pink text-white" : "rounded-tl-md bg-gs-ivory text-gs-ink")}>{m.text}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </Drawer>
    </div>
  );
}
