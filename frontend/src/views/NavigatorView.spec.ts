// @vitest-environment happy-dom
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { AxiosError } from 'axios'
import { nextTick, type Ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AppHeader from '@/components/AppHeader.vue'
import ChatStep from '@/components/ChatStep.vue'
import ReviewStep from '@/components/ReviewStep.vue'
import { i18n } from '@/i18n'
import en from '@/i18n/locales/en.json'
import km from '@/i18n/locales/km.json'
import { extractService } from '@/services/extractService'
import { matchService } from '@/services/matchService'
import { referenceService } from '@/services/referenceService'
import type { Facts, MatchResult } from '@/types/match'
import type { Reference } from '@/types/reference'
import NavigatorView from '@/views/NavigatorView.vue'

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

/** The review form is reached from the chat's "Change answers"; "Use guided form" has its own screen (GuidedFlow.spec.ts). */
async function open(): Promise<VueWrapper> {
  const wrapper = mount(NavigatorView, { global: { plugins: [i18n] } })
  await flushPromises()
  await wrapper.get('textarea').setValue('A home in Phnom Penh.')
  await wrapper.get('form').trigger('submit')
  await flushPromises()
  wrapper.getComponent(ChatStep).vm.$emit('edit')
  await flushPromises()
  return wrapper
}

/** Fills the review screen as the citizen would, then asks for a brief. */
async function submit(wrapper: VueWrapper, facts: Facts, confirmed: boolean, via: 'prepare' | 'questionsOnly') {
  const review = wrapper.getComponent(ReviewStep)
  review.vm.$emit('update:facts', facts)
  await nextTick() // the facts watcher clears the confirmation first
  review.vm.$emit('update:confirmed', confirmed)
  await nextTick()
  review.vm.$emit(via)
  await flushPromises()
}

/** No record ID, area band or record checklist outside a match. */
function expectNoRecord(wrapper: VueWrapper) {
  const text = wrapper.text()
  expect(text).not.toContain('191')
  expect(wrapper.find('[data-testid="step"]').exists()).toBe(false)
  expect(text).not.toContain('Architectural drawings')
}

const group = (wrapper: VueWrapper, who: string) => wrapper.find(`[data-testid="questions-${who}"]`)

beforeEach(() => {
  // Composition mode: locale is a ref at runtime (typed as a plain string here).
  ;(i18n.global.locale as unknown as Ref<string>).value = 'en'
  match.mockReset()
  extract.mockReset()
  extract.mockRejectedValue(new AxiosError('stub', undefined, undefined, undefined, { status: 503 } as never))
  getReference.mockReset()
  getReference.mockResolvedValue(reference)
})

describe('preparation brief', () => {
  it('matched: shows the confirmed facts with the record', async () => {
    match.mockResolvedValue(matched)
    const wrapper = await open()
    await submit(wrapper, baseline, true, 'prepare')

    expect(wrapper.get('h1').text()).toBe(en.brief.heading)
    const facts = wrapper.get('[data-testid="known-facts"]').text()
    expect(facts).toContain(en.brief.confirmedFacts)
    expect(facts).toContain('Tuol Kouk Khan')
    expect(facts).toContain(en.facts.useBoth)
    expect(facts).toContain(`${en.facts.area_total}150 m²`)
    const step = wrapper.get('[data-testid="step"]').text()
    expect(step).toContain(en.guided.step.new_build)
    expect(step).toContain('record 191')
    expect(step).toContain('Architectural drawings')
    expect(step).not.toContain('5')
    expect(wrapper.get('[data-testid="office"]').text()).toContain(en.guided.office.none)
    expect(wrapper.get('[data-testid="sources"]').text()).toContain('Adapted by F5')
  })

  it('khan not known: asks to choose one instead of showing an office', async () => {
    match.mockResolvedValue({ status: 'needs_clarification', fields: ['khan_code', 'confirmed'], invalid: [] })
    const wrapper = await open()
    await submit(wrapper, { ...baseline, khan_code: 'unsure' }, false, 'questionsOnly')
    expect(wrapper.get('[data-testid="office"]').text()).toContain(en.guided.office.choose)
  })

  it('90 m² plot only: known facts and questions grouped by who answers, no record ID', async () => {
    match.mockResolvedValue({ status: 'needs_clarification', fields: ['area_basis', 'confirmed'], invalid: [] })
    const wrapper = await open()
    await submit(wrapper, { ...baseline, area_m2: 90, area_basis: 'plot' }, false, 'questionsOnly')

    expect(wrapper.get('h1').text()).toBe(en.brief.questionsHeading)
    expect(wrapper.get('[data-testid="why-no-match"]').text()).toContain(en.brief.plotNotFloor)
    expect(wrapper.text()).toContain(en.brief.stepAskMissing)
    const facts = wrapper.get('[data-testid="known-facts"]').text()
    expect(facts).toContain(en.brief.knownFacts)
    expect(facts).toContain(`${en.facts.area_plot}90 m²`)
    expect(facts).toContain(en.facts.notUsed)
    expect(wrapper.text()).toContain(en.brief.stillToFind)
    expect(group(wrapper, 'designer').text()).toContain(en.answerer.designer)
    expect(group(wrapper, 'designer').text()).toContain(en.field.area_basis)
    // Confirming is a step in the form, not a question for the owner.
    expect(group(wrapper, 'owner').exists()).toBe(false)
    expect(wrapper.text()).not.toContain(en.field.confirmed)
    expect(group(wrapper, 'office').text()).toContain(ASK_NEW_BUILD.en)
    expect(group(wrapper, 'office').text()).toContain(COMMON.en)
    expectNoRecord(wrapper)
  })

  it('T07 520 m² total: outside scope with known facts and office questions, no record ID', async () => {
    match.mockResolvedValue({ status: 'outside_scope', reasons: ['area_above_500'] })
    const wrapper = await open()
    await submit(wrapper, { ...baseline, area_m2: 520 }, true, 'prepare')

    expect(wrapper.get('h1').text()).toBe(en.brief.questionsHeading)
    expect(wrapper.text()).toContain(en.brief.outsideTitle)
    expect(wrapper.text()).toContain(en.brief.outside)
    expect(wrapper.text()).toContain(en.outsideReason.area_above_500)
    expect(wrapper.get('[data-testid="known-facts"]').text()).toContain(`${en.facts.area_total}520 m²`)
    expect(wrapper.get('[data-testid="question-groups"]').text()).toContain(en.brief.questions)
    expect(group(wrapper, 'office').text()).toContain(COMMON.en)
    expect(group(wrapper, 'designer').exists()).toBe(false)
    expect(group(wrapper, 'owner').exists()).toBe(false)
    expectNoRecord(wrapper)
  })

  it('unresolved: shows the questions the text refers to', async () => {
    match.mockResolvedValue({ status: 'unresolved', reason: 'no_row' })
    const wrapper = await open()
    await submit(wrapper, baseline, true, 'prepare')

    expect(wrapper.text()).toContain(en.brief.unresolved)
    expect(wrapper.find('[data-testid="known-facts"]').exists()).toBe(true)
    expect(group(wrapper, 'office').text()).toContain(COMMON.en)
    expectNoRecord(wrapper)
  })

  it('T24 matcher offline (index unavailable): safe message and questions, no made-up answer', async () => {
    getReference.mockRejectedValue(new AxiosError('unavailable'))
    match.mockResolvedValue({ status: 'unresolved', reason: 'index_unavailable' })
    const wrapper = await open()
    await submit(wrapper, baseline, true, 'prepare')

    expect(wrapper.text()).toContain(en.brief.unresolved)
    expect(group(wrapper, 'office').text()).toContain(en.brief.officeFallback)
    expectNoRecord(wrapper)
  })

  it('matcher unreachable: connection message, known facts and open questions, no made-up answer', async () => {
    match.mockRejectedValue(new AxiosError('Network Error', 'ERR_NETWORK'))
    const wrapper = await open()
    await submit(wrapper, { ...baseline, storeys: null }, true, 'prepare')

    expect(wrapper.text()).toContain(en.errors.network)
    expect(wrapper.find('[data-testid="office"]').exists()).toBe(false) // directory link only
    expect(wrapper.findAll('button').some((b) => b.text() === en.controls.retry)).toBe(true)
    expect(wrapper.get('[data-testid="known-facts"]').text()).toContain('Tuol Kouk Khan')
    expect(group(wrapper, 'designer').text()).toContain(en.field.storeys)
    expect(group(wrapper, 'office').text()).toContain(COMMON.en)
    expectNoRecord(wrapper)
  })

  it('editing a fact clears the old result and the confirmation', async () => {
    match.mockResolvedValue(matched)
    const wrapper = await open()
    await submit(wrapper, baseline, true, 'prepare')
    expect(wrapper.text()).toContain('record 191')

    await wrapper.findAll('button').find((b) => b.text() === en.controls.edit)!.trigger('click')
    const review = wrapper.getComponent(ReviewStep)
    review.vm.$emit('update:facts', { ...baseline, area_m2: 250 })
    await nextTick()

    expect((wrapper.vm as unknown as { result: unknown }).result).toBeNull()
    expect(review.props('confirmed')).toBe(false)
  })

  it('editing a fact while a request is pending ignores the late answer', async () => {
    let answer: (r: MatchResult) => void = () => {}
    match.mockReturnValue(new Promise((resolve) => (answer = resolve)))
    const wrapper = await open()
    await submit(wrapper, baseline, true, 'prepare')

    wrapper.getComponent(ReviewStep).vm.$emit('update:facts', { ...baseline, area_m2: 250 })
    await nextTick()
    answer(matched)
    await flushPromises()

    expect(wrapper.findComponent(ReviewStep).exists()).toBe(true)
    expect(wrapper.text()).not.toContain('record 191')
  })

  it('switching to Khmer relabels facts and questions without a new request', async () => {
    match.mockResolvedValue({ status: 'outside_scope', reasons: ['area_above_500'] })
    const wrapper = await open()
    await submit(wrapper, { ...baseline, area_m2: 520 }, true, 'prepare')

    wrapper.getComponent(AppHeader).vm.$emit('toggle-language')
    await nextTick()

    const text = wrapper.text()
    expect(wrapper.get('h1').text()).toBe(km.brief.questionsHeading)
    expect(text).toContain(km.brief.knownFacts)
    expect(text).toContain('ខណ្ឌទួលគោក')
    expect(text).toContain(km.facts.useBoth)
    expect(text).toContain(`${km.facts.area_total}៥២០ m²`)
    expect(text).toContain(km.outsideReason.area_above_500)
    expect(group(wrapper, 'office').text()).toContain(COMMON.km)
    expect(text).not.toContain(en.brief.knownFacts)
    expect(match).toHaveBeenCalledTimes(1)
  })

  it('copy summary for a brief without a match includes facts and questions, no record ID', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    match.mockResolvedValue({ status: 'needs_clarification', fields: ['area_basis', 'confirmed'], invalid: [] })
    const wrapper = await open()
    await submit(wrapper, { ...baseline, area_m2: 90, area_basis: 'plot' }, false, 'questionsOnly')

    await wrapper.findAll('button').find((b) => b.text() === en.controls.copy)!.trigger('click')
    await wrapper.findAll('button').find((b) => b.text() === en.copyPreview.copy)!.trigger('click')
    await flushPromises()

    const copied = writeText.mock.calls[0][0] as string
    expect(copied).toContain('A home in Phnom Penh.')
    expect(copied).toContain(`${en.facts.area_plot}: 90 m² (${en.facts.notUsed})`)
    expect(copied).toContain(en.answerer.designer)
    expect(copied).toContain(en.field.area_basis)
    expect(copied).toContain(COMMON.en)
    expect(copied).not.toContain('record 191')
  })
})

