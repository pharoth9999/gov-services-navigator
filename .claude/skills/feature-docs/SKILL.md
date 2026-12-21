---
name: feature-docs
description: Write or update backend/docs/features/<module>.md after finishing a feature or significant change in the Gov Service Navigator backend (NestJS + TypeORM + PostgreSQL), and record project-wide decisions in backend/docs/decisions.md. Use when a feature is done, before committing, or when asked to document or explain how a module works.
---

# Feature docs

Write `backend/docs/features/<module>.md` in the same commit as the feature.
Never put it in a repo-root `docs/` folder: feature docs live only under `backend/docs/`.
Write for a teammate who knows TypeScript but has never seen this code. Explain the why, not only the what.
If you're unsure how a library works inside (NestJS, TypeORM, pg, vue-i18n…), check its docs instead of guessing.
Never paste citizen descriptions or real personal data into a doc; use the brief's fictional examples (Tuol Kouk row house, 90 m² plot, 150 m² total).

## Template

```markdown
# <Feature name>
**Date:** YYYY-MM-DD · **Author:** <teammate> (with <agent>)

## What it does
What the citizen (or teammate) can do now, in 2-4 sentences.

## How it works
Main files, entities, endpoints, and the flow step by step
(e.g. confirmed facts → POST /api/match → validate → resolve action group → select exactly one ODC row → bilingual brief).

## Behind the scenes
- Follow one real request: middleware (body parser, CORS) → guards (ThrottlerGuard) → pipes → controller → service → DB or in-memory snapshot.
- The SQL that runs (copy it from the TypeORM log), and why each transaction or lock is there.
- What NestJS/TypeORM/the library does for us that our code doesn't show.
- What happens on errors: which error, where it's caught, what the client sees.
- A Mermaid sequence diagram of the flow.

## Why this way
The key decisions and the reason for each. Link the brief section or a `decisions.md` entry where one applies.

## Trade-offs
Alternatives considered, why not chosen, what this choice costs us.

## Limits
Edge cases not handled, TODOs.

## How to test
Commands (`npm run check`, curl requests against http://localhost:3000/api), and which tests cover it (file and case IDs such as T05).
```

## Steps
1. Read the module's code, entities, types and tests before writing.
2. Run the main request once with TypeORM query logging on and copy the real SQL. Turn it on temporarily by setting `logging: ['query', 'error']` in `src/database/data-source.ts`, then revert it. Never log request bodies.
   If the request does not touch the database (for example `/api/match` reads the in-memory snapshot), say so and show the SQL of the load or seed step instead.
3. Fill every section. Write "None" rather than deleting one.
4. If a decision affects the whole project (data source, matching rules, privacy, AI provider, stack, ports), add an entry to `backend/docs/decisions.md`: date, decision, reason.
5. Check the doc matches the code: endpoints, field names, status values and rules. Then run `npm run check` in `backend/`.
