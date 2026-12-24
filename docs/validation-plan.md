# Pilot validation plan

This is a protocol for checks with an office and citizens. It is not evidence
that any historical detail is current. Keep notes about service rules here;
do not record citizens' descriptions, names, addresses or case details.

## 1. Confirm the service information with an office

Ask a Phnom Penh One Window officer to review a printed matched brief, starting
with a new residential row house in Tuol Kouk, 150 m² total floor area, two
storeys, no basement (ODC 191). Also show a result with a withheld fee (ODC
189 or 190) and a question-only result. Verify each point separately:

| Check | What to ask | Evidence to capture |
|---|---|---|
| Responsibility | Does this khan office handle each service, or should the citizen go elsewhere? | Office name, role of reviewer, date, public source or written response |
| Documents | Which ODC-listed items are prepared by the citizen, prepared by the office, changed, or no longer used? | Current public form or document list |
| Copies and fee | What counts and fee apply today? How is “in town / out of town” determined? | Current published schedule; do not infer a price |
| Related steps | Are site opening and closing needed for this case, and in what order? | Current written guidance |
| Office details | Are the address, phone and hours still correct? | Official directory or office confirmation |
| Online service | Does the official OWSO portal accept this exact construction service, and at which administrative level? | Public service URL or office confirmation |

For each confirmed change, record its source and review date in a new dataset
version. Do not overwrite a 2020 ODC value with an unsourced current guess.
If a current rule cannot be confirmed, keep the historical warning and the
question for the officer.

## 2. Try the flow with citizens

Observe at least five people, including Khmer-first users, on their own or a
similar phone. Give them tasks without walking them through the interface:

1. Describe a normal one-building project, check the drafted facts, and find
   the documents, fee caveat, office and official link.
2. Enter a land plot size instead of total floor area. Check whether they
   understand why it cannot select a record.
3. Try an out-of-scope project (for example, a basement). Check whether they
   understand that “outside the pilot” does not mean “not permitted.”
4. Use the guided questions without sending free text. Ask what they believe
   happens to their information in each route.
5. Copy a summary and save or print a result in Khmer. Repeat with a
   question-only brief.

Record only task completion, confusing wording, navigation problems and
print defects. Ask whether they can identify the next action and that the
ODC figures are historical. Fix any misunderstanding that could cause a
wrong office visit, document preparation or payment before public launch.

## 3. Check the output and deployment

- On narrow and wide screens, inspect Khmer and English text for clipping,
  readable type and working keyboard navigation.
- Print to A4 PDF in both languages for a short match, a match with related
  services, and a question-only result. Four local Chromium examples are in
  `screenshots/`; check other records, browsers and physical printers for page
  count, missing sections, broken lines and visible source/date warnings. Do
  not assume every brief will fit one page.
- Test a direct visit and refresh at `/work`, `/review` and `/result` on the
  deployed host; the app should return to a safe start when in-memory answers
  are gone. Check HTTPS, CORS and trusted-proxy IP handling for rate limits.
- Get the AI service owner's written answer on request retention, access,
  logs, underlying model/provider and deletion before describing its privacy
  practices as verified.

## Evidence log

| Date | Check | Source or participant code | Finding | Change needed | Verified by |
|---|---|---|---|---|---|
| 2026-12-23 | Matched ODC 191 A4 PDF, English and Khmer | Local Chromium, dataset 1.2 | Both saved as one page with source warning, fee caveat, office and official URL visible; examples in `screenshots/` | Check other records and physical printers | Local browser check |
| 2026-12-23 | Basement outside-scope A4 PDF, English and Khmer | Local Chromium, dataset 1.2 | Both saved as one page with questions and official URL visible; examples in `screenshots/` | Check other no-match outcomes and physical printers | Local browser check |
