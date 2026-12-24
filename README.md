# F5 Gov Service Navigator

Residential construction pilot for Phnom Penh. A citizen describes a project in
Khmer or English, confirms the facts, and leaves with a printable preparation
brief: either one historical ODC service reference, or a list of questions when
no reliable match is possible.

![Khmer home page at phone width](docs/screenshots/home-mobile-km.png)

The original team brief (Edition 1.0) is not included in this repository. The
versioned dataset and the backend feature and decision notes document the
implemented rules:

| Part | Stack | Folder |
|---|---|---|
| Frontend | Vue 3 (Composition API), Vite, TypeScript, Tailwind CSS 4, axios, vue-i18n | `frontend/` |
| Backend | NestJS 12, TypeScript (ESM), Vitest | `backend/` |
| Reference data | PostgreSQL 17 through TypeORM | `backend/src/database/` |
| Source of truth | `data/F5_Construction_Data.json` (version 1.2) | `data/` |

## Data rules

- `data/F5_Construction_Data.json` is the single source of truth. It began with
  the brief's data appendix and was adapted in reviewed versions to add office,
  document and historical fee details. Change it only through a reviewed new
  version, never by editing database rows.
- Postgres holds only that reference data (60 ODC rows, 4 services, 6 actions,
  3 home types, 14 khans), loaded by a versioned seed. There are no tables for
  citizens, cases, descriptions, accounts or uploads.
- Case data lives in the browser page's memory only. The API does not log
  request bodies. Answers go to the API for matching and scope checks; a free-text
  description also goes through the API to the team's AI service for drafting.
  The AI service's retention and logging policy has not yet been verified.

## What a citizen gets

1. Describe a residential construction enquiry in Khmer or English, or use the
   guided questions without sending free text.
2. Review the extracted or entered facts and confirm them.
3. Receive one historical ODC service reference when exactly one row fits, or
   a set of questions to take to an officer when the case is unclear or outside
   the pilot. A matched brief includes ODC-listed documents, its 2020 fee where
   reliable, related service prompts, and old office details with a warning.
4. Copy or print the brief, then confirm current requirements with the office.
   The result also links to the official One Window site, where users can check
   whether an online option handles their case.

Sample A4 briefs from the local pilot data: [matched, English](docs/screenshots/result-en.pdf),
[matched, Khmer](docs/screenshots/result-km.pdf),
[questions only, English](docs/screenshots/result-questions-en.pdf), and
[questions only, Khmer](docs/screenshots/result-questions-km.pdf).

The app is an independent preparation guide, not a permit application or a
statement of today's requirements. It covers only one residential building in
one of Phnom Penh's 14 khans, up to four storeys, without a basement and with
no more than 500 m² of total floor area.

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
cd ../frontend
npm test            # guided flow, result, copy and component checks
npm run build       # TypeScript and production bundle
```

The unit tests cover the brief's matching cases T01 to T17 and T24, plus both
edges of all 60 rows.

## CI

GitHub Actions (`.github/workflows/ci.yml`) runs on every push to `main` and every pull request: the backend's `npm run check`, migrate and seed against a Postgres service container, and the frontend tests and build. Render deploys automatically after its Blueprint is connected to a Git branch.

## Deploy on Render

The root [`render.yaml`](render.yaml) creates three resources on Render's free tier:
a PostgreSQL 17 database and a NestJS web service in Singapore, plus a Vue
static site. The API receives the private database URL from Render. The frontend
build receives the API's public URL, and the API allows the frontend's origin.
No database password or fixed Render URL needs to be committed.

1. Commit and push `render.yaml` and the deployment changes to the Git branch
   you want to deploy. The versioned `data/F5_Construction_Data.json` must be
   included in that branch.
2. In the [Render Dashboard](https://dashboard.render.com/), select **New →
   Blueprint**, connect this GitHub repository and branch, and choose
   `render.yaml`. Review the three free resources and apply the Blueprint.
3. Wait for the database, API and static site to finish deploying. On API
   startup, migrations run and the versioned dataset is seeded. Check the API's
   `/api/reference` endpoint, then open the static site's Render URL and try a
   guided enquiry. Direct links such as `/data-sources` should also load.
4. To enable assisted free-text extraction, set `EXTRACT_API_KEY` on the API
   service in Render. It is optional; the guided questionnaire works without it.

The free PostgreSQL database [expires after 30 days](https://render.com/docs/free)
and has a 1 GB limit; the free API can spin down when idle, causing a slow first
request. Upgrade the database before expiry if the demo must remain available.
The seed is safe to rerun: it skips an unchanged dataset version and rejects a
changed file that keeps the same version number. If you add a custom frontend
domain later, add its origin to the API's `CORS_ORIGIN` setting in Render.

## API

| Endpoint | Status | Notes |
|---|---|---|
| `GET /api/reference` | Working | Khans with their One Window office, the official One Window site, home types, actions and service labels for the guided form. Never the 60-row index. |
| `POST /api/match` | Working | Deterministic, no model. Accepts only the confirmed fields below; any other key (a record ID, a fee) is rejected with 400. |
| `POST /api/extract` | Needs a token | Sends `{ "text": string }` (up to 1000 characters) to the team's AI service and returns its draft of the facts, checked by `src/extract/extract-draft.ts`. Set `EXTRACT_API_KEY` in `backend/.env` to the team token. Without it, or when the service fails, it answers 503 and the page asks every question. |

The API limits each client IP to 60 requests per minute per endpoint by default
(`RATE_LIMIT_PER_MINUTE` in the backend environment). `/api/extract` has an
additional limit of 10 per minute (`EXTRACT_RATE_LIMIT_PER_MINUTE`); both limits
apply there. Exceeding a limit returns HTTP 429 and a `Retry-After` header.
Counters are kept in each API process, so a multi-instance deployment needs a
shared throttler store. Configure trusted proxy IP handling for the chosen host
before a public deployment.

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

## Not built yet

- In-person validation of current documents, fees, office details and online
  availability with a Phnom Penh One Window office. The 2020 service dataset
  and 2018 office dataset have not been verified as current.
- A documented retention and logging policy for the team's AI service.
- Manual mobile and Khmer-language usability checks. One matched and one
  question-only brief fit on A4 in both languages in headless Chromium; other
  records, browsers and physical printers still need review.
- The Render deployment is configured but still needs a live smoke test. Its
  static-site rewrite handles Vue Router addresses such as `/work` and `/result`.

The review protocol and evidence log are in [docs/validation-plan.md](docs/validation-plan.md).

## Data attribution

Open Development Cambodia (ODC), *Administrative services provided by one
window service office*, 2020. F5 adapted index and topic summaries under
CC BY-SA 4.0. Khan names and codes from the NCDD Cambodia Gazetteer. See
`metadata` and `sources` in the JSON file.
