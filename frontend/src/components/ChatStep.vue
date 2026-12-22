<script setup lang="ts">
// Screen 1b: after the citizen sends a description, a chat thread.
// The app replies with what it understood (from the /api/extract draft), then asks
// each missing fact one at a time with tap answers, then shows the summary to confirm.
// Fixed questions only: this is a guided form shown as a thread, not a chatbot.
// Answers are stored as values, not text, so a language switch relabels the whole thread.
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseButton from '@/components/BaseButton.vue'
import CheckboxField from '@/components/CheckboxField.vue'
import KnownFacts from '@/components/KnownFacts.vue'
import type { Lang } from '@/types/common'
import { ACTIONS, AREA_BASES, type AreaBasis, type Facts } from '@/types/match'
import type { Reference } from '@/types/reference'
import { knownFacts, type Translate } from '@/utils/brief'
import { nextStep, type ChatStep } from '@/utils/chatSteps'

export type ReadingState = 'pending' | 'understood' | 'nothing' | 'failed'
type Answer = string | number | boolean | null

const props = defineProps<{
  description: string
  reading: ReadingState
  draftFacts: Facts | null
  reference: Reference | null
}>()
const emit = defineEmits<{ prepare: []; questionsOnly: []; edit: [] }>()
const facts = defineModel<Facts>('facts', { required: true })
const confirmed = defineModel<boolean>('confirmed', { required: true })

const { t, locale } = useI18n()
const lang = computed(() => locale.value as Lang)
const tr: Translate = (key, named) => (named ? t(key, named) : t(key))

const answers = ref<Array<{ step: ChatStep; value: Answer }>>([])
const answered = computed(() => new Set(answers.value.map((a) => a.step)))
const current = computed(() => (props.reading === 'pending' ? null : nextStep(facts.value, answered.value)))
const done = computed(() => props.reading !== 'pending' && current.value === null)

const understood = computed(() => (props.draftFacts ? knownFacts(props.draftFacts, props.reference, tr, lang.value) : []))
const summary = computed(() => knownFacts(facts.value, props.reference, tr, lang.value))

interface Choice {
  value: Answer
  label: string
}
const yesNo = (): Choice[] => [
  { value: true, label: t('answer.yes') },
  { value: false, label: t('answer.no') },
  { value: null, label: t('answer.unknown') },
]

/** Tap answers for a step; null means the step takes a number instead. */
function choices(step: ChatStep): Choice[] | null {
  switch (step) {
    case 'khan_code':
      return [
        ...(props.reference?.khans ?? []).map((k) => ({ value: k.code, label: k[lang.value] })),
        { value: 'unsure', label: t('review.unsure') },
        { value: 'outside_phnom_penh', label: t('review.outsidePP') },
      ]
    case 'action':
      return ACTIONS.map((a) => ({ value: a, label: t(`action.${a}`) }))
    case 'home_type':
      return [
        ...Object.entries(props.reference?.home_types ?? {}).map(([value, l]) => ({ value, label: l[lang.value] })),
        { value: 'other', label: t('review.other') },
        { value: null, label: t('answer.unknown') },
      ]
    case 'area_basis':
      return AREA_BASES.map((b) => ({ value: b, label: t(`basis.${b}`) }))
    case 'one_building':
    case 'residential_only':
    case 'basement':
      return yesNo()
    default:
      return null
  }
}

function question(step: ChatStep): string {
  return t(`chat.ask.${step}`, { area: facts.value.area_m2 ?? '' })
}

/** The citizen's answer, as their message bubble. */
function answerLabel(step: ChatStep, value: Answer): string {
  if (value === null) return step === 'area_total' ? t('chat.notYet') : t('answer.unknown')
  if (step === 'area_m2' || step === 'area_total') return t('facts.areaValue', { area: value as number })
  if (step === 'storeys') return String(value)
  return choices(step)?.find((c) => c.value === value)?.label ?? String(value)
}

function answer(step: ChatStep, value: Answer) {
  answers.value = [...answers.value, { step, value }]
  const f = { ...facts.value }
  switch (step) {
    case 'area_m2':
    case 'area_total':
      // The question asked for the total of all floors, so a number is a total.
      if (value !== null) Object.assign(f, { area_m2: value, area_basis: 'total' })
      break
    case 'area_basis':
      f.area_basis = value as AreaBasis
      break
    default:
      Object.assign(f, { [step]: value })
  }
  facts.value = f
}

// Number questions (area, storeys): empty box = no answer yet, never 0.
const numberValue = ref<number | null>(null)
function onNumberInput(event: Event) {
  const raw = (event.target as HTMLInputElement).value
  numberValue.value = raw === '' ? null : Number(raw)
}
function sendNumber(step: ChatStep) {
  if (numberValue.value === null || !(numberValue.value > 0)) return
  answer(step, numberValue.value)
  numberValue.value = null
}