// The Khmer example from the team, and the draft the AI reader would return for it.
const KM_TEXT = 'ខ្ញុំចង់សង់ផ្ទះល្វែងថ្មីនៅខណ្ឌទួលគោក ផ្ទៃក្រឡាសរុប 150 m² ពីរជាន់ គ្មានជាន់ក្រោមដី សម្រាប់ស្នាក់នៅតែប៉ុណ្ណោះ។'
const KM_DRAFT = {
  khan_code: '1204',
  action: 'new_build',
  home_type: 'flat',
  residential_only: true,
  area_m2: 150,
  area_basis: 'total',
  storeys: 2,
  basement: false,
}

async function sendDescription(text: string) {
  const wrapper = mount(NavigatorView, { global: { plugins: [i18n] } })
  await flushPromises()
  await wrapper.get('textarea').setValue(text)
  await wrapper.get('form').trigger('submit')
  await flushPromises()
  return wrapper
}
const tap = async (wrapper: VueWrapper, label: string) => {
  const button = wrapper.findAll('[role="log"] button').find((b) => b.text() === label)
  expect(button, label).toBeDefined()
  await button!.trigger('click')
  await flushPromises()
}
const asking = (wrapper: VueWrapper) =>
  wrapper.find('[data-testid^="chat-ask-"]').attributes('data-testid')?.replace('chat-ask-', '')

