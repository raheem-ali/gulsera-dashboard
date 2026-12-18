# Gulsera Dashboard (frontend)

Buyer, Seller and Admin dashboards for the Gulsera marketplace. Next.js 14 (App Router), React 18, Tailwind 3.4, framer-motion, lucide-react, TypeScript. Same stack and brand tokens as the storefront.

## Run

```bash
npm install
cp .env.example .env.local
npm run dev        # http://localhost:3001
```

Open `/login` and pick a role (Buyer, Seller or Admin). In the app, use **Preview as** in the profile menu to switch roles. Press **Ctrl/⌘ K** for the command palette.

## Demo mode

`NEXT_PUBLIC_USE_MOCK=true` (default) runs on a deterministic in-memory database, so every action works (confirm order, approve seller, reply to ticket, edit product...) but resets on refresh. Demo identities: buyer Ayesha Malik, seller Noor Atelier, admin Amina Rahman.

## Structure

| Path | What |
|---|---|
| `app/admin`, `app/seller`, `app/buyer` | Routes for each role (each has a `layout.tsx` wrapping `Shell`) |
| `components/shell` | Sidebar, top bar, notifications, command palette, `nav.ts` (menu per role) |
| `components/ui` | Buttons, cards, stat cards, tables, forms, drawers, modals, toasts |
| `components/charts` | Hand-built SVG charts (area, bar, donut, sparkline, heatmap, ring) |
| `lib/data/mock.ts` | Seed data. Replace with API calls |
| `lib/db.ts` | `useDb`, `patch`, `add`, `remove`: the single seam to swap for the Laravel API |
| `lib/auth.tsx` | Preview sign-in via localStorage. Replace with Sanctum login |
| `docs/API_CONTRACT.md` | Endpoints the Laravel backend should provide |

## Brand

Burgundy `#790D36` (logo, brand panels, top strip), pink `#D81B60` (actions, active states), ink `#111`, ivory `#F5F5F5`, blush `#FCE4EC`. Inter everywhere; Playfair Display only on promo panels.

## Moving to Laravel

1. Set `NEXT_PUBLIC_USE_MOCK=false` and `NEXT_PUBLIC_API_URL`.
2. Re-implement the helpers in `lib/db.ts` as API calls (see `docs/API_CONTRACT.md`).
3. Replace `lib/auth.tsx` with Sanctum cookie login and role guards.

The backend (Laravel) and database (MySQL) are intentionally not built yet.
