# Nordova Travels — Frontend

Next.js app for the Nordova travel marketplace: public tour discovery and checkout, customer account area, and an admin dashboard. It talks to the Laravel API in `../backend`.

## Stack

- **Next.js 16** (App Router), **React 19**, **TypeScript**
- **Tailwind CSS 4**, Radix UI, TipTap (rich text)
- **Redux Toolkit** + RTK Query for API state
- **i18n** via locale routes under `src/app/[lang]/` (dictionaries in `src/lib/dictionaries/`)

## Getting started

**Prerequisites:** Node.js 20+, and the backend API running (default `http://127.0.0.1:8000`).

```bash
npm install
cp .example.env .env.local   # then adjust values
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Locale-prefixed routes (e.g. `/en`, `/bn`) serve the marketing and account UI.

Production start (this repo’s `package.json` uses port **3111**):

```bash
npm run build
npm run start
```

## Environment variables

Copy `.example.env` to `.env.local` and set:

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_API_URL` | Laravel API base URL (include `/api`), e.g. `http://127.0.0.1:8000/api` |
| `NEXT_PUBLIC_SITE_URL` / `NEXT_PUBLIC_FRONTEND_URL` | Public site origin (order tracking links, etc.) |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Optional; maps on tour/itinerary UIs are hidden without it |
| `NEXT_PUBLIC_REVERB_*` | Optional; Laravel Reverb / Pusher for live notifications |
| `NEXT_PUBLIC_REVALIDATE_SECRET` | Optional; on-demand cache revalidation for public tour pages |

See `src/redux/api/baseUrl.ts` and `src/lib/notificationSocket.ts` for defaults when vars are unset.

## Main areas of the app

| Route group | Description |
|-------------|-------------|
| `src/app/[lang]/` | Public site: home, tours, blog, account (`/account/bookings`, profile, reviews, …) |
| `src/app/checkout/` | Tour checkout and Stripe return URLs |
| `src/app/(auth)/` | Login / register |
| `src/app/(dashboard)/admin/` | Admin dashboard (orders, payments, tours, Bókun accounts, blog, settings, …) |
| `src/app/order-track/` | Guest order lookup |

API slices live under `src/redux/fetures/` (auth, tours, admin, orders, payments, Bókun, etc.).

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server (port 3000) |
| `npm run build` | Production build |
| `npm run start` | Production server on port 3111 |
| `npm run lint` | ESLint |

## Project layout (high level)

```
src/
  app/                 # Routes (App Router)
  components/          # UI by feature (tours, admin-dashboard, account, …)
  lib/                 # Dictionaries, auth helpers, tour utilities
  redux/               # Store, API slice, feature endpoints
  hooks/               # Shared React hooks
  utils/               # Formatting, API errors, storage URLs
```

## Backend coupling

- Authentication uses **Laravel Sanctum**; the token is stored client-side and sent as `Authorization: Bearer …` on API requests.
- Checkout and payments are handled by the backend (Stripe Checkout); the UI redirects using URLs returned from the API.
- Tour inventory and Bókun sync are backend concerns; admin Bókun credentials are managed at `/admin/bokun`.

For API setup, migrations, queues, and Stripe/Bókun configuration, see `../backend` and `../backend/STRIPE_SETUP.md`.

## Deployment notes

- Set `NEXT_PUBLIC_API_URL` to your production API URL (HTTPS).
- Ensure CORS and Sanctum stateful domains on the backend allow your frontend origin.
- Run `npm run build` in CI or on the host; serve with `npm run start` or your platform’s Next.js adapter.