describe('chat after sending a description', () => {
  it('replies with what it understood, then asks only what is still missing', async () => {
    extract.mockResolvedValue(KM_DRAFT)
    match.mockResolvedValue(matched)
    const wrapper = await sendDescription(KM_TEXT)

    expect(wrapper.text()).toContain(KM_TEXT)
    const reply = wrapper.get('[data-testid="chat-reply"]').text()
    expect(reply).toContain(en.chat.understood)
    expect(reply).toContain('Tuol Kouk Khan')
    expect(reply).toContain('150 m²')
    // One building is never drafted, so it is the only question.
    expect(asking(wrapper)).toBe('one_building')
    await tap(wrapper, en.answer.yes)

    expect(wrapper.find('[data-testid="chat-summary"]').exists()).toBe(true)
    await wrapper.get('[data-testid="chat-summary"] input[type="checkbox"]').setValue(true)
    await wrapper.findAll('button').find((b) => b.text() === en.review.prepare)!.trigger('click')
    await flushPromises()

    expect(match).toHaveBeenCalledWith({ ...KM_DRAFT, one_building: true, confirmed: true })
    expect(wrapper.text()).toContain('record 191')
  })

  it('today (extract stub answers 503): says so and asks every question in turn', async () => {
    match.mockResolvedValue({ status: 'needs_clarification', fields: ['confirmed'], invalid: [] })
    const wrapper = await sendDescription('I want to build a row house in Tuol Kouk.')

    expect(wrapper.get('[data-testid="chat-reply"]').text()).toContain(en.chat.couldNotRead)
    expect(asking(wrapper)).toBe('khan_code')
    await tap(wrapper, 'Tuol Kouk Khan')
    await tap(wrapper, en.action.new_build)
    await tap(wrapper, 'Residential flat (row house)')
    await tap(wrapper, en.answer.yes) // one building
    await tap(wrapper, en.answer.yes) // home only
    expect(asking(wrapper)).toBe('area_m2')
    await wrapper.get('[data-testid="chat-ask-area_m2"] input').setValue('150')
    await wrapper.get('[data-testid="chat-ask-area_m2"] form').trigger('submit')
    await flushPromises()
    expect(asking(wrapper)).toBe('storeys')
    await tap(wrapper, en.answer.unknown) // storeys stay unknown
    await tap(wrapper, en.answer.no) // basement

    const summary = wrapper.get('[data-testid="chat-summary"]').text()
    expect(summary).toContain(`${en.facts.area_total}150 m²`)
    expect(summary).not.toContain(en.facts.storeys)
    // Earlier answers stay in the thread.
    expect(wrapper.get('[role="log"]').text()).toContain(en.chat.ask.basement)
  })

  it('never trusts a draft it cannot verify (e.g. an injected record ID)', async () => {
    extract.mockResolvedValue({ ...KM_DRAFT, odc_id: 191 })
    const wrapper = await sendDescription(KM_TEXT)
    expect(wrapper.get('[data-testid="chat-reply"]').text()).toContain(en.chat.couldNotRead)
    expect(asking(wrapper)).toBe('khan_code')
  })

  it('a plot size alone leads to a question about the total floor area', async () => {
    extract.mockResolvedValue({ ...KM_DRAFT, area_m2: 90, area_basis: 'plot' })
    const wrapper = await sendDescription('Row house on a 90 m² plot in Tuol Kouk.')
    await tap(wrapper, en.answer.yes) // one building
    expect(asking(wrapper)).toBe('area_total')
    await tap(wrapper, en.chat.notYet)
    const summary = wrapper.get('[data-testid="chat-summary"]').text()
    expect(summary).toContain(`${en.facts.area_plot}90 m²`)
  })

  it('switching to Khmer relabels the whole thread but never the citizen text', async () => {
    extract.mockResolvedValue(KM_DRAFT)
    const wrapper = await sendDescription('I want to build a new row house in Tuol Kouk.')
    await tap(wrapper, en.answer.yes)
    wrapper.getComponent(AppHeader).vm.$emit('toggle-language')
    await nextTick()
    const text = wrapper.text()
    expect(text).toContain(km.chat.understood)
    expect(text).toContain(km.chat.ask.one_building)
    expect(text).toContain(km.chat.summary)
    expect(text).toContain('I want to build a new row house in Tuol Kouk.')
  })

  it('ignores a reader answer that arrives after Start over', async () => {
    let answer: (v: unknown) => void = () => {}
    extract.mockReturnValue(new Promise((resolve) => (answer = resolve)))
    const wrapper = await sendDescription(KM_TEXT)
    expect(wrapper.find('[data-testid="chat-reading"]').exists()).toBe(true)
    ;(wrapper.vm as unknown as { startOver: () => void }).startOver()
    answer(KM_DRAFT)
    await flushPromises()
    expect(wrapper.find('[role="log"]').exists()).toBe(false)
    expect(wrapper.get('textarea').element.value).toBe('')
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
    const wrapper = mount(NavigatorView, { global: { plugins: [i18n] } })
    await flushPromises()
    expect(document.documentElement.lang).toBe('km')
    expect(wrapper.get('h1').text()).toBe(km.describe.heading)
    wrapper.getComponent(AppHeader).vm.$emit('toggle-language')
    await nextTick()
    expect(document.documentElement.lang).toBe('en')
    wrapper.unmount()
  })
})
