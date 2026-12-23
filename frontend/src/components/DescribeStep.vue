<script setup lang="ts">
// Home. The citizen types what they need, answers guided questions instead, or
// opens the one service the pilot covers. It sends a single description; it is not a chatbot.
import { ref } from 'vue'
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
/** With nothing written yet, Continue puts the cursor in the box. */
function send() {
  if (description.value.trim()) emit('submit')
  else box.value?.focus()
}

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

      <form
        class="mt-5 flex w-full max-w-[814px] flex-col gap-2 rounded-2xl border border-[#a3bfba] bg-white p-2.5 text-left focus-within:border-brand-600 focus-within:shadow-md sm:mt-7 sm:flex-row sm:items-center sm:gap-4 sm:p-3.5 sm:pl-5"
        @submit.prevent="send"
      >
        <div class="flex min-w-0 flex-1 items-start gap-3 px-2 pt-2 sm:gap-4.5 sm:px-0 sm:pt-0">
          <AppIcon name="search" class="mt-[0.15em] text-brand-600" />
          <label for="description" class="sr-only">{{ t('chat.heading') }}</label>
          <textarea
            id="description"
            ref="box"
            v-model="description"
            rows="1"
            :maxlength="MAX"
            :placeholder="t(narrow ? 'home.placeholderShort' : 'home.placeholder')"
            class="field-sizing-content max-h-60 min-h-7 w-full resize-none bg-transparent outline-none placeholder:text-muted sm:text-lg"
            @keydown="onKeydown"
          />
        </div>
        <div class="flex items-center justify-end gap-3">
          <span v-if="description.length > MAX * 0.8" class="text-sm text-muted tabular-nums">{{ description.length }}/{{ MAX }}</span>
          <BaseButton type="submit" class="min-w-[116px] sm:min-w-[120px]">{{ t('nav.continue') }}</BaseButton>
        </div>
      </form>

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
