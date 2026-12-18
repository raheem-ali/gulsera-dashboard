// Sample catalogue for the frontend (no backend yet).
// All products, prices and shop names are illustrative. Replace with the real
// API (products, sellers, homepage content) when the backend is ready.

export const CURRENCY = "PKR";
export const money = (n: number) => `${CURRENCY} ${n.toLocaleString("en-US")}`;

import type { DeliverySettings } from "./delivery";

const img = (f: string) => `/gulsera/${f}`;

export type Category = { slug: string; name: string; image: string };
export type Occasion = { slug: string; name: string; icon: string };
export type Collection = { slug: string; name: string; image: string };
export type Seller = {
  slug: string;
  name: string;
  city: string;
  about: string;
  /** Orders for this shop are emailed here by the backend. */
  orderEmail: string;
  logoText: string;
  /** Set by the seller: charge per city. */
  delivery: DeliverySettings;
};
export type Product = {
  id: string;
  slug: string;
  name: string;
  price: number;
  compareAt?: number;
  images: string[];
  category: string;
  occasions: string[];
  collection?: string;
  seller: string;
  sizes: string[];
  colors: { name: string; hex: string }[];
  stock: number;
  fabric: string;
  description: string;
  newArrival?: boolean;
  createdAt: number;
};

export const categories: Category[] = [
  { slug: "kurtis", name: "Kurtis", image: img("cat-kurtis.jpg") },
  { slug: "co-ords", name: "Co-ords", image: img("cat-coords.jpg") },
  { slug: "dresses", name: "Dresses", image: img("cat-dresses.jpg") },
  { slug: "abayas", name: "Abayas", image: img("cat-abayas.jpg") },
  { slug: "eastern-wear", name: "Eastern Wear", image: img("cat-eastern.jpg") },
  { slug: "winter-wear", name: "Winter Wear", image: img("cat-winter.jpg") },
];

export const occasions: Occasion[] = [
  { slug: "everyday", name: "Everyday", icon: "calendar" },
  { slug: "workwear", name: "Workwear", icon: "briefcase" },
  { slug: "festive", name: "Festive", icon: "party" },
  { slug: "holiday", name: "Holiday", icon: "palm" },
  { slug: "wedding", name: "Wedding", icon: "rings" },
  { slug: "gifting", name: "Gifting", icon: "gift" },
];

export const collections: Collection[] = [
  { slug: "summer-edit", name: "Summer Edit", image: img("col-summer.jpg") },
  { slug: "lawn-classics", name: "Lawn Classics", image: img("col-lawn.jpg") },
  { slug: "modest-wear", name: "Modest Wear", image: img("col-modest.jpg") },
];

export const sellers: Seller[] = [
  { slug: "noor-atelier", name: "Noor Atelier", city: "Karachi", logoText: "NOOR ATELIER", orderEmail: "orders@noor-atelier.example", about: "Hand-embroidered kurtis and festive pieces, made in small batches.", delivery: { rates: { Karachi: 200, Hyderabad: 300, Lahore: 350, Islamabad: 400, Rawalpindi: 400 }, otherCities: 450, freeFrom: 10000, days: "2–4 days" } },
  { slug: "zarina-studio", name: "Zarina Studio", city: "Lahore", logoText: "ZARINA", orderEmail: "orders@zarina-studio.example", about: "Easy co-ords and everyday separates in breathable fabrics.", delivery: { rates: { Lahore: 150, Faisalabad: 250, Sialkot: 250, Islamabad: 300, Rawalpindi: 300, Karachi: 400 }, otherCities: 400, days: "3–5 days" } },
  { slug: "mehr-boutique", name: "Mehr Boutique", city: "Islamabad", logoText: "MEHR", orderEmail: "orders@mehr-boutique.example", about: "Modest wear and abayas with clean, elegant cuts.", delivery: { rates: { Islamabad: 150, Rawalpindi: 150, Peshawar: 300, Lahore: 300, Karachi: 450 }, otherCities: null, freeFrom: 15000, days: "2–5 days" } },
  { slug: "lawn-house", name: "Lawn House", city: "Karachi", logoText: "LAWN HOUSE", orderEmail: "orders@lawn-house.example", about: "Printed lawn and summer classics, ready to wear.", delivery: { rates: { Karachi: 0, Hyderabad: 200 }, otherCities: 350, days: "1–3 days" } },
  { slug: "rida-couture", name: "Rida Couture", city: "Faisalabad", logoText: "RIDA", orderEmail: "orders@rida-couture.example", about: "Wedding and occasion wear by an independent designer.", delivery: { rates: { Faisalabad: 200, Lahore: 250, Multan: 300, Karachi: 500, Quetta: null }, otherCities: 450, days: "4–6 days" } },
];

