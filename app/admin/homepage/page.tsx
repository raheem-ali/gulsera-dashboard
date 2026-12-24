"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Eye, Megaphone, MousePointerClick, Pencil, Plus, Sparkles, Star, Trash2 } from "lucide-react";
import { add, commit, patch, remove, setDb, uid, useDb } from "@/lib/db";
import { api } from "@/lib/api";
import type { Campaign, HeroSlide } from "@/lib/types";
import { cn, fmtDate, money, num } from "@/lib/utils";
import { Button, IconButton } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader, StatCard } from "@/components/ui/Surface";
import { Field, Input, Select, Textarea, Toggle } from "@/components/ui/Form";
import { ConfirmDialog, Modal } from "@/components/ui/Overlay";
import { StatusBadge, useToast, EmptyState } from "@/components/ui/Feedback";
import { Thumb, stagger } from "@/components/ui/Bits";
import { IMAGE_CHOICES, logAudit } from "@/components/admin2/helpers";

/** Live look of a slide, the same type treatment as the storefront hero. */
function SlidePreview({ slide, compact }: { slide: Pick<HeroSlide, "kicker" | "title" | "copy" | "image">; compact?: boolean }) {
  return (
    <div className={cn("relative overflow-hidden rounded-3xl bg-gs-burgundy text-white", compact ? "h-44" : "h-[260px] md:h-[320px]")}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={slide.image} alt="" className="absolute inset-0 h-full w-full object-cover object-center" />
      <span aria-hidden className="absolute inset-0 bg-gradient-to-r from-gs-burgundy/90 via-gs-burgundy/55 to-transparent" />
      <div className={cn("relative flex h-full max-w-[60%] flex-col justify-center", compact ? "p-5" : "p-8 md:p-12")}>
        <p className="text-[12px] font-semibold text-gs-blushDeep">{slide.kicker}</p>
        <h3 className={cn("mt-2 whitespace-pre-line font-promo font-medium leading-[1.05]", compact ? "text-[26px]" : "text-[36px] md:text-[48px]")}>{slide.title || "Slide title"}</h3>
        <p className={cn("mt-2 text-white/80", compact ? "text-[12px]" : "text-[14px] md:text-[15px]")}>{slide.copy}</p>
        <span className={cn("mt-4 inline-flex w-fit rounded-full bg-white font-semibold text-gs-burgundy", compact ? "px-4 py-1.5 text-[12px]" : "px-6 py-2.5 text-[13.5px]")}>Shop now</span>
      </div>
    </div>
  );
}

