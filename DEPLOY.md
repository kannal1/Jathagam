# Deploying Jothidam to Vercel

The app deploys as a **single Next.js application** — the astrology API lives in
Next.js Route Handlers (`apps/web/app/api/*`) that call the pure calculation and
prediction engines directly. There is **no separate backend to host**: the whole
thing runs on Vercel's serverless functions.

## One-time setup

1. Push this repo to GitHub (already done: `kannal1/Jathagam`).
2. In Vercel → **Add New… → Project → Import** the `Jathagam` repo.
3. Set **Root Directory** to `apps/web`.
   - Vercel detects Next.js and reads `apps/web/vercel.json`, which installs and
     builds from the monorepo root so the `@jothidam/*` workspace packages
     resolve correctly.
4. **Environment variables:** none required. Leave `NEXT_PUBLIC_API_URL` **unset**
   so the client uses same-origin `/api`. (Set it only if you want the frontend
   to call a different, externally hosted API.)
5. Click **Deploy**.

That's it — the landing page, chart generation, dasa timeline, panchangam,
porutham, muhurtham, predictions and the rule-based chat all work on the free
(Hobby) plan. Each horoscope computes server-side in well under a second.

## What works vs. what needs an add-on

| Feature | On Vercel (single app) |
|---|---|
| All astrology calculation, predictions, timeline, panchangam, porutham, muhurtham, chat | ✅ Fully working (serverless functions) |
| Geocoding (bundled Tamil cities + OpenStreetMap fallback) | ✅ Working |
| PWA / offline, charts, Tamil–English, dark/light | ✅ Working |
| Saving & searching profiles | ⚠️ In-memory only — does **not** persist across serverless cold starts |

### Making profiles persistent (optional)

Profiles are the only feature that needs durable storage. Two options:

- **Vercel Postgres / Neon / Supabase** — add a hosted Postgres, set `DATABASE_URL`,
  and swap the in-memory store in `apps/web/lib/server/service.ts` for Prisma
  (the schema already exists at `apps/api/prisma/schema.prisma`).
- **Keep the standalone Express API** (`apps/api`) on a host that runs a
  persistent process (Render, Railway, Fly.io), point `NEXT_PUBLIC_API_URL` at
  it, and Vercel serves only the frontend.

## Local development

```bash
npm install
npm run dev:web      # http://localhost:3000 — Next serves the UI AND /api
```

No second process needed. (The standalone Express API — `npm run dev:api` — is
optional and only useful if you want Redis caching + a real database locally.)
