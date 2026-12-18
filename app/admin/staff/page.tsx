"use client";

import { useState } from "react";
import { Check, MailPlus, MoreHorizontal, Pencil, ShieldCheck, Trash2, UserPlus, Users } from "lucide-react";
import { add, patch, remove, uid, useDb } from "@/lib/db";
import type { Staff } from "@/lib/types";
import { NOW, relTime } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader, StatCard } from "@/components/ui/Surface";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Field, Input, Select } from "@/components/ui/Form";
import { ConfirmDialog, Menu, Modal } from "@/components/ui/Overlay";
import { Badge, StatusBadge, useToast, useDemoLoading } from "@/components/ui/Feedback";
import { stagger } from "@/components/ui/Bits";
import { PersonCell, logAudit } from "@/components/admin2/helpers";

const ROLES: Staff["role"][] = ["Super admin", "Operations", "Support", "Finance", "Catalogue"];
const AREAS = ["Orders", "Sellers and buyers", "Products and catalogue", "Homepage content", "Payments and payouts", "Reports", "Support tickets", "Staff and settings"];
const MATRIX: Record<Staff["role"], boolean[]> = {
  "Super admin": [true, true, true, true, true, true, true, true],
  Operations: [true, true, false, false, false, true, true, false],
  Support: [true, false, false, false, false, false, true, false],
  Finance: [true, false, false, false, true, true, false, false],
  Catalogue: [false, false, true, true, false, false, false, false],
};
const ROLE_TONE = { "Super admin": "burgundy", Operations: "sky", Support: "pink", Finance: "green", Catalogue: "amber" } as const;

