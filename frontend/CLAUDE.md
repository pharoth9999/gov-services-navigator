# Frontend · F5 Gov Service Navigator

Vue 3 + Vite 8 + TypeScript. One mobile-friendly bilingual page (Khmer / English)
for the residential construction pilot in Phnom Penh, from the team brief
(`F5_Gov_Service_Navigator_Master_Brief.md`, Edition 1.0). The team's decisions under
"Product plan" below win over the brief. Anywhere else, the brief wins over this file;
report the conflict rather than working around it.

## Product plan (decided 22 December 2026)

A citizen says what they want to do, for example "I want to build a house in khan Dangkao". The result tells them
**which documents to prepare, which service to ask for or register, and which government office to go to in their khan**.

There are two ways in, and both use the same facts, confirmation and `/api/match`:

1. **AI chat** (`DescribeStep`, `ChatStep`). **Do not change it for now.**
2. **Use guided form**. `GuidedStep` and `GuidedResult`: a one-page checklist that works like https://www.khmersme.gov.kh/starting-a-business/checklist/. It makes no AI call.

What the guided form must do:

- Short numbered questions answered by tapping, with "Not sure yet" where the citizen may not know. The result sits on the same page: beside the questions on desktop, below them on a phone.
- The khan's office may show as soon as a khan is chosen. The record, steps and documents show only after the citizen has answered everything and confirmed. Changing an answer hides them until they confirm again.
- The result is a numbered list of steps. Each step names the service to ask for, the documents to prepare and the office in the khan. The citizen can print it or save it as PDF.
- Documents and offices come from the API, which takes them from ODC data (2018-2020). Label them as old and ask the citizen to confirm with the office. If one is missing, say so and show the question to ask; never fill the gap.
- Fee and time always say "Ask the office". Never invent a step. If we chose the order of the steps, say it is our guide.
- Unknown answers and cases outside the pilot still end with useful questions for the office.
- Copy how the KhmerSME page works, not its logo, colours or text. It keeps the answers in the page address; we must not (see "Hard rules").
- **Copy counts are hidden**, on screen, on paper and in copied text: ODC's numbers are from 2020 and the brief leaves exact counts out. The API still sends `copies`. Do not show them unless the team decides to.

Who does what for now: Pharoth frontend, Lythong backend, Odom AI. Agree with Lythong before you need a new API field.

## Commands

Run from `frontend/`. The backend must be running on port 3000 (see `../backend/CLAUDE.md`).

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on http://localhost:5173, proxies `/api` to `VITE_API_PROXY_TARGET` (default http://localhost:3000) |
| `npm run build` | Type-checks with `vue-tsc`, then builds to `dist/` |
| `npm test` | Vitest: locale parity, `toApiError`, `formatDate`, brief and chat helpers, `DescribeStep`, and `NavigatorView` flows (happy-dom + @vue/test-utils, services mocked) |
| `npm run preview` | Serves the production build |

Port 5173 is the default (`server.port` in `vite.config.ts`, `strictPort` so it fails rather than drifting to another port the backend's CORS doesn't allow).
`.env.example` lists the only settings. Only `VITE_`-prefixed values reach the browser, so never put a secret in them.

## Stack

Vue 3 (Composition API), TypeScript, Vite 8, Tailwind CSS 4 (`@tailwindcss/vite`), axios, vue-i18n 11 (composition mode), Vitest.

## Structure

