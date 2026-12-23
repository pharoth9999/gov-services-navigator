<script setup lang="ts">
// Guided questions: after the citizen sends a description, or without one.
// The app says what it understood (from the /api/extract draft), then asks each
// missing fact, one question on the screen at a time. After the last one the
// view opens the review screen, where everything is checked and confirmed.
// Fixed questions only: this is a guided form, not a chatbot.
import { computed, nextTick, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import AreaField from '@/components/AreaField.vue'
import BaseButton from '@/components/BaseButton.vue'
import BreadcrumbTrail from '@/components/BreadcrumbTrail.vue'
import OptionList from '@/components/OptionList.vue'
import SelectField from '@/components/SelectField.vue'
import { useText } from '@/composables/useText'
import { ACTIONS, AREA_BASES, type AreaBasis, type Facts } from '@/types/match'
import type { Reference } from '@/types/reference'
import type { FactLine } from '@/utils/brief'
import { nextStep, type ChatStep } from '@/utils/chatSteps'
import { FIVE_OR_MORE, parseArea } from '@/utils/guided'

/** `none`: the citizen came without a description. */
export type ReadingState = 'none' | 'pending' | 'understood' | 'nothing' | 'failed'
type Answer = string | number | boolean | null

const props = defineProps<{
  description: string
  reading: ReadingState
  /** What the reader understood, as rows. */
  understood: FactLine[]
  reference: Reference | null
}>()
const emit = defineEmits<{ done: []; form: [] }>()
const facts = defineModel<Facts>('facts', { required: true })
/** Questions already put to the citizen, also those left at "I don't know yet". */
const asked = defineModel<ReadonlySet<ChatStep>>('asked', { required: true })

const { t, lang, digits } = useText()

const current = computed(() => (props.reading === 'pending' ? null : nextStep(facts.value, asked.value)))
watch(
  () => props.reading !== 'pending' && current.value === null,
  (done) => done && emit('done'),
  { immediate: true },
)

const intro = computed(() =>
  t(props.reading === 'nothing' ? 'chat.nothingFound' : props.reading === 'failed' ? 'chat.couldNotRead' : 'chat.intro'),
)
const question = computed(() => (current.value ? t(`chat.ask.${current.value}`, { area: facts.value.area_m2 ?? '' }) : ''))

const khanOptions = computed(() => [
  ...(props.reference?.khans ?? []).map((k) => ({ value: k.code, label: k[lang.value] })),
  { value: 'outside_phnom_penh', label: t('review.outsidePP') },
])
/** Tap answers for a step. Its "I don't know yet" is always the link below. */
const options = computed<Array<{ value: string | number; label: string }>>(() => {
  switch (current.value) {
    case 'action':
      return ACTIONS.map((a) => ({ value: a, label: t(`action.${a}`) }))
    case 'home_type':
      return [
        ...Object.entries(props.reference?.home_types ?? {}).map(([value, l]) => ({ value, label: l[lang.value] })),
        { value: 'other', label: t('review.other') },
      ]
    case 'area_basis':
      return AREA_BASES.filter((b) => b !== 'unknown').map((b) => ({ value: b, label: t(`basis.${b}`) }))
    case 'storeys':
      return [...[1, 2, 3, 4].map((n) => ({ value: n, label: digits(n) })), { value: FIVE_OR_MORE, label: t('project.fiveOrMore') }]
    default:
      return [
        { value: 'yes', label: t('answer.yes') },
        { value: 'no', label: t('answer.no') },
      ]
  }
})
const isArea = computed(() => current.value === 'area_m2' || current.value === 'area_total')
const isYesNo = computed(() => ['one_building', 'residential_only', 'basement'].includes(current.value ?? ''))

// What is chosen or typed for the current question, sent with Continue.
const chosen = ref<string | number | null>(null)
const areaText = ref('')
const ready = computed(() => (isArea.value ? parseArea(areaText.value) !== null : chosen.value !== null))

function answer(value: Answer) {
  const step = current.value
  if (!step) return
  asked.value = new Set([...asked.value, step])
  const f = { ...facts.value }
  if (step === 'area_m2' || step === 'area_total') {
    // The question asked for the total of all floors, so a number is a total.
    if (value !== null) Object.assign(f, { area_m2: value, area_basis: 'total' })
  } else if (step === 'area_basis') f.area_basis = (value as AreaBasis | null) ?? 'unknown'
  else if (step === 'khan_code') f.khan_code = (value as string | null) ?? 'unsure'
  else Object.assign(f, { [step]: value })
  chosen.value = null
  areaText.value = ''
  facts.value = f
}
function submit() {
  if (!ready.value) return
  if (isArea.value) answer(parseArea(areaText.value))
  else answer(isYesNo.value ? chosen.value === 'yes' : chosen.value)
}

// The next question gets the keyboard and is read out.
const heading = ref<HTMLElement | null>(null)
watch(current, async (now, before) => {
  if (!now || !before) return
  await nextTick()
  heading.value?.focus()
})
</script>

<template>
  <section class="content-width flex-1 pt-5 pb-10">
    <BreadcrumbTrail :current="t('chat.crumb')" />
    <div class="mx-auto mt-4 flex max-w-[846px] flex-col sm:mt-9">
      <h1 class="page-title text-center">{{ t('chat.heading') }}</h1>

      <!-- The citizen's own words, never translated. -->
      <p v-if="description" class="mt-6 w-fit max-w-full self-end rounded-2xl bg-brand-50 px-5 py-4 whitespace-pre-wrap wrap-anywhere sm:mt-10 sm:min-w-[646px] sm:max-w-[646px] sm:px-7 sm:py-5.5 sm:text-lg">
        <span class="sr-only">{{ t('chat.you') }}</span>{{ description }}
      </p>

      <!-- The question column sits on the middle of the screen, under the centred heading;
           on a computer the logo hangs in the margin to its left, so it does not push it aside. -->
      <div class="relative mx-auto mt-8 w-full sm:mt-12 sm:max-w-[628px]">
        <AppIcon name="logo" :size="34" class="absolute top-0 -left-[54px] hidden text-brand-600 md:block" />
        <div class="flex min-w-0 flex-col">
          <p v-if="reading === 'pending'" role="status" class="flex min-h-8 items-center gap-3 text-muted sm:text-lg" data-testid="chat-reading">
            <span class="flex gap-1" aria-hidden="true">
              <span v-for="i in 3" :key="i" class="size-1.5 rounded-full bg-brand-600 motion-safe:animate-dot" :style="{ animationDelay: `${(i - 1) * 150}ms` }"></span>
            </span>
            {{ t('chat.reading') }}
          </p>
          <div v-else class="text-muted sm:text-lg" data-testid="chat-reply">
            <template v-if="reading === 'understood'">
              <p>{{ t('chat.understood') }}</p>
              <ul class="mt-1 mb-3 list-disc pl-5.5">
                <li v-for="f in understood" :key="f.key">{{ f.label }}: <strong class="text-ink">{{ f.value }}</strong></li>
              </ul>
            </template>
            <p>{{ intro }}</p>
          </div>

          <form v-if="current" :key="current" :data-testid="`chat-ask-${current}`" class="motion-safe:animate-rise" @submit.prevent="submit">
            <h2 id="chat-question" ref="heading" tabindex="-1" class="mt-5 text-xl leading-normal font-bold outline-none sm:mt-7 sm:text-[25px]">{{ question }}</h2>
            <div class="mt-4 sm:mt-6" role="group" aria-labelledby="chat-question">
              <SelectField
                v-if="current === 'khan_code'"
                :model-value="chosen as string | null"
                icon="pin"
                :label="question"
                :options="khanOptions"
                :placeholder="t('review.choose')"
                @update:model-value="chosen = $event"
              />
              <AreaField v-else-if="isArea" v-model="areaText" :label="question" hide-label />
              <OptionList v-else v-model="chosen" :name="current" :options="options" :inline="isYesNo || current === 'storeys'" />
            </div>
            <div class="mt-6 flex items-center justify-between gap-4">
              <BaseButton variant="link" @click="answer(null)">{{ t('chat.notYet') }}</BaseButton>
              <BaseButton type="submit" class="min-w-[116px]" :disabled="!ready">{{ t('nav.continue') }}</BaseButton>
            </div>
          </form>
        </div>
      </div>

      <div class="mt-10 flex flex-wrap items-center justify-between gap-x-6 border-t border-line pt-3 sm:mt-15">
        <p class="text-muted">{{ t('chat.oneForm') }}</p>
        <BaseButton variant="link" class="sm:mr-29" @click="emit('form')">{{ t('chat.useForm') }}</BaseButton>
      </div>
    </div>
  </section>
</template>