export default function HomepageCms() {
  const db = useDb();
  const toast = useToast();
  const [slideEdit, setSlideEdit] = useState<HeroSlide | "new" | null>(null);
  const [slideDel, setSlideDel] = useState<HeroSlide | null>(null);
  const [campEdit, setCampEdit] = useState<Campaign | "new" | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const slides = db.slides;
  const live = slides.filter((s) => s.active);
  const shown = slides.find((s) => s.id === preview) ?? live[0] ?? slides[0];
  const deals = db.products.filter((p) => p.featured);
  const clicks = db.campaigns.reduce((a, c) => a + c.clicks, 0);

  const move = (id: string, dir: -1 | 1) => {
    setDb((d) => {
      const i = d.slides.findIndex((s) => s.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= d.slides.length) return d;
      const next = [...d.slides];
      [next[i], next[j]] = [next[j], next[i]];
      return { ...d, slides: next };
    });
    void commit(() => api("POST", "/admin/reorder/slides", { ids: (() => { const a = [...db.slides]; const i = a.findIndex((s) => s.id === id); const j = i + dir; if (i < 0 || j < 0 || j >= a.length) return a.map((s) => Number(s.id)); [a[i], a[j]] = [a[j], a[i]]; return a.map((s) => Number(s.id)); })() }));
    toast({ title: "Slide order saved", body: "The home page carousel follows this order." });
    logAudit("Reordered hero slides", "Homepage");
  };

  const pool = useMemo(() => [...db.products].filter((p) => p.status === "active" && p.stock > 0).slice(0, 18), [db.products]);

  return (
    <div>
      <PageHeader title="Homepage" description="Control what shoppers see first: the hero carousel, campaign banners and deals of the day." actions={<Button variant="secondary" href="http://localhost:3000" external icon={<Eye className="h-4 w-4" />}>Open storefront</Button>} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2  xl:grid-cols-4">
        <StatCard label="Live hero slides" value={live.length} format={num} icon={Sparkles} tone="pink" hint={`${slides.length} in total`} className="animate-fade-up" />
        <StatCard label="Live campaigns" value={db.campaigns.filter((c) => c.status === "live").length} format={num} icon={Megaphone} tone="rose" hint={`${db.campaigns.filter((c) => c.status === "scheduled").length} scheduled`} className="animate-fade-up" style={stagger(1)} />
        <StatCard label="Campaign clicks" value={clicks} format={num} icon={MousePointerClick} tone="green" hint="all time" className="animate-fade-up" style={stagger(2)} />
        <StatCard label="Deals of the day" value={deals.length} format={num} icon={Star} tone="amber" hint="featured products" className="animate-fade-up" style={stagger(3)} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader title="Hero preview" subtitle="How the first screen looks to shoppers. Pick a slide to preview it." />
          {shown ? <SlidePreview slide={shown} /> : <EmptyState icon={Sparkles} title="No slides yet" text="Add a hero slide to fill the top of the home page." />}
          <div className="mt-4 flex flex-wrap gap-2">
            {slides.map((s, i) => (
              <button key={s.id} onClick={() => setPreview(s.id)} aria-pressed={shown?.id === s.id} className={cn("rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium transition", shown?.id === s.id ? "border-gs-pink bg-gs-blush text-gs-pink" : "border-gs-border text-gs-muted hover:border-gs-ink hover:text-gs-ink", !s.active && "opacity-60")}>Slide {i + 1}</button>
            ))}
          </div>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title="Hero slides" subtitle="Reorder, switch on or off, and edit." action={<Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => setSlideEdit("new")}>Add slide</Button>} />
          <ul className="space-y-3">
            {slides.map((s, i) => (
              <li key={s.id} className="flex items-center gap-3 rounded-2xl border border-gs-line p-3 transition hover:border-gs-blushDeep hover:bg-gs-blush/20" style={stagger(i, 60)}>
                <Thumb src={s.image} className="h-14 w-20" />
                <div className="min-w-0 flex-1"><p className="truncate text-[13.5px] font-semibold">{s.title}</p><p className="truncate text-[12px] text-gs-muted">{s.kicker}</p></div>
                <div className="flex items-center gap-0.5">
                  <IconButton label="Move up" className="!h-8 !w-8" disabled={i === 0} onClick={() => move(s.id, -1)}><ArrowUp className="h-4 w-4" /></IconButton>
                  <IconButton label="Move down" className="!h-8 !w-8" disabled={i === slides.length - 1} onClick={() => move(s.id, 1)}><ArrowDown className="h-4 w-4" /></IconButton>
                  <IconButton label="Edit slide" className="!h-8 !w-8" onClick={() => setSlideEdit(s)}><Pencil className="h-4 w-4" /></IconButton>
                  <IconButton label="Delete slide" className="!h-8 !w-8 text-gs-red" onClick={() => setSlideDel(s)}><Trash2 className="h-4 w-4" /></IconButton>
                </div>
                <Toggle checked={s.active} onChange={(v) => { patch("slides", s.id, { active: v }); toast({ title: v ? "Slide is live" : "Slide hidden" }); logAudit(v ? "Published hero slide" : "Hid hero slide", s.title); }} />
              </li>
            ))}
            {slides.length === 0 && <li><EmptyState icon={Sparkles} title="No slides" text="Add your first slide." /></li>}
          </ul>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Campaign banners" subtitle="Promotional banners shown in the shop-all menu and on the home page." action={<Button size="sm" variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={() => setCampEdit("new")}>New campaign</Button>} />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2  xl:grid-cols-4">
          {db.campaigns.map((c, i) => (
            <article key={c.id} className="group overflow-hidden rounded-3xl border border-gs-line bg-white transition duration-300 hover:-translate-y-0.5 hover:shadow-lift animate-fade-up" style={stagger(i, 70)}>
              <div className="relative h-36 overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.image} alt="" className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105" />
                <span className="absolute left-3 top-3"><StatusBadge status={c.status} /></span>
              </div>
              <div className="p-4">
                <p className="text-[14.5px] font-semibold">{c.name}</p>
                <p className="text-[12.5px] text-gs-muted">{c.placement}</p>
                <p className="mt-2 text-[13px] font-medium text-gs-pink">{c.discount}</p>
                <p className="mt-2 text-[12px] text-gs-muted">{fmtDate(c.starts, { day: "numeric", month: "short" })} to {fmtDate(c.ends, { day: "numeric", month: "short", year: "numeric" })}</p>
                <div className="mt-3 flex items-center justify-between border-t border-gs-line pt-3">
                  <span className="text-[12.5px] text-gs-muted"><b className="text-gs-ink tabular-nums">{num(c.clicks)}</b> clicks</span>
                  <button onClick={() => setCampEdit(c)} className="text-[12.5px] font-semibold text-gs-pink hover:underline">Edit</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </Card>

      <Card className="mt-6">
        <CardHeader title="Deals of the day" subtitle={`${deals.length} products featured. Tap a product to add or remove it.`} action={<span className="text-[12.5px] text-gs-muted">Shown with a pink offer tag</span>} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {pool.map((p, i) => {
            const on = p.featured;
            return (
              <button key={p.id} onClick={() => { patch("products", p.id, { featured: !on }); toast({ title: on ? "Removed from deals" : "Added to deals", body: p.name }); logAudit(on ? "Removed deal" : "Added deal", p.name); }} aria-pressed={on}
                className={cn("group relative overflow-hidden rounded-2xl border p-2 text-left outline-none transition duration-200 focus-visible:ring-2 focus-visible:ring-gs-pink/40", on ? "border-gs-pink bg-gs-blush/50 shadow-glow" : "border-gs-line hover:border-gs-faint")} style={stagger(i, 25)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.images[0]} alt="" loading="lazy" className="aspect-[4/5] w-full rounded-xl object-cover object-top" />
                {on && <span className="absolute right-3 top-3 rounded-full bg-gs-pink px-2 py-0.5 text-[10.5px] font-bold text-white">Deal</span>}
                <p className="mt-2 truncate px-1 text-[12.5px] font-medium">{p.name}</p>
                <p className="px-1 pb-1 text-[12px] text-gs-muted">{money(p.price)}</p>
              </button>
            );
          })}
        </div>
      </Card>

      <SlideModal key={`s-${slideEdit === null ? "x" : slideEdit === "new" ? "new" : slideEdit.id}`} open={slideEdit !== null} item={slideEdit === "new" ? null : slideEdit} onClose={() => setSlideEdit(null)} />
      <CampaignModal key={`c-${campEdit === null ? "x" : campEdit === "new" ? "new" : campEdit.id}`} open={campEdit !== null} item={campEdit === "new" ? null : campEdit} onClose={() => setCampEdit(null)} />
      <ConfirmDialog open={!!slideDel} onClose={() => setSlideDel(null)} danger confirmLabel="Delete slide" title="Delete this slide?" text="It will be removed from the home page carousel straight away." onConfirm={() => { if (!slideDel) return; remove("slides", slideDel.id); logAudit("Deleted hero slide", slideDel.title); toast({ title: "Slide deleted" }); }} />
    </div>
  );
}

function SlideModal({ open, item, onClose }: { open: boolean; item: HeroSlide | null; onClose: () => void }) {
  const toast = useToast();
  const [f, setF] = useState<HeroSlide>(item ?? { id: "", kicker: "New edit", title: "Fresh\nArrivals", copy: "Pieces made to be worn all season.", image: IMAGE_CHOICES[0].v, href: "/explore", active: true });
  const set = <K extends keyof HeroSlide>(k: K, v: HeroSlide[K]) => setF((s) => ({ ...s, [k]: v }));
  const save = () => {
    if (!f.title.trim()) return;
    if (item) { patch("slides", item.id, { ...f }); toast({ title: "Slide updated" }); logAudit("Edited hero slide", f.title.replace("\n", " ")); }
    else { add("slides", { ...f, id: uid("h") }); toast({ title: "Slide added", body: "It is live on the home page." }); logAudit("Created hero slide", f.title.replace("\n", " ")); }
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} width="max-w-3xl" title={item ? "Edit hero slide" : "Add hero slide"} description="The preview updates as you type."
      footer={<div className="flex justify-end gap-2.5"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save} disabled={!f.title.trim()}>{item ? "Save changes" : "Add slide"}</Button></div>}>
      <div className="grid grid-cols-1 gap-6  md:grid-cols-2">
        <div className="space-y-4">
          <Field label="Small heading"><Input value={f.kicker} onChange={(e) => set("kicker", e.target.value)} /></Field>
          <Field label="Title" hint="Press Enter for a second line."><Textarea rows={2} value={f.title} onChange={(e) => set("title", e.target.value)} /></Field>
          <Field label="Description"><Input value={f.copy} onChange={(e) => set("copy", e.target.value)} /></Field>
          <Field label="Picture"><Select value={f.image} onChange={(e) => set("image", e.target.value)}>{IMAGE_CHOICES.map((c) => <option key={c.v} value={c.v}>{c.l}</option>)}</Select></Field>
          <Field label="Button link"><Input value={f.href} onChange={(e) => set("href", e.target.value)} /></Field>
          <Toggle checked={f.active} onChange={(v) => set("active", v)} label="Show on the home page" />
        </div>
        <div className="md:sticky md:top-0"><p className="mb-2 text-[13px] font-medium">Preview</p><SlidePreview slide={f} compact /></div>
      </div>
    </Modal>
  );
}

