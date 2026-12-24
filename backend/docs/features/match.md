# Matching a case (match)
**Date:** 2026-12-24 · **Author:** Pharoth (with Claude)

## What it does
Finds the one ODC record that fits a citizen's confirmed answers. Since 2026-12-24, when answers are still missing, it also lists the records that remain possible, so the page can name them as "not confirmed" beside the questions to ask.

## How it works
- `src/match/match.controller.ts`: `POST /api/match`. Rejects any key outside `MATCH_FIELDS` with 400.
- `src/match/matcher.ts`: `evaluateMatch()`, a pure function. In this order:
  1. Check every fact: missing, invalid, or outside the pilot.
  2. Any known exclusion → `outside_scope`, whatever else is missing.
  3. Anything missing (also `confirmed`) or invalid → `needs_clarification` with `fields`, `invalid` and, when there are any, `candidates`.
  4. Otherwise exactly one row → `matched`; none or several → `unresolved`.

`findCandidates()` keeps the rows of the action's service, narrowed by the home type and the total floor area when those are known. The other facts do not choose a row, so they narrow nothing. It answers with none when any value is invalid, the action is unknown, `one_building` is not `true`, or the dataset is unavailable.

| Known (Tuol Kouk row house, new build) | Candidates |
|---|---|
| 150 m² total, use not known | 191 |
| 90 m² plot only | 190 to 194, all five size bands |
| Home type and area not known | 15 records |

A candidate has the service and home type labels, the size band and `odc_id`. It has no fee, documents or topics. The page does not show the ID.

## Behind the scenes
The body parser (10 kb limit) and CORS run first, then `ThrottlerGuard`, then the controller. The request runs no SQL: `ReferenceService.get()` returns the snapshot it loaded once from the tables. Its load and seed steps are described in `reference.md` and `fees.md`.

A body that is not an object or has an unknown key gets 400. An unavailable dataset is not an error: complete answers get `unresolved` (`index_unavailable`), incomplete ones `needs_clarification` without candidates.

```mermaid
sequenceDiagram
  participant Page
  participant API as MatchController
  participant Ref as ReferenceService
  participant M as evaluateMatch
  Page->>API: POST /api/match (facts, confirmed)
  API->>Ref: get()
  Ref-->>API: dataset snapshot or null
  API->>M: facts, dataset
  alt excluded
    M-->>Page: outside_scope
  else something missing or invalid
    M-->>Page: needs_clarification (fields, invalid, candidates?)
  else complete
    M-->>Page: matched, or unresolved
  end
```

## Why this way
- **An optional field, not a new status:** older pages keep working, and a candidate cannot be mistaken for a match.
- **No fee or documents:** those stay behind the confirmation, as `../decisions.md` and the brief ask.
- **Plot and one-floor sizes do not narrow the list:** they are not the total floor area, and the matcher never derives one.

## Trade-offs
- `odc_id` is sent although the page does not use it; it lets tests and teammates check the list.
- The list can be long (15) when little is known. Ranking it would be a guess, so it is not ranked.

## Limits
- No candidates does not mean that no government service exists.
- The records are from 2020. Neither a match nor a candidate is an official approval.

## How to test
- `npm run check` in `backend/`. `src/match/matcher.spec.ts`: T01 to T17 and T24 for the match, "possible records while answers are missing" for the candidates.
- Against a running API, this answers with candidate 197 only:

  ```sh
  curl -s -X POST http://localhost:3000/api/match -H 'Content-Type: application/json' \
    -d '{"khan_code":"1204","action":"new_build","home_type":"villa","one_building":true,"area_m2":400,"area_basis":"total","storeys":2,"basement":false}'
  ```
