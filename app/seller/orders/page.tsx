"use client";

import { useRouter } from "next/navigation";
import { Check, Download, PackageSearch } from "lucide-react";
import { Card, PageHeader } from "@/components/ui/Surface";
import { DataTable, type Column, type TableTab } from "@/components/ui/DataTable";
import { Button } from "@/components/ui/Button";
import { Badge, StatusBadge, useDemoLoading, useToast } from "@/components/ui/Feedback";
import { Avatar, Thumb } from "@/components/ui/Bits";
import { NEXT_LABEL, NEXT_STATUS } from "@/lib/derive";
import { fmtDate, money, relTime } from "@/lib/utils";
import { updateSub, useMine } from "@/components/seller/common";

type Row = ReturnType<typeof useMine>["rows"][number];
const inStatus = (...s: string[]) => (r: Row) => s.includes(r.sub.status);

export default function SellerOrders() {
  const { rows } = useMine();
  const router = useRouter();
  const toast = useToast();
  const loading = useDemoLoading(450);

  const tabs: TableTab<Row>[] = [
    { key: "all", label: "All", match: () => true },
    { key: "new", label: "New", match: inStatus("placed") },
    { key: "pack", label: "To pack", match: inStatus("confirmed") },
    { key: "ship", label: "To ship", match: inStatus("packed") },
    { key: "transit", label: "In transit", match: inStatus("shipped") },
    { key: "done", label: "Delivered", match: inStatus("delivered") },
    { key: "closed", label: "Cancelled or returned", match: inStatus("cancelled", "returned") },
  ];

  const cols: Column<Row>[] = [
    { key: "id", header: "Order", sortable: true, value: (r) => +new Date(r.order.createdAt), cell: (r) => <div><p className="font-semibold">{r.order.id}</p><p className="text-[12px] text-gs-muted">{relTime(r.order.createdAt)}</p></div> },
    { key: "cust", header: "Customer", value: (r) => r.order.customer.name, sortable: true, cell: (r) => <span className="flex items-center gap-2.5"><Avatar name={r.order.customer.name} size={32} /><span><span className="block font-medium">{r.order.customer.name}</span><span className="block text-[12px] text-gs-muted">{r.order.customer.city}</span></span></span> },
    { key: "items", header: "Items", hide: "md", cell: (r) => <span className="flex items-center gap-2"><span className="flex -space-x-2">{r.sub.lines.slice(0, 3).map((l, i) => <Thumb key={i} src={l.image} className="h-10 w-8 !rounded-lg ring-2 ring-white" />)}</span><span className="text-[12.5px] text-gs-muted">{r.sub.lines.reduce((n, l) => n + l.qty, 0)} item{r.sub.lines.reduce((n, l) => n + l.qty, 0) === 1 ? "" : "s"}</span></span> },
    { key: "pay", header: "Payment", hide: "lg", cell: (r) => <div className="flex flex-col items-start gap-1"><Badge tone={r.order.payment === "cod" ? "amber" : "sky"} dot={false}>{r.order.payment === "cod" ? "Cash on delivery" : "Card on delivery"}</Badge></div> },
    { key: "total", header: "Total", align: "right", sortable: true, value: (r) => r.sub.subtotal + r.sub.deliveryFee, cell: (r) => <span className="font-semibold tabular-nums">{money(r.sub.subtotal + r.sub.deliveryFee)}</span> },
    { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.sub.status} /> },
    { key: "act", header: "", align: "right", cell: (r) => {
      const next = NEXT_STATUS[r.sub.status];
      if (!next) return <span className="text-[12px] text-gs-faint">{fmtDate(r.sub.history[r.sub.history.length - 1].at, { day: "numeric", month: "short" })}</span>;
      if (r.sub.status === "packed") return <Button size="sm" variant="soft" onClick={(e) => { e.stopPropagation(); router.push(`/seller/orders/${r.order.id}`); }}>Hand to courier</Button>;
      return <Button size="sm" variant="soft" onClick={(e) => { e.stopPropagation(); updateSub(r.order.id, r.sub.id, next); toast({ title: `${r.order.id} updated`, body: NEXT_LABEL[r.sub.status] }); }}>{NEXT_LABEL[r.sub.status]}</Button>;
    } },
  ];

  return (
    <div>
      <PageHeader title="Orders" description="Every order arrives here and by email. Confirm it, pack it, then hand it to the courier."
        actions={<Button variant="secondary" icon={<Download className="h-4 w-4" />} onClick={() => toast({ title: "Orders exported", body: "A CSV of your orders is downloading.", tone: "info" })}>Export CSV</Button>} />
      <Card pad={false} className="pt-5">
        <DataTable rows={rows} columns={cols} rowKey={(r) => r.sub.id} tabs={tabs} selectable loading={loading} pageSize={8} initialSort={{ key: "id", dir: -1 }}
          search={(r) => `${r.order.id} ${r.order.customer.name} ${r.order.customer.city} ${r.sub.lines.map((l) => l.name).join(" ")}`} searchPlaceholder="Search order, customer or city"
          onRowClick={(r) => router.push(`/seller/orders/${r.order.id}`)}
          empty={{ icon: PackageSearch, title: "No orders here yet", text: "Orders in this stage will show up as soon as they arrive." }}
          bulk={(ids, clear) => (
            <Button size="sm" variant="primary" icon={<Check className="h-4 w-4" />} onClick={() => {
              const hit = rows.filter((r) => ids.includes(r.sub.id) && r.sub.status === "placed");
              hit.forEach((r) => updateSub(r.order.id, r.sub.id, "confirmed"));
              toast({ title: hit.length ? `${hit.length} order${hit.length === 1 ? "" : "s"} confirmed` : "Nothing to confirm", body: hit.length ? undefined : "Only new orders can be confirmed in bulk.", tone: hit.length ? "success" : "info" });
              clear();
            }}>Confirm new orders</Button>
          )} />
      </Card>
    </div>
  );
}
