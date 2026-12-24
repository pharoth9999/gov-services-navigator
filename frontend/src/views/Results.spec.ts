// @vitest-environment happy-dom
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { AxiosError } from 'axios'
import { nextTick, type Ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '@/App.vue'
import AppHeader from '@/components/AppHeader.vue'
import { i18n } from '@/i18n'
import en from '@/i18n/locales/en.json'
import km from '@/i18n/locales/km.json'
import { createAppRouter } from '@/router'
import { extractService } from '@/services/extractService'
import { matchService } from '@/services/matchService'
import { referenceService } from '@/services/referenceService'
import type { Facts, MatchResult } from '@/types/match'
import type { Reference } from '@/types/reference'
import { pick, picked } from '@/testing/selectField'

vi.mock('@/services/matchService', () => ({ matchService: { match: vi.fn() } }))
vi.mock('@/services/referenceService', () => ({ referenceService: { get: vi.fn() } }))
vi.mock('@/services/extractService', () => ({ extractService: { extract: vi.fn() } }))

// Test fixture with the data's own wording (data/F5_Construction_Data.json).
const ASK_NEW_BUILD = {
  en: 'Which plans, supporting documents and copies should the owner present for this project?',
  km: 'តើម្ចាស់សំណង់ត្រូវបង្ហាញប្លង់ ឯកសារគាំទ្រ និងច្បាប់ចម្លងអ្វីខ្លះសម្រាប់គម្រោងនេះ?',
}
const COMMON = {
  en: 'Does this office handle this exact case? Please confirm the forms, supporting documents, fee and processing time currently in effect.',
  km: 'តើការិយាល័យនេះទទួលករណីនេះដែរឬទេ? សូមបញ្ជាក់អំពីបែបបទ ឯកសារគាំទ្រ តម្លៃសេវា និងរយៈពេលផ្ដល់សេវាបច្ចុប្បន្ន។',
}
const reference: Reference = {
  version: '1.0',
  odc_dataset_year: 2020,
  khans: [{ code: '1204', en: 'Tuol Kouk Khan', km: 'ខណ្ឌទួលគោក', office: null }],
  home_types: { flat: { en: 'Residential flat (row house)', km: 'ផ្ទះល្វែងសម្រាប់ស្នាក់នៅ' } },
  actions: { new_build: 'new_build' },
  services: { new_build: { en: 'New residential construction', km: 'ការសាងសង់លំនៅឋានថ្មី', ask: ASK_NEW_BUILD } },
  common_office_question: COMMON,
  notice: { en: 'Historical ODC match (2020).', km: 'ODC (2020)' },
  owso_contact: 'https://example.test/owso',
  owso_home: 'https://example.test/official',
  sources: { services: 'https://example.test/services', offices: 'https://example.test/offices' },
}

const baseline: Facts = {
  one_building: true,
  khan_code: '1204',
  action: 'new_build',
  home_type: 'flat',
  residential_only: true,
  area_m2: 150,
  area_basis: 'total',
  storeys: 2,
  basement: false,
}

const matched: MatchResult = {
  status: 'matched',
  record: {
    odc_id: 191,
    odc_year: 2020,
    action: 'new_build',
    service: 'new_build',
    service_label: reference.services.new_build,
    home_type: 'flat',
    home_type_label: reference.home_types.flat,
    min_exclusive_m2: 100,
    max_inclusive_m2: 200,
    total_m2: 150,
    khan: reference.khans[0],
    documents: [{ en: 'Architectural drawings', km: 'ប្លង់ស្ថាបត្យកម្ម', copies: 5 }],
    fee: { kind: 'riel', in_town_khr: 500000, out_of_town_khr: 350000 },
    related: [],
    topics: [{ key: 'new_build.0', en: 'Architectural drawings', km: 'ប្លង់ស្ថាបត្យកម្ម' }],
    office_question: ASK_NEW_BUILD,
    common_office_question: COMMON,
    notice: reference.notice,
    source_notes: [],
    sources: {},
    dataset_version: '1.0',
  },
}

const match = vi.mocked(matchService.match)
const extract = vi.mocked(extractService.extract)
const getReference = vi.mocked(referenceService.get)

const KM_TEXT = 'ខ្ញុំចង់សង់ផ្ទះល្វែងថ្មីនៅខណ្ឌទួលគោក ផ្ទៃក្រឡាសរុប 150 m² ពីរជាន់ គ្មានជាន់ក្រោមដី សម្រាប់ស្នាក់នៅតែប៉ុណ្ណោះ។'
const mountApp = () => mount(App, { global: { plugins: [i18n, createAppRouter(createMemoryHistory())] } })
const button = (w: VueWrapper, text: string) => w.findAll('button, a').find((b) => b.text() === text)
const press = async (w: VueWrapper, text: string) => {
  expect(button(w, text), text).toBeDefined()
  await button(w, text)!.trigger('click')
  await flushPromises()
}
/** The questions in the list, in order. */
const listed = (w: VueWrapper) => w.findAll('[data-testid^="chat-ask-"]').map((q) => q.attributes('data-testid')!.replace('chat-ask-', ''))
const progress = (w: VueWrapper) => w.get('[data-testid="chat-progress"]').text()
const at = (w: VueWrapper) => w.get('h1').text()
const NOT_YET = '__not_yet'
/** Answers one question in the list: a choice, a khan or a number. null: "I don't know yet". */
async function reply(w: VueWrapper, step: string, value: string | null) {
  const q = w.get(`[data-testid="chat-ask-${step}"]`)
  if (q.find('[role="combobox"]').exists()) await pick(q, value ?? NOT_YET)
  else if (q.find('input[inputmode]').exists()) {
    if (value === null) await q.get('input[type="checkbox"]').setValue(true)
    else await q.get('input[inputmode]').setValue(value)
  } else await q.get(`input[value="${value ?? NOT_YET}"]`).trigger('change')
  await flushPromises()
}
/** Answers every question in the list (those not given: "I don't know yet"), then Continue. */
async function answerAll(w: VueWrapper, given: Record<string, string | null> = {}) {
  if (listed(w).length === 0) return
  for (const step of listed(w)) await reply(w, step, given[step] ?? null)
  await press(w, en.nav.continue)
}

async function sendDescription(text: string) {
  const w = mountApp()
  await flushPromises()
  await w.get('textarea').setValue(text)
  await w.get('form').trigger('submit')
  await flushPromises()
  return w
}

/** What the reader would draft for these facts: everything but "one building". */
function draftOf(facts: Facts) {
  const { one_building: _, ...draft } = facts
  return draft
}
/** Describes a home with these facts and answers the rest, up to the review. */
async function openReview(facts: Facts): Promise<VueWrapper> {
  extract.mockResolvedValue(draftOf(facts))
  const w = await sendDescription('A home in Phnom Penh.')
  // "One building" is never drafted, so it is always asked: answer yes. Anything else still open: "I don't know yet".
  await answerAll(w, { one_building: 'yes' })
  return w
}
async function open(facts: Facts) {
  const w = await openReview(facts)
  if (button(w, en.review.questionsOnly)) await press(w, en.review.questionsOnly)
  else {
    await w.get('input[type="checkbox"]').setValue(true)
    await press(w, en.review.seeResult)
  }
  return w
}

/** No record ID, area band or record checklist outside a match. */
function expectNoRecord(w: VueWrapper) {
  expect(w.text()).not.toContain('191')
  expect(w.find('[data-testid="papers"]').exists()).toBe(false)
  expect(w.text()).not.toContain('Architectural drawings')
}
const group = (w: VueWrapper, who: string) => w.find(`[data-testid="questions-${who}"]`)
const officer = (w: VueWrapper) => w.get('[data-testid="officer"]').text()

beforeEach(() => {
  // Composition mode: locale is a ref at runtime (typed as a plain string here).
  ;(i18n.global.locale as unknown as Ref<string>).value = 'en'
  match.mockReset()
  match.mockResolvedValue(matched)
  extract.mockReset()
  extract.mockRejectedValue(new AxiosError('stub', undefined, undefined, undefined, { status: 503 } as never))
  getReference.mockReset()
  getReference.mockResolvedValue(reference)
})

describe('results', () => {
  it('matched: the record with its papers; the copied text keeps the citizen words', async () => {
    const w = await open(baseline)
    expect(match).toHaveBeenCalledExactlyOnceWith({ ...baseline, confirmed: true })
    expect(at(w)).toBe('New residential construction')
    expect(w.text()).toContain('number 191')
    expect(w.get('[data-testid="papers"]').text()).toContain('Architectural drawings')
    expect(w.get('[data-testid="officer"] a[href="https://example.test/official"]').text()).toBe(en.result.officialServices)
    await press(w, en.result.copy)
    expect(w.get('[data-testid="copy-text"]').text()).toContain('A home in Phnom Penh.')
    expect(w.get('[data-testid="copy-text"]').text()).toContain('https://example.test/official')
  })

  it('answers missing: lists possible services without ID, papers or fee, also in Khmer and in the copied text', async () => {
    const possible = {
      odc_id: 197, service: 'new_build', service_label: reference.services.new_build,
      home_type: 'villa', home_type_label: { en: 'Villa', km: 'ភូមិគ្រឹះ' }, min_exclusive_m2: 300, max_inclusive_m2: 400,
    }
    match.mockResolvedValue({ status: 'needs_clarification', fields: ['residential_only', 'confirmed'], invalid: [], candidates: [possible] })
    const w = await open({ ...baseline, area_m2: 400, residential_only: null })
    const list = w.get('[data-testid="possible-records"]')
    expect(list.text()).toContain(en.result.candidateHeading)
    expect(list.get('li').text()).toBe('New residential construction, Villa: more than 300 m² and up to 400 m² in total')
    expect(w.text()).not.toContain('197')
    expect(w.find('[data-testid="papers"]').exists()).toBe(false)
    expect(w.find('[data-testid="fee"]').exists()).toBe(false)
    await press(w, en.result.copy)
    const copied = w.get('[data-testid="copy-text"]').text()
    expect(copied).toContain(en.result.candidateHeading)
    expect(copied).toContain(en.result.candidateNote)
    expect(copied).not.toContain('197')
    w.getComponent(AppHeader).vm.$emit('toggle-language')
    await nextTick()
    expect(list.get('li').text()).toContain('ភូមិគ្រឹះ')
    expect(list.get('li').text()).toContain('៤០០')
    expect(match).toHaveBeenCalledTimes(1)
  })

  it('khan not known: asks to choose one instead of showing an office', async () => {
    match.mockResolvedValue({ status: 'needs_clarification', fields: ['khan_code', 'confirmed'], invalid: [] })
    const w = await open({ ...baseline, khan_code: null })
    expect(match.mock.calls[0][0].khan_code).toBe('unsure')
    expect(w.get('[data-testid="office"]').text()).toContain(en.office.choose)
    expect(w.get('[data-testid="office"] a').attributes('href')).toBe(reference.owso_contact)
  })

  it('90 m² plot only: known facts and questions grouped by who answers, no record ID', async () => {
    match.mockResolvedValue({ status: 'needs_clarification', fields: ['area_basis', 'confirmed'], invalid: [] })
    const w = await open({ ...baseline, area_m2: 90, area_basis: 'plot' })
    expect(match.mock.calls[0][0]).toMatchObject({ area_m2: 90, area_basis: 'plot', confirmed: false })
    expect(at(w)).toBe(en.brief.questionsHeading)
    expect(w.get('[data-testid="why-no-match"]').text()).toContain(en.brief.plotNotFloor)
    const facts = w.get('[data-testid="known-facts"]').text()
    expect(facts).toContain('land 90 m²')
    expect(facts).toContain(en.facts.notUsed)
    expect(group(w, 'designer').text()).toContain(en.field.area_basis)
    // Confirming is a step in the form, not a question for the owner.
    expect(group(w, 'owner').exists()).toBe(false)
    expect(officer(w)).toContain(ASK_NEW_BUILD.en)
    expect(officer(w)).toContain(COMMON.en)
    expectNoRecord(w)
  })

  it('T07 520 m² total: outside scope with known facts and office questions, no record ID', async () => {
    match.mockResolvedValue({ status: 'outside_scope', reasons: ['area_above_500'] })
    const w = await open({ ...baseline, area_m2: 520 })
    expect(at(w)).toBe(en.brief.questionsHeading)
    expect(w.text()).toContain(en.brief.outsideTitle)
    expect(w.text()).toContain(en.brief.outside)
    expect(w.text()).toContain(en.outsideReason.area_above_500)
    // Amber, not green (nothing is wrong to fix) and not red (never "refused"); not announced as an alarm.
    const box = w.get('[data-testid="outside-scope"]')
    expect(box.attributes('data-tone')).toBe('caution')
    expect(box.attributes('role')).toBeUndefined()
    expect(w.get('[data-testid="known-facts"]').text()).toContain('520 m² in total')
    expect(officer(w)).toContain(COMMON.en)
    expect(w.find('[data-testid="question-groups"]').exists()).toBe(false)
    expectNoRecord(w)
  })

  it('unresolved: shows the questions the text refers to', async () => {
    match.mockResolvedValue({ status: 'unresolved', reason: 'no_row' })
    const w = await open(baseline)
    expect(w.text()).toContain(en.brief.unresolved)
    expect(w.find('[data-testid="known-facts"]').exists()).toBe(true)
    expect(officer(w)).toContain(COMMON.en)
    expectNoRecord(w)
  })

  it('T24 matcher offline (index unavailable): safe message and questions, no made-up answer', async () => {
    match.mockResolvedValue({ status: 'unresolved', reason: 'index_unavailable' })
    getReference.mockRejectedValue(new AxiosError('unavailable'))
    const w = await sendDescription('A home.')
    await answerAll(w)
    await press(w, en.review.questionsOnly)
    expect(w.text()).toContain(en.brief.unresolved)
    expect(officer(w)).toContain(en.brief.officeFallback)
    expectNoRecord(w)
  })

  it('matcher unreachable: connection message, known facts and open questions, no made-up answer', async () => {
    match.mockRejectedValue(new AxiosError('Network Error', 'ERR_NETWORK'))
    const w = await open({ ...baseline, storeys: null })
    expect(w.text()).toContain(en.errors.network)
    expect(button(w, en.controls.retry)).toBeDefined()
    expect(w.get('[data-testid="known-facts"]').text()).toContain('Tuol Kouk Khan')
    expect(group(w, 'designer').text()).toContain(en.field.storeys)
    expect(officer(w)).toContain(COMMON.en)
    expectNoRecord(w)
  })

  it('switching to Khmer relabels facts and questions without a new request', async () => {
    match.mockResolvedValue({ status: 'outside_scope', reasons: ['area_above_500'] })
    const w = await open({ ...baseline, area_m2: 520 })
    w.getComponent(AppHeader).vm.$emit('toggle-language')
    await nextTick()
    const text = w.text()
    expect(at(w)).toBe(km.brief.questionsHeading)
    expect(text).toContain('ខណ្ឌទួលគោក')
    expect(text).toContain('សរុប ៥២០ ម៉ែត្រការ៉េ')
    expect(text).toContain(km.brief.knownFacts)
    expect(officer(w)).toContain(COMMON.km)
    expect(text).not.toContain(en.brief.knownFacts)
    expect(match).toHaveBeenCalledTimes(1)
  })

  it('copy without a match includes facts and questions, no record ID', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    match.mockResolvedValue({ status: 'needs_clarification', fields: ['area_basis', 'confirmed'], invalid: [] })
    const w = await open({ ...baseline, area_m2: 90, area_basis: 'plot' })
    await press(w, en.result.copy)
    await press(w, en.copyPreview.copy)
    const copied = writeText.mock.calls[0][0] as string
    expect(copied).toContain('A home in Phnom Penh.')
    expect(copied).toContain(`land 90 m² (${en.facts.notUsed})`)
    expect(copied).toContain(en.answerer.designer)
    expect(copied).toContain(en.field.area_basis)
    expect(copied).toContain(COMMON.en)
    expect(copied).not.toContain('191')
  })
})

