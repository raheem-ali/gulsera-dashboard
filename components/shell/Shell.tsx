"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, ChevronDown, ChevronRight, ExternalLink, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Search, Settings, Sparkles, X } from "lucide-react";
import type { Role } from "@/lib/types";
import { useAuth } from "@/lib/auth";
import { ME, markLoaded, markNoticesRead, useDb, useLoaded } from "@/lib/db";
import { loadLive } from "@/lib/live";
import { cn, relTime, SITE_URL } from "@/lib/utils";
import { sellerStats } from "@/lib/derive";
import { navFor, ROLE_LABEL, type NavGroup } from "./nav";
import { Avatar } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { BrandPanel } from "@/components/ui/Surface";
import { Ring } from "@/components/charts/Charts";
import { CommandPalette } from "./CommandPalette";
import { Skeleton } from "@/components/ui/Feedback";

/** Short, true notes for the top strip, worked out from the live data. Empty means no strip. */
function useStrip(role: Role): string[] {
  const db = useDb();
  const n = (k: number, one: string, many: string) => (k ? [`${k} ${k === 1 ? one : many}`] : []);
  if (role === "admin") return [
    ...n(db.sellers.filter((s) => s.status === "pending").length, "seller application is waiting for review", "seller applications are waiting for review"),
    ...n(db.products.filter((p) => p.status === "pending").length, "product is waiting for review", "products are waiting for review"),
    ...n(db.returns.filter((r) => r.status === "requested").length, "return request needs a decision", "return requests need a decision"),
    ...n(db.tickets.filter((t) => t.status === "open").length, "support ticket is open", "support tickets are open"),
  ];
  if (role === "seller") return [
    ...n(db.orders.flatMap((o) => o.subs).filter((s) => s.seller === ME.seller && s.status === "placed").length, "new order is waiting for you to confirm", "new orders are waiting for you to confirm"),
    ...n(db.returns.filter((r) => r.seller === ME.seller && r.status === "requested").length, "return request needs a reply", "return requests need a reply"),
    ...n(db.products.filter((p) => p.seller === ME.seller && p.status === "active" && p.stock > 0 && p.stock <= 5).length, "product is low on stock", "products are low on stock"),
  ];
  return [
    ...n(db.orders.flatMap((o) => o.subs).filter((s) => ["confirmed", "packed", "shipped"].includes(s.status)).length, "parcel is on its way to you", "parcels are on their way to you"),
    ...n(db.tickets.filter((t) => t.status === "open").length, "support conversation is open", "support conversations are open"),
  ];
}

function Strip({ role }: { role: Role }) {
  const lines = useStrip(role);
  const [i, setI] = useState(0);
  useEffect(() => { if (lines.length < 2) return; const t = setInterval(() => setI((k) => k + 1), 4200); return () => clearInterval(t); }, [lines.length]);
  if (!lines.length) return null;
  return (
    <div className="no-print flex h-8 items-center justify-center overflow-hidden bg-gs-burgundy px-4 text-[12px] text-white">
      <span key={i % lines.length} className="flex animate-fade-up items-center gap-2 font-medium"><Sparkles className="h-3.5 w-3.5 text-gs-blushDeep" />{lines[i % lines.length]}</span>
    </div>
  );
}

function isActive(path: string, href: string, role: Role) {
  if (href === `/${role}`) return path === href;
  return path === href || path.startsWith(href + "/");
}

