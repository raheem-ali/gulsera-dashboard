// Demo data for the dashboards. Deterministic (seeded) so server and browser agree.
// Every table here maps to a Laravel table/resource in phase 2 (see docs/API_CONTRACT.md).

import { products as catalogue, sellers as catalogueSellers, categories, occasions, collections, heroSlides } from "./catalogue";
import { CITIES, quote } from "./delivery";
import { DAY, NOW, hash, mulberry32 } from "@/lib/utils";
import type {
  AuditLog, Address, Buyer, Campaign, CatalogueItem, Coupon, HeroSlide, Notice, Order, OrderLine, OrderStatus, Payout, ProductRow, ProductStatus,
  ReturnRequest, Review, SellerAccount, Staff, SubOrder, Subscriber, Ticket,
} from "@/lib/types";

const rnd = mulberry32(20261217);
const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
const iso = (t: number) => new Date(t).toISOString();
const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));

export const ME = { buyer: "b1", seller: "noor-atelier" } as const;

// ───────────────────────── sellers
const owners: Record<string, [string, string]> = {
  "noor-atelier": ["Noor Fatima", "03001234567"],
  "zarina-studio": ["Zarina Aslam", "03214567890"],
  "mehr-boutique": ["Mehr Un Nisa", "03334561234"],
  "lawn-house": ["Kamran Siddiqui", "03451239876"],
  "rida-couture": ["Rida Chaudhry", "03007896543"],
};
const sellerRows: SellerAccount[] = catalogueSellers.map((s, i) => ({
  ...s,
  id: s.slug,
  ownerName: owners[s.slug][0],
  email: s.orderEmail.replace("orders@", "hello@"),
  phone: owners[s.slug][1],
  status: "active" as const,
  kyc: "verified" as const,
  commission: [10, 10, 9, 11, 12][i],
  joined: iso(Date.UTC(2025, 2 + i, 8 + i)),
  rating: [4.8, 4.6, 4.7, 4.4, 4.9][i],
  payoutMethod: ["Bank transfer", "JazzCash", "Bank transfer", "Easypaisa", "Bank transfer"][i],
  payoutAccount: ["PK36 MEZN **** 4417", "0300 *** 4567", "PK12 HABB **** 9081", "0345 *** 9876", "PK48 UNIL **** 2250"][i],
  featured: i === 0 || i === 4,
}));
const extraSellers: SellerAccount[] = [
  { slug: "hira-collective", name: "Hira Collective", city: "Lahore", logoText: "HIRA", orderEmail: "orders@hira-collective.example", about: "Contemporary co-ords and linen separates.", delivery: { rates: { Lahore: 150, Islamabad: 300 }, otherCities: 400, days: "3–5 days" }, id: "hira-collective", ownerName: "Hira Javed", email: "hello@hira-collective.example", phone: "03125551122", status: "pending", kyc: "pending", commission: 10, joined: iso(NOW - 2 * DAY), rating: 0, payoutMethod: "Bank transfer", payoutAccount: "PK55 MEZN **** 0031", featured: false, note: "Instagram boutique, 12k followers. Wants to list 40 pieces." },
  { slug: "amal-abayas", name: "Amal Abayas", city: "Karachi", logoText: "AMAL", orderEmail: "orders@amal-abayas.example", about: "Everyday and occasion abayas.", delivery: { rates: { Karachi: 180 }, otherCities: 450, days: "2–4 days" }, id: "amal-abayas", ownerName: "Amal Qadir", email: "hello@amal-abayas.example", phone: "03339998877", status: "pending", kyc: "pending", commission: 10, joined: iso(NOW - 5 * DAY), rating: 0, payoutMethod: "JazzCash", payoutAccount: "0333 *** 8877", featured: false, note: "Documents uploaded, CNIC photo is blurry." },
  { slug: "sana-loom", name: "Sana Loom", city: "Multan", logoText: "SANA LOOM", orderEmail: "orders@sana-loom.example", about: "Hand-loomed shawls and winter wear.", delivery: { rates: { Multan: 150 }, otherCities: 400, days: "3–6 days" }, id: "sana-loom", ownerName: "Sana Yaqoob", email: "hello@sana-loom.example", phone: "03017776655", status: "suspended", kyc: "verified", commission: 11, joined: iso(Date.UTC(2025, 8, 3)), rating: 3.6, payoutMethod: "Bank transfer", payoutAccount: "PK77 ALFH **** 1120", featured: false, note: "Suspended after 3 unfulfilled orders in November." },
];
export const sellerList: SellerAccount[] = [...sellerRows, ...extraSellers];