```
src/
  main.ts                  createApp + i18n + main.css
  App.vue                  renders NavigatorView
  assets/main.css          Tailwind import, @theme tokens, cursor rule, Khmer line height, print rules
  views/
    NavigatorView.vue      owns case state, calls services, runs describe → chat → prepare, or review → prepare
  components/              presentational; never call services or axios
    BaseButton.vue         primary / secondary / link button, min-h-11
    SelectField.vue        labelled <select>, '' ↔ null
    NumberField.vue        labelled number input, empty ↔ null (never 0)
    ChoiceGroup.vue        radio group (yes / no / don't know, area basis)
    CheckboxField.vue      labelled checkbox
    AlertMessage.vue       info / warning / notice box
    AppHeader.vue          title + language switch
    DescribeStep.vue       screen 1 (chat-style message box; DescribeStep.spec.ts)
    ChatStep.vue           screen 1b: reply with what was understood, then missing facts one at a time
    GuidedStep.vue         the guided form: six numbered questions, result beside them
    GuidedResult.vue       result panel: still needed, confirm, steps, or questions to ask
    NumberedQuestion.vue   numbered fieldset; OptionList.vue: large radio choices; AreaField.vue: m² box with message
    OfficeCard.vue         the khan's One Window office; StepCard.vue: one service with its papers
    ReviewStep.vue         screen 2 (from the chat's "Change answers") (edits emit a new Facts object)
    PrepareStep.vue        screen 3 shell: errors, outside scope, unresolved, controls
    MatchedBrief.vue       screen 3 for a match
    KnownFacts.vue         the citizen's known (or confirmed) facts, unknowns left out
    QuestionGroups.vue     open questions grouped by designer / owner / office
    ResultSteps.vue        the numbered steps of a match (guided form and brief); DataSources.vue: data credit and links
    CopyPreview.vue        dialog with the exact text "Copy summary" will copy
  services/
    api.ts                 the only axios instance + toApiError()
    referenceService.ts    GET /reference
    matchService.ts        POST /match
    extractService.ts      POST /extract (server stub, answers 503)
  types/                   common.ts, api.ts, reference.ts, match.ts, extract.ts (mirror backend DTOs)
  i18n/
    index.ts               createI18n
    locales/en.json, km.json
    locales.spec.ts        fails if keys or {placeholders} differ
  utils/formatDate.ts      Asia/Phnom_Penh dates
  utils/chatSteps.ts       CHAT_STEPS order and nextStep(): which fact the chat asks next
  utils/extractDraft.ts    toDraft(): checks an /api/extract answer (mirrors backend parseDraft)
  utils/guided.ts          GuidedAnswers, toFacts(), area parsing and floor sums (pure)
  utils/guidedSummary.ts   result steps, office lines and the copied text for both paths (pure)
  utils/digits.ts          localDigits(): Khmer digits for display in the guided form and the brief (pure)
  composables/useGuidedText.ts   t() and digits() for guided form and brief components
  composables/useOpenListsForPrint.ts   opens closed document lists while printing
  utils/brief.ts           knownFacts, openFields, officeQuestions, questionGroups (pure; never picks a record)
  views/GuidedFlow.spec.ts     guided form flow tests
  views/NavigatorView.spec.ts  flow tests: matched, plot only, T07, unresolved, T24, offline, edits, Khmer, copy
```

There is no router and no store library: the pilot is one page and its state must stay in memory. If shared state is ever needed, use a composable or Pinia store that keeps the same rules.

## Code rules

**Reuse components first**
- Before writing UI, look in `src/components/` for a component that already does the job (`BaseButton`, `SelectField`, `NumberField`, `ChoiceGroup`, `CheckboxField`, `AlertMessage`, …) and use it.
- If one almost fits, extend it with a prop or slot rather than copying it.
- Create a new component only when none exists. Keep it presentational (props in, events or `defineModel` out), put it in `src/components/`, and add it to the structure list above.

**Vue and TypeScript**
- `<script setup lang="ts">` + Composition API only. No Options API, no `defineComponent({...})`.
- Import with the `@/` alias (`@/services/matchService`, `@/components/BaseButton.vue`), never long `../../` paths.

**API**
- Components never call axios. Views (and stores, if one is added) call an `xxxService`, and services call `api` from `@/services/api`.
- Never create another axios instance or add interceptors elsewhere.
- Catch errors with `toApiError(error)` and show a translated message (`t(`errors.${kind}`)`). Never show raw backend text.
- Types in `src/types/` must match the backend DTOs (`backend/src/match/matcher.ts`, `backend/src/reference/reference.controller.ts`, `backend/src/extract/extract-draft.ts`). When a DTO changes, update the type in the same change.

**i18n**
- Every user-visible string goes through `t('...')`. No hard-coded English or Khmer in templates (data labels that the API returns in both languages are the exception: pick them with `label[lang]`).
- Add each key to BOTH `en.json` and `km.json`. `locales.spec.ts` fails if their keys or `{placeholders}` differ.
- Do not use `@`, `|` or `$` in messages: vue-i18n treats them as syntax.

