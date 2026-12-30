"use client";

import { ME } from "@/lib/db";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Plus, Save, Send, Trash2 } from "lucide-react";
import Link from "next/link";
import { add, patch, uid } from "@/lib/db";
import { NOW } from "@/lib/utils";
import type { ProductRow, ProductStatus } from "@/lib/types";
import { Card, CardHeader, PageHeader } from "@/components/ui/Surface";
import { Button } from "@/components/ui/Button";
import { ChipSelect, Field, ImageDrop, Input, Select, Textarea, Toggle } from "@/components/ui/Form";
import { StatusBadge, useToast } from "@/components/ui/Feedback";
import { ProductCardPreview, slugify, useMine } from "./common";

const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "Free size"];

type Errors = Partial<Record<"name" | "price" | "images" | "stock" | "sizes" | "compare", string>>;

export function ProductEditor({ product }: { product?: ProductRow }) {
  const { db, seller } = useMine();
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState(product?.name ?? "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [compareAt, setCompareAt] = useState(product?.compareAt ? String(product.compareAt) : "");
  const [category, setCategory] = useState(product?.category ?? db.categories[0]?.slug ?? "");
  const [subcategory, setSubcategory] = useState(product?.subcategory ?? "");
  const [stitch, setStitch] = useState<string>(product?.stitch ?? "");
  const [pieces, setPieces] = useState(product?.pieces ? String(product.pieces) : "");
  const [season, setSeason] = useState(product?.season ?? "");
  const [occasions, setOccasions] = useState<string[]>(product?.occasions ?? []);
  const [collection, setCollection] = useState(product?.collection ?? "");
  const [sizes, setSizes] = useState<string[]>(product?.sizes ?? ["S", "M", "L"]);
  const [colors, setColors] = useState(product?.colors ?? []);
  const [cName, setCName] = useState("");
  const [cHex, setCHex] = useState("#D81B60");
  const [stock, setStock] = useState(product ? String(product.stock) : "");
  const [fabric, setFabric] = useState(product?.fabric ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [isNew, setIsNew] = useState(product?.newArrival ?? true);
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [errors, setErrors] = useState<Errors>({});

  const validate = (publish: boolean) => {
    const e: Errors = {};
    if (!name.trim()) e.name = "Give the product a name.";
    if (publish) {
      if (!(Number(price) > 0)) e.price = "Enter a price above 0.";
      if (images.length === 0) e.images = "Add at least one photo.";
      if (stock.trim() === "" || Number(stock) < 0) e.stock = "Enter how many you have in stock.";
      if (sizes.length === 0) e.sizes = "Pick at least one size.";
    }
    if (compareAt && Number(compareAt) <= Number(price)) e.compare = "The original price must be higher than the price.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = (status: ProductStatus) => {
    if (!validate(status !== "draft")) return toast({ title: "Check the highlighted fields", tone: "error" });
    const body = {
      name: name.trim(), price: Number(price) || 0, compareAt: compareAt ? Number(compareAt) : undefined, images, category, subcategory: subcategory || undefined, stitch: (stitch || undefined) as ProductRow["stitch"], pieces: pieces ? Number(pieces) : undefined, season: season || undefined, occasions, collection: collection || undefined,
      sizes, colors, stock: Number(stock) || 0, fabric: fabric.trim(), description: description.trim(), newArrival: isNew,
    };
    if (product) {
      patch("products", product.id, { ...body, status });
      toast({ title: "Changes saved", body: status === "pending" ? "Sent to Gulsera for review." : undefined });
    } else {
      const id = uid("g");
      add("products", {
        ...body, id, slug: slugify(name) || id, seller: ME.seller, createdAt: NOW, status, sold: 0, views: 0, rating: 0, reviews: 0, featured: false, sku: `GS-${category.slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 8999)}`,
      });
      toast({ title: status === "draft" ? "Saved as draft" : db.settings.autoApproveProducts ? "Product is live" : "Sent for review", body: status === "draft" ? "Finish it any time." : "We usually review new products within a day." });
    }
    router.push("/seller/products");
  };
  const publishStatus: ProductStatus = db.settings.autoApproveProducts ? "active" : product && product.status === "active" ? "active" : "pending";

  return (
    <div>
      <PageHeader back={<Link href="/seller/products" className="mb-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-gs-muted hover:text-gs-pink"><ArrowLeft className="h-4 w-4" />All products</Link>}
        title={product ? "Edit product" : "Add a product"} description={product ? product.sku : "Fill in the details. You can save a draft and come back."}
        actions={<>{product && <StatusBadge status={product.status} />}<Button variant="secondary" icon={<Save className="h-4 w-4" />} onClick={() => save("draft")}>Save draft</Button><Button icon={<Send className="h-4 w-4" />} onClick={() => save(publishStatus)}>{product?.status === "active" ? "Save changes" : "Submit for review"}</Button></>} />

      <div className="grid grid-cols-1 gap-6  xl:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Photos" subtitle="The first photo is the cover. Portrait photos on a plain background are approved fastest." />
            <ImageDrop images={images} onChange={setImages} />
            {errors.images && <p className="mt-2 text-[12px] text-gs-red">{errors.images}</p>}
          </Card>

          <Card>
            <CardHeader title="Details" />
            <div className="grid grid-cols-1 gap-4  sm:grid-cols-2">
              <Field label="Product name" error={errors.name} className="sm:col-span-2"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Embroidered lawn kurti" /></Field>
              <Field label="Price" error={errors.price}><Input prefix="PKR" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} placeholder="4400" /></Field>
              <Field label="Original price (optional)" hint="Fill this in to show a sale" error={errors.compare}><Input prefix="PKR" inputMode="numeric" value={compareAt} onChange={(e) => setCompareAt(e.target.value.replace(/\D/g, ""))} placeholder="6000" /></Field>
              <Field label="Category"><Select value={category} onChange={(e) => { setCategory(e.target.value); setSubcategory(""); }}>{db.categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}</Select></Field>
              <Field label="Subcategory" hint="Helps shoppers find it"><Select value={subcategory} onChange={(e) => setSubcategory(e.target.value)}><option value="">None</option>{db.subcategories.filter((s) => s.parent === category).map((s) => <option key={s.id} value={s.slug}>{s.name}</option>)}</Select></Field>
              <Field label="Collection (optional)"><Select value={collection} onChange={(e) => setCollection(e.target.value)}><option value="">None</option>{db.collections.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}</Select></Field>
              <Field label="Fabric"><Input value={fabric} onChange={(e) => setFabric(e.target.value)} placeholder="e.g. Lawn" /></Field>
              <Field label="Stitched or unstitched"><Select value={stitch} onChange={(e) => setStitch(e.target.value)}><option value="">Not set</option><option value="stitched">Stitched</option><option value="unstitched">Unstitched</option></Select></Field>
              <Field label="Number of pieces"><Select value={pieces} onChange={(e) => setPieces(e.target.value)}><option value="">Not set</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} piece{n > 1 ? "s" : ""}</option>)}</Select></Field>
              <Field label="Season"><Select value={season} onChange={(e) => setSeason(e.target.value)}><option value="">Not set</option><option value="summer">Summer</option><option value="winter">Winter</option><option value="spring">Spring</option><option value="autumn">Autumn</option><option value="all">All seasons</option></Select></Field>
              <Field label="Stock" error={errors.stock}><Input inputMode="numeric" value={stock} onChange={(e) => setStock(e.target.value.replace(/\D/g, ""))} placeholder="12" /></Field>
              <Field label="Description" className="sm:col-span-2"><Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Fit, fabric feel and care. Customers read this before ordering." /></Field>
            </div>
          </Card>

          <Card>
            <CardHeader title="Sizes and colours" />
            <p className="mb-2 text-[13px] font-medium">Sizes you stock</p>
            <ChipSelect options={SIZES.map((s) => ({ key: s, label: s }))} value={sizes} onChange={setSizes} />
            {errors.sizes && <p className="mt-2 text-[12px] text-gs-red">{errors.sizes}</p>}
            <p className="mb-2 mt-6 text-[13px] font-medium">Colours</p>
            <div className="flex flex-wrap gap-2">
              {colors.map((c) => (
                <span key={c.name} className="inline-flex items-center gap-2 rounded-full border border-gs-border py-1.5 pl-3 pr-1.5 text-[13px]"><span className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ background: c.hex }} />{c.name}<button type="button" aria-label={`Remove ${c.name}`} onClick={() => setColors(colors.filter((x) => x.name !== c.name))} className="grid h-6 w-6 place-items-center rounded-full hover:bg-gs-redSoft hover:text-gs-red"><Trash2 className="h-3.5 w-3.5" /></button></span>
              ))}
              {colors.length === 0 && <span className="text-[13px] text-gs-muted">No colours added yet.</span>}
            </div>
            <div className="mt-3 flex flex-wrap items-end gap-2.5">
              <Field label="Colour name" className="w-48"><Input value={cName} onChange={(e) => setCName(e.target.value)} placeholder="e.g. Powder Blue" /></Field>
              <label className="block"><span className="mb-1.5 block text-[13px] font-medium">Shade</span><input type="color" value={cHex} onChange={(e) => setCHex(e.target.value)} aria-label="Colour shade" className="h-11 w-14 cursor-pointer rounded-xl border border-gs-border bg-white p-1" /></label>
              <Button variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={() => { if (cName.trim() && !colors.some((c) => c.name === cName.trim())) { setColors([...colors, { name: cName.trim(), hex: cHex }]); setCName(""); } }}>Add colour</Button>
            </div>
          </Card>

          <Card>
            <CardHeader title="Where shoppers find it" />
            <p className="mb-2 text-[13px] font-medium">Occasions</p>
            <ChipSelect options={db.occasions.map((o) => ({ key: o.slug, label: o.name }))} value={occasions} onChange={setOccasions} />
            <div className="mt-6"><Toggle checked={isNew} onChange={setIsNew} label="Show in New arrivals" description="Adds a New tag for the first weeks after you list it." /></div>
          </Card>
        </div>

        <aside className="xl:sticky xl:top-24 xl:self-start">
          <Card>
            <CardHeader title="Live preview" subtitle="How the product card looks in the shop" />
            <ProductCardPreview className="mx-auto" name={name} price={Number(price)} compareAt={compareAt ? Number(compareAt) : undefined} image={images[0]} isNew={isNew} shop={seller.name} />
            <p className="mt-4 text-[12.5px] leading-relaxed text-gs-muted">{db.settings.autoApproveProducts ? "New products go live straight away." : "New products are checked by Gulsera before they go live."}</p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