// ───────────────────────── buyers
const buyerNames = ["Ayesha Malik", "Fatima Zahra", "Hina Rehman", "Sana Iqbal", "Maryam Khan", "Zainab Ali", "Nimra Sheikh", "Areeba Tariq", "Laiba Noor", "Mahnoor Aslam", "Iqra Hussain", "Rabia Qureshi", "Sidra Anwar", "Komal Raza", "Anum Farooq", "Hira Siddiqui", "Mehwish Butt", "Bushra Javed", "Kinza Ahmed", "Amna Shahid", "Sumaira Baig", "Tehreem Chaudhry", "Noor Fatima", "Ramsha Akhtar", "Alizeh Mirza", "Dua Yousuf", "Eman Rauf", "Faiza Naeem", "Ghazal Haider", "Husna Imran", "Inaya Saeed", "Jannat Bibi", "Kiran Bukhari", "Lubna Chishti", "Mishal Dar", "Nargis Wahid"];
const areas: Record<string, string[]> = {
  Karachi: ["DHA Phase 6", "Gulshan-e-Iqbal", "Clifton Block 5", "North Nazimabad"],
  Lahore: ["Gulberg III", "Johar Town", "DHA Phase 5", "Model Town"],
  Islamabad: ["F-8 Markaz", "G-11", "E-11", "I-8"],
  Rawalpindi: ["Bahria Town Ph 4", "Satellite Town", "Saddar"],
  Faisalabad: ["Peoples Colony", "Madina Town"],
  Multan: ["Cantt", "Gulgasht Colony"],
  Peshawar: ["University Town", "Hayatabad Ph 3"],
  Hyderabad: ["Latifabad", "Qasimabad"],
  Quetta: ["Satellite Town", "Jinnah Road"],
  Sialkot: ["Cantt", "Paris Road"],
};
const weightedCities = ["Karachi", "Karachi", "Karachi", "Lahore", "Lahore", "Lahore", "Islamabad", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar", "Hyderabad", "Sialkot"];
const buyerRows: Buyer[] = buyerNames.map((name, i) => {
  const city = i === 0 ? "Lahore" : pick(weightedCities);
  const handle = name.toLowerCase().replace(/[^a-z]+/g, ".");
  return {
    id: `b${i + 1}`,
    name,
    email: `${handle}@example.com`,
    phone: `03${int(0, 4)}${int(0, 9)}${String(int(1000000, 9999999))}`,
    city,
    joined: iso(NOW - int(8, 420) * DAY),
    status: i === 17 ? "blocked" : "active",
    marketing: rnd() > 0.3,
  };
});

// ───────────────────────── products
const productRows: ProductRow[] = catalogue.map((p, i) => {
  const h = hash(p.id);
  const status: ProductStatus = p.stock === 0 ? "active" : i % 17 === 5 ? "pending" : i % 23 === 7 ? "draft" : i % 29 === 11 ? "flagged" : "active";
  return {
    ...p,
    status,
    sold: 20 + (h % 480),
    views: 900 + (h % 14000),
    rating: Math.round((4 + (h % 10) / 10) * 10) / 10,
    reviews: 8 + (h % 140),
    featured: i % 9 === 0,
    sku: `GS-${p.category.slice(0, 3).toUpperCase()}-${String(1000 + (h % 8999))}`,
  };
});

// ───────────────────────── orders
const couriers = ["TCS", "Leopards", "M&P", "Trax", "PostEx"];
const streets = ["House 12, Street 5", "Flat 4B, Rose Apartments", "House 221, Lane 3", "Plot 18, Block C", "House 7, Street 22", "Flat 9, Sunrise Heights"];

function buildOrder(i: number): Order {
  const ageDays = i < 4 ? i * 0.6 + 0.2 : Math.floor(Math.pow(rnd(), 1.5) * 340) + (i < 9 ? 3 : 0);
  const createdAt = NOW - ageDays * DAY - rnd() * 0.5 * DAY;
  const buyer = i < 9 ? buyerRows[0] : pick(buyerRows.filter((b) => b.status === "active"));
  const nLines = 1 + (rnd() < 0.38 ? 1 : 0) + (rnd() < 0.12 ? 1 : 0);
  const chosen: typeof productRows = [];
  while (chosen.length < nLines) {
    const p = pick(productRows.filter((x) => x.stock > 0));
    if (!chosen.includes(p)) chosen.push(p);
  }
  let city = buyer.city;
  const bySeller = new Map<string, OrderLine[]>();
  for (const p of chosen) {
    const l: OrderLine = { productId: p.id, name: p.name, image: p.images[0], size: pick(p.sizes), color: p.colors[0]?.name ?? "", qty: rnd() < 0.2 ? 2 : 1, price: p.price };
    bySeller.set(p.seller, [...(bySeller.get(p.seller) ?? []), l]);
  }
  const unavailable = [...bySeller.keys()].some((s) => !quote(sellerList.find((x) => x.id === s)!.delivery, city, 5000).available);
  if (unavailable) city = sellerList.find((x) => x.id === [...bySeller.keys()][0])!.city;

  const id = `GS-${10234 + (150 - i) * 3}`;
  const oldDays = ageDays;
  const finalStatus = (): OrderStatus => {
    if (oldDays < 0.8) return rnd() < 0.7 ? "placed" : "confirmed";
    if (oldDays < 2.5) return pick(["confirmed", "confirmed", "packed"] as OrderStatus[]);
    if (oldDays < 6) return pick(["packed", "shipped", "shipped"] as OrderStatus[]);
    const r = rnd();
    return r < 0.86 ? "delivered" : r < 0.93 ? "cancelled" : "returned";
  };
  const flow: OrderStatus[] = ["placed", "confirmed", "packed", "shipped", "delivered"];
  const subs: SubOrder[] = [...bySeller.entries()].map(([sellerId, lines], si) => {
    const seller = sellerList.find((x) => x.id === sellerId)!;
    const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
    const q = quote(seller.delivery, city, subtotal);
    const status = finalStatusFor(i, si, finalStatus());
    const idx = status === "cancelled" ? 1 : status === "returned" ? 4 : flow.indexOf(status);
    const history = flow.slice(0, idx + 1).map((s, k) => ({ status: s, at: iso(createdAt + k * (0.55 + rnd() * 0.6) * DAY) }));
    if (status === "cancelled") history.push({ status: "cancelled", at: iso(createdAt + 0.7 * DAY) });
    if (status === "returned") history.push({ status: "returned", at: iso(createdAt + 7 * DAY) });
    const shipped = idx >= 3 && status !== "cancelled";
    return {
      id: `${id}-${String.fromCharCode(65 + si)}`,
      seller: sellerId,
      lines,
      subtotal,
      deliveryFee: q.available ? q.fee : 0,
      status,
      courier: shipped ? couriers[(hash(id) + si) % couriers.length] : undefined,
      tracking: shipped ? `${couriers[(hash(id) + si) % couriers.length].slice(0, 2).toUpperCase()}${String(70000000 + (hash(id + si) % 29999999))}` : undefined,
      history,
    };
  });
  const subtotal = subs.reduce((s, x) => s + x.subtotal, 0);
  const deliveryFee = subs.reduce((s, x) => s + x.deliveryFee, 0);
  const allDone = subs.every((s) => s.status === "delivered");
  const payment: Order["payment"] = rnd() < 0.82 ? "cod" : "card_on_delivery";
  return {
    id,
    createdAt: iso(createdAt),
    buyerId: buyer.id,
    customer: { name: buyer.name, phone: buyer.phone, email: buyer.email, line1: pick(streets), area: pick(areas[city] ?? ["City centre"]), city },
    payment,
    paymentStatus: allDone ? (oldDays > 14 && rnd() < 0.7 ? "remitted" : "collected") : "pending",
    subs,
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    notes: rnd() < 0.12 ? "Please call before delivery." : undefined,
  };
}
function finalStatusFor(_i: number, si: number, s: OrderStatus): OrderStatus {
  // a second seller in the same order is usually one step behind
  if (si === 0) return s;
  const order: OrderStatus[] = ["placed", "confirmed", "packed", "shipped", "delivered"];
  const k = order.indexOf(s);
  return k > 0 && rnd() < 0.5 ? order[k - 1] : s;
}
const orderRows: Order[] = Array.from({ length: 150 }, (_, i) => buildOrder(i)).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));

