// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import type { Ref } from 'vue'
import { beforeEach, describe, expect, it } from 'vitest'
import DescribeStep from '@/components/DescribeStep.vue'
import { i18n } from '@/i18n'
import en from '@/i18n/locales/en.json'

function setup(text = '') {
  return mount(DescribeStep, {
    props: { modelValue: text, 'onUpdate:modelValue': () => {} },
    global: { plugins: [i18n] },
  })
}
const send = (w: ReturnType<typeof setup>) => w.get(`button[aria-label="${en.describe.submit}"]`)

describe('DescribeStep (chat-style message box)', () => {
  beforeEach(() => {
    ;(i18n.global.locale as unknown as Ref<string>).value = 'en'
  })

  it('keeps the guided form one tap away', () => {
    const w = setup()
    expect(w.findAll('button').some((b) => b.text() === en.describe.guidedForm)).toBe(true)
  })

  it('cannot send an empty or blank description', async () => {
    expect(send(setup()).attributes('disabled')).toBeDefined()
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

  it('the send button submits and the guided form button opens the form', async () => {
    const w = setup('I want to build a row house in Tuol Kouk.')
    await w.get('form').trigger('submit')
    expect(w.emitted('submit')).toHaveLength(1)
    await w.findAll('button').find((b) => b.text() === en.describe.guidedForm)!.trigger('click')
    expect(w.emitted('guided')).toHaveLength(1)
  })

  it('desktop pill turns into the stacked box at a second line and back when emptied', async () => {
    const w = mount(DescribeStep, {
      props: { modelValue: '', 'onUpdate:modelValue': (v: string) => w.setProps({ modelValue: v }) },
      global: { plugins: [i18n] },
    })
    const box = () => w.get('[data-layout]').attributes('data-layout')
    expect(box()).toBe('pill')
    await w.get('textarea').setValue('Row house in Tuol Kouk')
    expect(box()).toBe('pill')
    await w.get('textarea').setValue('Row house in Tuol Kouk\n150 m² total')
    expect(box()).toBe('stacked')
    // Stays stacked while there is text, even if it would fit on one line again.
    await w.get('textarea').setValue('Row house')
    expect(box()).toBe('stacked')
    await w.get('textarea').setValue('')
    expect(box()).toBe('pill')
  })
})
