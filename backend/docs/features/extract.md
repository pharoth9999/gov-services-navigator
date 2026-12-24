# Reading a description (extract)
**Date:** 2026-12-23 · **Author:** Pharoth (with Claude)

## What it does
The citizen types their need in their own words on the home page. The app sends the text to the team's AI service, shows what it understood, names the service the citizen probably needs once the kind of work is known (a name only, from `/api/reference`; no record is looked up), and asks only for the facts that are missing. The citizen still checks and confirms every fact before any record is looked up. When the reader fails, the page says so and asks every question.

## How it works
- `src/extract/extract.controller.ts`: `POST /api/extract` with `{ "text": string }`, 1 to 1000 characters.
- `src/extract/extract.service.ts`: turns Khmer digits into 0-9, calls the AI service with the team token, waits at most 25 seconds.
- `src/extract/extract-draft.ts`: `parseDraft()` accepts exactly the 8 draft fields with allowed values, and nothing else.
- Frontend: `extractService.ts` calls the endpoint, `toDraft()` checks the answer again, `ChatStep.vue` shows it.

Settings in `backend/.env`: `EXTRACT_API_KEY` (the team token, required) and `EXTRACT_API_URL` (only if the service moves).

The AI service, by Sophat Odom, is `POST https://f5-ai.onrender.com/extract` with the header `X-F5-Token`. Its schema is at https://f5-ai.onrender.com/openapi.json. It answers with the draft itself, with no wrapper.

## Behind the scenes
The body parser (10 kb limit) and CORS run first, then `ThrottlerGuard` (60 and 10 requests a minute, see `rate-limit.md`), then the controller and `ExtractService`. The request runs no SQL: the khan codes used for checking come from the `ReferenceService` snapshot loaded at startup.

| What goes wrong | What the browser gets |
|---|---|
| Empty text, or over 1000 characters | 400, the AI service is not called |
| No token set, no reference data | 503 `extraction_unavailable`, the AI service is not called |
| Token refused, service error, timeout, redirect, no JSON, an extra or invalid field | 503 `extraction_unavailable` |
| Too many requests | 429 |

The log line for a 503 names the kind of failure only. It never holds the description, the answer or the token.

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as API (ExtractService)
  participant S as AI service
  B->>A: POST /api/extract { text }
  A->>S: POST /extract { text } + X-F5-Token
  alt valid draft
    S-->>A: 8 draft fields
    A-->>B: 200 draft
    B->>B: show what was understood, ask what is missing
  else any failure
    A-->>B: 503
    B->>B: ask every question
  end
```

## Why this way
- The call goes through our backend because the service needs a token. In the browser the token would be public. The service also answers no CORS preflight (405).
- The draft is checked on our side too, so a record ID or an unknown khan can never slip in. See the brief's rule that the model drafts fields only.

## Trade-offs
- The description leaves our server for the AI service and whatever model it uses.
- The home page discloses this before submission, and the How page offers the
  guided form as a route without free-text extraction. The AI service's
  retention and logging policy has not been verified; obtain it before making
  a stronger privacy claim.
- One failed call is not tried again: the citizen gets the questions sooner.
- 25 seconds is a long wait, chosen in case the service has to start up first. The link to the guided form stays available meanwhile.

## Limits
- A draft with the right shape can still be a wrong reading. Only the citizen's review catches that.
- The frontend has no separate message for 429.

## How to test
`npm run check`. `src/extract/extract.service.spec.ts` covers the call, the token and every failure; `test/api.e2e-spec.ts` covers the endpoint. No test calls the real service. By hand, with the token in `backend/.env`:

```bash
curl -X POST http://localhost:3000/api/extract -H 'Content-Type: application/json' \
  -d '{"text":"I want to build a new row house in Tuol Kouk, 150 m2 in total, 2 floors, no basement."}'
```