// ───────────────────────── reviews
const reviewText = [
  ["Beautiful fabric and the embroidery is even nicer in person.", 5], ["Fit is true to size. Arrived in 3 days.", 5], ["Colour slightly different from the photo but still lovely.", 4],
  ["Stitching on the sleeve came loose after one wash.", 2], ["Perfect for work. I ordered a second one in beige.", 5], ["Good quality for the price. Packaging was neat.", 4],
  ["Size M was too tight, please check the size guide.", 3], ["The lawn is soft and breathable, great for summer.", 5], ["Delivery took a week, product is fine.", 3], ["Wore it to a mehndi and got so many compliments.", 5],
] as const;
const reviewRows: Review[] = Array.from({ length: 44 }, (_, i) => {
  const p = productRows[(i * 5) % productRows.length];
  const [text, rating] = reviewText[i % reviewText.length];
  const status = i % 13 === 4 ? "flagged" : i % 19 === 7 ? "hidden" : "published";
  return { id: `r${i + 1}`, productId: p.id, seller: p.seller, buyerName: buyerRows[(i * 3) % buyerRows.length].name, rating, text, date: iso(NOW - (i * 3 + 1) * DAY), status, reply: i % 4 === 0 && status === "published" ? "Thank you for your kind words, we hope to see you again soon!" : undefined };
});