function NavList({ groups, role, collapsed, onNavigate }: { groups: NavGroup[]; role: Role; collapsed: boolean; onNavigate?: () => void }) {
  const path = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { for (const g of groups) for (const it of g.items) if (it.children && isActive(path, it.href, role)) setOpen(it.href); }, [path, groups, role]);
  return (
    <nav aria-label="Dashboard" className="thin-scroll flex-1 overflow-y-auto px-3 pb-3">
      {groups.map((g) => (
        <div key={g.title} className="mt-4 first:mt-1">
          <p className={cn("mb-1.5 px-3 text-[11.5px] font-semibold text-gs-faint", collapsed && "sr-only")}>{g.title}</p>
          <ul className="space-y-0.5">
            {g.items.map((it) => {
              const active = isActive(path, it.href, role);
              const expandable = !!it.children;
              const isOpen = open === it.href && !collapsed;
              const inner = (
                <>
                  {active && <motion.span layoutId="nav-pill" transition={{ type: "spring", stiffness: 420, damping: 36 }} className="absolute inset-0 overflow-hidden rounded-2xl bg-gradient-to-br from-[#EC2A74] via-gs-pink to-[#A8124E] shadow-[0_10px_22px_-8px_rgba(216,27,96,.65),inset_0_1px_0_rgba(255,255,255,.3)]"><span className="dots-light absolute inset-0 opacity-70" /><span className="absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 animate-sheen bg-white/20" /></motion.span>}
                  <it.icon className={cn("relative h-[20px] w-[20px] shrink-0 transition-transform duration-300 group-hover:scale-110", active ? "text-white" : "text-gs-muted group-hover:text-gs-pink")} strokeWidth={1.8} />
                  <span className={cn("relative flex-1 truncate", collapsed && "lg:hidden")}>{it.label}</span>
                  {!!it.badge && <span className={cn("relative grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[10.5px] font-bold", active ? "bg-white text-gs-pink" : "bg-gs-blush text-gs-pink", collapsed && "lg:absolute lg:right-1 lg:top-1 lg:h-4 lg:min-w-4 lg:px-1 lg:text-[9px]")}>{it.badge > 9 ? "9+" : it.badge}</span>}
                  {expandable && <ChevronRight className={cn("relative h-4 w-4 shrink-0 transition-transform duration-300", isOpen && "rotate-90", active ? "text-white" : "text-gs-faint", collapsed && "lg:hidden")} />}
                </>
              );
              const cls = cn("group relative flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-[14px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-gs-pink/40", active ? "text-white" : "text-gs-ink hover:bg-gs-blush/50", collapsed && "lg:justify-center lg:px-0");
              return (
                <li key={it.href}>
                  {expandable ? (
                    <button type="button" aria-expanded={isOpen} title={collapsed ? it.label : undefined} onClick={() => setOpen(isOpen ? null : it.href)} className={cls}>{inner}</button>
                  ) : (
                    <Link href={it.href} onClick={onNavigate} aria-current={active ? "page" : undefined} title={collapsed ? it.label : undefined} className={cls}>{inner}</Link>
                  )}
                  <AnimatePresence initial={false}>
                    {expandable && isOpen && (
                      <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
                        <div className="ml-[22px] mt-0.5 space-y-0.5 border-l border-gs-line pl-3">
                          {it.children!.map((c) => {
                            const on = path === c.href;
                            return <li key={c.href}><Link href={c.href} onClick={onNavigate} className={cn("block rounded-xl px-3 py-2 text-[13.5px] transition", on ? "bg-gs-blush font-semibold text-gs-pink" : "text-gs-muted hover:bg-gs-blush/40 hover:text-gs-ink")}>{c.label}</Link></li>;
                          })}
                        </div>
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter({ role }: { role: Role }) {
  const db = useDb();
  if (role === "buyer") {
    return (
      <BrandPanel className="m-3 mt-0 !rounded-2xl !p-4">
        <p className="font-promo text-[20px] leading-tight">Sell on Gulsera</p>
        <p className="mt-1 text-[12px] text-white/75">Open your shop and receive every order by email.</p>
        <Link href="/buyer/settings" className="mt-3 inline-flex rounded-full bg-white px-4 py-1.5 text-[12.5px] font-semibold text-gs-burgundy transition hover:bg-gs-blush">Become a seller</Link>
      </BrandPanel>
    );
  }
  if (role === "seller") {
    const st = sellerStats(db, ME.seller);
    const done = st.rows.filter((r) => r.sub.status === "delivered").length;
    const pct = st.rows.length ? (done / st.rows.length) * 100 : 0;
    return (
      <div className="m-3 mt-0 hidden items-center gap-3 rounded-2xl bg-gs-ivory p-3.5 [@media(min-height:960px)]:flex">
        <Ring value={pct} size={62} color="#D81B60" />
        <div className="min-w-0"><p className="text-[13px] font-semibold text-gs-ink">Fulfilment</p><p className="text-[11.5px] leading-snug text-gs-muted">{done} of {st.rows.length} orders delivered</p></div>
      </div>
    );
  }
  const pending = db.sellers.filter((s) => s.status === "pending").length;
  const products = db.products.filter((p) => p.status === "pending").length;
  return (
    <div className="m-3 mt-0 rounded-2xl bg-gs-ivory p-3.5">
      <p className="text-[13px] font-semibold text-gs-ink">Waiting for review</p>
      <p className="mt-1 text-[11.5px] text-gs-muted">{pending} seller {pending === 1 ? "application" : "applications"}, {products} {products === 1 ? "product" : "products"}.</p>
    </div>
  );
}

function Notifications({ role }: { role: Role }) {
  const db = useDb();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const list = db.notices[role];
  const unread = list.filter((n) => n.unread).length;
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button aria-label="Notifications" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="relative grid h-10 w-10 place-items-center rounded-xl bg-white shadow-card transition hover:text-gs-pink active:scale-95">
        <Bell className="h-[19px] w-[19px]" strokeWidth={1.8} />
        {unread > 0 && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full border-2 border-white bg-gs-pink" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }} transition={{ duration: 0.16 }} className="absolute right-0 top-full z-50 mt-2 w-[min(92vw,380px)] origin-top-right overflow-hidden rounded-3xl border border-gs-line bg-white shadow-pop">
            <div className="flex items-center justify-between border-b border-gs-line px-5 py-3.5">
              <p className="text-[15px] font-semibold">Notifications</p>
              {unread > 0 ? <button onClick={() => markNoticesRead(role)} className="text-[12.5px] font-semibold text-gs-pink hover:underline">Mark all read</button> : <span className="text-[12.5px] text-gs-faint">All caught up</span>}
            </div>
            <ul className="max-h-[340px] overflow-y-auto">
              {list.map((n) => (
                <li key={n.id} className={cn("flex gap-3 border-b border-gs-line/60 px-5 py-3.5 last:border-0 hover:bg-gs-blush/30", n.unread && "bg-gs-blush/25")}>
                  <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.unread ? "bg-gs-pink" : "bg-gs-border")} />
                  <div className="min-w-0"><p className="text-[13.5px] font-semibold text-gs-ink">{n.title}</p><p className="text-[12.5px] text-gs-muted">{n.body}</p><p className="mt-1 text-[11.5px] text-gs-faint">{relTime(n.at)}</p></div>
                </li>
              ))}
            </ul>
            {role === "buyer" && <Link href="/buyer/notifications" onClick={() => setOpen(false)} className="block border-t border-gs-line py-3 text-center text-[13px] font-semibold text-gs-pink hover:bg-gs-blush/30">See all</Link>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ProfileMenu({ role }: { role: Role }) {
  const { signOut, me: auth } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const me = auth!;
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex items-center gap-2.5 rounded-2xl bg-white py-1.5 pl-1.5 pr-3 shadow-card transition active:scale-[.98]">
        <Avatar name={me.name} size={34} />
        <span className="hidden text-left leading-tight md:block"><span className="block text-[13px] font-semibold text-gs-ink">{me.name}</span><span className="block text-[11.5px] text-gs-muted">{ROLE_LABEL[role]}</span></span>
        <ChevronDown className={cn("hidden h-4 w-4 text-gs-faint transition md:block", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }} transition={{ duration: 0.16 }} className="absolute right-0 top-full z-50 mt-2 w-72 origin-top-right overflow-hidden rounded-3xl border border-gs-line bg-white shadow-pop">
            <div className="flex items-center gap-3 border-b border-gs-line px-5 py-4"><Avatar name={me.name} size={42} /><div className="min-w-0"><p className="truncate text-[14px] font-semibold">{me.name}</p><p className="truncate text-[12px] text-gs-muted">{me.email}</p></div></div>
            <Link href={`/${role}/settings`} onClick={() => setOpen(false)} className="flex items-center gap-3 px-5 py-3 text-[13.5px] hover:bg-gs-blush/40"><Settings className="h-4 w-4" />{role === "admin" ? "System settings" : "Account settings"}</Link>
            <button onClick={signOut} className="flex w-full items-center gap-3 px-5 py-3 text-left text-[13.5px] text-gs-red hover:bg-gs-redSoft"><LogOut className="h-4 w-4" />Sign out</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Shell({ role, children }: { role: Role; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const db = useDb();
  const { me, ready, signOut } = useAuth();
  const loaded = useLoaded();
  const [loadErr, setLoadErr] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [palette, setPalette] = useState(false);
  const groups = useMemo(() => navFor(role, db), [role, db]);

  useEffect(() => { if (ready && !me) router.replace("/login"); }, [ready, me, router]);
  useEffect(() => { if (ready && me && me.role !== role) router.replace(`/${me.role}`); }, [ready, me, role, router]);
  const fetchAll = () => { setLoadErr(""); loadLive(role).then(() => markLoaded(true)).catch((e: Error) => setLoadErr(e.message)); };
  useEffect(() => { if (ready && me && me.role === role && !loaded && (role !== "seller" || !me.sellerStatus || me.sellerStatus === "active")) fetchAll(); }, [ready, me, role]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setMobile(false), [path]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((v) => !v); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  const flat = groups.flatMap((g) => g.items.flatMap((i) => (i.children ? i.children.map((c) => ({ label: c.label, href: c.href })) : [{ label: i.label, href: i.href }])));
  const title = flat.filter((i) => isActive(path, i.href, role)).sort((a, b) => b.href.length - a.href.length)[0]?.label ?? "Dashboard";

  if (!ready || !me) {
    return <div className="grid min-h-screen place-items-center"><div className="w-64 space-y-3"><Skeleton className="h-10" /><Skeleton className="h-4 w-2/3" /></div></div>;
  }

  if (role === "seller" && me.role === "seller" && me.sellerStatus && me.sellerStatus !== "active") {
    const waiting = me.sellerStatus === "pending";
    return (
      <div className="grid min-h-screen place-items-center bg-gs-ivory px-5">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-pop">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/gulsera/gulsera-wordmark.png" alt="Gulsera" className="mx-auto h-10 w-auto" />
          <h1 className="mt-6 text-[22px] font-semibold">{waiting ? "Your shop is waiting for approval" : "Your shop is not active"}</h1>
          <p className="mt-2 text-[14px] text-gs-muted">{waiting ? "We review new shops within 3 working days. You can sign in again later to see the result." : "Please contact Gulsera support to find out why."}</p>
          <button onClick={signOut} className="mt-6 rounded-full bg-gs-pink px-7 py-2.5 text-[14px] font-semibold text-white">Sign out</button>
        </div>
      </div>
    );
  }

  const sidebar = (
    <>
      <div className={cn("flex h-[76px] shrink-0 items-center justify-between px-5", collapsed && "lg:justify-center lg:px-0")}>
        <Link href={`/${role}`} aria-label="Gulsera dashboard home" className={cn(collapsed && "lg:hidden")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/gulsera/gulsera-wordmark.png" alt="Gulsera" className="h-9 w-auto" />
        </Link>
        {collapsed && <Link href={`/${role}`} className="hidden h-10 w-10 place-items-center rounded-xl bg-gs-burgundy font-promo text-[22px] text-white lg:grid" aria-label="Gulsera">G</Link>}
        <button onClick={() => setCollapsed((v) => !v)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className={cn("hidden h-9 w-9 place-items-center rounded-xl text-gs-muted transition hover:bg-gs-blush hover:text-gs-pink lg:grid", collapsed && "lg:hidden")}><PanelLeftClose className="h-5 w-5" strokeWidth={1.6} /></button>
        <button onClick={() => setMobile(false)} aria-label="Close menu" className="grid h-9 w-9 place-items-center rounded-xl hover:bg-gs-ivory lg:hidden"><X className="h-5 w-5" /></button>
      </div>
      <NavList groups={groups} role={role} collapsed={collapsed} onNavigate={() => setMobile(false)} />
      <div className={cn(collapsed && "lg:hidden")}><SidebarFooter role={role} /></div>
    </>
  );

  return (
    <div className="min-h-screen">
      <Strip role={role} />
      <div className="flex">
        <AnimatePresence>
          {mobile && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-gs-ink/40 backdrop-blur-[2px] lg:hidden" onClick={() => setMobile(false)} />}
        </AnimatePresence>
        <aside className={cn("no-print fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col bg-white shadow-pop transition-[transform,width] duration-300 ease-[cubic-bezier(.16,1,.3,1)] lg:sticky lg:top-3 lg:z-20 lg:m-3 lg:h-[calc(100vh-3.5rem)] lg:translate-x-0 lg:self-start lg:rounded-3xl lg:shadow-card", collapsed ? "lg:w-[84px]" : "lg:w-[272px]", mobile ? "translate-x-0" : "-translate-x-full")}>
          {sidebar}
        </aside>

        <div className="min-w-0 flex-1">
          <header className="no-print sticky top-0 z-30 flex h-[76px] items-center gap-3 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
            <span aria-hidden className="absolute inset-0 -z-10 bg-gs-canvas/80" />
            <button onClick={() => setMobile(true)} aria-label="Open menu" className="grid h-10 w-10 place-items-center rounded-xl bg-white shadow-card lg:hidden"><Menu className="h-5 w-5" /></button>
            {collapsed && <button onClick={() => setCollapsed(false)} aria-label="Expand sidebar" className="hidden h-10 w-10 place-items-center rounded-xl bg-white shadow-card hover:text-gs-pink lg:grid"><PanelLeftOpen className="h-5 w-5" strokeWidth={1.6} /></button>}
            <h2 className="hidden truncate text-[20px] font-semibold tracking-tight sm:block">{title}</h2>
            <button onClick={() => setPalette(true)} className="ml-auto flex h-10 w-full max-w-[380px] items-center gap-2.5 rounded-xl bg-white px-3.5 text-left text-[13.5px] text-gs-faint shadow-card transition hover:text-gs-muted sm:ml-6 sm:flex-1" aria-label="Search and jump to">
              <Search className="h-[18px] w-[18px]" /><span className="flex-1 truncate">Search pages and actions</span><kbd className="hidden rounded-md border border-gs-border bg-gs-ivory px-1.5 py-0.5 text-[11px] font-medium text-gs-muted md:block">Ctrl K</kbd>
            </button>
            <div className="flex items-center gap-2.5 sm:ml-auto">
              <a href={SITE_URL} target="_blank" rel="noopener noreferrer" className="hidden h-10 items-center gap-1.5 rounded-xl bg-white px-3.5 text-[13px] font-semibold shadow-card transition hover:text-gs-pink xl:flex">View store<ExternalLink className="h-3.5 w-3.5" /></a>
              <Notifications role={role} />
              <ProfileMenu role={role} />
            </div>
          </header>
          <main className="mx-auto w-full max-w-[1560px] px-4 pb-16 pt-2 sm:px-6 lg:px-8">{loadErr ? <div className="mx-auto mt-16 max-w-md rounded-3xl bg-white p-8 text-center shadow-card"><p className="text-[16px] font-semibold">We could not load your dashboard</p><p className="mt-2 text-[13.5px] text-gs-muted">{loadErr}</p><Button className="mt-5" onClick={fetchAll}>Try again</Button></div> : !loaded ? <div className="space-y-4"><Skeleton className="h-28" /><Skeleton className="h-64" /></div> : children}</main>
        </div>
      </div>
      <CommandPalette open={palette} onClose={() => setPalette(false)} role={role} items={flat} />
    </div>
  );
}