export default function StaffPage() {
  const db = useDb();
  const toast = useToast();
  const loading = useDemoLoading(450);
  const [modal, setModal] = useState<{ staff?: Staff; name: string; email: string; role: Staff["role"] } | null>(null);
  const [del, setDel] = useState<Staff | null>(null);

  const save = () => {
    if (!modal) return;
    const name = modal.name.trim(), email = modal.email.trim();
    if (!name || !/^\S+@\S+\.\S+$/.test(email)) { toast({ title: "Check the name and email", body: "Both are needed to send an invite.", tone: "error" }); return; }
    if (modal.staff) { patch("staff", modal.staff.id, { name, email, role: modal.role }); logAudit("Changed staff role", `${name} to ${modal.role}`); toast({ title: "Staff member updated", body: name }); }
    else { add("staff", { id: uid("s"), name, email, role: modal.role, status: "invited", lastSeen: new Date(NOW).toISOString() }); logAudit("Invited staff", email); toast({ title: "Invite sent", body: `${email} will get a link to set a password.` }); }
    setModal(null);
  };

  const columns: Column<Staff>[] = [
    { key: "name", header: "Team member", sortable: true, value: (s) => s.name, cell: (s) => <PersonCell name={s.name} sub={s.email} /> },
    { key: "role", header: "Role", sortable: true, value: (s) => s.role, cell: (s) => <Badge tone={ROLE_TONE[s.role]} dot={false}>{s.role}</Badge> },
    { key: "status", header: "Status", hide: "sm", cell: (s) => <StatusBadge status={s.status} /> },
    { key: "seen", header: "Last active", hide: "md", sortable: true, value: (s) => s.lastSeen, cell: (s) => <span className="text-gs-muted">{s.status === "invited" ? "Not joined yet" : relTime(s.lastSeen)}</span> },
    { key: "act", header: "", align: "right", cell: (s) => (
      <Menu label={`Actions for ${s.name}`} trigger={<span className="grid h-9 w-9 place-items-center rounded-xl hover:bg-gs-ivory"><MoreHorizontal className="h-5 w-5" /></span>}
        items={[{ label: "Edit role", icon: <Pencil className="h-4 w-4" />, onClick: () => setModal({ staff: s, name: s.name, email: s.email, role: s.role }) },
          ...(s.status === "invited" ? [{ label: "Resend invite", icon: <MailPlus className="h-4 w-4" />, onClick: () => toast({ title: "Invite sent again", body: s.email }) }] : []),
          { label: "Remove access", icon: <Trash2 className="h-4 w-4" />, danger: true, divider: true, onClick: () => setDel(s) }]} />
    ) },
  ];

  return (
    <div>
      <PageHeader title="Staff and roles" description="Who can sign in to this admin dashboard and what they can change." actions={<Button icon={<UserPlus className="h-4 w-4" />} onClick={() => setModal({ name: "", email: "", role: "Support" })}>Invite staff</Button>} />
      <div className="grid grid-cols-1 gap-4  sm:grid-cols-3">
        <StatCard label="Team members" value={db.staff.length} format={(n) => String(Math.round(n))} icon={Users} tone="pink" className="animate-fade-up" />
        <StatCard label="Active now" value={db.staff.filter((s) => s.status === "active").length} format={(n) => String(Math.round(n))} icon={ShieldCheck} tone="green" hint="have signed in" className="animate-fade-up" style={stagger(1)} />
        <StatCard label="Invites waiting" value={db.staff.filter((s) => s.status === "invited").length} format={(n) => String(Math.round(n))} icon={MailPlus} tone="amber" hint="not accepted yet" className="animate-fade-up" style={stagger(2)} />
      </div>
      <Card pad={false} className="mt-6 pt-5">
        <DataTable rows={db.staff} columns={columns} rowKey={(s) => s.id} loading={loading} search={(s) => `${s.name} ${s.email} ${s.role}`} searchPlaceholder="Search team" pageSize={8}
          filters={[{ key: "role", label: "Role", options: ROLES.map((r) => ({ value: r, label: r })), match: (s, v) => s.role === v }]} />
      </Card>

      <Card className="mt-6">
        <CardHeader title="What each role can do" subtitle="Access is checked by the server, not only hidden in the menu." />
        <div className="thin-scroll overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[13.5px]">
            <thead><tr className="border-b border-gs-line text-[12px] font-semibold text-gs-muted"><th className="py-2.5 pr-4">Area</th>{ROLES.map((r) => <th key={r} className="px-3 py-2.5 text-center">{r}</th>)}</tr></thead>
            <tbody>
              {AREAS.map((a, i) => (
                <tr key={a} className="border-b border-gs-line/70 last:border-0 hover:bg-gs-blush/30">
                  <td className="py-3 pr-4 font-medium">{a}</td>
                  {ROLES.map((r) => <td key={r} className="px-3 py-3 text-center">{MATRIX[r][i] ? <span className="mx-auto grid h-6 w-6 place-items-center rounded-full bg-gs-greenSoft text-gs-green"><Check className="h-3.5 w-3.5" strokeWidth={3} /></span> : <span className="text-gs-faint">–</span>}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.staff ? `Edit ${modal.staff.name}` : "Invite a team member"} description={modal?.staff ? undefined : "They will get an email with a link to set a password."}
        footer={<div className="flex justify-end gap-2.5"><Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button><Button onClick={save}>{modal?.staff ? "Save changes" : "Send invite"}</Button></div>}>
        {modal && (
          <div className="space-y-4">
            <Field label="Full name"><Input value={modal.name} onChange={(e) => setModal({ ...modal, name: e.target.value })} placeholder="Zoya Anwar" /></Field>
            <Field label="Work email"><Input type="email" value={modal.email} onChange={(e) => setModal({ ...modal, email: e.target.value })} placeholder="zoya@gulsera.example" /></Field>
            <Field label="Role" hint={`Can access: ${AREAS.filter((_, i) => MATRIX[modal.role][i]).join(", ")}`}><Select value={modal.role} onChange={(e) => setModal({ ...modal, role: e.target.value as Staff["role"] })}>{ROLES.map((r) => <option key={r}>{r}</option>)}</Select></Field>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} danger confirmLabel="Remove access" title={`Remove ${del?.name}?`} text="They will be signed out and can no longer open the admin dashboard. Their past actions stay in the audit log." onConfirm={() => { if (del) { remove("staff", del.id); logAudit("Removed staff", del.email); toast({ title: "Access removed", body: del.name }); } }} />
    </div>
  );
}
