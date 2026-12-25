<script setup lang="ts">
// Guided questions: after the citizen sends a description, or without one.
// The app says what it understood (from the /api/extract draft), then lists every
// missing fact as a numbered question in one card, with how many are answered.
// Each answer goes into the facts at once; "I don't know yet" leaves a fact
// unknown (never guessed). Continue opens the review, where everything is
// checked and confirmed. Fixed questions only: a guided form, not a chatbot.
import { computed, nextTick, ref, watch } from 'vue'
import mark from '@/assets/gsn-mark.png'
import AreaField from '@/components/AreaField.vue'
import BaseButton from '@/components/BaseButton.vue'
import BreadcrumbTrail from '@/components/BreadcrumbTrail.vue'
import CheckboxField from '@/components/CheckboxField.vue'
import LikelyService from '@/components/LikelyService.vue'
import OptionList from '@/components/OptionList.vue'
import SelectField from '@/components/SelectField.vue'
import { useText } from '@/composables/useText'
import { ACTIONS, AREA_BASES, type AreaBasis, type Facts } from '@/types/match'
import type { Reference } from '@/types/reference'
import type { FactLine } from '@/utils/brief'
import { CHAT_STEPS, listSteps, type ChatStep } from '@/utils/chatSteps'
import { FIVE_OR_MORE, parseArea } from '@/utils/guided'
import { likelyService } from '@/utils/likelyService'

/** `none`: the citizen came without a description. */
export type ReadingState = 'none' | 'pending' | 'understood' | 'nothing' | 'failed'
/** What the citizen picked or typed. null: "I don't know yet". */
type Answer = string | number | null
/** The "I don't know yet" line in a list of choices. */
const NOT_YET = '__not_yet'

const props = defineProps<{
  description: string
  reading: ReadingState
  /** What the reader understood, as rows. */
  understood: FactLine[]
  reference: Reference | null
}>()
const emit = defineEmits<{ done: []; form: [] }>()
const facts = defineModel<Facts>('facts', { required: true })
/** Questions the citizen has answered, also those left at "I don't know yet". */
const asked = defineModel<ReadonlySet<ChatStep>>('asked', { required: true })

const { t, lang, digits } = useText()

const AREA_STEPS: ChatStep[] = ['area_m2', 'area_total']
const YES_NO: ChatStep[] = ['one_building', 'residential_only', 'basement']
const isArea = (s: ChatStep) => AREA_STEPS.includes(s)

/** The answer a fact already gives, for a question answered before (coming back to this screen). */
function answerFromFacts(step: ChatStep, f: Facts): Answer {
  switch (step) {
    case 'khan_code':
      return f.khan_code === 'unsure' ? null : f.khan_code
    case 'area_m2':
    case 'area_total':
      return f.area_basis === 'total' ? f.area_m2 : null
    case 'area_basis':
      return f.area_basis === 'unknown' ? null : f.area_basis
    case 'one_building':
    case 'residential_only':
    case 'basement':
      return f[step] == null ? null : f[step] ? 'yes' : 'no'
    default:
      return (f[step] as string | number | null) ?? null
  }
}

/** Puts the answers on top of the facts the list started from. Unanswered questions change nothing. */
function applyAnswers(base: Facts, steps: ChatStep[], given: Partial<Record<ChatStep, Answer>>): Facts {
  const f = { ...base }
  for (const step of steps) {
    if (!(step in given)) continue
    const value = given[step] ?? null
    if (isArea(step)) {
      // The question asks for the total of all floors, so a number is a total.
      if (value !== null) Object.assign(f, { area_m2: value, area_basis: 'total' })
    } else if (step === 'area_basis') f.area_basis = (value as AreaBasis | null) ?? 'unknown'
    else if (step === 'khan_code') f.khan_code = (value as string | null) ?? 'unsure'
    else if (YES_NO.includes(step)) Object.assign(f, { [step]: value === null ? null : value === 'yes' })
    else Object.assign(f, { [step]: value })
  }
  return f
}

// The list is fixed when the reader has answered: the facts at that moment, the
// questions they leave open, and those answered before. It does not shrink as
// the citizen answers, so the numbers stay put.
const base = ref<Facts | null>(null)
const steps = ref<ChatStep[]>([])
const answers = ref<Partial<Record<ChatStep, Answer>>>({})
const areaText = ref<Partial<Record<ChatStep, string>>>({})
const areaUnknown = ref<Partial<Record<ChatStep, boolean>>>({})

