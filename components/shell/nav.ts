import {
  LayoutDashboard, ShoppingBag, Store, Users, Shirt, RotateCcw, Layers, Image as ImageIcon, Star, CreditCard, Wallet, BarChart3, Megaphone, LifeBuoy, MapPin, ShieldCheck,
  ScrollText, Settings, Heart, Package, Boxes, Truck, BadgePercent, TrendingUp, Landmark, UserCircle, Bell, Home, Tag, Mail, type LucideIcon,
} from "lucide-react";
import { ME } from "@/lib/db";
import type { Role } from "@/lib/types";
import type { DB } from "@/lib/types";
import { sellerStats } from "@/lib/derive";

export type NavChild = { label: string; href: string };
export type NavItem = { label: string; href: string; icon: LucideIcon; badge?: number; children?: NavChild[]; hot?: string };
export type NavGroup = { title: string; items: NavItem[] };

export const ROLE_LABEL: Record<Role, string> = { admin: "Admin", seller: "Seller", buyer: "Buyer" };

export function navFor(role: Role, db: DB): NavGroup[] {
  if (role === "admin") {
    const pendingSellers = db.sellers.filter((s) => s.status === "pending").length;
    const openReturns = db.returns.filter((r) => r.status === "requested").length;
    const openTickets = db.tickets.filter((t) => t.status === "open").length;
    const flagged = db.reviews.filter((r) => r.status === "flagged").length + db.products.filter((p) => p.status === "pending" || p.status === "flagged").length;
    return [
      { title: "Overview", items: [{ label: "Dashboard", href: "/admin", icon: LayoutDashboard }] },
      { title: "Marketplace", items: [
        { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
        { label: "Sellers", href: "/admin/sellers", icon: Store, badge: pendingSellers },
        { label: "Buyers", href: "/admin/buyers", icon: Users },
        { label: "Products", href: "/admin/products", icon: Shirt, badge: flagged },
        { label: "Returns", href: "/admin/returns", icon: RotateCcw, badge: openReturns },
      ] },
      { title: "Storefront", items: [
        { label: "Catalogue", href: "/admin/catalogue", icon: Layers, children: [
          { label: "Categories", href: "/admin/catalogue/categories" }, { label: "Subcategories", href: "/admin/catalogue/subcategories" }, { label: "Occasions", href: "/admin/catalogue/occasions" }, { label: "Collections", href: "/admin/catalogue/collections" },
        ] },
        { label: "Homepage", href: "/admin/homepage", icon: ImageIcon },
        { label: "Reviews", href: "/admin/reviews", icon: Star },
      ] },
      { title: "Money", items: [
        { label: "Payments", href: "/admin/payments", icon: CreditCard },
        { label: "Payouts", href: "/admin/payouts", icon: Wallet },
        { label: "Reports", href: "/admin/reports", icon: BarChart3 },
      ] },
      { title: "Growth & care", items: [
        { label: "Marketing", href: "/admin/marketing", icon: Megaphone, children: [{ label: "Coupons", href: "/admin/marketing/coupons" }, { label: "Newsletter", href: "/admin/marketing/newsletter" }] },
        { label: "Support", href: "/admin/support", icon: LifeBuoy, badge: openTickets },
      ] },
      { title: "System", items: [
        { label: "Delivery & cities", href: "/admin/delivery", icon: MapPin },
        { label: "Staff & roles", href: "/admin/staff", icon: ShieldCheck },
        { label: "Audit log", href: "/admin/audit", icon: ScrollText },
        { label: "Settings", href: "/admin/settings", icon: Settings },
      ] },
    ];
  }
  if (role === "seller") {
    const st = sellerStats(db, ME.seller);
    const lowStock = db.products.filter((p) => p.seller === ME.seller && p.stock <= 3).length;
    return [
      { title: "Overview", items: [{ label: "Dashboard", href: "/seller", icon: LayoutDashboard }] },
      { title: "Sales", items: [
        { label: "Orders", href: "/seller/orders", icon: ShoppingBag, badge: st.newOrders },
        { label: "Products", href: "/seller/products", icon: Shirt },
        { label: "Inventory", href: "/seller/inventory", icon: Boxes, badge: lowStock },
        { label: "Returns", href: "/seller/returns", icon: RotateCcw, badge: db.returns.filter((r) => r.seller === ME.seller && r.status === "requested").length },
        { label: "Reviews", href: "/seller/reviews", icon: Star },
      ] },
      { title: "Grow", items: [
        { label: "Promotions", href: "/seller/promotions", icon: BadgePercent },
        { label: "Analytics", href: "/seller/analytics", icon: TrendingUp },
      ] },
      { title: "Money", items: [{ label: "Earnings", href: "/seller/earnings", icon: Landmark }] },
      { title: "My shop", items: [
        { label: "Delivery charges", href: "/seller/delivery", icon: Truck },
        { label: "Shop profile", href: "/seller/shop", icon: Store },
        { label: "Support", href: "/seller/support", icon: LifeBuoy },
        { label: "Settings", href: "/seller/settings", icon: Settings },
      ] },
    ];
  }
  const live = db.orders.filter((o) => o.buyerId === ME.buyer && o.subs.some((s) => ["placed", "confirmed", "packed", "shipped"].includes(s.status))).length;
  return [
    { title: "Overview", items: [{ label: "Dashboard", href: "/buyer", icon: LayoutDashboard }] },
    { title: "Shopping", items: [
      { label: "My orders", href: "/buyer/orders", icon: Package, badge: live },
      { label: "Returns", href: "/buyer/returns", icon: RotateCcw },
      { label: "Saved items", href: "/buyer/saved", icon: Heart },
      { label: "My reviews", href: "/buyer/reviews", icon: Star },
    ] },
    { title: "Account", items: [
      { label: "Addresses", href: "/buyer/addresses", icon: Home },
      { label: "Support", href: "/buyer/support", icon: LifeBuoy },
      { label: "Notifications", href: "/buyer/notifications", icon: Bell },
      { label: "Settings", href: "/buyer/settings", icon: UserCircle },
    ] },
  ];
}

export const ICONS = { Tag, Mail };
