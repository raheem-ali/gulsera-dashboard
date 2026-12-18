"use client";

import { Shirt } from "lucide-react";
import { ProductEditor } from "@/components/seller/ProductEditor";
import { Card } from "@/components/ui/Surface";
import { EmptyState } from "@/components/ui/Feedback";
import { Button } from "@/components/ui/Button";
import { useMine } from "@/components/seller/common";

export default function EditProduct({ params }: { params: { id: string } }) {
  const { products } = useMine();
  const product = products.find((p) => p.id === params.id);
  if (!product) return <Card><EmptyState icon={Shirt} title="We could not find this product" text="It may have been deleted, or it belongs to another shop." action={<Button href="/seller/products">Back to products</Button>} /></Card>;
  return <ProductEditor key={product.id} product={product} />;
}
