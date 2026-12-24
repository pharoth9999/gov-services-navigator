// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import type { Ref } from 'vue'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import DescribeStep from '@/components/DescribeStep.vue'
import { i18n } from '@/i18n'
import en from '@/i18n/locales/en.json'
import { createAppRouter } from '@/router'

function setup(text = '') {
  return mount(DescribeStep, {
    props: { modelValue: text, 'onUpdate:modelValue': () => {} },
    global: { plugins: [i18n, createAppRouter(createMemoryHistory())] },
  })
}
const button = (w: ReturnType<typeof setup>, text: string) => w.findAll('button').find((b) => b.text().includes(text))!

describe('DescribeStep (home)', () => {
  beforeEach(() => {
    ;(i18n.global.locale as unknown as Ref<string>).value = 'en'
  })

  it('offers the guided questions and the list of jobs', async () => {
    const w = setup()
    await button(w, en.home.guided).trigger('click')
    expect(w.emitted('questions')).toHaveLength(1)
    await button(w, en.home.service).trigger('click')
    expect(w.emitted('work')).toHaveLength(1)
  })

  it('explains the AI handoff before a description is sent', () => {
    const w = setup()
    expect(w.text()).toContain(en.home.aiNotice)
    expect(w.get('a[href="/how-to-use"]').text()).toBe(en.home.aiDetails)
  })

  it('cannot send an empty or blank description', async () => {
    expect(setup().get(`button[aria-label="${en.nav.continue}"]`).attributes('disabled')).toBeDefined()
    const w = setup('   ')
    await w.get('textarea').trigger('keydown', { key: 'Enter' })
    expect(w.emitted('submit')).toBeUndefined()
  })

  it('Enter sends, Shift+Enter does not', async () => {
    const w = setup('I want to build a row house in Tuol Kouk.')
    await w.get('textarea').trigger('keydown', { key: 'Enter', shiftKey: true })
    expect(w.emitted('submit')).toBeUndefined()
    await w.get('textarea').trigger('keydown', { key: 'Enter' })
    expect(w.emitted('submit')).toHaveLength(1)
  })

  it('does not send while a Khmer word is still being composed', async () => {
    const w = setup('ខ្ញុំចង់សង់ផ្ទះ')
    await w.get('textarea').trigger('keydown', { key: 'Enter', isComposing: true })
    expect(w.emitted('submit')).toBeUndefined()
  })

  it('Continue submits', async () => {
    const w = setup('I want to build a row house in Tuol Kouk.')
    await w.get('form').trigger('submit')
    expect(w.emitted('submit')).toHaveLength(1)
  })

  it('the one-line pill turns into the taller box at a second line, and back when emptied', async () => {
    const w = mount(DescribeStep, {
      props: { modelValue: '', 'onUpdate:modelValue': (v: string) => w.setProps({ modelValue: v }) },
      global: { plugins: [i18n, createAppRouter(createMemoryHistory())] },
    })
    const box = () => w.get('[data-layout]').attributes('data-layout')
    expect(box()).toBe('pill')
    await w.get('textarea').setValue('Row house in Tuol Kouk')
    expect(box()).toBe('pill')
    await w.get('textarea').setValue('Row house in Tuol Kouk\n150 m² total')
    expect(box()).toBe('stacked')
    // Stays tall while there is text, even if it would fit on one line again.
    await w.get('textarea').setValue('Row house')
    expect(box()).toBe('stacked')
    await w.get('textarea').setValue('')
    expect(box()).toBe('pill')
  })
})
