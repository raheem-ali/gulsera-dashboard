// Loads the signed-in user's dashboard data from the Laravel API (GET /bootstrap)
// and maps it into the shapes the screens use. Nothing here is invented: when the
// API has no rows, the screens get empty lists.

import { get } from "@/lib/api";
import { emptyDb, setDb } from "@/lib/db";
import type { DB, Order, OrderStatus, ProductRow, Role, SubOrder } from "@/lib/types";

/* ───────── raw rows as Laravel sends them ───────── */
type Id = number;
type R = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
type Raw = {
  orders?: R[]; products?: R[]; sellers?: R[]; buyers?: R[]; returns?: R[]; reviews?: R[]; payouts?: R[]; coupons?: R[]; tickets?: R[]; notices?: R[]; audit?: R[]; staff?: R[];
  slides?: R[]; campaigns?: R[]; subscribers?: R[]; addresses?: R[]; saved?: Id[]; categories: R[]; subcategories?: R[]; occasions: R[]; collections: R[]; cities: R[]; couriers: R[]; settings: R;
  city_orders?: Record<string, number>;
};

const ADMIN_ROLE: Record<string, DB["staff"][number]["role"]> = { super_admin: "Super admin", operations: "Operations", support: "Support", finance: "Finance", catalogue: "Catalogue" };
const STATUS_IN = (s: string): OrderStatus => (s === "new" ? "placed" : (s as OrderStatus));
const iso = (v: unknown) => (v ? new Date(String(v)).toISOString() : "");
const n = (v: unknown) => Number(v ?? 0);