// ───────────────────────── returns
const reasons = ["Size too small", "Size too large", "Colour not as shown", "Damaged on arrival", "Changed my mind", "Wrong item received"];
const returnStatuses: ReturnRequest["status"][] = ["requested", "requested", "approved", "received", "refunded", "refunded", "rejected", "requested", "approved", "refunded"];
const returnRows: ReturnRequest[] = orderRows.filter((o) => o.subs.some((s) => s.status === "delivered" || s.status === "returned")).slice(0, 10).map((o, i) => {
  const s = o.subs.find((x) => x.status === "delivered" || x.status === "returned")!;
  const l = s.lines[0];
  return { id: `RT-${2040 + i}`, orderId: o.id, productId: l.productId, productName: l.name, image: l.image, seller: s.seller, buyerId: o.buyerId, buyerName: o.customer.name, reason: reasons[i % reasons.length], type: i % 3 === 0 ? "exchange" : "return", amount: l.price * l.qty, status: returnStatuses[i], createdAt: iso(NOW - (i * 2 + 1) * DAY), note: i % 4 === 0 ? "Photos attached. Seam open at the shoulder." : undefined };
});

// ───────────────────────── payouts
const payoutRows: Payout[] = sellerRows.flatMap((s, si) =>
  [0, 1, 2, 3].map((k) => {
    const gross = int(180, 620) * 1000 + si * 21000;
    const fee = Math.round(gross * (s.commission / 100));
    return { id: `PO-${3100 + si * 10 + k}`, seller: s.id, amount: gross - fee, fee, status: k === 0 ? (si % 2 ? "processing" : "pending") : "paid", method: s.payoutMethod, period: ["1–15 Dec", "16–30 Nov", "1–15 Nov", "16–31 Oct"][k], createdAt: iso(NOW - (k * 15 + 2) * DAY), orders: int(24, 96) } as Payout;
  }),
).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));

