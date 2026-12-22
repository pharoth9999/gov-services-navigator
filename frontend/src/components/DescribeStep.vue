<script setup lang="ts">
// Screen 1, laid out like a chat start page: a centred heading and one rounded
// message box with a round send button inside it. It sends a single
// description to be reviewed; it is not a conversation or a chatbot.
// "Use guided form" stays as easy to reach as the message box.
// Phone: the heading sits in the middle of the free space and the message box at
// the bottom, within thumb reach, with "Use guided form" just above it.
// From the sm breakpoint up: everything centred together, the box above the button.
// The source follows the phone order, so keyboard and screen-reader order match it.
// Desktop: a one-line pill that turns into the stacked box once the text needs a
// second line, and stays stacked until the box is empty (no flip-flopping).
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseButton from '@/components/BaseButton.vue'

const MAX = 1000

const emit = defineEmits<{ submit: []; guided: [] }>()
const description = defineModel<string>({ required: true })
const { t } = useI18n()

const canSend = computed(() => description.value.trim().length > 0)

function send() {
  if (canSend.value) emit('submit')
}

const field = ref<HTMLTextAreaElement | null>(null)
const expanded = ref(false)

/**
 * Switches between pill and stacked box. Where the browser supports View
 * Transitions (Chrome, Edge, Safari 18) the box and send button glide to their
 * new place; elsewhere, or with "reduce motion", it switches at once.
 */
function setExpanded(value: boolean) {
  if (expanded.value === value) return
  const doc = document as Document & { startViewTransition?: (update: () => Promise<void>) => unknown }
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (!doc.startViewTransition || reduce) {
    expanded.value = value
    return
  }
  doc.startViewTransition(async () => {
    expanded.value = value
    await nextTick()
  })
}

watch(
  description,
  async (text) => {
    if (!text) return setExpanded(false)
    if (expanded.value) return
    if (text.includes('\n')) return setExpanded(true)
    await nextTick()
    const el = field.value
    if (!el) return
    const style = getComputedStyle(el)
    const line = parseFloat(style.lineHeight) || 24
    const inner = el.scrollHeight - (parseFloat(style.paddingTop) || 0) - (parseFloat(style.paddingBottom) || 0)
    if (inner > line * 1.5) setExpanded(true)
  },
  { immediate: true },
)
const pill = computed(() => !expanded.value)

/** Enter sends, Shift+Enter adds a line. Never while a Khmer (or any IME) word is still being composed. */
function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return
  event.preventDefault()
  send()
}
</script>

<template>
  <section class="flex flex-1 flex-col items-center gap-4 pt-6 pb-2 sm:justify-center sm:py-6">
    <div class="flex flex-1 items-center motion-safe:animate-rise sm:order-1 sm:flex-none">
      <h1 class="text-center text-2xl leading-snug font-bold text-balance sm:text-3xl">{{ t('describe.heading') }}</h1>
    </div>

    <BaseButton
      variant="secondary"
      class="rounded-full! px-6! transition duration-200 ease-(--ease-soft) hover:-translate-y-px hover:shadow-sm active:translate-y-0 motion-safe:animate-rise motion-safe:[animation-delay:140ms] sm:order-3"
      @click="emit('guided')"
    >
      {{ t('describe.guidedForm') }}
    </BaseButton>

    <form class="w-full motion-safe:animate-rise motion-safe:[animation-delay:70ms] sm:order-2" @submit.prevent="send">
      <!-- Phone, or text longer than one line: text across the full width, send button in a row underneath.
           Desktop (sm and up) with one line: one pill, text on the left, send button on the right, centred. -->
      <div
        class="flex w-full flex-col gap-1 rounded-[28px] border border-slate-300 bg-white p-3 shadow-sm transition-[box-shadow,border-color] duration-300 [view-transition-name:composer] focus-within:border-brand-600 focus-within:shadow-lg hover:shadow-md"
        :class="{ 'sm:flex-row sm:items-center sm:gap-2 sm:py-2 sm:pr-2 sm:pl-5': pill }"
        :data-layout="pill ? 'pill' : 'stacked'"
      >
        <label for="description" class="sr-only">{{ t('describe.heading') }}</label>
        <textarea
          id="description"
          ref="field"
          v-model="description"
          rows="1"
          :maxlength="MAX"
          class="composer max-h-60 min-h-14 w-full resize-none bg-transparent px-2 pt-1 outline-none placeholder:text-slate-500"
          :class="{ 'sm:min-h-0 sm:flex-1 sm:px-0 sm:py-2': pill }"
          :placeholder="t('describe.placeholder')"
          @keydown="onKeydown"
        />
        <div class="flex shrink-0 items-center justify-between gap-2" :class="{ 'sm:justify-end': pill }">
          <span v-if="description.length > MAX * 0.8" class="px-2 text-sm text-slate-600 tabular-nums">{{ description.length }}/{{ MAX }}</span>
          <span v-else aria-hidden="true" :class="{ 'sm:hidden': pill }"></span>
          <button
            type="submit"
            :disabled="!canSend"
            :aria-label="t('describe.submit')"
            :title="t('describe.submit')"
            class="group flex size-11 shrink-0 items-center justify-center rounded-full bg-slate-700 text-white transition duration-200 ease-(--ease-soft) [view-transition-name:composer-send] enabled:hover:scale-105 enabled:hover:bg-slate-900 enabled:active:scale-95 disabled:bg-slate-200 disabled:text-slate-500"
          >
            <svg class="transition-transform duration-200 group-enabled:group-hover:-translate-y-0.5" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 19V5M5 12l7-7 7 7" />
            </svg>
          </button>
        </div>
      </div>
      <p class="mt-2 px-4 text-center text-sm text-slate-600">{{ t('describe.aiNote') }}</p>
    </form>

    <p class="max-w-xl text-center text-sm text-slate-600 text-pretty motion-safe:animate-rise motion-safe:[animation-delay:200ms] sm:order-4">{{ t('app.scope') }}</p>
  </section>
</template>

<style scoped>
/* The box grows with the text, up to max-h-60, then scrolls. */
.composer {
  field-sizing: content;
}
</style>
