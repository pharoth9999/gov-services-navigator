# Reference data endpoint
**Date:** 2026-12-22 · **Author:** Thy Pharoth (with Claude Code)

## What it does
`GET /api/reference` gives the frontend everything it needs to label the guided form and to finish a brief when there is no match: the 14 khans, home types, the action → service map, service labels, the historical notice, the One Window directory link, the official OWSO home page (`owso_home`) and the office questions (`services[group].ask` and `common_office_question`). A citizen whose case is incomplete, outside the pilot or unresolved still leaves with questions for the office worded from the reviewed data, in Khmer and English.

Each khan carries its One Window office from ODC (`office: null` for Kamboul, which ODC does not list; no phones for Boeng Keng Kang), so the guided form can show where to go before any match.

It never returns the 60-row index, topic checklists, area bands, record IDs, fees or processing times.

## How it works
- `src/reference/reference.service.ts` loads the seeded tables once into an in-memory `Dataset` (same shape as `data/F5_Construction_Data.json`) and validates it. `get()` returns `null` if the database is unreachable, unseeded or the snapshot is invalid.
- `src/reference/reference.controller.ts` maps that snapshot to the response:

```json
{
  "version": "1.1",
  "odc_dataset_year": 2020,
  "khans": [{ "code": "1204", "en": "Tuol Kouk Khan", "km": "ខណ្ឌទួលគោក",
    "office": { "address": { "en": "…", "km": "…" }, "phones": ["…"], "hours": { "en": "…", "km": "…" }, "lat": 11.56, "lng": 104.9 } }],
  "home_types": { "flat": { "en": "Residential flat (row house)", "km": "…" } },
  "actions": { "new_build": "new_build", "repair": "existing_work", "…": "…" },
  "services": {
    "new_build": {
      "en": "New residential construction", "km": "…",
      "ask": { "en": "Which plans, supporting documents and copies should the owner present for this project?", "km": "…" }
    }
  },
  "common_office_question": { "en": "Does this office handle this exact case? …", "km": "…" },
  "notice": { "en": "Historical ODC match (2020). …", "km": "…" },
  "owso_contact": "https://…",
  "owso_home": "https://www.owso.gov.kh/",
  "sources": { "services": "https://…", "offices": "https://…" }
}
```

- The frontend (`frontend/src/utils/brief.ts`, `officeQuestions()`) picks `services[actions[action]].ask` when the citizen chose an action, then `common_office_question`. It does not choose a record: it maps the action to its service group exactly as the data says, and shows the same two questions a matched brief shows.

## Behind the scenes
- Request path: Express JSON body parser (unused on GET) → CORS (`CORS_ORIGIN`) → global `ThrottlerGuard` (`RATE_LIMIT_PER_MINUTE`) → `ReferenceController.get()` → `ReferenceService.get()` → the in-memory snapshot. No pipes: the route takes no input.
- **No SQL runs per request.** The snapshot is loaded in `onModuleInit` (and retried on the next `get()` if it was missing). That load runs one TypeORM `find` per table: the latest row of `dataset_versions` (`ORDER BY seeded_at DESC LIMIT 1`), then `khans` (`ORDER BY code`), `home_types`, `services`, `actions` and `odc_records` (`ORDER BY odc_id`) in parallel. These are read from the code, not copied from a query log (see Limits).
- Errors: when `get()` returns `null`, the controller throws `ServiceUnavailableException`, so the client gets `503`. The frontend turns that into `errors.unavailable`, keeps working with the guided form, and uses its `brief.officeFallback` question instead of the data's questions.

```mermaid
sequenceDiagram
  participant B as Browser (NavigatorView)
  participant C as ReferenceController
  participant S as ReferenceService (snapshot)
  B->>C: GET /api/reference
  C->>S: get()
  alt snapshot loaded
    S-->>C: Dataset
    C-->>B: 200 labels + office questions
  else database down / unseeded / invalid
    S-->>C: null
    C-->>B: 503
  end
```

## Why this way
- The frontend rule "Labels from data, not code" covers question text. The office questions already live in the reviewed JSON (`services.*.ask`, `common_office_question`), so serving them keeps one source of truth instead of copying them into `en.json`/`km.json`.
- These questions are not record data: they are the same for every row in a service group, so returning them does not let the browser infer or display a record.

## Trade-offs
- Alternative: put generic office questions in the frontend locales. Rejected because it duplicates reviewed bilingual text and lets the two copies drift.
- Alternative: return the questions from `/api/match` for every status. Rejected because it widens the matcher's response for non-matches and the questions are needed even when `/api/match` fails.
- Cost: the office questions add a few bilingual strings, and the official
  handoff adds one URL.

## Limits
- When the reference data is unavailable, the endpoint answers 503 and the frontend's single UI fallback question replaces the data's wording.
- The SQL above was not captured with `logging: ['query', 'error']`, because the request itself runs none. Capture it from the startup load if the exact statements are needed.

## How to test
- `npm run check` in `backend/`. `test/api.e2e-spec.ts`: "GET /api/reference gives the office questions for a brief without a match, never record data" and "GET /api/reference answers 503 when the index is unavailable".
- `curl -s http://localhost:3000/api/reference | jq '.common_office_question, .services.new_build.ask'`
- Frontend: `npm test` in `frontend/` (`src/views/Results.spec.ts`,
  `src/views/GuidedFlow.spec.ts`, `src/utils/brief.spec.ts`).
