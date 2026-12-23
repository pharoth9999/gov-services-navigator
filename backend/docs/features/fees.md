# ODC service fees
**Date:** 2026-12-23 · **Author:** Thy Pharoth (with Claude Code)

## What it does
A matched result now shows ODC's 2020 service fee, for the record and for each related service, with a note that it may have changed and that the office gives today's fee. For the Tuol Kouk row house of 150 m² total (ODC 191) the page shows "In town: 500,000 riel" and "Out of town: 350,000 riel". Site opening and closing show "10% of the construction permit fee", because that is all ODC says. The team decided this on 2026-12-23 (`../decisions.md`); before, fees were never sent.

## How it works
- **Data:** `data/F5_Construction_Data.json` version 1.2 gives every record a `fee` (`RecordFee` in `src/reference/dataset.types.ts`):
  - `{ kind: 'riel', in_town_khr, out_of_town_khr }`: 13 new-build records.
  - `{ kind: 'percent_of_permit_fee', percent }`: the 45 site opening, existing work and site closing records (all 10%).
  - `null`: withheld for 189 and 190, whose figures the review flags say not to quote (`different_fees_by_language`, `atypical_tariff`).
- **Import:** `scripts/import-odc-fees.mjs` reads ODC's Khmer "service standard" text from the CKAN DataStore API, compares it with the English file, and prints every difference. `--write` puts the fees into the JSON. It is run by hand, never by the app.
- **Database:** migration `1766500000000-AddRecordFees` adds `odc_records.fee jsonb`. The seed inserts it with the rest of the record; `ReferenceService` loads it into the in-memory snapshot; `dataset.validate.ts` refuses a record without `fee`, or with a fee that is neither two positive riel amounts nor a share between 0 and 100 %.
- **Endpoint:** `POST /api/match` copies `row.fee` into `record.fee`, and the related row's fee into `related[].fee` (`src/match/matcher.ts`). `GET /api/reference` still sends no records and no fees.
- **Page:** `frontend/src/utils/fee.ts` (`feeLines()`) words the fee for the result page (`ResultStep.vue`, section `data-testid="fee"`) and the copied text (`guidedSummary.ts`). "How much is the service fee?" stays among the questions for the officer.

## Behind the scenes
- **One request:** body parser (10 kb) → CORS → `ThrottlerGuard` → `MatchController` rejects unknown keys (a client-sent `fee` is still a 400, T23) → `evaluateMatch()` on the in-memory snapshot → JSON. `/api/match` touches no database; the fee is already in memory.
- **SQL:** the fee reaches memory through the seed and the snapshot load. From the TypeORM log of `npm run db:seed -- --force`:

  ```sql
  START TRANSACTION
  TRUNCATE odc_records, actions, services, home_types, khans
  INSERT INTO "odc_records"("odc_id", "service", "home_type", "min_exclusive_m2", "max_inclusive_m2", "documents", "fee") VALUES ($1, $2, $3, $4, $5, $6, $7), ($8, …)
  DELETE FROM "dataset_versions" WHERE "version" = $1 -- PARAMETERS: ["1.2"]
  INSERT INTO "dataset_versions"("version", "name", "reviewed_on", "odc_dataset_year", "source_sha256", "content", "seeded_at") VALUES (…) RETURNING "seeded_at"
  COMMIT
  ```

  One transaction, so the tables never hold half of version 1.1 and half of 1.2.
- **What TypeORM does for us:** a `jsonb` column is serialised on insert and parsed on read, so `fee` arrives as an object, not a string.
- **Errors:** a dataset with a missing or bad fee fails validation. The seed refuses to write; the running app logs the problem and `get()` returns null, so `/api/match` answers `unresolved` (T24) and the page shows its safe message. ODC down or changed while running the import script: it stops with an error and writes nothing.

```mermaid
sequenceDiagram
  participant Dev as Teammate
  participant ODC as ODC DataStore API
  participant JSON as F5_Construction_Data.json
  participant DB as Postgres
  participant API as Nest API
  participant Page as Result page
  Dev->>ODC: node scripts/import-odc-fees.mjs (Khmer and English rows)
  ODC-->>Dev: service standard text
  Dev->>JSON: --write fee per record, version 1.2
  Dev->>DB: npm run db:migrate, npm run db:seed
  API->>DB: load snapshot at start
  Page->>API: POST /api/match (confirmed facts)
  API-->>Page: record.fee, related[].fee
  Page-->>Page: both amounts + "2020, ask the office"
```

## Why this way
- **The Khmer file is the source**, as for document names and copies (`../decisions.md`, 2026-12-22): ODC's English file is a translation with errors. For 189 the two differ (Khmer 220,000 / 154,000, English 160,000 / 112,000).
- **Withhold, don't correct:** the review flags already say not to quote 189 and 190. Picking one of 189's two figures, or "fixing" 190's 1,800,000 riel, would be our guess presented as ODC's.
- **Both amounts, no choice:** ODC does not say which khans count as "in town", so the page does not decide for the citizen.
- **A share stays a share:** ODC never gives the permit fee the 10% is taken from, so no amount is worked out.
- **Labelled as old everywhere:** the heading says "(ODC 2020)" and a note says to ask the office before paying, on screen, on paper and in copied text.

## Trade-offs
- Showing an old figure can still mislead someone who skips the note. The team chose to show it, as it does with the copy counts, rather than keep the citizen guessing. Before, the page only said "Ask the office".
- Calling ODC's API live from the app was rejected: the data has not changed since 2020, the dataset's other edits would be lost, and a slow ODC would break the page.
- The import script is not run in CI, so a change at ODC is noticed only when someone runs it.

## Limits
- Processing times ("maximum duration") stay out; ODC gives them, but the team decided only on fees.
- For 45 of 60 records the page cannot give an amount, only "10% of the permit fee".
- Which khans are "in town" is not known, and not in the data.
- Whether these fees still apply has not been checked with any office.

## How to test
- `npm run check` in `backend/`. `src/match/matcher.spec.ts`: "sends ODC's 2020 fee with a match and its related services (dataset 1.2)", "withholds the fee of 189 and 190…", and T11 (189 still carries no fee).
- `node scripts/import-odc-fees.mjs`: should report only the 189 difference, the two withheld records, and `{"percent_of_permit_fee":45,"riel":13,"none":2}`.
- Against a running API:

  ```sh
  curl -s -X POST http://localhost:3000/api/match -H 'Content-Type: application/json' \
    -d '{"khan_code":"1204","action":"new_build","home_type":"flat","one_building":true,"residential_only":true,"area_m2":150,"area_basis":"total","storeys":2,"basement":false,"confirmed":true}'
  ```

  `record.fee` is `{"kind":"riel","in_town_khr":500000,"out_of_town_khr":350000}`.
- Frontend: `npm test` in `frontend/` (`src/utils/fee.spec.ts`, and the result and copy tests in `src/views/GuidedFlow.spec.ts`).
