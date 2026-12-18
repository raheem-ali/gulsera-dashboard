"use client";

import { useMemo, useState } from "react";
import { PackageSearch, ShoppingBag } from "lucide-react";
import { orderStatus } from "@/lib/derive";
import { Button } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Surface";
import { EmptyState, Skeleton, useDemoLoading } from "@/components/ui/Feedback";
import { SearchInput, Tabs } from "@/components/ui/Form";
import { SITE_URL } from "@/lib/utils";
import { OrderCard, isActive, useMyOrders } from "@/components/buyer/parts";

type Tab = "all" | "active" | "delivered" | "closed";

export default function BuyerOrders() {
  const orders = useMyOrders();
  const loading = useDemoLoading(450);
  const [tab, setTab] = useState<Tab>("all");
  const [q, setQ] = useState("");

  const tabs: { key: Tab; label: string; match: (s: ReturnType<typeof orderStatus>, o: (typeof orders)[number]) => boolean }[] = [
    { key: "all", label: "All", match: () => true },
    { key: "active", label: "On the way", match: (_s, o) => isActive(o) },
    { key: "delivered", label: "Delivered", match: (s) => s === "delivered" },
    { key: "closed", label: "Cancelled or returned", match: (s) => s === "cancelled" || s === "returned" },
  ];
  const shown = useMemo(() => {
    const t = tabs.find((x) => x.key === tab)!;
    const needle = q.trim().toLowerCase();
    return orders.filter((o) => t.match(orderStatus(o), o) && (!needle || o.id.toLowerCase().includes(needle) || o.subs.some((s) => s.lines.some((l) => l.name.toLowerCase().includes(needle)))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders, tab, q]);

  return (
    <div>
      <PageHeader title="My orders" description="Every order you have placed on Gulsera, with one shipment per shop." actions={<Button href={SITE_URL} external variant="secondary" icon={<ShoppingBag className="h-4 w-4" />}>Keep shopping</Button>} />
      <Card pad={false} className="mb-5 overflow-visible">
        <div className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div className="min-w-0 sm:flex-1"><Tabs id="orders" value={tab} onChange={setTab} tabs={tabs.map((t) => ({ key: t.key, label: t.label, count: orders.filter((o) => t.match(orderStatus(o), o)).length }))} /></div>
          <SearchInput value={q} onChange={setQ} placeholder="Search order or item" className="w-full sm:w-64" />
        </div>
      </Card>

      {loading ? (
        <div className="space-y-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-56 rounded-3xl" />)}</div>
      ) : shown.length === 0 ? (
        <Card><EmptyState icon={PackageSearch} title={orders.length ? "No orders match" : "No orders yet"} text={orders.length ? "Try another tab or clear the search." : "Orders you place on Gulsera will appear here."} action={!orders.length && <Button href={SITE_URL} external>Start shopping</Button>} /></Card>
      ) : (
        <div className="grid grid-cols-1 gap-4  lg:grid-cols-2">{shown.map((o, i) => <OrderCard key={o.id} order={o} index={i} />)}</div>
      )}
    </div>
  );
}
