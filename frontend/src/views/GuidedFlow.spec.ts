// @vitest-environment happy-dom
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { AxiosError } from 'axios'
import type { Ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AppHeader from '@/components/AppHeader.vue'
import { i18n } from '@/i18n'
import en from '@/i18n/locales/en.json'
import km from '@/i18n/locales/km.json'
import { matchService } from '@/services/matchService'
import { referenceService } from '@/services/referenceService'
import type { MatchResult } from '@/types/match'
import type { Reference } from '@/types/reference'
import NavigatorView from '@/views/NavigatorView.vue'

vi.mock('@/services/matchService', () => ({ matchService: { match: vi.fn() } }))
vi.mock('@/services/referenceService', () => ({ referenceService: { get: vi.fn() } }))
vi.mock('@/services/extractService', () => ({ extractService: { extract: vi.fn() } }))

const two = (s: string) => ({ en: s, km: `${s} (km)` })
const reference: Reference = {
  version: '1.1',
  odc_dataset_year: 2020,
  khans: [
    { code: '1205', ...two('Dangkao Khan'), office: { address: two('Street 217'), phones: ['012 000 000'], hours: two('7:00'), lat: 11.5, lng: 104.9 } },
    { code: '1214', ...two('Kamboul Khan'), office: null },
  ],
  home_types: { flat: two('Row house') },
  actions: { new_build: 'new_build' },
  services: { new_build: { ...two('New residential construction'), ask: two('Which plans?') } },
  common_office_question: two('Does this office handle this case?'),
  notice: two('Historical ODC match (2020).'),
  owso_contact: 'https://example.test/owso',
  sources: { services: 'https://example.test/s', offices: 'https://example.test/o' },
}
const matched: MatchResult = {
  status: 'matched',
  record: {
    odc_id: 191,
    odc_year: 2020,
    action: 'new_build',
    service: 'new_build',
    service_label: two('New residential construction'),
    home_type: 'flat',
    home_type_label: two('Row house'),
    min_exclusive_m2: 100,
    max_inclusive_m2: 200,
    total_m2: 150,
    khan: reference.khans[0],
    documents: [{ ...two('Architectural drawings'), copies: 5 }, { ...two('Construction contract'), copies: null }],
    related: [{ odc_id: 154, service: 'site_opening', service_label: two('Site opening'), documents: null, topics: [{ key: 'site_opening.0', ...two('Request form') }] }],
    topics: [],
    office_question: two('Which plans?'),
    common_office_question: two('Does this office handle this case?'),
    notice: two('Historical ODC match (2020).'),
    source_notes: [],
    sources: {},
    dataset_version: '1.1',
  },
}

const match = vi.mocked(matchService.match)
const getReference = vi.mocked(referenceService.get)
const state = (w: VueWrapper) => w.get('[data-state]').attributes('data-state')
const button = (w: VueWrapper, text: string) => w.findAll('button').find((b) => b.text() === text)!
const pick = (w: VueWrapper, name: string, value: string) => w.get(`input[name="${name}"][value="${value}"]`).trigger('change')

async function open() {
  const w = mount(NavigatorView, { global: { plugins: [i18n] } })
  await flushPromises()
  await button(w, en.describe.guidedForm).trigger('click')
  return w
}
async function fill(w: VueWrapper, area: string | null = '150') {
  await w.get('select').setValue('1205')
  await pick(w, 'action', 'new_build')
  await pick(w, 'home', 'flat')
  await pick(w, 'storeys', '2')
  if (area === null) await pick(w, 'area', 'unsure')
  else {
    await pick(w, 'area', 'total')
    await w.get('input[inputmode="decimal"]').setValue(area)
  }
  await pick(w, 'whole', 'yes')
}
async function confirm(w: VueWrapper) {
  await button(w, en.guided.confirm).trigger('click')
  await flushPromises()
}
/** The early check waits 300 ms for the next edit. */
async function settle() {
  await vi.advanceTimersByTimeAsync(350)
  await flushPromises()
}

beforeEach(() => {
  vi.useFakeTimers()
  ;(i18n.global.locale as unknown as Ref<string>).value = 'en'
  match.mockReset()
  getReference.mockReset()
  getReference.mockResolvedValue(reference)
})
afterEach(() => vi.useRealTimers())

describe('guided form', () => {
  it('starts with nothing selected and no request', async () => {
    const w = await open()
    expect(state(w)).toBe('empty')
    expect(w.findAll('input:checked')).toHaveLength(0)
    expect(match).not.toHaveBeenCalled()
  })

  it('shows the office as soon as a khan is chosen, and what is still needed', async () => {
    const w = await open()
    await w.get('select').setValue('1205')
    expect(w.get('[data-testid="office"]').text()).toContain('Street 217')
    expect(state(w)).toBe('left')
    expect(w.get('[data-state]').text()).toContain('5')
  })

  it('says ODC has no office for Kamboul', async () => {
    const w = await open()
    await w.get('select').setValue('1214')
    expect(w.get('[data-testid="office"]').text()).toContain(en.guided.office.none)
  })

  it('"Not sure yet" for the khan says to choose one, with the directory link', async () => {
    const w = await open()
    await w.get('select').setValue('unsure')
    const office = w.get('[data-testid="office"]')
    expect(office.text()).toContain(en.guided.office.choose)
    expect(office.get('a').attributes('href')).toBe(reference.owso_contact)
  })

  it('asks to confirm, and only then sends the facts and shows steps, papers and office', async () => {
    match.mockResolvedValue(matched)
    const w = await open()
    await fill(w)
    await settle()
    expect(state(w)).toBe('check')
    expect(match).not.toHaveBeenCalled()
    expect(w.text()).not.toContain('191')

    await confirm(w)
    expect(match).toHaveBeenCalledExactlyOnceWith({
      khan_code: '1205', action: 'new_build', home_type: 'flat', storeys: 2, area_m2: 150, area_basis: 'total',
      one_building: true, residential_only: true, basement: false, confirmed: true,
    })
    expect(state(w)).toBe('matched')
    const [first, second] = w.findAll('[data-testid="step"]')
    expect(first.text()).toContain('record 191')
    expect(first.text()).toContain('Architectural drawings')
    expect(first.text()).not.toMatch(/cop(y|ies)/) // ODC's old copy counts are not shown
    expect(first.text()).toContain('One Window office, Dangkao Khan')
    expect(second.text()).toContain(en.guided.mayApply)
    expect(second.text()).toContain(en.guided.noDocumentsNote)
    expect(w.text()).toContain('Historical ODC match (2020).')
  })

  it('changing an answer hides the result until it is confirmed again', async () => {
    match.mockResolvedValue(matched)
    const w = await open()
    await fill(w)
    await confirm(w)
    await w.get('[data-testid="step"] input[type="checkbox"]').setValue(true)
    await w.get('input[inputmode="decimal"]').setValue('180')
    await settle()
    expect(state(w)).toBe('check')
    expect(w.find('[data-testid="step"]').exists()).toBe(false)
    expect(match).toHaveBeenCalledTimes(1)
    // Same record again, but the ticks belonged to the old answers.
    await confirm(w)
    expect(w.findAll('[data-testid="step"] input:checked')).toHaveLength(0)
  })

  it('ignores an answer that arrives after an edit', async () => {
    let answer: (r: MatchResult) => void = () => {}
    match.mockReturnValue(new Promise((resolve) => (answer = resolve)))
    const w = await open()
    await fill(w)
    await confirm(w)
    expect(state(w)).toBe('checking')
    await w.get('input[inputmode="decimal"]').setValue('250')
    answer(matched)
    await flushPromises()
    expect(state(w)).toBe('check')
  })

  it('a wrong area gets a message and is not an answer', async () => {
    const w = await open()
    await fill(w, '-5')
    expect(w.get('[role="alert"]').text()).toBe(en.guided.area.invalid)
    expect(state(w)).toBe('left')
  })

  it('"Not sure yet" leads to questions without confirming, never a record', async () => {
    match.mockResolvedValue({ status: 'needs_clarification', fields: ['area_basis', 'area_m2', 'confirmed'], invalid: [] })
    const w = await open()
    await fill(w, null)
    await settle()
    expect(match.mock.calls[0][0]).toMatchObject({ area_m2: null, confirmed: false })
    expect(state(w)).toBe('unsure')
    expect(w.get('[data-testid="questions-designer"]').text()).toContain(en.field.area_basis)
    expect(w.text()).not.toContain('191')
  })

  it('an answer outside the pilot is explained before the form is finished', async () => {
    match.mockResolvedValue({ status: 'outside_scope', reasons: ['too_many_storeys'] })
    const w = await open()
    await pick(w, 'storeys', '5')
    await settle()
    expect(state(w)).toBe('outside')
    expect(w.text()).toContain(en.outsideReason.too_many_storeys)
  })

  it('more than one building: asks to do one at a time', async () => {
    match.mockResolvedValue({ status: 'needs_clarification', fields: ['one_building'], invalid: [] })
    const w = await open()
    await pick(w, 'whole', 'no')
    await w.get('input[type="checkbox"]').setValue(true)
    await settle()
    expect(state(w)).toBe('multi')
  })

  it('no connection: message, open questions and a retry that keeps the confirmation', async () => {
    match.mockRejectedValueOnce(new AxiosError('down', 'ERR_NETWORK')).mockResolvedValueOnce(matched)
    const w = await open()
    await fill(w)
    await confirm(w)
    expect(state(w)).toBe('error')
    await button(w, en.controls.retry).trigger('click')
    await flushPromises()
    expect(match.mock.calls[1][0].confirmed).toBe(true)
    expect(state(w)).toBe('matched')
  })

  it('switching language keeps answers, ticks and result, without a new request', async () => {
    match.mockResolvedValue(matched)
    const w = await open()
    await fill(w)
    await confirm(w)
    await w.get('[data-testid="step"] input[type="checkbox"]').setValue(true)
    w.getComponent(AppHeader).vm.$emit('toggle-language')
    await flushPromises()
    expect(state(w)).toBe('matched')
    expect(w.text()).toContain(km.guided.resultTitle)
    expect(w.get<HTMLInputElement>('[data-testid="step"] input[type="checkbox"]').element.checked).toBe(true)
    expect(match).toHaveBeenCalledTimes(1)
  })

  it('copy summary shows the text first, then copies exactly that', async () => {
    const writeText = vi.fn().mockRejectedValueOnce(new Error('blocked')).mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
    match.mockResolvedValue(matched)
    const w = await open()
    await fill(w)
    await confirm(w)
    await w.get('[data-testid="step"] input[type="checkbox"]').setValue(true)
    await button(w, en.controls.copy).trigger('click')
    expect(writeText).not.toHaveBeenCalled()
    const text = w.get('[data-testid="copy-text"]').element.textContent!
    expect(text).toContain('[x] Architectural drawings\n[ ] Construction contract\n')
    expect(text).toContain('Street 217')
    expect(text).toContain('Historical ODC match (2020).')
    expect(text).toContain('Adapted by F5')
    expect(text).toContain(en.brief.madeWith)
    expect(text).not.toContain(en.controls.print)

    await button(w, en.copyPreview.copy).trigger('click')
    await flushPromises()
    expect(w.get('dialog [role="alert"]').text()).toBe(en.controls.copyFailed)
    await button(w, en.copyPreview.copy).trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenLastCalledWith(text)
    expect(w.get('dialog').text()).toContain(en.controls.copied)

    await button(w, en.copyPreview.back).trigger('click')
    expect(w.find('dialog').exists()).toBe(false)
    expect(state(w)).toBe('matched')
    vi.unstubAllGlobals()
  })

  it('start over clears everything and stays on the form', async () => {
    match.mockResolvedValue(matched)
    const w = await open()
    await fill(w)
    await confirm(w)
    await button(w, en.controls.startOver).trigger('click')
    expect(state(w)).toBe('empty')
    expect(w.findAll('input:checked')).toHaveLength(0)
  })

  it('loads the khans again if they failed the first time', async () => {
    getReference.mockReset()
    getReference.mockRejectedValueOnce(new AxiosError('down', 'ERR_NETWORK')).mockResolvedValue(reference)
    const w = await open()
    await flushPromises()
    expect(w.get('select').text()).toContain('Dangkao Khan')
  })
})
