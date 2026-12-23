<script setup lang="ts">
// Labelled dropdown whose list we draw ourselves, so it looks the same on every
// phone and browser: a white box with a chevron, then a rounded list with a tick
// on the chosen line. A native <select> list cannot be styled in Safari or Firefox.
//
// It follows the WAI-ARIA "select-only combobox" pattern: focus stays on the box,
// the arrow keys, Home and End move through the list, Enter or Space chooses,
// Escape closes, Tab chooses and moves on, and typing letters jumps to a line
// whose name (or any word in it) starts with them. `null` is the "not answered"
// value; the placeholder is the first line, so an answer can be taken back.
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import AppIcon, { type IconName } from '@/components/AppIcon.vue'

export interface SelectOption {
  value: string
  label: string
}

const props = defineProps<{
  /** Read by screen readers. The question itself is already on screen. */
  label: string
  options: SelectOption[]
  placeholder: string
  icon?: IconName
}>()

const model = defineModel<string | null>({ required: true })

const id = useId()
const listId = `${id}-list`
const optionId = (i: number) => `${id}-option-${i}`

const root = ref<HTMLElement | null>(null)
const box = ref<HTMLButtonElement | null>(null)
const list = ref<HTMLUListElement | null>(null)
const open = ref(false)
/** Opens above the box when there is not enough room below it. */
const above = ref(false)
/** The highlighted line while the list is open. */
const active = ref(0)

const items = computed<SelectOption[]>(() => [{ value: '', label: props.placeholder }, ...props.options])
const chosen = computed(() => Math.max(0, items.value.findIndex((o) => o.value === (model.value ?? ''))))
const last = computed(() => items.value.length - 1)

async function show(at = chosen.value) {
  const rect = box.value?.getBoundingClientRect()
  if (rect) {
    const below = window.innerHeight - rect.bottom
    above.value = below < 340 && rect.top > below
  }
  active.value = at
  open.value = true
  await nextTick()
  reveal()
}

function hide() {
  open.value = false
}

function choose(i: number, refocus = true) {
  const value = items.value[i]?.value ?? ''
  model.value = value === '' ? null : value
  hide()
  if (refocus) box.value?.focus()
}

function move(i: number) {
  active.value = Math.min(Math.max(i, 0), last.value)
  reveal()
}

/** Keeps the highlighted line in view when the list scrolls. */
function reveal() {
  const el = list.value?.children[active.value] as HTMLElement | undefined
  el?.scrollIntoView?.({ block: 'nearest' })
}

let typed = ''
let typedAt = 0
function typeAhead(char: string) {
  const now = Date.now()
  typed = now - typedAt > 700 ? char : typed + char
  typedAt = now
  const query = typed.toLocaleLowerCase()
  const matches = (label: string) => {
    const lower = label.toLocaleLowerCase()
    return lower.startsWith(query) || lower.split(/\s+/).some((word) => word.startsWith(query))
  }
  // A new first letter looks from the next line, so pressing it again cycles.
  const start = active.value + (typed.length === 1 ? 1 : 0)
  for (let k = 0; k < items.value.length; k++) {
    const i = (start + k) % items.value.length
    if (matches(items.value[i]!.label)) return move(i)
  }
}

const isChar = (e: KeyboardEvent) => e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey

function onKeydown(e: KeyboardEvent) {
  if (e.isComposing) return
  if (!open.value) {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault()
      show()
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault()
      show(e.key === 'Home' ? 0 : last.value)
    } else if (isChar(e)) {
      show().then(() => typeAhead(e.key))
    }
    return
  }
  switch (e.key) {
    case 'ArrowDown':
      e.preventDefault()
      return move(active.value + 1)
    case 'ArrowUp':
      e.preventDefault()
      return e.altKey ? choose(active.value) : move(active.value - 1)
    case 'Home':
    case 'PageUp':
      e.preventDefault()
      return move(e.key === 'Home' ? 0 : active.value - 8)
    case 'End':
    case 'PageDown':
      e.preventDefault()
      return move(e.key === 'End' ? last.value : active.value + 8)
    case 'Enter':
    case ' ':
      e.preventDefault()
      return choose(active.value)
    case 'Escape':
      e.preventDefault()
      return hide()
    case 'Tab':
      return choose(active.value, false)
    default:
      if (isChar(e)) typeAhead(e.key)
  }
}

/** A tap or click anywhere else closes the list without changing the answer. */
function onPointerDown(e: PointerEvent) {
  if (!root.value?.contains(e.target as Node)) hide()
}
watch(open, (isOpen) => {
  if (isOpen) document.addEventListener('pointerdown', onPointerDown)
  else document.removeEventListener('pointerdown', onPointerDown)
})
onBeforeUnmount(() => document.removeEventListener('pointerdown', onPointerDown))
</script>

<template>
  <div ref="root" class="relative">
    <button
      :id="id"
      ref="box"
      type="button"
      role="combobox"
      :aria-label="label"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-controls="listId"
      :aria-activedescendant="open ? optionId(active) : undefined"
      :data-value="model ?? ''"
      class="flex min-h-14 w-full items-center gap-3 rounded-xl border bg-white py-2 pr-4 text-left text-lg shadow-xs transition-[border-color,box-shadow] duration-200 hover:border-brand-600 print:min-h-0 print:border-0 print:p-0 print:shadow-none"
      :class="[icon ? 'pl-5' : 'pl-4', open ? 'border-brand-600 shadow-md' : 'border-field']"
      @click="open ? hide() : show()"
      @keydown="onKeydown"
    >
      <AppIcon v-if="icon" :name="icon" :size="20" class="text-brand-600" />
      <span class="min-w-0 flex-1 truncate" :class="{ 'text-muted': model === null }">{{ items[chosen]!.label }}</span>
      <AppIcon
        name="chevron"
        :size="20"
        class="text-muted transition-transform duration-200 ease-(--ease-soft) print:hidden"
        :class="{ 'rotate-180': open }"
      />
    </button>

    <!-- mousedown.prevent keeps focus on the box, so the keyboard and screen reader stay with it. -->
    <ul
      v-show="open"
      :id="listId"
      ref="list"
      role="listbox"
      :aria-label="label"
      tabindex="-1"
      class="absolute inset-x-0 z-30 max-h-80 overflow-y-auto overscroll-contain rounded-xl border border-line bg-white p-1.5 shadow-lg motion-safe:animate-pop print:hidden"
      :class="above ? 'bottom-full mb-2 origin-bottom' : 'top-full mt-2 origin-top'"
      @mousedown.prevent
    >
      <li
        v-for="(opt, i) in items"
        :id="optionId(i)"
        :key="opt.value || '(none)'"
        role="option"
        :aria-selected="i === chosen"
        :data-value="opt.value"
        class="flex min-h-11 items-center gap-3 rounded-lg px-3.5 py-2 text-lg"
        :class="{ 'bg-brand-50': i === active }"
        @click="choose(i)"
        @pointermove="active = i"
      >
        <span class="min-w-0 flex-1">{{ opt.label }}</span>
        <AppIcon v-if="i === chosen && opt.value !== ''" name="check" :size="20" class="text-ink" />
      </li>
    </ul>
  </div>
</template>
