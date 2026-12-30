"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Layers, Pencil, Plus, Shirt, Sparkles, Trash2 } from "lucide-react";
import { add, patch, remove, uid, useDb } from "@/lib/db";
import type { CatalogueItem } from "@/lib/types";
import { num } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card, PageHeader, StatCard } from "@/components/ui/Surface";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Field, Input, Segmented, Select, Toggle } from "@/components/ui/Form";
import { Modal, ConfirmDialog, Menu } from "@/components/ui/Overlay";
import { EmptyState, useToast, useDemoLoading } from "@/components/ui/Feedback";
import { Thumb, stagger } from "@/components/ui/Bits";
import { IMAGE_CHOICES, logAudit, slugify } from "@/components/admin2/helpers";

type Kind = "categories" | "subcategories" | "occasions" | "collections";
const KINDS: Record<Kind, { label: string; one: string; text: string; image: boolean; sub?: boolean }> = {
  categories: { label: "Categories", one: "category", text: "The main way shoppers browse: kurtis, abayas, winter wear and so on.", image: true },
  subcategories: { label: "Subcategories", one: "subcategory", text: "The second level under a category: for example Kurtis and Pret under Ready to Wear.", image: false, sub: true },
  occasions: { label: "Occasions", one: "occasion", text: "Shop-by-occasion filters shown on the storefront and in search.", image: false },
  collections: { label: "Collections", one: "collection", text: "Curated edits that appear on the home page and in the shop-all menu.", image: true },
};
const ICONS = ["calendar", "briefcase", "party", "palm", "rings", "moon", "gift", "sun"];