export function mapBootstrap(raw: Raw, role: Role): DB {
  const db = emptyDb();
  const sellerSlug = new Map<Id, string>();
  const catSlug = new Map<Id, string>();
  for (const c of [...raw.categories, ...(raw.subcategories ?? []), ...raw.collections]) catSlug.set(c.id, c.slug);

  const catalogue = (rows: R[], key: "category" | "subcategory" | "occasion" | "collection") => rows.map((c) => ({
    id: String(c.id), slug: c.slug, name: c.name, image: c.image ?? undefined, icon: c.icon ?? undefined, active: !!c.visible,
    parent: c.parent_id ? catSlug.get(c.parent_id) : undefined, menuSort: c.menu_sort ?? undefined,
    count: (raw.products ?? []).filter((p) => (key === "occasion" ? (p.occasions ?? []).includes(c.slug) : key === "category" ? p.category_id === c.id : key === "subcategory" ? p.subcategory_id === c.id : p.collection_id === c.id)).length,
  }));
  db.categories = catalogue(raw.categories, "category"); db.subcategories = catalogue(raw.subcategories ?? [], "subcategory"); db.occasions = catalogue(raw.occasions, "occasion"); db.collections = catalogue(raw.collections, "collection");

  const st = raw.settings ?? {};
  db.settings = {
    ...db.settings, defaultCommission: n(st.commission_default ?? 10), returnWindowDays: n(st.return_window_days ?? 7), minPayout: n(st.min_payout ?? 5000),
    payoutSchedule: String(st.payout_schedule ?? ""), supportEmail: String(st.support_email ?? ""), autoApproveProducts: !!st.auto_approve_products, siteName: String(st.site_name ?? "Gulsera"), jazzcash: !!st.jazzcash_enabled, easypaisa: !!st.easypaisa_enabled, codFee: n(st.cod_fee),
    cod: st.cod_enabled !== false, cardOnDelivery: st.card_on_delivery_enabled !== false,
  };
  db.couriers = raw.couriers.map((c) => ({ id: String(c.id), name: c.name, on: !!c.active }));
  db.cities = raw.cities.map((c) => ({ id: String(c.id), name: c.name, active: !!c.delivery, cod: !!c.cod, orders: raw.city_orders?.[c.name] ?? 0 }));

  // sellers
  db.sellers = (raw.sellers ?? []).map((s) => {
    sellerSlug.set(s.id, s.slug);
    const rates: Record<string, number | null> = {}; let other: number | null = null;
    for (const r of s.rates ?? []) { const v = r.enabled ? (r.charge ?? 0) : null; if (r.city === "*") other = v; else rates[r.city] = v; }
    return {
      id: s.slug, slug: s.slug, name: s.name, city: s.city ?? "", about: s.about ?? "", orderEmail: s.order_email, logoText: s.logo_text ?? s.name,
      delivery: { rates, otherCities: other, days: s.delivery_days ?? "" },
      ownerName: s.user?.name ?? "", email: s.user?.email ?? s.order_email, phone: s.phone ?? s.user?.phone ?? "",
      status: s.status === "active" ? "active" : s.status === "pending" ? "pending" : "suspended",
      kyc: s.docs_verified ? "verified" : s.status === "rejected" ? "rejected" : "pending",
      commission: n(s.commission_rate), joined: iso(s.created_at), rating: 0, payoutMethod: s.payout_method ?? "", payoutAccount: s.payout_account ?? "", featured: false,
    };
  });

  // orders
  const orderNumber = new Map<Id, string>();
  db.orders = (raw.orders ?? []).map((o): Order => {
    orderNumber.set(o.id, o.number);
    const subs: SubOrder[] = (o.shipments ?? []).map((sh: R) => {
      if (sh.seller) sellerSlug.set(sh.seller_id, sh.seller.slug);
      return {
        id: sh.number, seller: sellerSlug.get(sh.seller_id) ?? String(sh.seller_id),
        lines: (sh.items ?? []).map((i: R) => ({ itemId: String(i.id), productId: String(i.product_id), name: i.name, image: i.image ?? "", size: i.size, color: i.color ?? "", qty: i.qty, price: i.price })),
        subtotal: sh.items_total, deliveryFee: sh.delivery_charge, status: STATUS_IN(sh.status),
        courier: sh.courier ?? undefined, tracking: sh.tracking ?? undefined,
        history: (sh.events ?? []).map((e: R) => ({ status: STATUS_IN(e.status), at: iso(e.at) })),
      };
    });
    const live = subs.filter((s) => s.status !== "cancelled");
    const remitted = (o.shipments ?? []).filter((s: R) => s.status !== "cancelled");
    const paymentStatus = live.length && remitted.every((s: R) => s.courier_remitted) ? "remitted" : o.cash_collected || (live.length && live.every((s) => s.status === "delivered")) ? "collected" : "pending";
    const a = o.address ?? {};
    return {
      id: o.number, createdAt: iso(o.created_at), buyerId: String(o.user_id),
      customer: { name: a.name ?? o.user?.name ?? "", phone: a.phone ?? "", email: o.user?.email ?? "", line1: a.line1 ?? "", area: a.area ?? "", city: a.city ?? "" },
      payment: o.payment_method, paymentStatus, subs, subtotal: o.subtotal, deliveryFee: o.delivery_total, total: o.total, notes: o.notes ?? undefined,
    };
  });

  // products
  for (const s of raw.sellers ?? []) sellerSlug.set(s.id, s.slug);
  db.reviews = (raw.reviews ?? []).map((r) => ({
    id: String(r.id), productId: String(r.product_id), seller: sellerSlug.get(r.product?.seller_id) ?? "", buyerName: r.user?.name ?? "", rating: r.rating, text: r.body,
    date: iso(r.created_at), status: r.status, reply: r.reply ?? undefined,
  }));
  const rating = new Map<string, { sum: number; n: number }>();
  for (const r of db.reviews) if (r.status === "published") { const x = rating.get(r.productId) ?? { sum: 0, n: 0 }; x.sum += r.rating; x.n += 1; rating.set(r.productId, x); }
  db.products = (raw.products ?? []).map((p): ProductRow => {
    const sizes = [...new Set<string>([...(p.variants ?? []).map((v: R) => v.size), ...(p.sizes ?? [])])];
    const rv = rating.get(String(p.id));
    return {
      id: String(p.id), slug: p.slug, name: p.name, price: p.price, compareAt: p.compare_price ?? undefined, images: p.images ?? [],
      category: catSlug.get(p.category_id) ?? "", subcategory: catSlug.get(p.subcategory_id) ?? undefined, stitch: p.stitch ?? undefined, pieces: p.pieces ?? undefined, season: p.season ?? undefined, occasions: p.occasions ?? [], collection: catSlug.get(p.collection_id), seller: sellerSlug.get(p.seller_id) ?? "",
      sizes, colors: p.colors ?? [], stock: (p.variants ?? []).reduce((t: number, v: R) => t + v.stock, 0), fabric: p.fabric ?? "", description: p.description ?? "",
      newArrival: !!p.new_arrival, createdAt: new Date(p.created_at).getTime(), sku: p.sku, sold: p.sold, views: p.views, featured: !!p.featured,
      status: p.status === "live" ? "active" : p.status === "rejected" ? "flagged" : p.status, rating: rv ? Math.round((rv.sum / rv.n) * 10) / 10 : 0, reviews: rv?.n ?? 0,
    };
  });
  for (const s of db.sellers) { const rs = db.reviews.filter((r) => r.seller === s.id && r.status === "published"); s.rating = rs.length ? Math.round((rs.reduce((t, r) => t + r.rating, 0) / rs.length) * 10) / 10 : 0; }

  db.buyers = (raw.buyers ?? []).map((b) => ({ id: String(b.id), name: b.name, email: b.email, phone: b.phone ?? "", city: b.city ?? "", joined: iso(b.created_at), status: b.status === "blocked" ? "blocked" : "active", marketing: !!b.subscribed }));
  db.returns = (raw.returns ?? []).map((r) => ({
    id: r.number, orderId: orderNumber.get(r.shipment?.order_id) ?? r.shipment?.number ?? "", productId: String(r.item?.product_id ?? ""), productName: r.item?.name ?? "", image: r.item?.image ?? "",
    seller: r.seller?.slug ?? "", buyerId: String(r.user_id), buyerName: r.user?.name ?? "", reason: r.reason, type: r.type, amount: r.amount, status: r.status, createdAt: iso(r.created_at), note: r.note ?? undefined,
  }));
  db.payouts = (raw.payouts ?? []).map((p) => ({
    id: p.number, seller: p.seller?.slug ?? sellerSlug.get(p.seller_id) ?? "", amount: p.amount, fee: p.commission, status: p.status, method: p.method ?? "",
    period: `${String(p.period_start).slice(0, 10)} to ${String(p.period_end).slice(0, 10)}`, createdAt: iso(p.created_at), orders: p.orders_count,
  }));
  db.tickets = (raw.tickets ?? []).map((t) => ({
    id: t.number, subject: t.subject, topic: t.category, role: t.user?.role === "seller" ? "seller" : "buyer", requester: t.user?.name ?? "", orderId: t.order_number ?? undefined,
    status: t.status, priority: t.priority, createdAt: iso(t.created_at),
    messages: (t.messages ?? []).map((m: R) => ({ from: m.user?.role === "admin" ? "support" : "customer", name: m.user?.name ?? "", text: m.body, at: iso(m.created_at) })),
  }));
  db.coupons = (raw.coupons ?? []).map((c) => {
    const now = Date.now();
    const status = c.paused ? "paused" : c.ends_at && new Date(c.ends_at).getTime() < now ? "expired" : c.starts_at && new Date(c.starts_at).getTime() > now ? "scheduled" : "active";
    return { id: String(c.id), code: c.code, kind: c.type === "percent" ? "percent" : "flat", value: c.value, minSpend: c.min_spend, uses: c.used, limit: c.usage_limit ?? null, status, scope: c.seller?.name ?? (c.seller_id ? "Your shop" : "All stores"), ends: iso(c.ends_at), seller: c.seller?.slug ?? (c.seller_id ? sellerSlug.get(c.seller_id) : undefined) } as DB["coupons"][number];
  });
  const kind: Record<string, DB["notices"]["buyer"][number]["kind"]> = { order: "order", return: "return", review: "review", payout: "money", shop: "seller", product: "system", support: "system" };
  db.notices[role] = (raw.notices ?? []).map((x) => ({ id: String(x.id), title: x.title, body: x.body ?? "", at: iso(x.created_at), unread: !x.read_at, kind: kind[x.type] ?? "system" }));
  db.audit = (raw.audit ?? []).map((a) => ({ id: String(a.id), actor: a.user?.name ?? "System", role: ADMIN_ROLE[a.user?.admin_role] ?? "", action: a.action, target: a.target ?? "", at: iso(a.created_at), ip: a.ip ?? "" }));
  db.staff = (raw.staff ?? []).map((u) => ({ id: String(u.id), name: u.name, email: u.email, role: ADMIN_ROLE[u.admin_role] ?? "Support", status: u.status === "invited" ? "invited" : "active", lastSeen: iso(u.last_login_at ?? u.created_at) }));
  db.slides = (raw.slides ?? []).map((s) => ({ id: String(s.id), kicker: s.eyebrow ?? "", title: s.title, copy: s.subtitle ?? "", image: s.image ?? "", href: s.link ?? "", active: !!s.active }));
  db.campaigns = (raw.campaigns ?? []).map((c) => {
    const now = Date.now();
    const status = c.ends_at && new Date(c.ends_at).getTime() < now ? "ended" : c.starts_at && new Date(c.starts_at).getTime() > now ? "scheduled" : c.active ? "live" : "ended";
    return { id: String(c.id), name: c.name, placement: c.placement ?? "", image: c.image ?? "", discount: c.discount ?? "", starts: iso(c.starts_at), ends: iso(c.ends_at), status, clicks: c.clicks } as DB["campaigns"][number];
  });
  db.subscribers = (raw.subscribers ?? []).map((s) => ({ id: String(s.id), email: s.email, at: iso(s.created_at), source: s.source, status: s.subscribed ? "subscribed" : "unsubscribed" }));
  db.addresses = (raw.addresses ?? []).map((a) => ({ id: String(a.id), label: a.label, name: a.name, phone: a.phone, line1: a.line1, area: a.area ?? "", city: a.city, isDefault: !!a.is_default }));
  db.saved = (raw.saved ?? []).map(String);
  return db;
}

/** Fetch and store. Call after sign-in, and after every change so the screens match the server. */
export async function loadLive(role: Role) {
  const raw = await get<Raw>("/bootstrap");
  const next = mapBootstrap(raw, role);
  setDb(() => next);
  return next;
}
