// @vitest-environment happy-dom
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { AxiosError } from 'axios'
import type { Ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '@/App.vue'
import AppHeader from '@/components/AppHeader.vue'
import { i18n } from '@/i18n'
import en from '@/i18n/locales/en.json'
import km from '@/i18n/locales/km.json'
import { createAppRouter } from '@/router'
import { matchService } from '@/services/matchService'
import { referenceService } from '@/services/referenceService'
import type { MatchResult } from '@/types/match'
import type { Reference } from '@/types/reference'
import { pick as pickKhan } from '@/testing/selectField'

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
  owso_home: 'https://example.test/official',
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
    fee: { kind: 'riel', in_town_khr: 500000, out_of_town_khr: 350000 },
    related: [
      {
        odc_id: 154,
        service: 'site_opening',
        service_label: two('Site opening'),
        documents: null,
        fee: { kind: 'percent_of_permit_fee', percent: 10 },
        topics: [{ key: 'site_opening.0', ...two('Request form') }],
      },
    ],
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
const mountApp = () => mount(App, { global: { plugins: [i18n, createAppRouter(createMemoryHistory())] } })
const button = (w: VueWrapper, text: string) => w.findAll('button, a').find((b) => b.text() === text)!
const tap = async (w: VueWrapper, text: string) => {
  expect(button(w, text), text).toBeDefined()
  await button(w, text).trigger('click')
  await flushPromises()
}
const pick = (w: VueWrapper, name: string, value: string) => w.get(`input[name="${name}"][value="${value}"]`).trigger('change')
const next = async (w: VueWrapper) => {
  await w.get('main form').trigger('submit')
  await flushPromises()
}
const edit = async (w: VueWrapper, fact: string) => {
  await w.get(`[data-fact="${fact}"] button`).trigger('click')
  await flushPromises()
}
const boxes = (w: VueWrapper) => w.findAll('input[inputmode="decimal"]')
const at = (w: VueWrapper) => w.get('h1').text()

/** Home, then the list of jobs. */
async function openWork() {
  const w = mountApp()
  await flushPromises()
  await w.findAll('button').find((b) => b.text().includes(en.home.service))!.trigger('click')
  await flushPromises()
  return w
}
async function openProject() {
  const w = await openWork()
  await tap(w, en.action.new_build)
  return w
}
const project = { khan: '1205', home: 'flat', storeys: '2', oneBuilding: 'yes', homeOnly: 'yes', basement: 'no' }
async function fillProject(w: VueWrapper, change: Partial<typeof project> = {}) {
  const { khan, ...rest } = { ...project, ...change }
  await pickKhan(w, khan)
  for (const [name, value] of Object.entries(rest)) await pick(w, name, value)
}
/** All the way to the review, with 75 + 75 m². */
async function openReview(change: Partial<typeof project> = {}) {
  const w = await openProject()
  await fillProject(w, change)
  await next(w)
  await boxes(w)[0].setValue('75')
  await boxes(w)[1].setValue('75')
  await next(w)
  return w
}
async function seeResult(w: VueWrapper) {
  await w.get('input[type="checkbox"]').setValue(true)
  await tap(w, en.review.seeResult)
}

beforeEach(() => {
  ;(i18n.global.locale as unknown as Ref<string>).value = 'en'
  match.mockReset()
  match.mockResolvedValue(matched)
  getReference.mockReset()
  getReference.mockResolvedValue(reference)
})

describe('choosing the work', () => {
  it('lists the six jobs; help explains them and picks none', async () => {
    const w = await openWork()
    for (const label of Object.values(en.action)) expect(w.text()).toContain(label)
    expect(w.text()).not.toContain(en.work.about.repair)
    await tap(w, en.work.help)
    expect(w.text()).toContain(en.work.about.repair)
    await tap(w, en.work.unsure)
    expect(at(w)).toBe(en.project.heading)
    expect(w.get('[data-testid="project-card"]').text()).toContain(en.summary.open)
  })
})

describe('step 1, the project', () => {
  it('starts with nothing selected, and says which answers are missing', async () => {
    const w = await openProject()
    expect(w.findAll('input').filter((i) => i.element.checked)).toHaveLength(0)
    await next(w)
    expect(at(w)).toBe(en.project.heading)
    expect(w.findAll('[role="alert"]')).toHaveLength(6)
    await fillProject(w)
    await next(w)
    expect(at(w)).toBe(en.size.heading)
    expect(match).not.toHaveBeenCalled()
  })

  it('an answer outside the pilot is explained right away, without a record', async () => {
    match.mockResolvedValue({ status: 'outside_scope', reasons: ['too_many_storeys'] })
    const w = await openProject()
    await fillProject(w, { storeys: '5' })
    await next(w)
    expect(match.mock.calls[0][0]).toMatchObject({ storeys: 5, confirmed: false })
    expect(state(w)).toBe('outside_scope')
    expect(w.text()).toContain(en.outsideReason.too_many_storeys)
    expect(w.text()).not.toContain('191')
  })

  it('goes on to the size when the server does not call it outside', async () => {
    match.mockResolvedValue({ status: 'needs_clarification', fields: ['area_m2'], invalid: [] })
    const w = await openProject()
    await fillProject(w, { home: 'other' })
    await next(w)
    expect(at(w)).toBe(en.size.heading)
  })

  it('more than one building: asks to do one at a time', async () => {
    match.mockResolvedValue({ status: 'needs_clarification', fields: ['one_building', 'confirmed'], invalid: [] })
    const w = await openReview({ oneBuilding: 'no' })
    expect(w.text()).toContain(en.project.multi)
    await tap(w, en.review.questionsOnly)
    expect(w.get('[data-testid="why-no-match"]').text()).toContain(en.project.multi)
  })
})

describe('step 2, the size', () => {
  async function openSize(change: Partial<typeof project> = {}) {
    const w = await openProject()
    await fillProject(w, change)
    await next(w)
    return w
  }

  it('has one box per floor and adds them up; a missing floor is never guessed', async () => {
    const w = await openSize()
    expect(boxes(w)).toHaveLength(2)
    await boxes(w)[0].setValue('75')
    expect(w.get('[data-testid="floor-sum"]').text()).toBe('–')
    await next(w)
    expect(at(w)).toBe(en.size.heading)
    expect(w.text()).toContain(en.size.needed)
    await boxes(w)[1].setValue('៧៥')
    expect(w.get('[data-testid="floor-sum"]').text()).toBe('150 m²')
  })

  it('takes one total instead, and says when it is not a number', async () => {
    const w = await openSize()
    await w.get('#tab-total').trigger('click')
    await boxes(w)[0].setValue('-5')
    expect(w.get('[role="alert"]').text()).toBe(en.size.invalid)
    await next(w)
    expect(at(w)).toBe(en.size.heading)
    await boxes(w)[0].setValue('180')
    await next(w)
    expect(w.get('[data-fact="size"]').text()).toContain('2 floors, 180 m² in total')
  })

  it('lets the citizen add floors when their number is not known', async () => {
    const w = await openSize({ storeys: 'unsure' })
    await tap(w, en.size.addFloor)
    expect(boxes(w)).toHaveLength(3)
  })

  it('"I don\'t know the size yet" leads to questions without confirming, never a record', async () => {
    match.mockResolvedValue({ status: 'needs_clarification', fields: ['area_basis', 'area_m2', 'confirmed'], invalid: [] })
    const w = await openSize()
    await w.get('input[type="checkbox"]').setValue(true)
    await next(w)
    expect(w.find('input[type="checkbox"]').exists()).toBe(false) // nothing to confirm
    await tap(w, en.review.questionsOnly)
    expect(match.mock.calls[0][0]).toMatchObject({ area_m2: null, confirmed: false })
    expect(state(w)).toBe('needs_clarification')
    expect(w.get('[data-testid="questions-designer"]').text()).toContain(en.field.area_m2)
    // One question for the one missing total, not two.
    expect(w.get('[data-testid="questions-designer"]').text()).not.toContain(en.field.area_basis)
    expect(w.text()).not.toContain('191')
  })
})

describe('steps 3 and 4, review and result', () => {
  it('sends the facts only after the confirmation, then shows papers, questions and office', async () => {
    const w = await openReview()
    expect(match).not.toHaveBeenCalled()
    expect(button(w, en.review.seeResult).attributes('disabled')).toBeDefined()
    await seeResult(w)
    expect(match).toHaveBeenCalledExactlyOnceWith({
      khan_code: '1205', action: 'new_build', home_type: 'flat', storeys: 2, area_m2: 150, area_basis: 'total',
      one_building: true, residential_only: true, basement: false, confirmed: true,
    })
    expect(state(w)).toBe('matched')
    expect(at(w)).toBe('New residential construction')
    expect(w.text()).toContain('Source: ODC 2020, number 191.')
    expect(w.text()).toContain('Row house, 2 floors in Dangkao Khan / Total floor area 150 m²')
    const papers = w.get('[data-testid="papers"]').text()
    expect(papers).toContain(en.result.papers)
    expect(papers).toContain('Confirm this list with the office first.')
    expect(papers).toContain('Architectural drawings')
    // ODC's copy count beside each paper, with a note that it is from 2020; none where ODC states no number.
    const counts = w.findAll('[data-testid="papers"] li').map((li) => li.find('[data-testid="copies"]'))
    expect(counts[0]!.text()).toContain('×5')
    expect(counts[0]!.text()).toContain('5 copies') // read out by screen readers
    expect(counts[1]!.exists()).toBe(false)
    expect(papers).toContain(en.result.copiesNote)
    const officer = w.get('[data-testid="officer"]').text()
    expect(officer).toContain(en.result.askFee)
    expect(officer).toContain('Street 217')
    // Address, phone and hours are shown at once, with nothing to open first.
    const office = w.get('[data-testid="office"]')
    expect(office.find('details').exists()).toBe(false)
    expect(office.get('a[href="tel:012000000"]').isVisible()).toBe(true)
    // ODC's 2020 fee: both amounts, never one picked for the citizen, and always the note to ask.
    const fee = w.get('[data-testid="fee"]').text()
    expect(fee).toContain('Service fee (ODC 2020)')
    expect(fee).toContain('In town: 500,000 riel')
    expect(fee).toContain('Out of town: 350,000 riel')
    expect(fee).toContain(en.result.feeNote)
    expect(officer).toContain(en.result.askFee)
    const related = w.get('[data-testid="related"]').text()
    expect(related).toContain('Site opening')
    expect(w.get('[data-testid="related-fee"]').text()).toContain('10% of the construction permit fee')
    expect(related).toContain(en.result.noPapers)
  })

  it('says ODC has no office for Kamboul', async () => {
    const w = await openReview({ khan: '1214' })
    await seeResult(w)
    expect(w.get('[data-testid="office"]').text()).toContain(en.office.none)
  })

  it('an edit returns to the review, drops the result, the ticks and the confirmation', async () => {
    const w = await openReview()
    await seeResult(w)
    await w.get('[data-testid="papers"] input').setValue(true)
    await tap(w, en.result.editAnswers)
    await edit(w, 'size')
    await boxes(w)[1].setValue('100')
    await next(w)
    expect(at(w)).toBe(en.review.heading)
    expect(w.get<HTMLInputElement>('input[type="checkbox"]').element.checked).toBe(false)
    expect(match).toHaveBeenCalledTimes(1)
    await seeResult(w)
    expect(match.mock.calls[1][0]).toMatchObject({ area_m2: 175, confirmed: true })
    expect(w.findAll('[data-testid="papers"] input').filter((i) => (i.element as HTMLInputElement).checked)).toHaveLength(0)
  })

  it('editing the place or the work goes straight back; more floors ask for the size again', async () => {
    const w = await openReview()
    await edit(w, 'khan_code')
    await pickKhan(w, '1214')
    await next(w)
    expect(at(w)).toBe(en.review.heading)
    await edit(w, 'action')
    await tap(w, en.action.repair)
    expect(at(w)).toBe(en.review.heading)
    expect(w.get('[data-fact="action"]').text()).toContain(en.action.repair)
    await edit(w, 'basement')
    await pick(w, 'storeys', '3')
    await next(w)
    expect(at(w)).toBe(en.size.heading)
    expect(boxes(w)).toHaveLength(3)
  })

  it('a late answer does not pull the citizen back after they left', async () => {
    let answer: (r: MatchResult) => void = () => {}
    match.mockReturnValue(new Promise((resolve) => (answer = resolve)))
    const w = await openReview()
    await seeResult(w)
    await edit(w, 'size')
    await boxes(w)[1].setValue('200')
    answer(matched)
    await flushPromises()
    expect(at(w)).toBe(en.size.heading)
    expect(w.text()).not.toContain('191')
  })

  it('no connection: message, open questions and a retry that keeps the confirmation', async () => {
    match.mockReset()
    match.mockRejectedValueOnce(new AxiosError('down', 'ERR_NETWORK')).mockResolvedValueOnce(matched)
    const w = await openReview()
    await seeResult(w)
    expect(state(w)).toBe('error')
    await tap(w, en.controls.retry)
    expect(match.mock.calls[1][0].confirmed).toBe(true)
    expect(state(w)).toBe('matched')
  })

  it('switching language or opening another page keeps ticks and result, without a new request', async () => {
    const w = await openReview()
    await seeResult(w)
    await w.get('[data-testid="papers"] input').setValue(true)
    await tap(w, en.nav.sources)
    expect(w.text()).toContain('CC BY-SA 4.0')
    await tap(w, en.nav.services)
    w.getComponent(AppHeader).vm.$emit('toggle-language')
    await flushPromises()
    expect(state(w)).toBe('matched')
    expect(w.text()).toContain(km.result.papers)
    expect(w.text()).toContain('១៩១')
    expect(w.get<HTMLInputElement>('[data-testid="papers"] input').element.checked).toBe(true)
    expect(match).toHaveBeenCalledTimes(1)
  })

  it('copy shows the text first, then copies exactly that', async () => {
    const writeText = vi.fn().mockRejectedValueOnce(new Error('blocked')).mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
    const w = await openReview()
    await seeResult(w)
    await w.get('[data-testid="papers"] input').setValue(true)
    await tap(w, en.result.copy)
    expect(writeText).not.toHaveBeenCalled()
    const text = w.get('[data-testid="copy-text"]').element.textContent!
    expect(text).toContain(`${en.result.papers}\nConfirm this list with the office first.\n[x] Architectural drawings ×5\n[ ] Construction contract\n`)
    expect(text).toContain(en.result.copiesNote)
    expect(text).toContain('Service fee (ODC 2020)\n- In town: 500,000 riel\n- Out of town: 350,000 riel\n' + en.result.feeNote)
    expect(text).toContain('Street 217')
    expect(text).toContain('Source: ODC 2020, number 191.')
    expect(text).toContain(en.result.askFee)
    expect(text).toContain('Adapted by F5')
    expect(text).toContain(en.brief.madeWith)

    await tap(w, en.copyPreview.copy)
    expect(w.get('dialog [role="alert"]').text()).toBe(en.controls.copyFailed)
    await tap(w, en.copyPreview.copy)
    expect(writeText).toHaveBeenLastCalledWith(text)
    expect(w.get('dialog').text()).toContain(en.controls.copied)
    await tap(w, en.copyPreview.back)
    expect(w.find('dialog').exists()).toBe(false)
    expect(state(w)).toBe('matched')
    vi.unstubAllGlobals()
  })

  it('start over clears everything', async () => {
    const w = await openReview()
    await seeResult(w)
    await tap(w, en.controls.startOver)
    expect(at(w)).toBe(en.home.heading)
    await w.findAll('button').find((b) => b.text().includes(en.home.service))!.trigger('click')
    await flushPromises()
    await tap(w, en.action.new_build)
    expect(w.findAll('input').filter((i) => i.element.checked)).toHaveLength(0)
  })

  it('loads the khans again if they failed the first time', async () => {
    getReference.mockReset()
    getReference.mockRejectedValueOnce(new AxiosError('down', 'ERR_NETWORK')).mockResolvedValue(reference)
    const w = await openProject()
    expect(w.get('[role="listbox"]').text()).toContain('Dangkao Khan')
  })
})
