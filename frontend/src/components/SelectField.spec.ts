// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SelectField from '@/components/SelectField.vue'

const options = [
  { value: '1201', label: 'Chamkar Mon Khan' },
  { value: '1202', label: 'Doun Penh Khan' },
  { value: '1205', label: 'Tuol Kouk Khan' },
]

function setup(value: string | null = null) {
  const w = mount(SelectField, {
    props: {
      label: 'Which khan?',
      options,
      placeholder: 'Choose…',
      modelValue: value,
      'onUpdate:modelValue': (v: string | null) => w.setProps({ modelValue: v }),
    },
    attachTo: document.body,
  })
  return w
}
type W = ReturnType<typeof setup>
const box = (w: W) => w.get('[role="combobox"]')
const isOpen = (w: W) => box(w).attributes('aria-expanded') === 'true'
const key = (w: W, k: string) => box(w).trigger('keydown', { key: k })
const last = (w: W) => w.emitted('update:modelValue')?.at(-1)?.[0]

describe('SelectField (dropdown drawn by us)', () => {
  it('shows the placeholder until something is chosen, and nothing ticked', () => {
    const w = setup()
    expect(box(w).text()).toBe('Choose…')
    expect(isOpen(w)).toBe(false)
    expect(w.find('[role="option"] svg').exists()).toBe(false)
    w.unmount()
  })

  it('a tap opens the list; tapping a line chooses it, closes and ticks it', async () => {
    const w = setup()
    await box(w).trigger('click')
    expect(isOpen(w)).toBe(true)
    await w.get('[role="option"][data-value="1205"]').trigger('click')
    expect(last(w)).toBe('1205')
    expect(isOpen(w)).toBe(false)
    expect(box(w).text()).toBe('Tuol Kouk Khan')
    expect(w.get('[aria-selected="true"]').attributes('data-value')).toBe('1205')
    expect(w.find('[aria-selected="true"] svg').exists()).toBe(true)
    w.unmount()
  })

  it('choosing the placeholder line takes the answer back (null, never a guess)', async () => {
    const w = setup('1202')
    await box(w).trigger('click')
    await w.get('[role="option"][data-value=""]').trigger('click')
    expect(last(w)).toBeNull()
    w.unmount()
  })

  it('keyboard: arrows move, Enter chooses, the highlighted line is announced', async () => {
    const w = setup()
    await key(w, 'ArrowDown')
    expect(isOpen(w)).toBe(true)
    // Opens on the current answer: the placeholder line.
    const active = () => w.get(`#${box(w).attributes('aria-activedescendant')}`).attributes('data-value')
    expect(active()).toBe('')
    await key(w, 'ArrowDown')
    await key(w, 'ArrowDown')
    expect(active()).toBe('1202')
    await key(w, 'End')
    expect(active()).toBe('1205')
    await key(w, 'ArrowDown') // stays on the last line
    expect(active()).toBe('1205')
    await key(w, 'Enter')
    expect(last(w)).toBe('1205')
    expect(isOpen(w)).toBe(false)
    expect(box(w).attributes('aria-activedescendant')).toBeUndefined()
    w.unmount()
  })

  it('Escape closes without changing the answer', async () => {
    const w = setup('1201')
    await key(w, 'Enter')
    await key(w, 'ArrowDown')
    await key(w, 'Escape')
    expect(isOpen(w)).toBe(false)
    expect(w.emitted('update:modelValue')).toBeUndefined()
    w.unmount()
  })

  it('typing a letter jumps to a line where any word starts with it', async () => {
    const w = setup()
    await key(w, 'ArrowDown')
    await key(w, 't')
    await key(w, 'Enter')
    expect(last(w)).toBe('1205')
    w.unmount()
  })

  it('a tap outside closes the list', async () => {
    const w = setup()
    await box(w).trigger('click')
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await flushPromises()
    expect(isOpen(w)).toBe(false)
    expect(w.emitted('update:modelValue')).toBeUndefined()
    w.unmount()
  })
})