watch(
  () => props.reading,
  (reading) => {
    if (reading === 'pending') {
      base.value = null
      return
    }
    if (base.value) return
    const f = facts.value
    base.value = { ...f }
    steps.value = listSteps(f, asked.value)
    const given: Partial<Record<ChatStep, Answer>> = {}
    for (const s of steps.value) {
      if (!asked.value.has(s)) continue
      const value = answerFromFacts(s, f)
      given[s] = value
      if (isArea(s)) {
        areaText.value[s] = value === null ? '' : String(value)
        areaUnknown.value[s] = value === null
      }
    }
    answers.value = given
    if (steps.value.length === 0) emit('done')
  },
  { immediate: true },
)

/** Every change goes into the facts at once, so leaving the screen keeps it. */
function setAnswer(step: ChatStep, value: Answer | undefined) {
  const next = { ...answers.value }
  if (value === undefined) delete next[step]
  else next[step] = value
  answers.value = next
  missing.value = missing.value.filter((s) => s !== step)
  if (!base.value) return
  asked.value = new Set([...CHAT_STEPS.filter((s) => s in next)])
  facts.value = applyAnswers(base.value, steps.value, next)
}

function onChoice(step: ChatStep, value: string | number | null) {
  setAnswer(step, value === NOT_YET ? null : value)
}
function onAreaText(step: ChatStep, text: string) {
  areaText.value = { ...areaText.value, [step]: text }
  areaUnknown.value = { ...areaUnknown.value, [step]: false }
  const value = parseArea(text)
  setAnswer(step, value === null ? undefined : value)
}
/** Going into the m² box means the citizen is about to give a number: "I don't know yet" is unticked at once. */
function onAreaFocus(step: ChatStep) {
  if (!areaUnknown.value[step]) return
  areaUnknown.value = { ...areaUnknown.value, [step]: false }
  setAnswer(step, undefined)
}
function onAreaUnknown(step: ChatStep, unknown: boolean) {
  areaUnknown.value = { ...areaUnknown.value, [step]: unknown }
  if (unknown) areaText.value = { ...areaText.value, [step]: '' }
  setAnswer(step, unknown ? null : undefined)
}

/** What a list of choices shows as picked: the answer, or the "I don't know yet" line. */
function shownChoice(step: ChatStep): string | number | null {
  if (!(step in answers.value)) return null
  return answers.value[step] ?? NOT_YET
}

const answeredCount = computed(() => steps.value.filter((s) => s in answers.value).length)

const intro = computed(() =>
  t(props.reading === 'nothing' ? 'chat.nothingFound' : props.reading === 'failed' ? 'chat.couldNotRead' : 'chat.intro'),
)
/** The service the kind of work points to, named before the other questions are answered. */
const likely = computed(() => likelyService(facts.value, props.reference)?.[lang.value] ?? null)
/** It stands where the work became known: in the reply, or under the question about the work. */
const workIsAsked = computed(() => steps.value.includes('action'))
const question = (step: ChatStep) => t(`chat.ask.${step}`, { area: base.value?.area_m2 ?? '' })

const khanOptions = computed(() => [
  ...(props.reference?.khans ?? []).map((k) => ({ value: k.code, label: k[lang.value] })),
  { value: 'outside_phnom_penh', label: t('review.outsidePP') },
  { value: NOT_YET, label: t('chat.notYet') },
])
/** The choices for a question, ending with "I don't know yet". */
function options(step: ChatStep): Array<{ value: string | number; label: string }> {
  const notYet = { value: NOT_YET, label: t('chat.notYet') }
  switch (step) {
    case 'action':
      return [...ACTIONS.map((a) => ({ value: a, label: t(`action.${a}`) })), notYet]
    case 'home_type':
      return [
        ...Object.entries(props.reference?.home_types ?? {}).map(([value, l]) => ({ value, label: l[lang.value] })),
        { value: 'other', label: t('review.other') },
        notYet,
      ]
    case 'area_basis':
      return [...AREA_BASES.filter((b) => b !== 'unknown').map((b) => ({ value: b, label: t(`basis.${b}`) })), notYet]
    case 'storeys':
      return [...[1, 2, 3, 4].map((n) => ({ value: n, label: digits(n) })), { value: FIVE_OR_MORE, label: t('project.fiveOrMore') }, notYet]
    default:
      return [
        { value: 'yes', label: t('answer.yes') },
        { value: 'no', label: t('answer.no') },
        notYet,
      ]
  }
}

// Continue: every question needs an answer, "I don't know yet" included, so none is skipped by accident.
const missing = ref<ChatStep[]>([])
const list = ref<HTMLElement | null>(null)
async function next() {
  missing.value = steps.value.filter((s) => !(s in answers.value))
  if (missing.value.length === 0) return emit('done')
  await nextTick()
  const first = list.value?.querySelector<HTMLElement>(`[data-question="${missing.value[0]}"]`)
  first?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
  first?.querySelector<HTMLElement>('input, button')?.focus({ preventScroll: true })
}
</script>

