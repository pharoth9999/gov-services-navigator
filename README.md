# F5 Gov Service Navigator

Residential construction pilot for Phnom Penh. A citizen describes a project in
Khmer or English, confirms the facts, and leaves with a printable preparation
brief: either one historical ODC service reference, or a list of questions when
no reliable match is possible.

The full product rules are in the team brief (`F5_Gov_Service_Navigator_Master_Brief.md`,
Edition 1.0). This repository implements its scope with the stack the team chose:

| Part | Stack | Folder |
|---|---|---|
| Frontend | Vue 3 (Composition API), Vite, TypeScript, Tailwind CSS 4, axios, vue-i18n | `frontend/` |
| Backend | NestJS 12, TypeScript (ESM), Vitest | `backend/` |
| Reference data | PostgreSQL 17 through TypeORM | `backend/src/database/` |
| Source of truth | `data/F5_Construction_Data.json` (version 1.1) | `data/` |

## Data rules

- `data/F5_Construction_Data.json` is the single source of truth. It was copied
  verbatim from the brief's data appendix. Change it only through a reviewed new
  version, never by editing database rows.
- Postgres holds only that reference data (60 ODC rows, 4 services, 6 actions,
  3 home types, 14 khans), loaded by a versioned seed. There are no tables for
  citizens, cases, descriptions, accounts or uploads.
- Case data lives in the browser page's memory only. The API does not log
  request bodies.

## Run it locally

Requirements: Node 24+, npm, Docker (for Postgres).

1. Start Postgres (development credentials only, defined in `docker-compose.yml`):

   ```bash
   docker compose up -d --wait
   ```

2. Backend:

   ```bash
   cd backend
   cp .env.example .env
   npm install
   npm run db:migrate
   npm run db:seed
   npm run start:dev
   ```

   The API listens on http://localhost:3000/api. `npm run db:seed` is idempotent:
   it skips a version already loaded from the same file, refuses a changed file
   under the same version number, and `-- --force` reloads after review.

3. Frontend (second terminal):

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

   Open http://localhost:5173. The dev server proxies `/api` to port 3000.

Default ports are 3000 (API) and 5173 (frontend). If either is taken on your machine, change `PORT` in
`backend/.env` and `server.port` in `frontend/vite.config.ts` (and `CORS_ORIGIN` and
`VITE_API_PROXY_TARGET` to match).

## Tests

```bash
cd backend
npm test            # matcher, dataset integrity, extract helpers (unit)
npm run test:e2e    # HTTP checks for /api/match and /api/extract, no database needed
```

The unit tests cover the brief's matching cases T01 to T17 and T24, plus both
edges of all 60 rows.

## CI

GitHub Actions (`.github/workflows/ci.yml`) runs on every push to `main` and every pull request: the backend's `npm run check`, migrate and seed against a Postgres service container, and the frontend tests and build. Once the app is on Render, a push to `main` that passes CI is deployed (see Deploy).

## API

| Endpoint | Status | Notes |
|---|---|---|
| `GET /api/reference` | Working | Khans with their One Window office, home types, actions and service labels for the guided form. Never the 60-row index. |
| `POST /api/match` | Working | Deterministic, no model. Accepts only the confirmed fields below; any other key (a record ID, a fee) is rejected with 400. |
| `POST /api/extract` | Needs a token | Sends `{ "text": string }` (up to 1000 characters) to the team's AI service and returns its draft of the facts, checked by `src/extract/extract-draft.ts`. Set `EXTRACT_API_KEY` in `backend/.env` to the team token. Without it, or when the service fails, it answers 503 and the page asks every question. |

The API limits each client IP to 60 requests per minute per endpoint by default
(`RATE_LIMIT_PER_MINUTE` in the backend environment). `/api/extract` has an
additional limit of 10 per minute (`EXTRACT_RATE_LIMIT_PER_MINUTE`); both limits
apply there. Exceeding a limit returns HTTP 429 and a `Retry-After` header.
Counters are kept in each API process, so a multi-instance deployment needs a
shared throttler store. Behind a host's proxies, `TRUST_PROXY_HOPS` says how
many to trust for the client IP (see `backend/docs/features/rate-limit.md`).

`POST /api/match` body (all fields optional; unknown means null):

```json
{
  "one_building": true,
  "khan_code": "1204",
  "action": "new_build",
  "home_type": "flat",
  "residential_only": true,
  "area_m2": 150,
  "area_basis": "total",
  "storeys": 2,
  "basement": false,
  "confirmed": true
}
```

`khan_code` also accepts `"unsure"` and `"outside_phnom_penh"`; `home_type`
accepts `"other"`. The response `status` is one of `needs_clarification`,
`outside_scope`, `unresolved` or `matched`. The example above returns ODC 191,
its ODC document list (`documents`, null when we have none) and, for a new build, the
site-opening and site-closing records for the same home and size (`related`).

### Matching rule

```text
row.service == actions[action]
row.home_type == confirmed home type
row.min_exclusive_m2 < confirmed total <= row.max_inclusive_m2
```

Exactly one row must qualify. The matcher never rounds, clamps, ranks or guesses.
Only a confirmed total floor area (`area_basis: "total"`) can drive the lookup;
plot size and single-floor figures never do. Code: `backend/src/match/matcher.ts`.

## Deploy

`render.yaml` describes the hosting: the frontend and the API on Render, both on free plans. The database is on Neon.

1. On [Neon](https://console.neon.tech), create a project in **AWS Singapore** with Postgres 17. Click **Connect**, turn **Connection pooling** off, and copy the connection string.
2. On [Render](https://dashboard.render.com/blueprints), choose **New Blueprint Instance** and pick this repository.
3. Render asks for two values. Paste them there and nowhere else:
   - `DATABASE_URL`: the string from Neon.
   - `EXTRACT_API_KEY`: the AI service's team token. Without it the page asks every question itself.
4. Apply. When both services are live, open https://f5-gov-navigator.onrender.com.

If Render gives a service another address because the name is taken, set `CORS_ORIGIN` on the API to the
frontend's address and `VITE_API_BASE` on the frontend to the API's, in `render.yaml`.

The free API sleeps after 15 minutes without visits and takes about a minute to wake. Open the app a few
minutes before a demo.

## Not built yet

- Copy/print polish, single-A4 layout checks, Khmer copy review, the brief's UI acceptance tests (T18 to T22).

## Data attribution

Open Development Cambodia (ODC), *Administrative services provided by one
window service office*, 2020. F5 adapted index and topic summaries under
CC BY-SA 4.0. Khan names and codes from the NCDD Cambodia Gazetteer. See
`metadata` and `sources` in the JSON file.