function CampaignModal({ open, item, onClose }: { open: boolean; item: Campaign | null; onClose: () => void }) {
  const toast = useToast();
  const [f, setF] = useState<Campaign>(item ?? { id: "", name: "", placement: "Home mid banner", image: IMAGE_CHOICES[2].v, discount: "", starts: "2027-01-01", ends: "2027-01-31", status: "scheduled", clicks: 0 });
  const day = (v: string) => v.slice(0, 10);
  const set = <K extends keyof Campaign>(k: K, v: Campaign[K]) => setF((s) => ({ ...s, [k]: v }));
  const save = () => {
    if (!f.name.trim()) return;
    const next = { ...f, starts: new Date(day(f.starts)).toISOString(), ends: new Date(day(f.ends)).toISOString() };
    if (item) { patch("campaigns", item.id, next); toast({ title: "Campaign updated" }); logAudit("Edited campaign", f.name); }
    else { add("campaigns", { ...next, id: uid("cp") }); toast({ title: "Campaign created", body: "It goes live on the start date." }); logAudit("Created campaign", f.name); }
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title={item ? "Edit campaign" : "New campaign"} footer={<div className="flex justify-end gap-2.5"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save} disabled={!f.name.trim()}>{item ? "Save changes" : "Create campaign"}</Button></div>}>
      <div className="space-y-4">
        <Field label="Campaign name"><Input value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="Festive sale" /></Field>
        <div className="grid grid-cols-1 gap-4  sm:grid-cols-2">
          <Field label="Where it appears"><Select value={f.placement} onChange={(e) => set("placement", e.target.value)}>{["Home hero", "Home mid banner", "Shop-all menu + home", "Category pages"].map((p) => <option key={p}>{p}</option>)}</Select></Field>
          <Field label="Offer text"><Input value={f.discount} onChange={(e) => set("discount", e.target.value)} placeholder="Up to 40% off" /></Field>
          <Field label="Starts"><Input type="date" value={day(f.starts)} onChange={(e) => set("starts", e.target.value)} /></Field>
          <Field label="Ends"><Input type="date" value={day(f.ends)} onChange={(e) => set("ends", e.target.value)} /></Field>
        </div>
        <Field label="Banner picture"><div className="flex items-center gap-3"><Thumb src={f.image} className="h-14 w-20" /><Select value={f.image} onChange={(e) => set("image", e.target.value)}>{IMAGE_CHOICES.map((c) => <option key={c.v} value={c.v}>{c.l}</option>)}</Select></div></Field>
      </div>
    </Modal>
  );
}