const S = ["XS", "S", "M", "L", "XL"];
const day = 86_400_000;
const T = Date.UTC(2026, 11, 10);

const baseProducts: Product[] = [
  { id: "g1", slug: "embroidered-lawn-kurti", name: "Embroidered Lawn Kurti", price: 4400, compareAt: 6000, images: [img("p1.jpg"), img("cat-eastern.jpg")], category: "kurtis", occasions: ["everyday", "workwear"], collection: "lawn-classics", seller: "noor-atelier", sizes: S, colors: [{ name: "Powder Blue", hex: "#A9C3CF" }, { name: "Mint", hex: "#BFD9CF" }], stock: 12, fabric: "Lawn", description: "A light lawn kurti with tonal thread embroidery on the yoke and sleeves. Straight cut, side slits.", newArrival: true, createdAt: T },
  { id: "g2", slug: "linen-co-ord-set", name: "Linen Co-ord Set", price: 6400, images: [img("p2.jpg"), img("cat-coords.jpg")], category: "co-ords", occasions: ["everyday", "holiday"], collection: "summer-edit", seller: "zarina-studio", sizes: S, colors: [{ name: "Ivory Floral", hex: "#EFE4CF" }], stock: 7, fabric: "Linen blend", description: "Printed floral shirt with matching straight trousers. Relaxed fit, soft linen blend.", newArrival: true, createdAt: T - day },
  { id: "g3", slug: "embroidered-dress", name: "Embroidered Dress", price: 10000, compareAt: 12400, images: [img("p3.jpg"), img("camp-festive.jpg")], category: "dresses", occasions: ["festive", "wedding"], seller: "rida-couture", sizes: S.slice(1), colors: [{ name: "Burgundy", hex: "#790C36" }], stock: 4, fabric: "Chiffon with organza dupatta", description: "Burgundy chiffon dress with dense embroidery and a sheer organza dupatta.", newArrival: true, createdAt: T - 2 * day },
  { id: "g4", slug: "lilac-chikankari-kurti", name: "Lilac Chikankari Kurti", price: 4800, images: [img("cat-kurtis.jpg"), img("col-summer.jpg")], category: "kurtis", occasions: ["everyday", "festive"], collection: "summer-edit", seller: "noor-atelier", sizes: S, colors: [{ name: "Lilac", hex: "#C9B6E4" }], stock: 9, fabric: "Cotton", description: "Lilac cotton kurti with chikankari-style embroidery and a notched neckline.", newArrival: true, createdAt: T - 3 * day },
  { id: "g5", slug: "sand-classic-shirt-set", name: "Sand Classic Shirt Set", price: 5800, images: [img("cat-coords.jpg"), img("camp-everyday.jpg")], category: "co-ords", occasions: ["workwear", "everyday"], seller: "zarina-studio", sizes: S, colors: [{ name: "Sand", hex: "#D8C3A5" }], stock: 15, fabric: "Cotton satin", description: "Collared button-down shirt with matching trousers. Smart enough for work.", createdAt: T - 6 * day },
  { id: "g6", slug: "blush-embroidered-dress", name: "Blush Embroidered Dress", price: 8200, images: [img("cat-dresses.jpg"), img("col-lawn.jpg")], category: "dresses", occasions: ["festive", "gifting"], collection: "lawn-classics", seller: "lawn-house", sizes: S, colors: [{ name: "Blush", hex: "#E7B8C0" }], stock: 6, fabric: "Lawn", description: "Blush pink dress with tonal embroidery down the front panel.", createdAt: T - 8 * day },
  { id: "g7", slug: "black-embroidered-abaya", name: "Black Embroidered Abaya", price: 9000, images: [img("cat-abayas.jpg"), img("col-modest.jpg")], category: "abayas", occasions: ["everyday", "festive"], collection: "modest-wear", seller: "mehr-boutique", sizes: ["S", "M", "L", "XL"], colors: [{ name: "Black", hex: "#1C1C1C" }], stock: 8, fabric: "Nida", description: "Classic black abaya with gold-tone embroidery on the front placket. Comes with a matching scarf.", newArrival: true, createdAt: T - 4 * day },
  { id: "g8", slug: "sage-eastern-suit", name: "Sage Eastern Suit", price: 7400, images: [img("cat-eastern.jpg"), img("p1.jpg")], category: "eastern-wear", occasions: ["festive", "gifting"], seller: "lawn-house", sizes: S, colors: [{ name: "Sage", hex: "#A8C8B8" }], stock: 0, fabric: "Lawn", description: "Three-piece sage suit with silver thread embroidery.", createdAt: T - 10 * day },
  { id: "g9", slug: "olive-winter-kurta", name: "Olive Winter Kurta", price: 7000, images: [img("cat-winter.jpg")], category: "winter-wear", occasions: ["everyday", "workwear"], seller: "noor-atelier", sizes: S, colors: [{ name: "Olive", hex: "#7B7445" }], stock: 11, fabric: "Khaddar", description: "Warm khaddar kurta in olive with embroidered neckline.", createdAt: T - 12 * day },
  { id: "g10", slug: "festive-burgundy-kurta", name: "Festive Burgundy Kurta", price: 8000, images: [img("camp-festive.jpg"), img("p3.jpg")], category: "eastern-wear", occasions: ["festive", "wedding"], seller: "rida-couture", sizes: S, colors: [{ name: "Burgundy", hex: "#790C36" }], stock: 5, fabric: "Raw silk", description: "Raw silk kurta with heavy neckline embroidery for festive days.", createdAt: T - 5 * day },
  { id: "g11", slug: "beige-everyday-shirt", name: "Beige Everyday Shirt", price: 3400, images: [img("camp-everyday.jpg"), img("cat-coords.jpg")], category: "co-ords", occasions: ["everyday", "workwear"], seller: "zarina-studio", sizes: S, colors: [{ name: "Beige", hex: "#D9C2A3" }], stock: 20, fabric: "Cotton", description: "A simple beige shirt that goes with everything.", createdAt: T - 14 * day },
  { id: "g12", slug: "modest-everyday-abaya", name: "Modest Everyday Abaya", price: 7400, images: [img("col-modest.jpg"), img("cat-abayas.jpg")], category: "abayas", occasions: ["everyday", "holiday"], collection: "modest-wear", seller: "mehr-boutique", sizes: ["S", "M", "L", "XL"], colors: [{ name: "Black", hex: "#1C1C1C" }], stock: 10, fabric: "Crepe", description: "Lightweight crepe abaya for every day.", createdAt: T - 9 * day },
];