**Styling**
- Tailwind utility classes. Theme tokens (`--color-brand-*`, `--color-warn-*`, `--color-focus`, `--font-sans`) live in `@theme` in `assets/main.css`.
- Fonts (OFL), self-hosted and imported in `main.ts`: Battambang for Khmer (`@fontsource/battambang`, regular and bold) and Google Sans for English (`@fontsource-variable/google-sans`, switched on by `:root:lang(en)` in `main.css`). Never load fonts from Google Fonts or another CDN: it would send citizens' visits to a third party.
- Touch targets are at least 44px (`min-h-11`): citizens will use this on phones.
- Clickable elements get the hand cursor from one rule in `main.css` (buttons, links, selects, tabs, `role="option"` / `"menuitem"`, checkboxes, radios…; disabled ones get `not-allowed`). Don't add `cursor-pointer` by hand; use a semantic element or role instead of a clickable `<div>`.
- Khmer needs room: `line-height` 1.5 or more (`[lang='km']` sets 1.9), and never fixed heights on text containers.
- Hide controls in print with `print:hidden`.
- Motion: use the tokens in `main.css` (`animate-rise`, `animate-rise-end`, `animate-dot`, `ease-(--ease-soft)`, the `screen` transition) and always with `motion-safe:` or inside `prefers-reduced-motion: no-preference`, so "reduce motion" shows everything at once. Keep it short (under ~450 ms) and never hide content until an animation runs.
- Dates: always `formatDate()` from `@/utils/formatDate`, which shows Asia/Phnom_Penh time on any device. Never present the dataset's review date as "current as of" for official procedures.

## How the flow works

1. **Describe.** Laid out like a chat start page: centred heading, one rounded message box that grows with the text and has a round send button (aria-label "Review my details"; Enter sends, Shift+Enter adds a line, never while an IME such as a Khmer keyboard is composing), and an equally usable **Use guided form** pill below. It sends one description; it is not a chatbot.
1a. **Guided form** (`screen === 'guided'`, "Use guided form"). No AI. Six questions, result on the same page. Answers live in `GuidedAnswers`; `toFacts()` turns them into the same `Facts`, so every edit drops the result and the confirmation. "Not sure yet" is an answer that leaves the fact unknown. The khan's office shows at once. A record, its steps and papers show only after all six answers and "Yes, show my steps" (`confirmed: true`). Without a confirmation the form asks the server only when no record can result: an answer that may be outside the pilot, or all answered with a "not sure yet". Fee and time always say "Ask the office". When `documents` is null the topics are shown as papers to ask about.
   **Look.** The guided form follows the KhmerSME checklist layout the team chose: tinted page (`.guided-page`), a questions card that stays in place and scrolls on its own on desktop, green (`go-*`) for actions and selected answers, navy (`navy-800`) for numbers and links, the khan's office as the banner. Its colours apply only inside `.guided-theme`, which the brief (`PrepareStep`) also uses; the describe, chat and review screens keep the brand blue. Do not add KhmerSME's logo, mascot, artwork or text. In Khmer its numbers show as Khmer digits: use `t` and `digits` from `useGuidedText()`, never on a value that is sent.