// ───────────────────────── tickets
const tk = (id: string, subject: string, topic: string, role: "buyer" | "seller", requester: string, status: Ticket["status"], priority: Ticket["priority"], ageD: number, msgs: [Ticket["messages"][0]["from"], string, string][], orderId?: string): Ticket => ({
  id, subject, topic, role, requester, orderId, status, priority, createdAt: iso(NOW - ageD * DAY), assignee: status === "open" ? undefined : "Sidra (Support)",
  messages: msgs.map(([from, name, text], i) => ({ from, name, text, at: iso(NOW - ageD * DAY + i * 0.15 * DAY) })),
});
const ticketRows: Ticket[] = [
  tk("TK-501", "My order has not arrived", "Delivery", "buyer", "Ayesha Malik", "open", "high", 0.3, [["customer", "Ayesha Malik", "My order was shipped 4 days ago but tracking has not moved. Can you check with the courier?"]], orderRows.find((o) => o.buyerId === "b1")?.id),
  tk("TK-498", "Wrong size delivered", "Returns", "buyer", "Hina Rehman", "pending", "normal", 1.5, [["customer", "Hina Rehman", "I ordered size M but received L."], ["support", "Sidra (Support)", "Sorry about that. We have asked the seller for an exchange. Could you share a photo of the tag?"]]),
  tk("TK-494", "Payout for 16–30 Nov not received", "Payouts", "seller", "Zarina Studio", "open", "high", 2, [["customer", "Zarina Aslam", "The payout shows paid but our JazzCash balance has not changed."]]),
  tk("TK-490", "How do I change my delivery rates?", "Seller help", "seller", "Lawn House", "resolved", "low", 4, [["customer", "Kamran Siddiqui", "Where can I edit city-wise delivery charges?"], ["support", "Sidra (Support)", "Open Delivery in your seller dashboard. Each city has its own rate."], ["customer", "Kamran Siddiqui", "Found it, thanks!"]]),
  tk("TK-487", "Refund not received", "Payments", "buyer", "Maryam Khan", "pending", "high", 5, [["customer", "Maryam Khan", "Return was picked up 6 days ago."], ["support", "Sidra (Support)", "Refund was approved today. It reaches your account in 2 working days."]]),
  tk("TK-481", "Product photos rejected", "Catalogue", "seller", "Mehr Boutique", "resolved", "normal", 8, [["customer", "Mehr Un Nisa", "Why was my abaya listing rejected?"], ["support", "Sidra (Support)", "Photos need a plain background. Please re-upload."]]),
  tk("TK-476", "Cannot apply coupon", "Offers", "buyer", "Sana Iqbal", "open", "low", 0.9, [["customer", "Sana Iqbal", "WINTER10 says invalid at checkout."]]),
  tk("TK-470", "Add a new category", "Catalogue", "seller", "Rida Couture", "open", "normal", 3, [["customer", "Rida Chaudhry", "Can you add Bridal as a category?"]]),
];

// ───────────────────────── coupons
const couponRows: Coupon[] = [
  { id: "c1", code: "WELCOME10", kind: "percent", value: 10, minSpend: 3000, uses: 482, limit: null, status: "active", scope: "All stores", ends: iso(Date.UTC(2027, 5, 30)) },
  { id: "c2", code: "WINTER15", kind: "percent", value: 15, minSpend: 6000, uses: 213, limit: 1000, status: "active", scope: "Winter Wear", ends: iso(Date.UTC(2027, 0, 31)) },
  { id: "c3", code: "FREESHIP", kind: "flat", value: 250, minSpend: 5000, uses: 640, limit: 2000, status: "active", scope: "All stores", ends: iso(Date.UTC(2026, 11, 31)) },
  { id: "c4", code: "NOOR500", kind: "flat", value: 500, minSpend: 4500, uses: 38, limit: 200, status: "active", scope: "Noor Atelier", ends: iso(Date.UTC(2027, 0, 15)), seller: "noor-atelier" },
  { id: "c5", code: "EID25", kind: "percent", value: 25, minSpend: 8000, uses: 1204, limit: 1500, status: "expired", scope: "Festive", ends: iso(Date.UTC(2026, 5, 10)) },
  { id: "c6", code: "NEWYEAR20", kind: "percent", value: 20, minSpend: 7000, uses: 0, limit: 800, status: "scheduled", scope: "All stores", ends: iso(Date.UTC(2027, 0, 5)) },
];