<template>
  <section class="content-width flex-1 pt-5 pb-10">
    <BreadcrumbTrail :current="t('chat.crumb')" />
    <div class="mx-auto mt-4 flex max-w-[846px] flex-col sm:mt-9">
      <!-- Not shown, but kept for screen readers: every screen has one main heading, and it gets focus on arrival. -->
      <h1 class="sr-only">{{ t('chat.heading') }}</h1>

      <!-- The citizen's own words, never translated. -->
      <p v-if="description" class="w-fit max-w-[85%] self-end rounded-[28px] bg-brand-50 px-5 py-3.5 whitespace-pre-wrap wrap-anywhere motion-safe:animate-rise-end sm:max-w-[646px] sm:px-6 sm:py-4 sm:text-lg">
        <span class="sr-only">{{ t('chat.you') }}</span>{{ description }}
      </p>

      <!-- The reply spans the same width as the question card below it, starting at its left edge. -->
      <div class="mt-8 flex w-full gap-3 sm:mt-12 sm:gap-5">
        <img :src="mark" alt="" width="138" height="160" class="hidden h-9 w-auto shrink-0 self-start sm:block" />
        <div class="flex min-w-0 flex-1 flex-col">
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
            <LikelyService v-if="likely && !workIsAsked" class="mb-3" :service="likely" :next="t('chat.likelyNext')" />
            <p>{{ intro }}</p>
          </div>
        </div>
      </div>

      <section
        v-if="base && steps.length"
        ref="list"
        class="mt-6 w-full rounded-2xl border border-line bg-white px-5 py-5 motion-safe:animate-rise sm:mt-8 sm:px-8 sm:py-7"
        aria-labelledby="chat-list-title"
        data-testid="chat-questions"
      >
        <div class="flex items-center justify-between gap-3">
          <h2 id="chat-list-title" class="text-lg font-bold sm:text-xl">{{ t('chat.count', { n: steps.length }) }}</h2>
          <span class="shrink-0 rounded-full bg-brand-50 px-3 py-0.5 text-sm font-bold text-brand-600 tabular-nums" data-testid="chat-progress">
            {{ t('chat.progress', { done: answeredCount, total: steps.length }) }}
          </span>
        </div>

        <ol class="mt-2">
          <li
            v-for="(step, i) in steps"
            :key="step"
            :data-question="step"
            :data-testid="`chat-ask-${step}`"
            class="border-line py-5 not-last:border-b"
          >
            <fieldset class="min-w-0">
              <legend class="mb-3 text-[17px] leading-normal font-bold sm:text-lg">
                <span class="tabular-nums">{{ digits(i + 1) }}.</span> {{ question(step) }}
              </legend>
              <SelectField
                v-if="step === 'khan_code'"
                :model-value="shownChoice(step) as string | null"
                icon="pin"
                :label="question(step)"
                :options="khanOptions"
                :placeholder="t('review.choose')"
                @update:model-value="$event === null ? setAnswer(step, undefined) : onChoice(step, $event)"
              />
              <template v-else-if="isArea(step)">
                <AreaField :model-value="areaText[step] ?? ''" :label="question(step)" hide-label @focusin="onAreaFocus(step)" @update:model-value="onAreaText(step, $event)" />
                <CheckboxField :model-value="areaUnknown[step] ?? false" class="mt-2" :label="t('chat.notYet')" @update:model-value="onAreaUnknown(step, $event as boolean)" />
              </template>
              <OptionList v-else plain :model-value="shownChoice(step)" :name="`chat-${step}`" :options="options(step)" @update:model-value="onChoice(step, $event)" />
            </fieldset>
            <!-- Not right or wrong: only a limit of the pilot is pointed out, in amber. -->
            <p v-if="step === 'one_building' && answers.one_building === 'no'" class="mt-3 text-[15px] text-warn-700">{{ t('project.multi') }}</p>
            <div v-if="step === 'action'" role="status">
              <LikelyService v-if="likely" class="mt-4" :service="likely" :next="t('chat.likelyNext')" />
            </div>
            <p v-if="missing.includes(step)" role="alert" class="mt-3 text-[15px] font-bold text-warn-700">{{ t('chat.needed') }}</p>
          </li>
        </ol>

        <div class="mt-2 flex justify-end border-t border-line pt-5">
          <BaseButton class="min-w-[116px]" @click="next">{{ t('nav.continue') }}</BaseButton>
        </div>
      </section>

      <div class="mt-10 flex flex-wrap items-center justify-between gap-x-6 border-t border-line pt-3 sm:mt-15">
        <p class="text-muted">{{ t('chat.oneForm') }}</p>
        <BaseButton variant="link" @click="emit('form')">{{ t('chat.useForm') }}</BaseButton>
      </div>
    </div>
  </section>
</template>