1b. **Chat.** The description shows as the citizen's message. `extractService` calls `/api/extract`; a 200 answer must be a bare `ExtractDraft` (`src/types/extract.ts`, the 8 fields of the backend's `parseDraft()`), and the view checks it again with `toDraft()`. With a valid draft the app replies "Here's what I understood" with those facts; with anything else (today's 503 stub, a timeout, an extra key such as a record ID) it says it could not read the text. Then it asks each missing fact in `CHAT_STEPS` order with tap answers (a number box for area and storeys). "I don't know" leaves the fact unknown. `one_building` is never drafted, so it is always asked; a plot or one-floor size leads to a question about the total floor area. The last bubble shows the summary, the confirm checkbox, Prepare my brief, Get questions to ask, and Change answers (opens the full form). A late reader answer after Start over is ignored (`extractSeq`).
2. **Review.** Editable fields: khan (14 from `/api/reference`, plus "Unsure" and "Outside Phnom Penh"), the six actions, home type (+ "Other"), one building, residential-only, area plus its basis (plot / one floor / total / don't know), storeys including ground, basement, and a confirm checkbox. Nothing is preselected to "No".
3. **Prepare.** Follows the step 3 screens of the team's design canvas "Gov Service Navigator screens" (pages "Main flow" and "Other results"). Every outcome shows the citizen's facts (`KnownFacts`: "Your facts" with a match, "What I know" otherwise), and every outcome without a match is headed "Your questions to ask" and shows who to ask what (`QuestionGroups`):
   - `matched`: notice, the khan's office, your facts, numbered steps with their papers (`ResultSteps`, the same component as the guided form), source notes, office questions.
   - `needs_clarification`: why there is no match yet (plot size only), what to do step by step, what I know, then "Still to find out": Ask a designer (area, total, floors, basement), Confirm with the owner (the rest), Ask the office. "Confirm the summary" is a form step, never listed as a question.
   - `outside_scope`: info box "Outside this pilot" with the plain reason (no judgement), what I know, questions for the office.
   - `unresolved`: warning with the safe handoff, what I know, questions for the office.
   - Failed request: warning with the connection message and Try again, what I know, open questions from `openFields()` (unknowns only), questions for the office.

   Office questions come from `/api/reference` (`services[group].ask` for the chosen action, then `common_office_question`). `brief.officeFallback` is used only when the reference data could not be loaded. A record ID, area band or document list appears only for `matched`. The office (`OfficeCard`) shows in every outcome except a failed request, which gives only the directory link; with no khan it asks the citizen to choose one. Every outcome ends with the data credit (`DataSources`). Copy summary covers every outcome of both paths: `CopyPreview` shows the exact text first, then copies it. Controls, stacked full width: Print / Save as PDF (primary), Copy summary, Edit details, Start over (link).

## Hard rules

- **The browser never decides a record.** It shows only what `/api/match` returns. No fallback match data, fixtures in production paths, ID arithmetic or "closest band" display. A failed request shows the connection message and open questions.
- **Case data stays in page memory.** Do not put descriptions, facts or guided form answers in URLs (including the part after `#`), `localStorage`, `sessionStorage`, cookies, analytics or console logs. Start over clears everything.
- **Edits invalidate results.** Changing any fact clears the result and the confirmation, and bumps `requestSeq` in `NavigatorView` so a late response is ignored. It also clears the ticks on the papers. Keep this behaviour when refactoring.
- **Unknown stays unknown.** Never fill a field from a placeholder, example, default or guess. Never multiply one floor by storeys or derive floor area from plot size.
- **Khmer is the default language** (`locale: 'km'` in `src/i18n/index.ts`, `<html lang="km">`); English is the fallback and one tap away. `NavigatorView` keeps `<html lang>` in step with the switch.
- **Language switch** changes labels only. It keeps facts, confirmation, ticks and the result, and makes no new request. The citizen's raw text is never translated.
- **Labels from data, not code.** Khan, home type, service, topic, question and notice text comes from the API in both languages. UI-only strings live in `en.json` and `km.json`.
- **Khmer strings in `km.json` are drafts** that need review by a Khmer speaker. Mark new Khmer text the same way; do not machine-translate data labels.
- **Show citizen-facing source notes only.** Map review flags through the `sourceNote.*` keys; never show raw maintainer notes. Never show an amount for a fee or a processing time; "Ask the office" is the only allowed value.
- **Wording.** Use "Review my details" and "Prepare my brief", never "Apply" or "Get my permit". Outside-scope text explains the pilot limit and never says the project is illegal or rejected. Keep the historical notice ("Historical ODC match (2020)…") visible on screen, in copy and in print.
- **Out of scope:** accounts, sign-in, uploads, maps, location permission, an open-ended chatbot (the chat asks fixed questions only), dashboards, payments, pricing, admin or firm views, automatic sharing or emailing of the brief. Do not add menu entries or disabled buttons for them.
- **Accessibility.** Real labels on every control, visible keyboard focus, text alongside colour, readable Khmer line height (`[lang='km']`).
- **Print.** Uses the browser dialog. One service fits on one A4 page; a new home, with its three steps, takes two. Never cut a step between pages (`break-inside-avoid`). Paper sizes are set once in the print block of `main.css`; controls carry `print:hidden`. Keep the notice, source, contact route and open questions in print.

## Before handing work over

Run `npm test` and `npm run build`. With the backend up, click through in the browser: the baseline case (Tuol Kouk, new build, row house, one building, residential only, 150 m² total, 2 storeys, no basement, confirmed) must show ODC 191; a plot-only area must show questions with no ID; switching language must keep the result. Report what you checked and what stays untested (for example print layout or mobile).