// ───────────────────────── notifications per role
const notices: Record<"admin" | "seller" | "buyer", Notice[]> = {
  admin: [
    { id: "n1", title: "2 seller applications waiting", body: "Hira Collective and Amal Abayas need review.", at: iso(NOW - 0.1 * DAY), unread: true, kind: "seller" },
    { id: "n2", title: "Payout batch ready", body: "5 payouts totalling PKR 1.9M are pending approval.", at: iso(NOW - 0.4 * DAY), unread: true, kind: "money" },
    { id: "n3", title: "Review flagged", body: "A review on Embroidered Lawn Kurti was reported.", at: iso(NOW - 1 * DAY), unread: true, kind: "review" },
    { id: "n4", title: "3 return requests open", body: "Oldest request is 4 days old.", at: iso(NOW - 2 * DAY), unread: false, kind: "return" },
    { id: "n5", title: "Courier COD remittance matched", body: "TCS batch TC-8821 reconciled, PKR 412,300.", at: iso(NOW - 3 * DAY), unread: false, kind: "money" },
  ],
  seller: [
    { id: "n1", title: "New order GS-10234-A", body: "Embroidered Lawn Kurti × 1 to Lahore.", at: iso(NOW - 0.05 * DAY), unread: true, kind: "order" },
    { id: "n2", title: "Low stock: Lilac Chikankari Kurti", body: "Only 3 left in stock.", at: iso(NOW - 0.3 * DAY), unread: true, kind: "stock" },
    { id: "n3", title: "New 5-star review", body: "“Beautiful fabric and the embroidery is even nicer in person.”", at: iso(NOW - 0.8 * DAY), unread: true, kind: "review" },
    { id: "n4", title: "Payout of PKR 412,300 is processing", body: "Expected in your account by Friday.", at: iso(NOW - 1.5 * DAY), unread: false, kind: "money" },
    { id: "n5", title: "Return requested", body: "Size too small on Classic Lawn Kurti.", at: iso(NOW - 2 * DAY), unread: false, kind: "return" },
  ],
  buyer: [
    { id: "n1", title: "Your order is on the way", body: "TCS picked up your parcel from Noor Atelier.", at: iso(NOW - 0.1 * DAY), unread: true, kind: "order" },
    { id: "n2", title: "Price drop on a saved item", body: "Linen Co-ord Set is now 15% off.", at: iso(NOW - 0.7 * DAY), unread: true, kind: "money" },
    { id: "n3", title: "How was your kurti?", body: "Share a review and help other shoppers.", at: iso(NOW - 2 * DAY), unread: false, kind: "review" },
    { id: "n4", title: "Refund processed", body: "PKR 4,400 is on its way to your account.", at: iso(NOW - 6 * DAY), unread: false, kind: "money" },
  ],
};

// ───────────────────────── admin extras
const auditRows: AuditLog[] = [
  ["Amina Rahman", "Super admin", "Approved seller", "Mehr Boutique"], ["Bilal Sheikh", "Finance", "Approved payout", "PO-3120"], ["Sidra Naveed", "Support", "Replied to ticket", "TK-498"],
  ["Amina Rahman", "Super admin", "Suspended seller", "Sana Loom"], ["Bilal Sheikh", "Finance", "Marked COD remitted", "GS-10387"], ["Usman Tariq", "Catalogue", "Hid product", "Printed Sage Eastern Suit"],
  ["Amina Rahman", "Super admin", "Changed commission", "Lawn House 10% → 11%"], ["Sidra Naveed", "Support", "Refunded return", "RT-2044"], ["Usman Tariq", "Catalogue", "Created collection", "Winter Edit"],
  ["Amina Rahman", "Super admin", "Edited homepage banner", "Festive edit"], ["Bilal Sheikh", "Finance", "Exported report", "Sales Nov 2026"], ["Amina Rahman", "Super admin", "Invited staff", "usman@gulsera.example"],
].map(([actor, role, action, target], i) => ({ id: `a${i}`, actor, role, action, target, at: iso(NOW - (i * 0.37 + 0.05) * DAY), ip: `39.${40 + i}.${12 + i * 3}.${100 + i}` }));
const staffRows: Staff[] = [
  { id: "s1", name: "Amina Rahman", email: "amina@gulsera.example", role: "Super admin", status: "active", lastSeen: iso(NOW - 0.01 * DAY) },
  { id: "s2", name: "Bilal Sheikh", email: "bilal@gulsera.example", role: "Finance", status: "active", lastSeen: iso(NOW - 0.2 * DAY) },
  { id: "s3", name: "Sidra Naveed", email: "sidra@gulsera.example", role: "Support", status: "active", lastSeen: iso(NOW - 0.05 * DAY) },
  { id: "s4", name: "Usman Tariq", email: "usman@gulsera.example", role: "Catalogue", status: "active", lastSeen: iso(NOW - 1.1 * DAY) },
  { id: "s5", name: "Zoya Anwar", email: "zoya@gulsera.example", role: "Operations", status: "invited", lastSeen: iso(NOW - 3 * DAY) },
];
const slides: HeroSlide[] = heroSlides.map((h, i) => ({ id: `h${i + 1}`, kicker: h.kicker, title: h.title.replace("\n", " "), copy: h.copy, image: h.image, href: h.href, active: i < 3 }));
const campaignRows: Campaign[] = [
  { id: "cp1", name: "Festive sale", placement: "Shop-all menu + home", image: "/gulsera/camp-festive.jpg", discount: "Up to 40% off", starts: iso(Date.UTC(2026, 11, 1)), ends: iso(Date.UTC(2026, 11, 31)), status: "live", clicks: 18420 },
  { id: "cp2", name: "Everyday essentials", placement: "Home mid banner", image: "/gulsera/camp-everyday.jpg", discount: "From PKR 3,400", starts: iso(Date.UTC(2026, 10, 15)), ends: iso(Date.UTC(2027, 0, 15)), status: "live", clicks: 9210 },
  { id: "cp3", name: "New year edit", placement: "Home hero", image: "/gulsera/women-banner.jpg", discount: "Fresh arrivals", starts: iso(Date.UTC(2027, 0, 1)), ends: iso(Date.UTC(2027, 0, 31)), status: "scheduled", clicks: 0 },
  { id: "cp4", name: "Summer lawn", placement: "Home hero", image: "/gulsera/hero-lawn.jpg", discount: "Lawn classics", starts: iso(Date.UTC(2026, 3, 1)), ends: iso(Date.UTC(2026, 6, 30)), status: "ended", clicks: 41230 },
];
const subscriberRows: Subscriber[] = Array.from({ length: 26 }, (_, i) => ({ id: `sub${i}`, email: `${buyerNames[i % buyerNames.length].split(" ")[0].toLowerCase()}${i}@example.com`, at: iso(NOW - (i * 2.3 + 0.4) * DAY), source: ["Footer form", "Checkout", "Footer form", "Sign-up"][i % 4], status: i % 9 === 8 ? "unsubscribed" : "subscribed" }));