// Bring each new question into view and put the keyboard on its first answer.
const thread = ref<HTMLElement | null>(null)
watch([current, done], async () => {
  await nextTick()
  const last = thread.value?.lastElementChild as HTMLElement | null
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  last?.scrollIntoView?.({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' })
  if (answers.value.length > 0) last?.querySelector<HTMLElement>('button, input')?.focus()
})

// Motion: a new app bubble rises in, the citizen's own bubble slides in from the
// right, and the next question follows just after the answer. Bubbles that move
// into the history do not animate again. "Reduce motion" shows all at once.
const appBubble = 'max-w-[90%] self-start'
const enter = 'motion-safe:animate-rise'
const enterNext = 'motion-safe:animate-rise motion-safe:[animation-delay:120ms]'
const userBubble = 'max-w-[85%] self-end rounded-3xl bg-brand-50 px-4 py-2.5 motion-safe:animate-rise-end'
const chip =
  'min-h-11 rounded-full border border-brand-600 bg-white px-4 py-2 text-brand-700 transition duration-150 ease-(--ease-soft) hover:-translate-y-px hover:bg-brand-50 hover:shadow-sm active:translate-y-0 active:scale-95'
</script>

<template>
  <section class="flex flex-col gap-4 py-2">
    <h1 class="sr-only">{{ t('chat.heading') }}</h1>
    <ol ref="thread" role="log" class="flex flex-col gap-4">
      <!-- The citizen's own words, never translated. -->
      <li :class="userBubble" class="whitespace-pre-wrap">
        <span class="sr-only">{{ t('chat.you') }}</span>{{ description }}
      </li>

      <li v-if="reading === 'pending'" :class="[appBubble, enterNext]" class="flex items-center gap-2.5 text-slate-600" data-testid="chat-reading">
        <span class="flex gap-1" aria-hidden="true">
          <span
            v-for="i in 3"
            :key="i"
            class="size-1.5 rounded-full bg-slate-500 motion-safe:animate-dot"
            :style="{ animationDelay: `${(i - 1) * 150}ms` }"
          ></span>
        </span>
        <span>{{ t('chat.reading') }}</span>
      </li>
      <li v-else :class="[appBubble, enter]" data-testid="chat-reply">
        <template v-if="reading === 'understood'">
          <p>{{ t('chat.understood') }}</p>
          <ul class="mt-1 list-disc pl-5.5">
            <li v-for="f in understood" :key="f.key">
              {{ f.label }}: <strong>{{ f.value }}</strong>
            </li>
          </ul>
          <p v-if="current" class="mt-2">{{ t('chat.fewMore') }}</p>
        </template>
        <p v-else-if="reading === 'nothing'">{{ t('chat.nothingFound') }}</p>
        <p v-else>{{ t('chat.couldNotRead') }}</p>
      </li>

      <template v-for="(a, i) in answers" :key="i">
        <li :class="appBubble">{{ question(a.step) }}</li>
        <li :class="userBubble"><span class="sr-only">{{ t('chat.you') }}</span>{{ answerLabel(a.step, a.value) }}</li>
      </template>

      <li v-if="current" :key="`ask-${current}`" :class="[appBubble, enterNext]" class="flex flex-col gap-3" :data-testid="`chat-ask-${current}`">
        <p :id="`ask-${current}`">{{ question(current) }}</p>
        <div v-if="choices(current)" class="flex flex-wrap gap-2" role="group" :aria-labelledby="`ask-${current}`">
          <button v-for="c in choices(current)!" :key="String(c.value)" type="button" :class="chip" @click="answer(current, c.value)">
            {{ c.label }}
          </button>
        </div>
        <form v-else class="flex flex-wrap items-center gap-2" @submit.prevent="sendNumber(current)">
          <input
            type="number"
            :step="current === 'storeys' ? '1' : 'any'"
            :inputmode="current === 'storeys' ? 'numeric' : 'decimal'"
            min="0"
            :aria-labelledby="`ask-${current}`"
            class="min-h-11 w-32 rounded-full border border-slate-400 px-4 transition-shadow focus:shadow-md"
            :value="numberValue ?? ''"
            @input="onNumberInput"
          />
          <button type="submit" :class="chip" :disabled="numberValue === null || !(numberValue > 0)" class="disabled:opacity-50">
            {{ t('chat.send') }}
          </button>
          <button type="button" :class="chip" @click="answer(current, null)">
            {{ current === 'area_total' ? t('chat.notYet') : t('answer.unknown') }}
          </button>
        </form>
      </li>

      <li v-if="done" :class="[appBubble, enterNext]" class="flex w-full max-w-full flex-col gap-2" data-testid="chat-summary">
        <p>{{ t('chat.summary') }}</p>
        <KnownFacts :facts="summary" :matched="false" />
        <CheckboxField v-model="confirmed" :label="t('review.confirm')" />
        <div class="flex flex-wrap gap-2">
          <BaseButton :disabled="!confirmed" @click="emit('prepare')">{{ t('review.prepare') }}</BaseButton>
          <BaseButton variant="secondary" @click="emit('questionsOnly')">{{ t('review.questionsOnly') }}</BaseButton>
          <BaseButton variant="link" @click="emit('edit')">{{ t('chat.changeAnswers') }}</BaseButton>
        </div>
      </li>
    </ol>
  </section>
</template>
