// Turns a change made on a screen into the matching Laravel API call.
// db.ts applies the change on screen straight away, calls write(), then reloads
// the server's data so what you see is always what is saved.

import { api, ApiError } from "@/lib/api";
import { ME, getDb } from "@/lib/db";
import type { DB } from "@/lib/types";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;
const R = () => ME.role as "buyer" | "seller" | "admin";
const num = (s: string) => Number(s);
const slugId = (list: { slug: string; id: string }[], slug?: string) => (slug ? Number(list.find((x) => x.slug === slug)?.id) || null : null);
const STAFF_KEY: Record<string, string> = { "Super admin": "super_admin", Operations: "operations", Support: "support", Finance: "finance", Catalogue: "catalogue" };
const CATALOGUE = ["categories", "subcategories", "occasions", "collections"];

const productBody = (p: Row, db: DB) => ({
  name: p.name, description: p.description ?? "", price: p.price, compare_price: p.compareAt ?? null,
  category_id: slugId(db.categories, p.category), subcategory_id: slugId(db.subcategories, p.subcategory), stitch: p.stitch || null, pieces: p.pieces || null, season: p.season || null, collection_id: slugId(db.collections, p.collection),
  images: p.images ?? [], colors: p.colors ?? [], sizes: p.sizes ?? [], stock_total: p.stock ?? 0, fabric: p.fabric ?? "", occasions: p.occasions ?? [], new_arrival: !!p.newArrival,
});
const couponBody = (c: Row) => ({
  code: c.code, type: c.kind === "percent" ? "percent" : "fixed", value: c.value ?? 0, min_spend: c.minSpend ?? 0, usage_limit: c.limit ?? null, ends_at: c.ends || null, paused: c.status === "paused",
});
const slideBody = (s: Row) => ({ eyebrow: s.kicker, title: s.title, subtitle: s.copy, link: s.href, image: s.image, active: !!s.active });
const campaignBody = (c: Row) => ({ name: c.name, placement: c.placement, image: c.image, discount: c.discount, starts_at: c.starts || null, ends_at: c.ends || null, active: c.status !== "ended" });
const addressBody = (a: Row) => ({ label: a.label, name: a.name, phone: a.phone, line1: a.line1, area: a.area || null, city: a.city });
const catalogueBody = (c: Row, db: DB) => ({ name: c.name, image: c.image ?? null, icon: c.icon ?? null, visible: !!c.active, parent_id: c.parent ? slugId(db.categories, c.parent) : null, menu_sort: c.menuSort ?? null });
const deliveryBody = (d: Row) => ({
  delivery_days: d.days,
  rates: [...Object.entries(d.rates as Record<string, number | null>).map(([city, v]) => ({ city, charge: v, enabled: v !== null })), { city: "*", charge: d.otherCities, enabled: d.otherCities !== null }],
});

