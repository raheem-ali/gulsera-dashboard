import type { DeliverySettings } from "@/lib/data/delivery";

export type Role = "admin" | "seller" | "buyer";

export type OrderStatus = "placed" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled" | "returned";
export const ORDER_FLOW: OrderStatus[] = ["placed", "confirmed", "packed", "shipped", "delivered"];

export type OrderLine = { itemId?: string; productId: string; name: string; image: string; size: string; color: string; qty: number; price: number };
export type SubOrder = {
  id: string;
  seller: string; // seller id (slug)
  lines: OrderLine[];
  subtotal: number;
  deliveryFee: number;
  status: OrderStatus;
  courier?: string;
  tracking?: string;
  history: { status: OrderStatus; at: string }[];
};
export type Order = {
  id: string; // GS-10234
  createdAt: string;
  buyerId: string;
  customer: { name: string; phone: string; email: string; line1: string; area: string; city: string };
  payment: "cod" | "card_on_delivery";
  paymentStatus: "pending" | "collected" | "remitted";
  subs: SubOrder[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  notes?: string;
};

export type Buyer = { id: string; name: string; email: string; phone: string; city: string; joined: string; status: "active" | "blocked"; marketing: boolean };

export type SellerAccount = CatalogueSeller & {
  id: string;
  ownerName: string;
  email: string;
  phone: string;
  status: "active" | "pending" | "suspended";
  kyc: "verified" | "pending" | "rejected";
  commission: number; // percent
  joined: string;
  rating: number;
  payoutMethod: string;
  payoutAccount: string;
  featured: boolean;
  delivery: DeliverySettings;
  note?: string;
};

export type ProductStatus = "active" | "draft" | "pending" | "flagged" | "hidden";
export type ProductRow = CatalogueProduct & { status: ProductStatus; sold: number; views: number; rating: number; reviews: number; featured: boolean; sku: string };

export type Review = { id: string; productId: string; seller: string; buyerName: string; rating: number; text: string; date: string; status: "published" | "flagged" | "hidden"; reply?: string };

export type ReturnStatus = "requested" | "approved" | "received" | "refunded" | "rejected";
export type ReturnRequest = { id: string; orderId: string; productId: string; productName: string; image: string; seller: string; buyerId: string; buyerName: string; reason: string; type: "return" | "exchange"; amount: number; status: ReturnStatus; createdAt: string; note?: string };

export type Payout = { id: string; seller: string; amount: number; fee: number; status: "pending" | "processing" | "paid" | "failed"; method: string; period: string; createdAt: string; orders: number };

export type TicketMsg = { from: "customer" | "support"; name: string; text: string; at: string };
export type Ticket = { id: string; subject: string; topic: string; role: "buyer" | "seller"; requester: string; orderId?: string; status: "open" | "pending" | "resolved"; priority: "low" | "normal" | "high"; createdAt: string; messages: TicketMsg[]; assignee?: string };

export type Coupon = { id: string; code: string; kind: "percent" | "flat"; value: number; minSpend: number; uses: number; limit: number | null; status: "active" | "scheduled" | "expired" | "paused"; scope: string; ends: string; seller?: string };

export type Notice = { id: string; title: string; body: string; at: string; unread: boolean; kind: "order" | "money" | "stock" | "review" | "system" | "return" | "seller" };

export type AuditLog = { id: string; actor: string; role: string; action: string; target: string; at: string; ip: string };
export type Staff = { id: string; name: string; email: string; role: "Super admin" | "Operations" | "Support" | "Finance" | "Catalogue"; status: "active" | "invited"; lastSeen: string };

export type HeroSlide = { id: string; kicker: string; title: string; copy: string; image: string; href: string; active: boolean };
export type Campaign = { id: string; name: string; placement: string; image: string; discount: string; starts: string; ends: string; status: "live" | "scheduled" | "ended"; clicks: number };
export type Subscriber = { id: string; email: string; at: string; source: string; status: "subscribed" | "unsubscribed" };
export type Address = { id: string; label: string; name: string; phone: string; line1: string; area: string; city: string; isDefault: boolean };
export type CatalogueItem = { id: string; name: string; slug: string; image?: string; count: number; active: boolean; icon?: string; parent?: string; menuSort?: number };

export type CatalogueSeller = { slug: string; name: string; city: string; about: string; orderEmail: string; logoText: string; delivery: DeliverySettings };
export type CatalogueProduct = {
  id: string; slug: string; name: string; price: number; compareAt?: number; images: string[]; category: string; occasions: string[]; collection?: string; seller: string;
  subcategory?: string; stitch?: "stitched" | "unstitched"; pieces?: number; season?: string;
  sizes: string[]; colors: { name: string; hex: string }[]; stock: number; fabric: string; description: string; newArrival?: boolean; createdAt: number;
};
export type City = { id: string; name: string; active: boolean; cod: boolean; orders: number };
export type Settings = {
  siteName: string; supportEmail: string; currency: string; defaultCommission: number; cod: boolean; cardOnDelivery: boolean; jazzcash: boolean; easypaisa: boolean;
  autoApproveProducts: boolean; payoutSchedule: string; minPayout: number; returnWindowDays: number; codFee: number;
};
export type Courier = { id: string; name: string; on: boolean };
export type DB = {
  sellers: SellerAccount[]; buyers: Buyer[]; products: ProductRow[]; orders: Order[]; reviews: Review[]; returns: ReturnRequest[]; payouts: Payout[]; tickets: Ticket[];
  coupons: Coupon[]; notices: Record<Role, Notice[]>; audit: AuditLog[]; staff: Staff[]; slides: HeroSlide[]; campaigns: Campaign[]; subscribers: Subscriber[];
  categories: CatalogueItem[]; subcategories: CatalogueItem[]; occasions: CatalogueItem[]; collections: CatalogueItem[]; addresses: Address[]; cities: City[]; couriers: Courier[]; saved: string[]; settings: Settings;
};
