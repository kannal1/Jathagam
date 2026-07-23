# Jothidam — Tamil Astrology, Computed (ஜோதிடம்)

A production-grade Tamil (Vedic) astrology platform where **every result is computed
from real astronomical ephemerides** — planetary positions, lagna, dasa, yogas,
doshas, porutham, panchangam and predictions. No hardcoded horoscopes, no lookup
tables, no random text.

> Enter date, time and place of birth → the system resolves the timezone,
> Julian Day, sidereal time, ayanamsa, apparent planetary positions, and every
> classical Tamil astrology structure derived from them.

---

## Architecture

```
                          ┌───────────────────────────────────────────┐
                          │              apps/web (Next.js 15)          │
                          │  App Router · Tailwind · framer-motion      │
                          │  Tamil/English i18n · dark/light · PWA      │
                          │  South-Indian chart · dasa timeline · tabs  │
                          └───────────────────────┬─────────────────────┘
                                                  │ fetch /api/*
                          ┌───────────────────────▼─────────────────────┐
                          │            apps/api (Express + zod)          │
                          │  /horoscope /forecast /porutham /panchangam  │
                          │  /muhurtham /chat /profiles /geocode         │
                          │  Redis cache* · Prisma/PostgreSQL*           │
                          └───────┬───────────────────────────┬─────────┘
                                  │                            │
              ┌───────────────────▼──────────┐   ┌─────────────▼──────────────────┐
              │  packages/prediction-engine   │   │   packages/astro-engine        │
              │  scoring · domain predictions │──▶│  CORE: time · ayanamsa ·        │
              │  life timeline · periodic ·   │   │  ephemeris · ascendant · chart  │
              │  rule-based chat              │   │  MODULES: strength · houses ·   │
              └───────────────────────────────┘   │  vargas · dasa · yogas ·        │
                                                   │  doshas · panchangam ·          │
                                                   │  porutham · transits ·          │
                                                   │  remedies · lucky               │
                                                   │  → astronomy-engine (VSOP87)    │
                                                   └─────────────────────────────────┘
              * Redis + PostgreSQL are optional; the API degrades to in-memory
                cache and store so it always boots.
```

The two engines are **pure, deterministic, dependency-light TypeScript** — the
same code runs in tests, in the API, and (types only) in the browser.

### The astronomical core (`packages/astro-engine/src/core`)

| Concern | Method |
|---|---|
| Timezone | IANA zone from coordinates (`tz-lookup`), historically-correct offset via Luxon |
| Julian Day / ΔT | JD(UT) from the instant; JD(TT) from the ephemeris time scale |
| Sidereal time | Greenwich & local apparent sidereal time (RAMC) |
| Planet positions | Apparent geocentric ecliptic-of-date longitudes from `astronomy-engine` (VSOP87-class, with aberration/precession/nutation) — accurate to arcseconds |
| Rahu/Ketu | Meeus true/mean lunar node (osculating node with periodic terms) |
| Ayanamsa | Lahiri / KP / Raman (IAU-2006 precession-propagated) + **True Chitrapaksha** computed live from Spica |
| Lagna / MC | From RAMC, true obliquity and geographic latitude |

Validated against physical invariants (see `src/__tests__/core.test.ts`): the 2020
March equinox is found within 10 minutes of the published instant; the Moon sits
opposite the Sun at the Jan-2000 total lunar eclipse; the Sun sits on the computed
ascendant at Chennai sunrise.

### Calculation modules (`packages/astro-engine/src/modules`)