// Extra sample listings so grids look like a real catalogue. Delete when the backend is connected.
const VARIANTS = [
  { pre: "Classic", mul: 0.85, off: 1.3 },
  { pre: "Premium", mul: 1.25, off: 1.2 },
  { pre: "Printed", mul: 0.95, off: 0 },
];
const extraProducts: Product[] = VARIANTS.flatMap((v, vi) =>
  baseProducts.map((b, i) => {
    const price = Math.round((b.price * v.mul) / 100) * 100;
    const seller = sellers[(i + vi + 1) % sellers.length].slug;
    return {
      ...b,
      id: `${b.id}-v${vi}`,
      slug: `${v.pre.toLowerCase()}-${b.slug}`,
      name: `${v.pre} ${b.name}`,
      price,
      compareAt: v.off ? Math.round((price * v.off) / 100) * 100 : undefined,
      images: [...b.images].reverse(),
      seller,
      stock: (i * 7 + vi * 3) % 11 === 0 ? 0 : 5 + ((i * 5 + vi) % 20),
      newArrival: (i + vi) % 3 === 0,
      createdAt: b.createdAt - (vi + 1) * 86_400_000 * 2,
    } as Product;
  })
);
export const products: Product[] = [...baseProducts, ...extraProducts];

export const heroSlides = [
  { kicker: "THE NEW EDIT", title: "Lawn\nCollection", copy: "Light fabrics. Effortless style.", image: img("hero-lawn.jpg"), href: "/explore?collection=lawn-classics" },
  { kicker: "FESTIVE EDIT", title: "Made for\nCelebrations", copy: "Embroidered pieces for special days.", image: img("camp-festive.jpg"), href: "/explore?occasion=festive" },
  { kicker: "MODEST WEAR", title: "Elegant\nAbayas", copy: "Clean cuts from independent boutiques.", image: img("col-modest.jpg"), href: "/explore?category=abayas" },
];

export const productBySlug = (slug: string) => products.find((p) => p.slug === slug);
export const sellerBySlug = (slug: string) => sellers.find((s) => s.slug === slug);
export const categoryBySlug = (slug: string) => categories.find((c) => c.slug === slug);