const cat = (list: { slug: string; name: string; image?: string; icon?: string }[], key: "category" | "occasion" | "collection"): CatalogueItem[] =>
  list.map((c, i) => ({ id: c.slug, slug: c.slug, name: c.name, image: c.image, icon: c.icon, active: true, count: productRows.filter((p) => (key === "occasion" ? p.occasions.includes(c.slug) : p[key] === c.slug)).length || 3 + i }));

const addressRows: Address[] = [
  { id: "ad1", label: "Home", name: "Ayesha Malik", phone: buyerRows[0].phone, line1: "House 12, Street 5", area: "Gulberg III", city: "Lahore", isDefault: true },
  { id: "ad2", label: "Office", name: "Ayesha Malik", phone: buyerRows[0].phone, line1: "Floor 3, Arfa Tower", area: "Ferozepur Road", city: "Lahore", isDefault: false },
  { id: "ad3", label: "Parents", name: "Razia Malik", phone: "03214440099", line1: "House 44, Block F", area: "Bahria Town Ph 4", city: "Rawalpindi", isDefault: false },
];

export function seedDb() {
  return {
    sellers: sellerList,
    buyers: buyerRows,
    products: productRows,
    orders: orderRows,
    reviews: reviewRows,
    returns: returnRows,
    payouts: payoutRows,
    tickets: ticketRows,
    coupons: couponRows,
    notices,
    audit: auditRows,
    staff: staffRows,
    slides,
    campaigns: campaignRows,
    subscribers: subscriberRows,
    categories: cat(categories, "category"),
    occasions: cat(occasions, "occasion"),
    collections: cat(collections, "collection"),
    addresses: addressRows,
    cities: CITIES.map((c, i) => ({ id: c, name: c, active: c !== "Quetta", cod: true, orders: 1200 - i * 90 })),
    saved: productRows.filter((_, i) => [0, 3, 6, 9, 14, 20, 25].includes(i)).map((p) => p.id),
    settings: {
      siteName: "Gulsera", supportEmail: "support@gulsera.example", currency: "PKR", defaultCommission: 10,
      cod: true, cardOnDelivery: true, jazzcash: false, easypaisa: false, autoApproveProducts: false, payoutSchedule: "Every 15 days", minPayout: 5000, returnWindowDays: 7, codFee: 0,
    },
  };
}
export type DB = ReturnType<typeof seedDb>;
