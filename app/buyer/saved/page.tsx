"use client";

import { Heart } from "lucide-react";
import { commit, setDb, useDb } from "@/lib/db";
import { api } from "@/lib/api";
import { SITE_URL, money } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Surface";
import { EmptyState, Skeleton, useDemoLoading, useToast } from "@/components/ui/Feedback";
import { ProductTile, sellerNameOf } from "@/components/buyer/parts";

export default function BuyerSaved() {
  const db = useDb();
  const toast = useToast();
  const loading = useDemoLoading(450);
  const items = db.saved.map((id) => db.products.find((p) => p.id === id)).filter(Boolean) as typeof db.products;
  const remove = (id: string, name: string) => { setDb((d) => ({ ...d, saved: d.saved.filter((x) => x !== id) })); void commit(() => api("DELETE", `/buyer/saved/${id}`)); toast({ title: "Removed from saved", body: name }); };
  const onSale = items.filter((p) => p.compareAt).length;

  return (
    <div>
      <PageHeader title="Saved items" description={items.length ? `${items.length} pieces${onSale ? `, ${onSale} on sale now` : ""}.` : "Pieces you save on Gulsera show up here."} actions={<Button href={SITE_URL + "/wishlist"} external variant="secondary">Open wishlist on Gulsera</Button>} />
      {loading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="aspect-[4/5] rounded-3xl" />)}</div>
      ) : items.length === 0 ? (
        <Card><EmptyState icon={Heart} title="Nothing saved yet" text="Tap the heart on any piece to keep it here for later." action={<Button href={SITE_URL} external>Browse Gulsera</Button>} /></Card>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3 xl:grid-cols-5">
          {items.map((p, i) => (
            <div key={p.id}>
              <ProductTile p={p} index={i} sellerName={sellerNameOf(db.sellers, p.seller)} onRemove={() => remove(p.id, p.name)} />
              <div className="mt-2.5 px-1"><Button href={`${SITE_URL}/product/${p.slug}`} external size="sm" variant="soft" full disabled={p.stock === 0}>{p.stock === 0 ? "Sold out" : `View on Gulsera`}</Button></div>
              <span className="sr-only">{money(p.price)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
