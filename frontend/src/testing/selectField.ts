// Test helpers for SelectField, which draws its own list instead of a native <select>.
import type { DOMWrapper, VueWrapper } from '@vue/test-utils'

/** A mounted component or a part of it (w.get(...) returns the latter). */
type Root = Pick<VueWrapper | DOMWrapper<Element>, 'get'>

export const combobox = (w: Root) => w.get('[role="combobox"]')

/** Opens the dropdown and taps the line with this value, as a citizen would. */
export async function pick(w: Root, value: string) {
  await combobox(w).trigger('click')
  await w.get(`[role="option"][data-value="${value}"]`).trigger('click')
}

/** The chosen value; '' when nothing is chosen. */
export const picked = (w: Root) => combobox(w).attributes('data-value')
