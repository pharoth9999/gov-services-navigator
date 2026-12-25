# Frontend · F5 Gov Service Navigator

Vue 3 + Vite 8 + TypeScript. One mobile-friendly bilingual page (Khmer / English)
for the residential construction pilot in Phnom Penh, from the team brief
(`F5_Gov_Service_Navigator_Master_Brief.md`, Edition 1.0). The team's decisions under
"Product plan" below win over the brief. Anywhere else, the brief wins over this file;
report the conflict rather than working around it.

## Product plan (decided 22 December 2026, screens 23 December 2026)

A citizen says what they want to do, for example "I want to build a house in khan Dangkao". The result tells them
**which documents to prepare, which service to ask for or register, and which government office to go to in their khan**.

The screens follow the team's mockup `F5-Navigator-Mockups.pdf` (23 December 2026, 6 desktop and 2 phone pages, Khmer).
Its names, numbers and papers are one example; real ones come from the API. "How to use", "Data sources", the first
form step and the results without a match are not drawn there: they are built in the same style.

There are two ways in, and both use the same facts, review, confirmation and `/api/match`:

1. **Describe or answer guided questions** (`DescribeStep`, `ChatStep`): the missing facts as one numbered list of questions. The AI reader behind it (`/api/extract`) is connected since 23 December 2026: the backend calls the team's AI service. Never call that service from the browser: it needs a token, which would then be public.
2. **Choose the work** (`WorkStep`), then the form: Project, Size, Review, Result. It makes no AI call.

What both must do:

- Questions answered by tapping, with "Not sure yet" where the citizen may not know.
- The record and documents show only after the citizen has reviewed and confirmed. Changing an answer drops them until they confirm again.
- The result names the service, the documents to prepare (always with "Confirm this list with the office first"), the questions for the officer and the office in the khan. The citizen can print it or save it as PDF.
- Documents and offices come from the API, which takes them from ODC data (2018-2020). Label them as old and ask the citizen to confirm with the office. If one is missing, say so and show the question to ask; never fill the gap.
- Fee and time are always questions for the office. Never invent a step.
- Unknown answers and cases outside the pilot still end with useful questions for the office.
- **Copy counts are shown with a caveat** (changed on request, 23 December 2026; see `backend/docs/decisions.md`): "×5" beside each paper on screen, on paper and in copied text, read out as "5 copies", with the note that the numbers are ODC's from 2020 and to ask the office. Where ODC states no number (`copies: null`), show nothing, never a guess.

Who does what for now: Pharoth frontend, Lythong backend, Odom AI. Agree with Lythong before you need a new API field.

## Commands

Run from `frontend/`. The backend must be running on port 3000 (see `../backend/CLAUDE.md`).

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on http://localhost:5173, proxies `/api` to `VITE_API_PROXY_TARGET` (default http://localhost:3000) |
| `npm run build` | Type-checks with `vue-tsc`, then builds to `dist/` |
| `npm test` | Vitest: locale parity, `toApiError`, `formatDate`, brief and chat helpers, `DescribeStep`, the screens' flows and the addresses (happy-dom + @vue/test-utils, services mocked) |
| `npm run preview` | Serves the production build |

Port 5173 is the default (`server.port` in `vite.config.ts`, `strictPort` so it fails rather than drifting to another port the backend's CORS doesn't allow).
`.env.example` lists the only settings. Only `VITE_`-prefixed values reach the browser, so never put a secret in them.

## Stack

Vue 3 (Composition API), TypeScript, Vite 8, Tailwind CSS 4 (`@tailwindcss/vite`), axios, vue-i18n 11 (composition mode), Vue Router 5, Vitest.

## Structure