export async function write(op: "patch" | "add" | "remove", table: string, id: string, prev: Row | undefined, data: Row): Promise<void> {
  const role = R(); const db = getDb(); const m = { ...(prev ?? {}), ...data };
  const P = (path: string, body?: unknown) => api("POST", path, body ?? {});
  const U = (path: string, body: unknown) => api("PATCH", path, body);
  const D = (path: string) => api("DELETE", path);

  if (CATALOGUE.includes(table)) {
    const kind = table === "subcategories" ? "categories" : table; // sub-categories are categories that have a parent
    if (op === "add") return void (await P(`/admin/catalogue/${kind}`, catalogueBody(m, db)));
    if (op === "patch") return void (await U(`/admin/catalogue/${kind}/${id}`, catalogueBody(m, db)));
    return void (await D(`/admin/catalogue-items/${id}`));
  }

  switch (`${op}:${table}`) {
    // ---- orders
    case "patch:orders": {
      if (data.paymentStatus) return void (await P(`/admin/orders/${id}/payment`, { status: data.paymentStatus }));
      const cancelled = (data.subs as Row[] | undefined)?.filter((s) => s.status === "cancelled" && prev?.subs.find((o: Row) => o.id === s.id)?.status !== "cancelled") ?? [];
      for (const s of cancelled) await P(`/buyer/shipments/${s.id}/cancel`);
      return;
    }
    // ---- products
    case "patch:products": {
      if (role === "admin") {
        if ("featured" in data) return void (await P(`/admin/products/${id}/feature`));
        if (data.status === "active") return void (await P(`/admin/products/${id}/approve`));
        if (data.status === "hidden") return void (await P(`/admin/products/${id}/hide`));
        if (data.status === "flagged") return void (await P(`/admin/products/${id}/reject`, { reason: "Does not meet our listing guidelines" }));
        return;
      }
      const onlyStatus = Object.keys(data).length === 1 && "status" in data;
      if (!onlyStatus) await U(`/seller/products/${id}`, productBody(m, db));
      if (data.status && data.status !== prev?.status) {
        if (data.status === "hidden") { if (prev?.status === "active") await P(`/seller/products/${id}/toggle`); }
        else if (prev?.status === "hidden") await P(`/seller/products/${id}/toggle`);
        else if (data.status === "active" || data.status === "pending") await P(`/seller/products/${id}/submit`);
      }
      return;
    }
    case "add:products": {
      const made = await api<{ id: number }>("POST", "/seller/products", productBody(m, db));
      if (m.status && m.status !== "draft") await P(`/seller/products/${made.id}/submit`);
      return;
    }
    case "remove:products": return void (await D(`/seller/products/${id}`));
    // ---- sellers
    case "patch:sellers": {
      if (role === "admin") {
        if ("commission" in data) await U(`/admin/sellers/${id}/commission`, { commission_rate: data.commission });
        if (data.status && data.status !== prev?.status) {
          const action = data.status === "active" ? (prev?.status === "pending" ? "approve" : "reinstate") : prev?.status === "pending" && data.kyc === "rejected" ? "reject" : "suspend";
          await P(`/admin/sellers/${id}/${action}`);
        }
        return;
      }
      if (data.delivery) return void (await api("PUT", "/seller/delivery-charges", deliveryBody(data.delivery)));
      const body: Row = {};
      if (data.status === "suspended") body.accepting_orders = false;
      for (const [k, v] of Object.entries({ name: "name", about: "about", city: "city", phone: "phone", orderEmail: "order_email", logoText: "logo_text", payoutMethod: "payout_method", payoutAccount: "payout_account" })) if (k in data) body[v] = data[k] || null;
      return void (await U("/seller/shop", body));
    }
    // ---- people
    case "patch:buyers": {
      if (role === "buyer") return void (await U("/profile", { name: m.name, phone: m.phone || null, city: m.city || null, subscribed: !!m.marketing }));
      return void (await P(`/admin/buyers/${id}/${data.status === "blocked" ? "block" : "unblock"}`));
    }
    case "add:staff": return void (await P("/admin/staff", { name: m.name, email: m.email, admin_role: STAFF_KEY[m.role] }));
    case "patch:staff": return void (await U(`/admin/staff/${id}`, { name: m.name, email: m.email, admin_role: STAFF_KEY[m.role] }));
    case "remove:staff": return void (await D(`/admin/staff/${id}`));
    // ---- returns, reviews, payouts
    case "patch:returns": return void (await P(`/${role}/returns/${id}/decision`, { decision: data.status }));
    case "add:returns": {
      const line = db.orders.find((o) => o.id === m.orderId)?.subs.flatMap((s) => s.lines).find((l) => l.productId === m.productId);
      return void (await P("/buyer/returns", { order_item_id: Number(line?.itemId), type: m.type, reason: m.reason, note: m.note ?? null }));
    }
    case "patch:reviews": {
      if ("reply" in data) return void (await P(`/${role === "admin" ? "admin" : "seller"}/reviews/${id}/reply`, { reply: data.reply }));
      return void (await P(`/admin/reviews/${id}/${data.status === "published" ? "publish" : data.status === "hidden" ? "hide" : "flag"}`));
    }
    case "add:reviews": {
      const line = db.orders.flatMap((o) => o.subs).filter((s) => s.status === "delivered").flatMap((s) => s.lines).find((l) => l.productId === m.productId && !db.reviews.some((r) => r.productId === l.productId && r.buyerName === m.buyerName && r.id !== m.id));
      return void (await P("/buyer/reviews", { order_item_id: Number(line?.itemId), rating: m.rating, body: m.text }));
    }
    case "patch:payouts": return void (await P(`/admin/payouts/${id}/${data.status === "processing" ? "process" : data.status === "paid" ? "pay" : "fail"}`));
    case "add:payouts": return void (await P("/seller/payouts/request"));
    // ---- support
    case "add:tickets": return void (await P(`/${role}/tickets`, { subject: m.subject, category: m.topic, order_number: m.orderId ?? null, body: m.messages?.[0]?.text ?? m.subject }));
    case "patch:tickets": {
      const fresh = ((data.messages as Row[] | undefined) ?? []).slice((prev?.messages ?? []).length);
      for (const msg of fresh) await P(role === "admin" ? `/admin/tickets/${id}/messages` : `/${role}/tickets/${id}/messages`, role === "admin" ? { body: msg.text, status: data.status ?? "pending" } : { body: msg.text });
      if (role === "admin" && !fresh.length && (data.status || data.priority)) await U(`/admin/tickets/${id}`, { ...(data.status ? { status: data.status } : {}), ...(data.priority ? { priority: data.priority } : {}) });
      return;
    }
    // ---- marketing & homepage
    case "add:coupons": return void (await P(`/${role === "admin" ? "admin" : "seller"}/coupons`, couponBody(m)));
    case "patch:coupons": return void (await U(`/${role === "admin" ? "admin" : "seller"}/coupons/${id}`, couponBody(m)));
    case "remove:coupons": return void (await D(`/${role === "admin" ? "admin" : "seller"}/coupons/${id}`));
    case "add:slides": return void (await P("/admin/homepage/slides", slideBody(m)));
    case "patch:slides": return void (await U(`/admin/homepage/slides/${id}`, slideBody(m)));
    case "remove:slides": return void (await D(`/admin/homepage/slides/${id}`));
    case "add:campaigns": return void (await P("/admin/homepage/campaigns", campaignBody(m)));
    case "patch:campaigns": return void (await U(`/admin/homepage/campaigns/${id}`, campaignBody(m)));
    case "patch:subscribers": return void (await U(`/admin/subscribers/${id}`, { subscribed: m.status === "subscribed" }));
    case "remove:subscribers": return void (await D(`/admin/subscribers/${id}`));
    // ---- network & addresses
    case "patch:cities": return void (await U(`/admin/delivery/cities/${id}`, { name: m.name, delivery: !!m.active, cod: !!m.cod }));
    case "patch:couriers": return void (await U(`/admin/delivery/couriers/${id}`, { name: m.name, active: !!m.on }));
    case "add:addresses": return void (await P("/buyer/addresses", addressBody(m)));
    case "patch:addresses": return void (await U(`/buyer/addresses/${id}`, addressBody(m)));
    case "remove:addresses": return void (await D(`/buyer/addresses/${id}`));
    case "add:audit": return; // the server records every action itself
    default:
      throw new ApiError(0, "This change is not connected to the server yet.");
  }
}