describe('guided questions', () => {
  it('says what it understood, then asks only what is still missing, then opens the review', async () => {
    extract.mockResolvedValue(draftOf(baseline))
    const w = await sendDescription(KM_TEXT)
    expect(w.text()).toContain(KM_TEXT)
    const understood = w.get('[data-testid="chat-reply"]').text()
    expect(understood).toContain(en.chat.understood)
    expect(understood).toContain('Tuol Kouk Khan')
    expect(understood).toContain('150 m² in total')
    // One building is never drafted, so it is the only question.
    expect(listed(w)).toEqual(['one_building'])
    expect(progress(w)).toBe('0/1 answered')
    await answerAll(w, { one_building: 'yes' })
    expect(at(w)).toBe(en.review.heading)
    expect(match).not.toHaveBeenCalled()
  })

  it('names the likely service as soon as the work is known, with no record and no match request', async () => {
    extract.mockResolvedValue({ ...draftOf(baseline), home_type: null, residential_only: null, area_m2: null, area_basis: 'unknown', storeys: null, basement: null })
    const w = await sendDescription('I want to build a house in Tuol Kouk')
    const hint = w.get('[data-testid="chat-reply"] [data-testid="likely-service"]')
    expect(hint.text()).toContain(`${en.chat.likely} New residential construction`)
    expect(hint.text()).toContain(en.chat.likelyNext)
    expect(match).not.toHaveBeenCalled()
    expectNoRecord(w)
    w.getComponent(AppHeader).vm.$emit('toggle-language')
    await nextTick()
    expect(hint.text()).toContain('ការសាងសង់លំនៅឋានថ្មី')
    w.getComponent(AppHeader).vm.$emit('toggle-language')
    await nextTick()
    // An answer outside the pilot takes the name away: it would mislead.
    await reply(w, 'basement', 'yes')
    expect(w.find('[data-testid="likely-service"]').exists()).toBe(false)
    await reply(w, 'basement', 'no')
    expect(w.find('[data-testid="likely-service"]').exists()).toBe(true)
  })

  it('names the likely service under the question about the work when it was asked there', async () => {
    const w = await sendDescription('Hello')
    expect(w.find('[data-testid="likely-service"]').exists()).toBe(false)
    await reply(w, 'action', 'new_build')
    expect(w.findAll('[data-testid="likely-service"]')).toHaveLength(1)
    expect(w.get('[data-testid="chat-ask-action"]').text()).toContain('New residential construction')
    await reply(w, 'action', null)
    expect(w.find('[data-testid="likely-service"]').exists()).toBe(false)
  })

  it('the review names the likely service too, also with a detail still open, and never a record', async () => {
    const w = await openReview(baseline)
    const hint = () => w.find('[data-testid="likely-service"]')
    expect(at(w)).toBe(en.review.heading)
    expect(hint().text()).toContain(`${en.chat.likely} New residential construction`)
    expect(hint().text()).toContain(en.review.likelyNext)
    expectNoRecord(w)

    const open = await openReview({ ...baseline, storeys: null })
    expect(open.get('[data-testid="likely-service"]').text()).toBe(`${en.chat.likely} New residential construction`)
    expect(open.text()).toContain(en.review.open)

    for (const facts of [{ ...baseline, basement: true }, { ...baseline, action: null }]) {
      expect((await openReview(facts)).find('[data-testid="likely-service"]').exists()).toBe(false)
    }
    expect(match).not.toHaveBeenCalled()
  })

  it('the review asks exactly what is missing, and each question opens its own answer', async () => {
    const w = await openReview({ ...baseline, area_m2: null, area_basis: 'unknown', storeys: null })
    const missing = () => w.findAll('[data-missing]').map((q) => q.attributes('data-missing'))
    expect(missing()).toEqual(['area_m2', 'storeys'])
    // The area can be given while the floors stay unknown.
    await w.get('[data-missing="area_m2"] button').trigger('click')
    await flushPromises()
    expect(at(w)).toBe(en.size.heading)
    await w.get('#tab-total').trigger('click')
    await w.get('input[inputmode="decimal"]').setValue('150')
    await w.get('main form').trigger('submit')
    await flushPromises()
    expect(at(w)).toBe(en.review.heading)
    expect(missing()).toEqual(['storeys'])
    await w.get('[data-missing="storeys"] button').trigger('click')
    await flushPromises()
    expect(at(w)).toBe(en.project.heading)
    expect(match).not.toHaveBeenCalled()
    expect(extract).toHaveBeenCalledTimes(1)
  })

  it('the review asks nothing more when all is known or the case is outside the pilot', async () => {
    for (const facts of [baseline, { ...baseline, storeys: null, basement: true }, { ...baseline, storeys: null, area_m2: 501 }]) {
      expect((await openReview(facts)).find('[data-testid="targeted-clarification"]').exists()).toBe(false)
    }
  })

  it('reader unavailable (503): says so and lists every question, numbered, with a count', async () => {
    const w = await sendDescription('I want to build a row house in Tuol Kouk.')
    expect(w.get('[data-testid="chat-reply"]').text()).toContain(en.chat.couldNotRead)
    const replies = { khan_code: '1204', action: 'new_build', home_type: 'flat', one_building: 'yes', residential_only: 'yes', area_m2: '150', storeys: '2', basement: 'no' }
    expect(listed(w)).toEqual(Object.keys(replies))
    expect(w.get('[data-testid="chat-questions"] h2').text()).toBe('8 questions')
    expect(w.get('[data-testid="chat-ask-action"] legend').text()).toBe(`2. ${en.chat.ask.action}`)
    expect(progress(w)).toBe('0/8 answered')
    await reply(w, 'khan_code', '1204')
    await reply(w, 'area_m2', '150')
    expect(progress(w)).toBe('2/8 answered')
    // Nothing leaves the screen while answering: the numbers stay put.
    expect(listed(w)).toEqual(Object.keys(replies))
    await answerAll(w, replies)
    await w.get('input[type="checkbox"]').setValue(true)
    await press(w, en.review.seeResult)
    expect(match).toHaveBeenCalledWith({ ...baseline, confirmed: true })
  })

  it('also works without a description, and its answers carry over to the form', async () => {
    const w = mountApp()
    await flushPromises()
    await press(w, en.home.guided)
    expect(extract).not.toHaveBeenCalled()
    expect(listed(w)[0]).toBe('khan_code')
    await reply(w, 'khan_code', '1204')
    await reply(w, 'action', 'new_build')
    await press(w, en.chat.useForm)
    expect(at(w)).toBe(en.project.heading)
    expect(picked(w)).toBe('1204')
    expect(w.findAll('input').filter((i) => i.element.checked)).toHaveLength(0) // not asked yet, so not "not sure"
  })

  it('never trusts a draft it cannot verify (e.g. an injected record ID)', async () => {
    extract.mockResolvedValue({ ...draftOf(baseline), odc_id: 191 })
    const w = await sendDescription(KM_TEXT)
    expect(w.get('[data-testid="chat-reply"]').text()).toContain(en.chat.couldNotRead)
    expect(listed(w)[0]).toBe('khan_code')
  })

  it('Continue points to a question left without an answer, and "I don\'t know yet" counts as one', async () => {
    extract.mockResolvedValue({ ...draftOf(baseline), basement: null })
    const w = await sendDescription('A row house in Tuol Kouk')
    expect(listed(w)).toEqual(['one_building', 'basement'])
    await reply(w, 'one_building', 'yes')
    await press(w, en.nav.continue)
    expect(at(w)).toBe(en.chat.heading)
    expect(w.get('[data-testid="chat-ask-basement"]').text()).toContain(en.chat.needed)
    expect(w.get('[data-testid="chat-ask-one_building"]').text()).not.toContain(en.chat.needed)
    await reply(w, 'basement', null)
    expect(w.text()).not.toContain(en.chat.needed)
    await press(w, en.nav.continue)
    expect(at(w)).toBe(en.review.heading)
  })

  it('going into the m² box unticks "I don\'t know yet" at once', async () => {
    extract.mockResolvedValue({ ...draftOf(baseline), area_m2: null, area_basis: 'unknown' })
    const w = await sendDescription('A row house in Tuol Kouk')
    await reply(w, 'area_m2', null)
    expect(progress(w)).toBe('1/2 answered')
    const q = w.get('[data-testid="chat-ask-area_m2"]')
    const tick = () => q.get<HTMLInputElement>('input[type="checkbox"]').element.checked
    expect(tick()).toBe(true)
    await q.get('input[inputmode]').trigger('focusin')
    expect(tick()).toBe(false)
    // Unanswered again until a number is typed, so Continue still asks for it.
    expect(progress(w)).toBe('0/2 answered')
  })

  it('more than one building: a short amber note under the answer, never "wrong"', async () => {
    extract.mockResolvedValue(draftOf(baseline))
    const w = await sendDescription('Two row houses in Tuol Kouk')
    await reply(w, 'one_building', 'no')
    const note = w.get('[data-testid="chat-ask-one_building"] p')
    expect(note.text()).toBe(en.project.multi)
    expect(note.classes()).toContain('text-warn-700')
  })

  it('a plot size alone leads to a question about the total floor area', async () => {
    extract.mockResolvedValue({ ...draftOf(baseline), area_m2: 90, area_basis: 'plot' })
    const w = await sendDescription('90 m² of land in Tuol Kouk')
    expect(listed(w)).toEqual(['one_building', 'area_total'])
    await answerAll(w, { one_building: 'yes' })
    expect(w.get('[data-fact="size"]').text()).toContain('land 90 m²')
    expect(button(w, en.review.seeResult)).toBeUndefined()
  })

  it('switching to Khmer relabels everything but never the citizen text', async () => {
    extract.mockResolvedValue(draftOf(baseline))
    const w = await sendDescription('I want to build a new row house in Tuol Kouk.')
    w.getComponent(AppHeader).vm.$emit('toggle-language')
    await nextTick()
    expect(w.text()).toContain(km.chat.understood)
    expect(w.text()).toContain(km.chat.ask.one_building)
    expect(w.text()).toContain('I want to build a new row house in Tuol Kouk.')
  })

  it('ignores a reader answer that arrives after going home', async () => {
    let answer: (v: unknown) => void = () => {}
    extract.mockReturnValue(new Promise((resolve) => (answer = resolve)))
    const w = await sendDescription(KM_TEXT)
    expect(w.find('[data-testid="chat-reading"]').exists()).toBe(true)
    await w.get('header a').trigger('click')
    await flushPromises()
    answer(draftOf(baseline))
    await flushPromises()
    expect(at(w)).toBe(en.home.heading)
    await w.findAll('button').find((b) => b.text().includes(en.home.service))!.trigger('click')
    await flushPromises()
    await press(w, en.action.new_build)
    expect(picked(w)).toBe('')
  })
})

describe('language', () => {
  it('opens in Khmer by default', async () => {
    vi.resetModules()
    const { i18n: fresh } = await import('@/i18n')
    expect((fresh.global.locale as unknown as Ref<string>).value).toBe('km')
  })

  it('keeps <html lang> in step with the language switch', async () => {
    ;(i18n.global.locale as unknown as Ref<string>).value = 'km'
    const wrapper = mountApp()
    await flushPromises()
    expect(document.documentElement.lang).toBe('km')
    expect(wrapper.get('h1').text()).toBe(km.home.heading)
    wrapper.getComponent(AppHeader).vm.$emit('toggle-language')
    await nextTick()
    expect(document.documentElement.lang).toBe('en')
    wrapper.unmount()
  })
})
