# API rate limiting and privacy check
**Date:** 2026-12-23 · **Author:** Pang Lythong (with Codex)

## What it does
The API limits requests per client IP and endpoint to 60 per minute by default. Extraction has an additional 10-per-minute limit, because each one calls the AI service (see `extract.md`). An extra field in a match request receives a generic 400 response without exposing the field name.

## How it works
`src/app.module.ts` loads `RATE_LIMIT_PER_MINUTE` and `EXTRACT_RATE_LIMIT_PER_MINUTE` through `ConfigService`. `src/rate-limit.ts` validates positive safe integers and creates two throttlers. The default applies to every endpoint; the named `extract` throttler runs only for `ExtractController`. Both count extraction requests, so the lower limit wins. The global `ThrottlerGuard` runs before controllers. `MatchController` rejects unexpected fields without including their names in the error response. No AI provider is selected or called by this change.

## Behind the scenes
Express parses the request and applies CORS; Nest's guard checks the IP and route counters before calling the controller. Within the limit, the controller proceeds. Over the limit, Nest returns HTTP 429 with `Retry-After` (or `Retry-After-extract` for the named extraction limit). The frontend already maps 429 to `rate_limited` on matching requests; an extraction failure currently sends the citizen to the guided questions.

The guard uses in-memory counters and runs no SQL. A normal `/api/reference` or `/api/match` request uses the `ReferenceService` snapshot, loaded from seeded reference tables at startup. That load reads the latest `dataset_versions` row (`ORDER BY seeded_at DESC LIMIT 1`), then `khans`, `home_types`, `services`, `actions`, and `odc_records`; the request itself does not write citizen data. These statements are described from the repository calls, not copied from a query log.

```mermaid
sequenceDiagram
  participant B as Browser
  participant G as ThrottlerGuard
  participant C as API controller
  B->>G: GET /reference or POST /match or /extract
  alt within both applicable limits
    G->>C: Continue
    C-->>B: Normal response
  else a limit is exceeded
    G-->>B: 429 + Retry-After
  end
```

## Why this way
Nest's first-party throttler was already installed and globally registered. A second named limit protects future model calls without changing Sophat's extraction controller. Loading limits through `ConfigService` ensures `.env` values are available when the throttle options are created. See `../decisions.md` and the privacy rules in `../../CLAUDE.md`.

## Trade-offs
In-memory counters need no new service. They reset on restart and are not shared across API instances. IP-based limits can affect people sharing one network. The extraction limit is configurable once the provider's cost and quota are known.

## Limits
Behind a host's proxies the API sees the proxy's IP unless `TRUST_PROXY_HOPS` (read by `src/trust-proxy.ts`, default 0) says how many to trust. `render.yaml` sets 3, from a [report by a Render user](https://community.render.com/t/what-number-of-proxies-sit-in-front-of-an-express-app-deployed-on-render/35981); Render does not document the number. Check it after the first deploy: repeat a request with a different made-up `X-Forwarded-For` each time, and `X-RateLimit-Remaining` must keep going down. If it does not, lower the number. Use shared throttler storage if the API runs on multiple instances. Rate limiting is abuse control, not authentication. The frontend fallback of `/api/extract` does not show a distinct 429 message.

## How to test
Run `npm run check` in `backend/`. `src/rate-limit.spec.ts` tests defaults and invalid settings. `test/rate-limit.e2e-spec.ts` checks normal and extraction limits, 429, retry headers, and independent routes. `test/api.e2e-spec.ts` checks that a rejected user-supplied key is absent from the response. For a manual check against `http://localhost:3000/api`, set a small positive limit in `backend/.env`, start the backend, and repeat requests to one endpoint within a minute. No database migration is required.