```
src/
  main.ts                  createApp + i18n + main.css
  App.vue                  frame of every screen: header, footer, <RouterView>, language, tab title
  router/index.ts          one address per screen (router.spec.ts: addresses, refresh, Back and Forward)
  assets/main.css          Tailwind import, @theme tokens, text and width utilities, Khmer line height, print rules
  assets/illustrations/    the two pictures of the mockup
  assets/gsn-logo.png      the team's GSN logo (header); gsn-mark.png: its S alone, for small places (guided questions)
  composables/useCase.ts   owns case state, calls services, moves between screens, guards the addresses
  views/                   one per route: takes what it needs from useCase() and passes it to a component
    HomeView, WorkView, QuestionsView, ProjectView, SizeView, ReviewView, ResultView
    HowView.vue            "How to use"; SourcesView.vue: "Data sources"
  components/              presentational; never call services or axios
    AppHeader.vue          GSN logo, menu (Services, How to use, Data sources), language switch; AppFooter.vue
    AppIcon.vue            the line icons
    BaseButton.vue         primary with arrow / secondary / link button, min-h-11
    SelectField.vue        labelled dropdown with a list we draw (same look on every browser), '' ↔ null;
                           WAI-ARIA select-only combobox: arrows, Home/End, Enter/Space, Escape, Tab, type-ahead
                           (SelectField.spec.ts; tests pick a line with src/testing/selectField.ts)
    CheckboxField.vue      labelled checkbox
    OptionList.vue         radio choices in boxes; AreaField.vue: m² box with message
    AlertMessage.vue       info / warning / notice box
    BreadcrumbTrail.vue    "Home / Build a new house"; StepBar.vue: the four steps
    DescribeStep.vue       home: text box, guided questions, the one service (DescribeStep.spec.ts)
    WorkStep.vue           the six kinds of work
    ChatStep.vue           the missing facts as one numbered question list with an "x/N answered" badge
    LikelyService.vue      "You probably need this service", shown by ChatStep.vue and ReviewStep.vue
    FormStep.vue           layout of a form step: heading, questions, buttons, ProjectCard.vue beside them
    ProjectStep.vue        step 1; SizeStep.vue: step 2; ReviewStep.vue: step 3
    ResultStep.vue         step 4, every outcome
    PaperList.vue          papers to tick; OfficeDetails.vue: the khan's One Window office
    KnownFacts.vue         label and value rows; QuestionGroups.vue: open questions by who can answer
    CopyPreview.vue        dialog with the exact text "Copy" will copy
  services/
    api.ts                 the only axios instance + toApiError()
    referenceService.ts    GET /reference
    matchService.ts        POST /match
    extractService.ts      POST /extract, waits up to 30 s (AI service behind our backend)
  types/                   common.ts, api.ts, reference.ts, match.ts, extract.ts (mirror backend DTOs)
  i18n/
    index.ts               createI18n
    locales/en.json, km.json
    locales.spec.ts        fails if keys or {placeholders} differ
  utils/formatDate.ts      Asia/Phnom_Penh dates
  utils/chatSteps.ts       CHAT_STEPS order and nextStep(): which fact the chat asks next
  utils/extractDraft.ts    toDraft(): checks an /api/extract answer (mirrors backend parseDraft)
  utils/likelyService.ts   likelyService(): the service the kind of work points to, or null (pure; a name, never a match)
  utils/guided.ts          GuidedAnswers, toFacts(), answersFromFacts(), area parsing and floor sums (pure)
  utils/candidates.ts      candidateLines(): the possible records of a needs_clarification answer as text (pure; no IDs)
  utils/guidedSummary.ts   result subtitle, officer questions, office lines and the copied text (pure)
  utils/digits.ts          localDigits(): Khmer digits for display (pure)
  composables/useText.ts   t() with Khmer digits, digits(), te() and lang for components
  composables/useOpenListsForPrint.ts   opens closed lists while printing
  utils/brief.ts           factRows, openFields, officeQuestions, questionGroups (pure; never picks a record)
  views/GuidedFlow.spec.ts     flow tests: work, project, size, review, result
  views/Results.spec.ts        flow tests: every outcome, guided questions, language, copy
```