`strength` (dignity, uccha bala, combustion, graha yuddha, drishti, benefic/malefic) ·
`houses` (whole-sign + Sripati bhava cusps, sandhi, house lords/strength, functional
nature/yogakaraka) · `vargas` (all 16 divisional charts D1–D60, vargottama) ·
`dasa` (Vimshottari maha→bhukti→antara→pratyantara, ms-exact tiling) ·
`yogas` (Gajakesari, Pancha Mahapurusha, Raja, Dhana, Vipareeta, Neecha Bhanga,
Parivartana, Lakshmi, Saraswati, …) · `doshas` (Chevvai/Manglik, Kala Sarpa,
Kemadruma, Pitru, Naga, Guru Chandala, Grahan, Shrapit, Angarak, Sade Sati) with
cancellations · `panchangam` (tithi, yoga, karana, nakshatra, sunrise/sunset,
Rahu Kalam/Yamagandam/Kuligai, horas, Abhijit, Gowri) + `muhurtham` finder ·
`porutham` (all 10 Tamil poruthams) · `transits` (gochara, Sade Sati) ·
`remedies` (Navagraha temple circuit, mantras, gems) · `lucky` factors.

Every result carries an `Explanation { method, meaning, factors, confidence }`.

### Prediction engine (`packages/prediction-engine`)

Domain predictions (career, marriage, health, education, wealth, children, foreign)
are scored from **weighted, cited factors** — house strengths, lord dignity, karaka
condition, occupants/aspects, yogas, doshas and the domain-specific varga — with
dasa-based timing windows. Plus a 120-year life timeline, daily/weekly/monthly/yearly
forecasts, and a rule-based chat that answers from computed artefacts.

---

## Running it

Prerequisites: **Node ≥ 20**. (PostgreSQL + Redis optional.)

```bash
cd jothidam
npm install                 # once, installs the whole workspace

# Terminal 1 — API on :4000
npm run dev:api

# Terminal 2 — web on :3000
npm run dev:web
```

Open <http://localhost:3000>. The web app reads `NEXT_PUBLIC_API_URL`
(`apps/web/.env.local`, default `http://localhost:4000`).

### Optional: PostgreSQL + Redis

```bash
docker compose up -d                 # postgres + redis
# apps/api/.env
#   DATABASE_URL=postgresql://jothidam:jothidam_dev@localhost:5432/jothidam
#   REDIS_URL=redis://localhost:6379
cd apps/api && npx prisma migrate dev
```

Without these the API uses an in-memory cache and store (logged on boot) so
calculations never depend on external services.

### Tests

```bash
npm test                    # all workspaces
# 189 astro-engine + 9 prediction-engine tests (classical & physical invariants)
```

---

## API

Base URL `http://localhost:4000`.

| Method & path | Purpose |
|---|---|
| `GET /api/health` | liveness + store backend |
| `GET /api/geocode?q=` | Tamil-aware bundled cities → OSM Nominatim fallback |
| `POST /api/horoscope` | full horoscope + predictions + marriage + 120-yr timeline |
| `POST /api/forecast` | daily/weekly/monthly/yearly forecast |
| `POST /api/porutham` | 10-point marriage matching |
| `GET /api/panchangam?year&month&day&lat&lon` | daily almanac |
| `GET /api/muhurtham?…&activity=` | ranked auspicious windows |
| `POST /api/chat` | rule-based Q&A over the chart |
| `POST /api/profiles` · `GET /api/profiles?name&nakshatra&rasi&place` | save / search |
| `GET /api/reference` | nakshatra & rasi reference data |

```bash
curl -X POST http://localhost:4000/api/horoscope -H "Content-Type: application/json" \
  -d '{"birth":{"year":1990,"month":5,"day":15,"hour":6,"minute":30,
       "place":{"name":"Chennai","latitude":13.0827,"longitude":80.2707}}}'
```

---

## Layout

```
jothidam/
├── packages/
│   ├── astro-engine/         # astronomy core + all calculation modules (+ tests)
│   └── prediction-engine/    # scoring, predictions, timeline, chat (+ tests)
├── apps/
│   ├── api/                  # Express + zod + Prisma + Redis
│   └── web/                  # Next.js 15 app (Tamil/English, dark/light, PWA)
└── docker-compose.yml        # optional Postgres + Redis
```

## Disclaimer

Positions are computed from astronomical ephemerides; interpretations follow
classical texts and are offered for guidance only.
