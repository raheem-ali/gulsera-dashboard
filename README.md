# Gulsera Dashboard (frontend)

Buyer, Seller and Admin dashboards for the Gulsera marketplace. Next.js 14 (App Router), React 18, Tailwind 3.4, framer-motion, lucide-react, TypeScript. Same stack and brand tokens as the storefront.

## Run

```bash
npm install
cp .env.example .env.local
npm run dev        # http://localhost:3001
```

Open `/login` and sign in. Your account decides the dashboard: buyer, seller or admin. Press **Ctrl/⌘ K** for the command palette.

The dashboard shows live data only. It needs the Laravel API (`../backend`) running at `NEXT_PUBLIC_API_URL`.

## Data flow

After sign-in, `lib/live.ts` loads `GET /bootstrap` for your role into the in-memory store in `lib/db.ts`. Edits apply instantly, are sent to the API by `lib/sync.ts`, and the store is refreshed from the server. If a request fails, an error toast shows and the change is reverted by the refresh.

## Structure

| Path | What |
|---|---|
| `app/admin`, `app/seller`, `app/buyer` | Routes for each role (each has a `layout.tsx` wrapping `Shell`) |
| `components/shell` | Sidebar, top bar, notifications, command palette, `nav.ts` (menu per role) |
| `components/ui` | Buttons, cards, stat cards, tables, forms, drawers, modals, toasts |
| `components/charts` | Hand-built SVG charts (area, bar, donut, sparkline, heatmap, ring) |
| `lib/live.ts` | Loads `/bootstrap` and maps Laravel rows to UI shapes |
| `lib/sync.ts` | Maps each edit to its API call |
| `lib/db.ts` | Live store: `useDb`, `patch`, `add`, `remove` |
| `lib/auth.tsx` | Sanctum cookie login, `/me`, sign out |
| `docs/API_CONTRACT.md` | Endpoints the Laravel backend should provide |

## Brand

Burgundy `#790D36` (logo, brand panels, top strip), pink `#D81B60` (actions, active states), ink `#111`, ivory `#F5F5F5`, blush `#FCE4EC`. Inter everywhere; Playfair Display only on promo panels.