export default function CataloguePage({ params }: { params: { kind: string } }) {
  const router = useRouter();
  const db = useDb();
  const toast = useToast();
  const loading = useDemoLoading(450);
  const kind = params.kind as Kind;
  const meta = KINDS[kind];
  const [edit, setEdit] = useState<CatalogueItem | "new" | null>(null);
  const [del, setDel] = useState<CatalogueItem | null>(null);

  const rows = useMemo<CatalogueItem[]>(() => (meta ? (db[kind] as CatalogueItem[]) : []), [db, kind, meta]);

  if (!meta) {
    return (
      <div>
        <PageHeader title="Catalogue" />
        <Card><EmptyState icon={Layers} title="We could not find that list" text="Choose categories, occasions or collections." action={<Button href="/admin/catalogue/categories">Open categories</Button>} /></Card>
      </div>
    );
  }

  const columns: Column<CatalogueItem>[] = [
    { key: "name", header: meta.one[0].toUpperCase() + meta.one.slice(1), sortable: true, value: (r) => r.name, cell: (r) => (
      <span className="flex items-center gap-3">
        {r.image ? <Thumb src={r.image} className="h-12 w-12" /> : <span className="grid h-12 w-12 place-items-center rounded-xl bg-gs-blush text-gs-pink"><Sparkles className="h-5 w-5" strokeWidth={1.8} /></span>}
        <span><span className="block font-semibold">{r.name}</span><span className="block text-[12px] text-gs-muted">/{r.slug}</span></span>
      </span>
    ) },
    ...(meta.sub ? [{ key: "parent", header: "Category", sortable: true, value: (r: CatalogueItem) => db.categories.find((x) => x.slug === r.parent)?.name ?? "", cell: (r: CatalogueItem) => <span>{db.categories.find((x) => x.slug === r.parent)?.name ?? "None"}</span> } as Column<CatalogueItem>] : []),
    ...(kind === "categories" ? [
      { key: "subs", header: "Subcategories", hide: "md", cell: (r: CatalogueItem) => <span className="tabular-nums">{db.subcategories.filter((x) => x.parent === r.slug).length}</span> } as Column<CatalogueItem>,
      { key: "menu", header: "In menu", hide: "md", sortable: true, value: (r: CatalogueItem) => r.menuSort ?? 999, cell: (r: CatalogueItem) => <span className="text-gs-muted">{r.menuSort === undefined ? "No" : `Position ${r.menuSort + 1}`}</span> } as Column<CatalogueItem>,
    ] : []),
    { key: "count", header: "Products", sortable: true, value: (r) => r.count, cell: (r) => <span className="tabular-nums">{r.count}</span>, hide: "sm" },
    ...(meta.sub || kind === "categories" ? [] : [{ key: "icon", header: "Icon", hide: "md", cell: (r: CatalogueItem) => <span className="text-gs-muted">{r.icon ?? "Photo"}</span> } as Column<CatalogueItem>]),
    { key: "active", header: "Visible on store", cell: (r) => <Toggle checked={r.active} onChange={(v) => { patch(kind, r.id, { active: v } as Partial<CatalogueItem>); toast({ title: v ? `${r.name} is visible` : `${r.name} is hidden`, body: "Shoppers will see the change on the next page load." }); logAudit(v ? "Showed " + meta.one : "Hid " + meta.one, r.name); }} /> },
    { key: "actions", header: "", align: "right", cell: (r) => (
      <Menu label={`Actions for ${r.name}`} trigger={<span className="grid h-9 w-9 place-items-center rounded-xl hover:bg-gs-ivory"><Pencil className="h-4 w-4" /></span>}
        items={[{ label: "Edit", icon: <Pencil className="h-4 w-4" />, onClick: () => setEdit(r) }, { label: "Delete", icon: <Trash2 className="h-4 w-4" />, danger: true, divider: true, onClick: () => setDel(r) }]} />
    ) },
  ];

  const active = rows.filter((r) => r.active).length;
  const covered = rows.reduce((a, r) => a + r.count, 0);

  return (
    <div>
      <PageHeader title={meta.label} description={meta.text} actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => setEdit("new")}>Add {meta.one}</Button>} />
      <div className="mb-5"><Segmented id="kind" value={kind} onChange={(k) => router.push(`/admin/catalogue/${k}`)} options={(Object.keys(KINDS) as Kind[]).map((k) => ({ key: k, label: KINDS[k].label }))} /></div>

      <div className="grid grid-cols-1 gap-4  sm:grid-cols-3">
        <StatCard label={`Total ${meta.label.toLowerCase()}`} value={rows.length} format={num} icon={Layers} tone="pink" hint="on the storefront" className="animate-fade-up" />
        <StatCard label="Visible to shoppers" value={active} format={num} icon={CheckCircle2} tone="green" hint={`${rows.length - active} hidden`} className="animate-fade-up" style={stagger(1)} />
        <StatCard label="Products listed" value={covered} format={num} icon={Shirt} tone="rose" hint="across all items" className="animate-fade-up" style={stagger(2)} />
      </div>

      <Card pad={false} className="mt-6 pt-5">
        <DataTable key={kind} rows={rows} columns={columns} rowKey={(r) => r.id} loading={loading} search={(r) => `${r.name} ${r.slug}`} searchPlaceholder={`Search ${meta.label.toLowerCase()}`} pageSize={10}
          empty={{ icon: Layers, title: `No ${meta.label.toLowerCase()} yet`, text: `Add your first ${meta.one} so shoppers can browse by it.`, action: <Button icon={<Plus className="h-4 w-4" />} onClick={() => setEdit("new")}>Add {meta.one}</Button> }} />
      </Card>

      <EditModal key={`${kind}-${edit === null ? "x" : edit === "new" ? "new" : edit.id}`} open={edit !== null} item={edit === "new" ? null : edit} kind={kind} onClose={() => setEdit(null)} />
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} danger confirmLabel="Delete" title={`Delete ${del?.name ?? meta.one}?`} text={`${kind === "categories" ? "Its subcategories are deleted too. " : ""}Products keep their data, but shoppers will no longer see this ${meta.one} on the storefront. This cannot be undone.`}
        onConfirm={() => { if (!del) return; remove(kind, del.id); logAudit(`Deleted ${meta.one}`, del.name); toast({ title: `${del.name} deleted` }); }} />
    </div>
  );
}

