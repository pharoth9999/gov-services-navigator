<script setup lang="ts">
// Home. The citizen types what they need, answers guided questions instead, or
// opens the one service the pilot covers. It sends a single description; it is not a chatbot.
import { computed, nextTick, ref, watch } from 'vue'
import phnomPenh from '@/assets/illustrations/phnom-penh.webp'
import AppIcon from '@/components/AppIcon.vue'
import BaseButton from '@/components/BaseButton.vue'
import { useText } from '@/composables/useText'
import { ACTIONS } from '@/types/match'

const MAX = 1000

const emit = defineEmits<{ submit: []; questions: []; work: [] }>()
const description = defineModel<string>({ required: true })
const { t } = useText()

/** The example does not fit in the box on a phone. */
const narrow = window.matchMedia?.('(max-width: 639px)').matches ?? false

const box = ref<HTMLTextAreaElement | null>(null)
const canSend = computed(() => description.value.trim().length > 0)
function send() {
  if (canSend.value) emit('submit')
}

/**
 * The message box, laid out like ChatGPT's. On a computer it is a one-line pill
 * with the round send button inside on the right; once the text needs a second
 * line it becomes a taller box with the button underneath, and stays that way
 * until it is emptied (no flip-flopping). On a phone it is always the taller box.
 */
const expanded = ref(false)

/** Where the browser supports View Transitions the box glides to its new shape; otherwise, or with "reduce motion", it switches at once. */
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
    const el = box.value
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
  <section class="flex flex-1 flex-col items-center overflow-hidden pt-5">
    <div class="relative z-10 flex w-full flex-col items-center px-5 text-center">
      <p class="font-bold text-brand-600 sm:text-[17px]">{{ t('home.city') }}</p>
      <h1 class="mt-2 max-w-[272px] max-sm:[&:lang(km)]:max-w-[212px] text-[27px] leading-relaxed font-bold sm:mt-3 sm:max-w-none sm:text-[44px] lg:text-[50px]">{{ t('home.heading') }}</h1>
      <p class="mt-3 hidden text-xl text-muted sm:block">{{ t('home.intro') }}</p>
      <p class="mt-2 text-[15px] text-muted sm:hidden">{{ t('home.introShort') }}</p>

      <form class="mt-5 w-full max-w-[814px] text-left sm:mt-7" @submit.prevent="send">
        <div
          class="flex w-full flex-col gap-1 rounded-[28px] border border-line bg-white p-3 shadow-sm transition-[box-shadow,border-color] duration-300 [view-transition-name:composer] focus-within:border-brand-600 focus-within:shadow-lg hover:shadow-md"
          :class="{ 'sm:flex-row sm:items-center sm:gap-2 sm:py-2 sm:pr-2 sm:pl-6': pill }"
          :data-layout="pill ? 'pill' : 'stacked'"
        >
          <label for="description" class="sr-only">{{ t('chat.heading') }}</label>
          <textarea
            id="description"
            ref="box"
            v-model="description"
            rows="1"
            :maxlength="MAX"
            :placeholder="t(narrow ? 'home.placeholderShort' : 'home.placeholder')"
            class="field-sizing-content max-h-60 min-h-14 w-full resize-none bg-transparent px-2 pt-1 outline-none placeholder:text-muted sm:text-lg"
            :class="{ 'sm:min-h-0 sm:flex-1 sm:px-0 sm:py-2': pill }"
            @keydown="onKeydown"
          />
          <div class="flex shrink-0 items-center justify-between gap-2" :class="{ 'sm:justify-end': pill }">
            <span v-if="description.length > MAX * 0.8" class="px-2 text-sm text-muted tabular-nums">{{ description.length }}/{{ MAX }}</span>
            <span v-else aria-hidden="true" :class="{ 'sm:hidden': pill }"></span>
            <button
              type="submit"
              :disabled="!canSend"
              :aria-label="t('nav.continue')"
              :title="t('nav.continue')"
              class="group flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white transition duration-200 ease-(--ease-soft) [view-transition-name:composer-send] enabled:hover:scale-105 enabled:hover:bg-brand-700 enabled:active:scale-95 disabled:bg-brand-50 disabled:text-brand-600"
            >
              <AppIcon name="send" :size="20" :stroke="2.25" class="transition-transform duration-200 group-enabled:group-hover:-translate-y-0.5" />
            </button>
          </div>
        </div>
      </form>

      <p class="mt-2 max-w-[814px] text-sm text-muted">
        {{ t('home.aiNotice') }}
        <RouterLink to="/how-to-use" class="action-link">{{ t('home.aiDetails') }}</RouterLink>
      </p>

      <BaseButton variant="link" class="mt-5 text-center! text-[15px] sm:text-[17px]" @click="emit('questions')">{{ t('home.guided') }}</BaseButton>
    </div>

    <!-- On a phone the picture sits above the service, on a computer at the foot of the page. -->
    <button
      type="button"
      class="relative z-10 order-2 mx-5 mb-4 flex w-[calc(100%-2.5rem)] max-w-[856px] items-center gap-4 rounded-xl bg-brand-50 px-4 py-4 text-left hover:shadow-md sm:order-none sm:mt-2 sm:mb-0 sm:shrink-0 sm:px-7"
      @click="emit('work')"
    >
      <AppIcon name="new_build" class="text-brand-600" />
      <span class="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:gap-4">
        <span class="text-sm text-muted sm:flex-1 sm:text-base">{{ t('home.available') }}</span>
        <strong class="text-[17px] sm:hidden">{{ t('home.serviceShort') }}</strong>
        <strong class="hidden text-[17px] sm:mr-20 sm:inline">{{ t('home.service') }}</strong>
        <span class="hidden flex-1 text-right font-bold text-brand-600 sm:inline">{{ t('home.seeAll', { n: ACTIONS.length }) }}</span>
      </span>
      <AppIcon name="arrow" :size="20" class="text-brand-600 sm:ml-4" />
    </button>
    <!-- The top third of the picture is empty sky, so the text above may cover it. -->
    <img
      :src="phnomPenh"
      alt=""
      width="2172"
      height="724"
      class="-mt-10 h-[268px] w-full object-cover mix-blend-multiply sm:mt-[max(-7vw,min(26.3vw-640px,0px))] sm:h-[33.3vw] sm:max-h-[640px] sm:object-bottom"
    />
  </section>
</template>