**Router** (added 23 December 2026). Addresses: `/`, `/work`, `/questions`, `/project`, `/size`, `/review`, `/result`, `/how-to-use`, `/data-sources`; anything else opens home. An address names the screen only. Never put an answer, khan or record ID in a path, query or hash. A refresh empties the case, so `/project`, `/size`, `/review` and `/result` then open `/work` (`missingStep()` in `useCase.ts`). Use `RouterLink` for links and `go()` / `goBack()` from `useCase()` for steps. The host must serve `index.html` for these paths.

There is no store library. `useCase()` holds the shared state in memory; if a store is ever added, it keeps the same rules.

**Name and logo** (added 25 December 2026). The full name is Government Services Navigator (`app.title`: browser tab, logo's alt text; full name in the tab on request), the short name GSN. The header shows the logo alone, without the full name beside it (on request). The tab icons in `public/` (`favicon.ico`, `favicon.png`, `apple-touch-icon.png`) are the S of the logo on white, because the whole logo is too wide to read there.

## Code rules

**Reuse components first**
- Before writing UI, look in `src/components/` for a component that already does the job (`BaseButton`, `SelectField`, `OptionList`, `CheckboxField`, `AlertMessage`, …) and use it.
- If one almost fits, extend it with a prop or slot rather than copying it.
- Create a new component only when none exists. Keep it presentational (props in, events or `defineModel` out), put it in `src/components/`, and add it to the structure list above.

**Vue and TypeScript**
- `<script setup lang="ts">` + Composition API only. No Options API, no `defineComponent({...})`.
- Import with the `@/` alias (`@/services/matchService`, `@/components/BaseButton.vue`), never long `../../` paths.

**API**
- Components never call axios. `useCase()` (and stores, if one is added) calls an `xxxService`, and services call `api` from `@/services/api`.
- Never create another axios instance or add interceptors elsewhere.
- Catch errors with `toApiError(error)` and show a translated message (`t(`errors.${kind}`)`). Never show raw backend text.
- Types in `src/types/` must match the backend DTOs (`backend/src/match/matcher.ts`, `backend/src/reference/reference.controller.ts`, `backend/src/extract/extract-draft.ts`). When a DTO changes, update the type in the same change.

**i18n**
- Every user-visible string goes through `t('...')`. No hard-coded English or Khmer in templates (data labels that the API returns in both languages are the exception: pick them with `label[lang]`).
- Add each key to BOTH `en.json` and `km.json`. `locales.spec.ts` fails if their keys or `{placeholders}` differ.
- Do not use `@`, `|` or `$` in messages: vue-i18n treats them as syntax.

**Styling**
- Dropdowns: always `SelectField`, never a bare `<select>` (its open list cannot be styled in Safari or Firefox). Keep its keyboard behaviour and `role`/`aria-*` attributes when changing the look.
- Icons: line icons from `AppIcon.vue` only (add a path there for a new one). Never emoji or symbol characters (✓ ⚠ → 📍) in templates or `en.json` / `km.json`; `src/noEmoji.spec.ts` fails on them.
- Tailwind utility classes. Theme tokens, measured from the mockup, live in `@theme` in `assets/main.css` (`brand-*`, `ink`, `muted`, `line`, `field`, `warn-*`, `focus`), with the utilities `page-title`, `section-title`, `action-link` and `content-width`. Use them instead of new hex values.
- Fonts (OFL), self-hosted and imported in `main.ts`: Google Sans for Latin text and Kantumruy Pro for Khmer (`@fontsource-variable/*`; both instead of the mockup's Inter and Noto Sans Khmer since 24 December 2026). Google Sans stays first in `--font-sans`, so Latin letters and digits keep it, and loads only its Latin ranges through `assets/fonts.css`: its package also covers Khmer, which would take Khmer away from Kantumruy Pro. It has weights 400-700 only. Never load fonts from Google Fonts or another CDN: it would send citizens' visits to a third party.
- In Khmer, numbers show as Khmer digits: use `t` and `digits` from `useText()`, never on a value that is sent.
- Touch targets are at least 44px (`min-h-11`): citizens will use this on phones.
- Clickable elements get the hand cursor from one rule in `main.css` (buttons, links, selects, tabs, `role="option"` / `"menuitem"`, checkboxes, radios…; disabled ones get `not-allowed`). Don't add `cursor-pointer` by hand; use a semantic element or role instead of a clickable `<div>`.
- Khmer needs room: `line-height` 1.5 or more (`[lang='km']` sets 1.75), and never fixed heights on text containers.
- Hide controls in print with `print:hidden`.
- Motion: use the tokens in `main.css` (`animate-rise`, `animate-rise-end`, `animate-dot`, `ease-(--ease-soft)`, the `screen` transition) and always with `motion-safe:` or inside `prefers-reduced-motion: no-preference`, so "reduce motion" shows everything at once. Keep it short (under ~450 ms) and never hide content until an animation runs.
- Dates: always `formatDate()` from `@/utils/formatDate`, which shows Asia/Phnom_Penh time on any device. Never present the dataset's review date as "current as of" for official procedures.

## How the flow works

1. **Home** (`describe`). A ChatGPT-style message box instead of the mockup's search bar (changed on request, 23 December 2026): a one-line pill on a computer with a round send button (pale green with a green arrow while empty and disabled, solid green with a white arrow once there is text) (aria-label "Continue", disabled while empty) that becomes a taller box once the text needs a second line, and the taller box on a phone. Enter sends, never while an IME such as a Khmer keyboard is composing. Below it: "Answer guided questions" and the one service, which opens the six kinds of work.
2. **Work** (`work`). Tapping one goes on to the form. "I'm not sure" goes on without one: the fact stays unknown.
3. **Guided questions** (`chat`). All missing facts in one card, numbered in `CHAT_STEPS` order (`listSteps()`), with "N questions" and an "x/N answered" badge, plain radio lines, the khan dropdown and the area box (changed from one question at a time on request, 23 December 2026). The list is fixed when the reader answers, so it does not shrink while the citizen answers; every answer goes into the facts at once. Every question offers "I don't know yet", and Continue points to any question left without an answer. There is no right or wrong: only a pilot limit (more than one building) gets an amber line under its question. After text from home, `extractService` calls `/api/extract`; a 200 answer must be a bare `ExtractDraft` (`src/types/extract.ts`, the 8 fields of the backend's `parseDraft()`), and the view checks it again with `toDraft()`. With anything else (a 503, a timeout, an extra key such as a record ID) the screen says it could not read the text and asks everything. "I don't know yet" leaves the fact unknown. `one_building` is never drafted, so it is always asked. Once the kind of work is known, the screen names the likely service (`likelyService()`, from `/api/reference`: `actions`, then `services`; added on request, 24 December 2026): in the reply when the reader found the work, or under the question about the work when it was answered there. It is only a name, with no record, documents or fee, and it goes away when a known fact is outside the pilot. The review shows the same name for both ways in. Continue leads to the review. A late reader answer after leaving is ignored (`extractSeq`).
4. **Project and size** (`project`, `size`). Answers live in `GuidedAnswers`; `toFacts()` turns them into `Facts`. The size step has one box per floor, or a single total, and adds the floors up only when every box is filled. An answer that may be outside the pilot is checked with the server when leaving step 1, without a confirmation, so no record can result.
5. **Review** (`review`). Every fact with an Edit button, which returns to the review once the change is complete. The checkbox is the confirmation. Unknown facts say so. "What we still need to know" lists each missing answer once (`clarificationFields()`), and its button opens that answer (`provide()` in `useCase.ts`); the area opens the size step even when the floors are unknown. The list makes no request, and is hidden for several buildings or a case outside the pilot.
6. **Result** (`result`, `ResultStep`):
   - `matched`: the source notice, the papers to tick, related services (closed on screen, open on paper), source notes, questions for the officer, the khan's office.
   - `needs_clarification`: the services still possible (`candidates` from `/api/match`, headed "not confirmed", never ranked, without ID, papers or fee; added on request, 24 December 2026), what is still to find out, grouped by designer, owner and office, and what I know.
   - `outside_scope`: "Outside this pilot" in an amber `caution` box (never green, never red) with the plain reason (no judgement), what I know, questions for the office. "More than one building" uses the same amber box.
   - `unresolved`: warning with the safe handoff, what I know, questions for the office.
   - Failed request: warning with the connection message and Try again, open questions from `openFields()` (unknowns only), questions for the office.

"How to use" and "Data sources" lie beside the services (`meta.info`): "Services" in the menu leads back to the screen the citizen left. The menu holds them on desktop, the footer on a phone.

Without a match, office questions come from `/api/reference` (`services[group].ask` for the chosen action, then `common_office_question`). `brief.officeFallback` is used only when the reference data could not be loaded. A record ID, document list or fee appears only for `matched`, also when `candidates` holds a single record. The data credit is on "Data sources", on paper and in the copied text. Copy covers every outcome: `CopyPreview` shows the exact text first, then copies it.

## Hard rules

- **The browser never decides a record.** It shows only what `/api/match` returns. No fallback match data, fixtures in production paths, ID arithmetic or "closest band" display. A failed request shows the connection message and open questions.
- **Case data stays in page memory.** Do not put descriptions, facts or guided form answers in URLs (including the part after `#`), `localStorage`, `sessionStorage` (Vue Router keeps scroll positions there, nothing else), cookies, analytics or console logs. Start over clears everything.
- **Edits invalidate results.** Changing any fact clears the result and the confirmation, and bumps `requestSeq` in `useCase()` so a late response is ignored. It also clears the ticks on the papers. Keep this behaviour when refactoring.
- **Unknown stays unknown.** Never fill a field from a placeholder, example, default or guess. Never multiply one floor by storeys or derive floor area from plot size.
- **Khmer is the default language** (`locale: 'km'` in `src/i18n/index.ts`, `<html lang="km">`); English is the fallback and one tap away. `App.vue` keeps `<html lang>` in step with the switch.
- **Language switch** changes labels only. It keeps facts, confirmation, ticks and the result, and makes no new request. The citizen's raw text is never translated.
- **Labels from data, not code.** Khan, home type, service, topic, question and notice text comes from the API in both languages. UI-only strings live in `en.json` and `km.json`.
- **Khmer strings in `km.json` are drafts** that need review by a Khmer speaker. Mark new Khmer text the same way; do not machine-translate data labels.
- **Show citizen-facing source notes only.** Map review flags through the `sourceNote.*` keys; never show raw maintainer notes. Never show an amount for a processing time. Show a fee only as `feeLines()` (`src/utils/fee.ts`) words ODC's `fee` from the match: both riel amounts (never pick in town or out of town), or the share of the permit fee as ODC gives it, always under "Service fee (ODC 2020)" with `result.feeNote`; a `null` fee says to ask the office (team decision, 23 December 2026). "How much is the service fee?" stays a question for the officer.
- **Wording.** Never "Apply" or "Get my permit". Outside-scope text explains the pilot limit and never says the project is illegal or rejected. Keep the source notice (`result.source`: ODC, its year and the record number, and "ask an officer") visible on screen, in copy and in print. Keep "not a government service" on "How to use", in copy and in print.
- **Out of scope:** accounts, sign-in, uploads, maps, location permission, an open-ended chatbot (the chat asks fixed questions only), dashboards, payments, pricing, admin or firm views, automatic sharing or emailing of the brief. Do not add menu entries or disabled buttons for them.
- **Accessibility.** Real labels on every control, visible keyboard focus, text alongside colour, readable Khmer line height (`[lang='km']`).
- **Print.** Uses the browser dialog. A result, also a new home with its two related services, fits on one A4 page. Never cut the office or questions between pages (`break-inside-avoid`). Paper sizes are set once in the print block of `main.css`; controls carry `print:hidden`. Keep the notice, source, contact route and open questions in print.

## Before handing work over

Run `npm test` and `npm run build`. With the backend up, click through in the browser: the baseline case (Tuol Kouk, new build, row house, one building, residential only, 150 m² total, 2 storeys, no basement, confirmed) must show ODC 191; a plot-only area must show questions with no ID; switching language must keep the result. Report what you checked and what stays untested (for example print layout or mobile).