function EditModal({ open, item, kind, onClose }: { open: boolean; item: CatalogueItem | null; kind: Kind; onClose: () => void }) {
  const toast = useToast();
  const db = useDb();
  const meta = KINDS[kind];
  const [parent, setParent] = useState(item?.parent ?? db.categories[0]?.slug ?? "");
  const [inMenu, setInMenu] = useState(item?.menuSort !== undefined);
  const [menuPos, setMenuPos] = useState(String((item?.menuSort ?? db.categories.filter((c) => c.menuSort !== undefined).length) + 1));
  const [name, setName] = useState(item?.name ?? "");
  const [slug, setSlug] = useState(item?.slug ?? "");
  const [image, setImage] = useState(item?.image ?? IMAGE_CHOICES[7].v);
  const [icon, setIcon] = useState(item?.icon ?? ICONS[0]);
  const [active, setActive] = useState(item?.active ?? true);
  const [touched, setTouched] = useState(false);
  const bad = touched && name.trim().length < 2;

  const save = () => {
    setTouched(true);
    if (name.trim().length < 2) return;
    if (meta.sub && !parent) return toast({ title: "Pick a category first", body: "A subcategory belongs to a category.", tone: "error" });
    const s = meta.sub && !item ? `${parent}-${slugify(name)}` : slug.trim() || slugify(name);
    const tree = meta.sub ? { parent } : kind === "categories" ? { menuSort: inMenu ? Math.max(0, (Number(menuPos) || 1) - 1) : undefined } : {};
    if (item) {
      patch(kind, item.id, { name: name.trim(), slug: s, image: meta.image ? image : undefined, icon: meta.image ? item.icon : icon, active, ...tree } as Partial<CatalogueItem>);
      logAudit(`Edited ${meta.one}`, name.trim());
      toast({ title: `${name.trim()} updated` });
    } else {
      add(kind, { id: s || uid("c"), name: name.trim(), slug: s, image: meta.image ? image : undefined, icon: meta.image ? undefined : icon, active, count: 0, ...tree } as CatalogueItem);
      logAudit(`Created ${meta.one}`, name.trim());
      toast({ title: `${name.trim()} added`, body: "Assign products to it from the Products page." });
    }
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={item ? `Edit ${meta.one}` : `Add ${meta.one}`} description="Changes appear on the storefront right away."
      footer={<div className="flex justify-end gap-2.5"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save}>{item ? "Save changes" : `Add ${meta.one}`}</Button></div>}>
      <div className="space-y-4">
        <Field label="Name" error={bad ? "Enter a name with at least 2 letters." : undefined}><Input value={name} onChange={(e) => { setName(e.target.value); if (!item) setSlug(slugify(e.target.value)); }} placeholder={kind === "categories" ? "Winter wear" : kind === "occasions" ? "Festive" : "Lawn classics"} /></Field>
        {meta.sub && <Field label="Category" hint="The main category this sits under."><Select value={parent} onChange={(e) => setParent(e.target.value)}>{db.categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}</Select></Field>}
        <Field label="Link name" hint="Used in the storefront address, for example /explore?category=winter-wear."><Input value={slug} onChange={(e) => setSlug(slugify(e.target.value))} prefix="/" /></Field>
        {meta.image ? (
          <Field label="Picture">
            <div className="flex items-center gap-3">
              <Thumb src={image} className="h-16 w-16" />
              <Select value={image} onChange={(e) => setImage(e.target.value)}>{IMAGE_CHOICES.map((c) => <option key={c.v} value={c.v}>{c.l}</option>)}</Select>
            </div>
          </Field>
        ) : meta.sub ? null : (
          <Field label="Icon"><Select value={icon} onChange={(e) => setIcon(e.target.value)}>{ICONS.map((i) => <option key={i} value={i}>{i}</option>)}</Select></Field>
        )}
        {kind === "categories" && (
          <div className="space-y-3">
            <Toggle checked={inMenu} onChange={setInMenu} label="Show in the website menu" description="Main categories in the top menu, left to right." />
            {inMenu && <Field label="Menu position" hint="1 is the first item on the left."><Input inputMode="numeric" value={menuPos} onChange={(e) => setMenuPos(e.target.value.replace(/\D/g, ""))} /></Field>}
          </div>
        )}
        <Toggle checked={active} onChange={setActive} label="Visible on the storefront" description="Turn off to hide it without deleting." />
      </div>
    </Modal>
  );
}
