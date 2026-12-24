// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import type { Ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import App from '@/App.vue'
import { i18n } from '@/i18n'
import en from '@/i18n/locales/en.json'
import { createAppRouter } from '@/router'
import { extractService } from '@/services/extractService'
import { matchService } from '@/services/matchService'
import { pick, picked } from '@/testing/selectField'

const khans = [{ code: '1205', en: 'Dangkao Khan', km: 'ខណ្ឌដង្កោ', office: null }]
vi.mock('@/services/matchService', () => ({ matchService: { match: vi.fn() } }))
vi.mock('@/services/extractService', () => ({ extractService: { extract: vi.fn() } }))
vi.mock('@/services/referenceService', () => ({
  referenceService: { get: () => Promise.resolve({ khans, home_types: { flat: { en: 'Row house', km: 'ផ្ទះល្វែង' } }, services: {}, actions: {}, sources: {} }) },
}))

/** Opens the app at an address, as a refresh or a typed address does. */
async function openAt(path: string) {
  const history = createMemoryHistory()
  history.replace(path)
  const router = createAppRouter(history)
  const w = mount(App, { global: { plugins: [i18n, router] } })
  await flushPromises()
  const path_ = () => router.currentRoute.value.fullPath
  const press = async (text: string) => {
    await w.findAll('button, a').find((b) => b.text().includes(text))!.trigger('click')
    await flushPromises()
  }
  const move = async (by: number) => {
    router.go(by)
    await flushPromises()
  }
  const submit = async () => {
    await w.get('main form').trigger('submit')
    await flushPromises()
  }
  return { w, path: path_, press, move, submit, heading: () => w.get('h1').text() }
}
type Page = Awaited<ReturnType<typeof openAt>>
async function fillToReview(p: Page) {
  await p.press(en.home.service)
  await p.press(en.action.new_build)
  await pick(p.w, '1205')
  for (const [name, value] of Object.entries({ home: 'flat', storeys: '1', oneBuilding: 'yes', homeOnly: 'yes', basement: 'no' })) {
    await p.w.get(`input[name="${name}"][value="${value}"]`).trigger('change')
  }
  await p.submit()
  await p.w.get('input[inputmode="decimal"]').setValue('75')
  await p.submit()
}

beforeEach(() => {
  ;(i18n.global.locale as unknown as Ref<string>).value = 'en'
  vi.mocked(matchService.match).mockReset().mockResolvedValue({ status: 'unresolved', reason: 'no_row' })
  vi.mocked(extractService.extract).mockReset().mockRejectedValue(new Error('stub'))
})

describe('addresses', () => {
  it.each([
    ['/', '/', en.home.heading],
    ['/work', '/work', en.work.heading],
    ['/questions', '/questions', en.chat.heading],
    ['/how-to-use', '/how-to-use', en.how.heading],
    ['/data-sources', '/data-sources', en.sources.heading],
    // The answers are gone after a refresh, so these start the form again.
    ['/project', '/work', en.work.heading],
    ['/size', '/work', en.work.heading],
    ['/review', '/work', en.work.heading],
    ['/result', '/work', en.work.heading],
    ['/no/such/page', '/', en.home.heading],
  ])('%s opens %s', async (from, to, heading) => {
    const p = await openAt(from)
    expect(p.path()).toBe(to)
    expect(p.heading()).toBe(heading)
  })

  it('every step has its own address, without any answer in it', async () => {
    const p = await openAt('/')
    await fillToReview(p)
    expect(p.path()).toBe('/review')
    await p.w.get('input[type="checkbox"]').setValue(true)
    await p.press(en.review.seeResult)
    expect(p.path()).toBe('/result')
    expect(document.title).toBe(`${en.steps.result} · ${en.app.title}`)
  })
})

describe('Back and Forward', () => {
  it('walk through the steps and keep the answers', async () => {
    const p = await openAt('/')
    await fillToReview(p)
    await p.move(-1)
    expect(p.path()).toBe('/size')
    expect(p.w.get<HTMLInputElement>('input[inputmode="decimal"]').element.value).toBe('75')
    await p.move(-1)
    expect(picked(p.w)).toBe('1205')
    await p.move(2)
    expect(p.path()).toBe('/review')
    expect(p.w.get('[data-fact="size"]').text()).toContain('75 m²')
  })

  it('Forward never shows a result that an edit made old', async () => {
    const p = await openAt('/')
    await fillToReview(p)
    await p.w.get('input[type="checkbox"]').setValue(true)
    await p.press(en.review.seeResult)
    await p.move(-2)
    await p.w.get('input[inputmode="decimal"]').setValue('80')
    await p.move(2)
    expect(p.path()).toBe('/review')
    expect(p.w.get<HTMLInputElement>('input[type="checkbox"]').element.checked).toBe(false)
  })

  it('Back after Start over shows none of the old answers', async () => {
    const p = await openAt('/')
    await fillToReview(p)
    await p.w.get('input[type="checkbox"]').setValue(true)
    await p.press(en.review.seeResult)
    await p.press(en.controls.startOver)
    expect(p.path()).toBe('/')
    await p.move(-1)
    expect(p.path()).toBe('/work')
  })

  it('the questions scroll inside the window, under the header; other screens scroll as a page', async () => {
    const p = await openAt('/')
    expect(p.w.get('[data-frame]').attributes('data-frame')).toBe('page')
    await p.press(en.home.guided)
    const frame = p.w.get('[data-frame]')
    expect(frame.attributes('data-frame')).toBe('chat')
    expect(frame.classes()).toContain('h-dvh')
    expect(p.w.get('main').classes()).toContain('overflow-y-auto')
    expect(p.w.get('header').classes()).toContain('sticky')
  })

  it('the menu leads back to the questions, with the answers given so far', async () => {
    const p = await openAt('/')
    await p.press(en.home.guided)
    await pick(p.w, '1205')
    expect(p.w.get('[data-testid="chat-progress"]').text()).toMatch(/^1\//)
    await p.press(en.nav.how)
    await p.press(en.nav.services)
    expect(p.path()).toBe('/questions')
    expect(picked(p.w)).toBe('1205')
    expect(p.w.get('[data-testid="chat-progress"]').text()).toMatch(/^1\//)
  })

  it('the home box is empty again after sending; the questions keep the words sent', async () => {
    vi.mocked(extractService.extract).mockReturnValue(new Promise(() => {}))
    const p = await openAt('/')
    await p.w.get('textarea').setValue('A house in Dangkao')
    await p.submit()
    expect(p.w.text()).toContain('A house in Dangkao')
    await p.move(-1)
    expect(p.path()).toBe('/')
    expect((p.w.get('textarea').element as HTMLTextAreaElement).value).toBe('')
    await p.move(1)
    expect(p.w.text()).toContain('A house in Dangkao')
  })

  it('Forward to the questions after going home early does not wait for the reader', async () => {
    vi.mocked(extractService.extract).mockReturnValue(new Promise(() => {}))
    const p = await openAt('/')
    await p.w.get('textarea').setValue('A house')
    await p.submit()
    expect(p.w.find('[data-testid="chat-reading"]').exists()).toBe(true)
    await p.move(-1)
    await p.move(1)
    expect(p.path()).toBe('/questions')
    expect(p.w.find('[data-testid="chat-ask-khan_code"]').exists()).toBe(true)
  })
})
