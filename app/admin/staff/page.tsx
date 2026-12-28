"use client";

import { useState } from "react";
import { Check, Copy, KeyRound, MailPlus, MoreHorizontal, Pencil, ShieldCheck, Trash2, UserPlus, Users } from "lucide-react";
import { ME, patch, remove, useDb } from "@/lib/db";
import { api } from "@/lib/api";
import { useRoles } from "@/lib/roles";
import { loadLive } from "@/lib/live";
import type { Staff } from "@/lib/types";
import { relTime } from "@/lib/utils";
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
const AREA_KEYS = ["orders", "users", "products", "homepage", "payments", "reports", "support", "staff"];
const STAFF_KEY: Record<Staff["role"], string> = { "Super admin": "super_admin", Operations: "operations", Support: "support", Finance: "finance", Catalogue: "catalogue" };

// Random 14 characters, without look-alikes such as 0/O and 1/l.
const newPassword = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$%";
  return Array.from(crypto.getRandomValues(new Uint32Array(14)), (n) => chars[n % chars.length]).join("");
};

const ROLE_TONE = { "Super admin": "burgundy", Operations: "sky", Support: "pink", Finance: "green", Catalogue: "amber" } as const;

export default function StaffPage() {
  const db = useDb();
  const toast = useToast();
  const loading = useDemoLoading(450);
  const [modal, setModal] = useState<{ staff?: Staff; name: string; email: string; role: Staff["role"]; password: string } | null>(null);
  const [del, setDel] = useState<Staff | null>(null);
  const [creds, setCreds] = useState<{ name: string; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [roles, setRoles] = useRoles();
  const [draft, setDraft] = useState<Record<string, string[]> | null>(null);
  const matrix = draft ?? roles?.matrix ?? {};
  const canEdit = !!roles?.mine.includes("staff");
  const has = (r: Staff["role"], key: string) => r === "Super admin" || !!matrix[STAFF_KEY[r]]?.includes(key);
  const toggle = (r: Staff["role"], key: string) => {
    const k = STAFF_KEY[r], list = matrix[k] ?? [];
    setDraft({ ...matrix, [k]: list.includes(key) ? list.filter((x) => x !== key) : [...list, key] });
  };
  const saveRoles = async () => {
    try {
      setRoles(await api("PUT", "/admin/roles", { matrix: draft }));
      setDraft(null);
      toast({ title: "Permissions saved" });
    } catch (e) { toast({ title: "Could not save", body: e instanceof Error ? e.message : "Try again.", tone: "error" }); }
  };

  const save = async () => {
    if (!modal || busy) return;
    const name = modal.name.trim(), email = modal.email.trim(), password = modal.password.trim();
    if (!name || !/^\S+@\S+\.\S+$/.test(email)) { toast({ title: "Check the name and email", body: "Both are needed to sign in.", tone: "error" }); return; }
    if ((!modal.staff || password) && password.length < 10) { toast({ title: "Password is too short", body: "Use at least 10 characters.", tone: "error" }); return; }
    setBusy(true);
    try {
      // Wait for the server, so login details are only shown for an account that was really saved.
      const body = { name, email, admin_role: STAFF_KEY[modal.role], ...(password ? { password } : {}) };
      if (modal.staff) await api("PATCH", `/admin/staff/${modal.staff.id}`, body);
      else await api("POST", "/admin/staff", body);
      setModal(null);
      if (password) setCreds({ name, text: `Sign in: ${window.location.origin}/login\nEmail: ${email}\nPassword: ${password}` });
      else toast({ title: "Staff member updated", body: name });
      await loadLive(ME.role);
    } catch (e) {
      toast({ title: "Could not save", body: e instanceof Error ? e.message : "Try again.", tone: "error" });
    } finally { setBusy(false); }
  };

  const copy = () => {
    if (!creds) return;
    const failed = () => toast({ title: "Could not copy", body: "Select the text and copy it yourself.", tone: "error" });
    if (!navigator.clipboard) return failed();
    navigator.clipboard.writeText(creds.text).then(() => toast({ title: "Login details copied" }), failed);
  };

  const columns: Column<Staff>[] = [
    { key: "name", header: "Team member", sortable: true, value: (s) => s.name, cell: (s) => <PersonCell name={s.name} sub={s.email} /> },
    { key: "role", header: "Role", sortable: true, value: (s) => s.role, cell: (s) => <Badge tone={ROLE_TONE[s.role]} dot={false}>{s.role}</Badge> },
    { key: "status", header: "Status", hide: "sm", cell: (s) => <StatusBadge status={s.status} /> },
    { key: "seen", header: "Last active", hide: "md", sortable: true, value: (s) => s.lastSeen, cell: (s) => <span className="text-gs-muted">{s.status === "invited" ? "Not joined yet" : relTime(s.lastSeen)}</span> },
    { key: "act", header: "", align: "right", cell: (s) => (
      <Menu label={`Actions for ${s.name}`} trigger={<span className="grid h-9 w-9 place-items-center rounded-xl hover:bg-gs-ivory"><MoreHorizontal className="h-5 w-5" /></span>}
        items={[{ label: "Edit role", icon: <Pencil className="h-4 w-4" />, onClick: () => setModal({ staff: s, name: s.name, email: s.email, role: s.role, password: "" }) },
          { label: "Set new password", icon: <KeyRound className="h-4 w-4" />, onClick: () => setModal({ staff: s, name: s.name, email: s.email, role: s.role, password: newPassword() }) },
          { label: "Remove access", icon: <Trash2 className="h-4 w-4" />, danger: true, divider: true, onClick: () => setDel(s) }]} />
    ) },
  ];

  return (
    <div>
      <PageHeader title="Staff and roles" description="Who can sign in to this admin dashboard and what they can change." actions={<Button icon={<UserPlus className="h-4 w-4" />} onClick={() => setModal({ name: "", email: "", role: "Support", password: newPassword() })}>Create user</Button>} />
      <div className="grid grid-cols-1 gap-4  sm:grid-cols-3">
        <StatCard label="Team members" value={db.staff.length} format={(n) => String(Math.round(n))} icon={Users} tone="pink" className="animate-fade-up" />
        <StatCard label="Active now" value={db.staff.filter((s) => s.status === "active").length} format={(n) => String(Math.round(n))} icon={ShieldCheck} tone="green" hint="have signed in" className="animate-fade-up" style={stagger(1)} />
        <StatCard label="Cannot sign in yet" value={db.staff.filter((s) => s.status === "invited").length} format={(n) => String(Math.round(n))} icon={MailPlus} tone="amber" hint="set a password for them" className="animate-fade-up" style={stagger(2)} />
      </div>
      <Card pad={false} className="mt-6 pt-5">
        <DataTable rows={db.staff} columns={columns} rowKey={(s) => s.id} loading={loading} search={(s) => `${s.name} ${s.email} ${s.role}`} searchPlaceholder="Search team" pageSize={8}
          filters={[{ key: "role", label: "Role", options: ROLES.map((r) => ({ value: r, label: r })), match: (s, v) => s.role === v }]} />
      </Card>

      <Card className="mt-6">
        <CardHeader title="What each role can do" subtitle="Click a box to allow or block, then save. Staff and settings is always super admin only." action={draft && <Button onClick={saveRoles}>Save permissions</Button>} />
        <div className="thin-scroll overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[13.5px]">
            <thead><tr className="border-b border-gs-line text-[12px] font-semibold text-gs-muted"><th className="py-2.5 pr-4">Area</th>{ROLES.map((r) => <th key={r} className="px-3 py-2.5 text-center">{r}</th>)}</tr></thead>
            <tbody>
              {AREAS.map((a, i) => (
                <tr key={a} className="border-b border-gs-line/70 last:border-0 hover:bg-gs-blush/30">
                  <td className="py-3 pr-4 font-medium">{a}</td>
                  {ROLES.map((r) => <td key={r} className="px-3 py-3 text-center"><input type="checkbox" className="h-5 w-5 accent-green-600" aria-label={`${r}: ${a}`} checked={has(r, AREA_KEYS[i])} disabled={!canEdit || r === "Super admin" || AREA_KEYS[i] === "staff"} onChange={() => toggle(r, AREA_KEYS[i])} /></td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.staff ? `Edit ${modal.staff.name}` : "Create a team member"} description={modal?.staff ? undefined : "No email is sent. Copy the login details and share them privately."}
        footer={<div className="flex justify-end gap-2.5"><Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button><Button onClick={save} loading={busy}>{modal?.staff ? "Save changes" : "Create user"}</Button></div>}>
        {modal && (
          <div className="space-y-4">
            <Field label="Full name"><Input value={modal.name} onChange={(e) => setModal({ ...modal, name: e.target.value })} placeholder="Zoya Anwar" /></Field>
            <Field label="Work email"><Input type="email" value={modal.email} onChange={(e) => setModal({ ...modal, email: e.target.value })} placeholder="name@company.com" /></Field>
            <Field label="Role" hint={`Can access: ${AREAS.filter((_, i) => has(modal.role, AREA_KEYS[i])).join(", ")}`}><Select value={modal.role} onChange={(e) => setModal({ ...modal, role: e.target.value as Staff["role"] })}>{ROLES.map((r) => <option key={r}>{r}</option>)}</Select></Field>
            <Field label={modal.staff ? "New password" : "Password"} hint={modal.staff ? "Leave empty to keep the current one." : "At least 10 characters."}><Input value={modal.password} autoComplete="off" onChange={(e) => setModal({ ...modal, password: e.target.value })} /></Field>
            <Button variant="secondary" icon={<KeyRound className="h-4 w-4" />} onClick={() => setModal({ ...modal, password: newPassword() })}>Generate password</Button>
          </div>
        )}
      </Modal>
      <Modal open={!!creds} onClose={() => setCreds(null)} title={`Login details for ${creds?.name}`} description="Copy these now. The password cannot be shown again."
        footer={<div className="flex justify-end gap-2.5"><Button variant="secondary" onClick={() => setCreds(null)}>Done</Button><Button icon={<Copy className="h-4 w-4" />} onClick={copy}>Copy</Button></div>}>
        <pre className="select-all whitespace-pre-wrap break-all rounded-xl bg-gs-ivory p-4 text-[13.5px]">{creds?.text}</pre>
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} danger confirmLabel="Remove access" title={`Remove ${del?.name}?`} text="They will be signed out and can no longer open the admin dashboard. Their past actions stay in the audit log." onConfirm={() => { if (del) { remove("staff", del.id); logAudit("Removed staff", del.email); toast({ title: "Access removed", body: del.name }); } }} />
    </div>
  );
}
