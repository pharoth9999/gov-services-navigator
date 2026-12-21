# Project decisions

Project-wide decisions for the Gov Service Navigator backend. Newest last. Add an entry when a choice affects the whole project; do not rewrite old entries, add a new one that supersedes them.

| Date | Decision | Reason |
|---|---|---|
| 2026-12-22 | Stack: Vue 3 frontend, NestJS (TypeScript, ESM) backend, PostgreSQL through TypeORM. Replaces the brief's FastAPI + JSON-only build target. | Chosen by the team for this hackathon build. |
| 2026-12-22 | `data/F5_Construction_Data.json` (v1.0, from the brief's data appendix) stays the single source of truth. Postgres holds a copy loaded by a versioned seed (`npm run db:seed`) that validates first, replaces all reference tables in one transaction, and refuses a changed file under an existing version. | Keeps IDs, bands and bilingual text traceable to one reviewed file, as the brief requires; the database never becomes a second place to edit data. |
| 2026-12-22 | Postgres stores reference data only (60 ODC rows, services, actions, home types, 14 khans, dataset versions). No tables for citizens, cases, descriptions, accounts, sessions or uploads. | Brief's privacy rules and hard boundary: case state stays in page memory. |
| 2026-12-22 | Record selection is deterministic code (`src/match/matcher.ts`): exact action group, exact home type, `min_exclusive < total <= max_inclusive`, exactly one row. Never round, clamp or rank. | Brief's matching rules; the model only drafts fields. |
| 2026-12-22 | Default ports: API 3100, frontend 5180. | 3000 and 5173 are already used by other apps on the setup machine. |
| 2026-12-22 | Removed `@nestjs/observe` that the Nest CLI added to the scaffold. No third-party telemetry, analytics or crash reporting. | The brief forbids sending descriptions or project facts to logs, analytics or crash reports. |
| 2026-12-22 | `/api/extract` stays a stub (503) until an AI provider is chosen. | Depends on model access and the organizers' AI policy; the guided form must work without it. |
| 2026-12-22 | Default ports changed to API 3000 and frontend 5473 (supersedes the 3100/5180 entry above). | Requested by the team. |
| 2026-12-22 | Frontend port changed to 5173 (supersedes 5473 above; API stays on 3000). | Requested by the team. |
