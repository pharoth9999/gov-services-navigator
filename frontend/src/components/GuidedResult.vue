<script setup lang="ts">
// The right side of the guided form. It follows the answers: nothing yet, what
// is still needed, "are these right?", then the steps, or the questions to ask
// when there is no record. A record appears only from a confirmed server match.
import { computed, nextTick, ref, watch } from 'vue'
import AlertMessage from '@/components/AlertMessage.vue'
import BaseButton from '@/components/BaseButton.vue'
import KnownFacts from '@/components/KnownFacts.vue'
import OfficeCard from '@/components/OfficeCard.vue'
import QuestionGroups from '@/components/QuestionGroups.vue'
import StepCard from '@/components/StepCard.vue'
import { useGuidedText } from '@/composables/useGuidedText'
import type { ApiErrorKind } from '@/types/api'
import type { Facts, MatchResult } from '@/types/match'
import type { Reference } from '@/types/reference'
import type { FactLine, QuestionGroup } from '@/utils/brief'
import { hasUnsure, unanswered, type GuidedAnswers } from '@/utils/guided'
import { resultSteps } from '@/utils/guidedSummary'

const props = defineProps<{
  answers: GuidedAnswers
  facts: Facts
  factLines: FactLine[]
  reference: Reference | null
  result: MatchResult | null
  error: ApiErrorKind | null
  checking: boolean
  questionGroups: QuestionGroup[]
  copyState: 'idle' | 'copied' | 'failed'
  summary: string
}>()
const emit = defineEmits<{ confirm: []; retry: []; copy: []; print: [] }>()
const have = defineModel<string[]>('have', { required: true })

const { t, te, lang, digits } = useGuidedText()
const localFacts = computed(() => props.factLines.map((f) => ({ ...f, value: digits(f.value) })))
const localGroups = computed(() => props.questionGroups.map((g) => ({ ...g, questions: g.questions.map(digits) })))

const open = computed(() => unanswered(props.answers))
const khan = computed(() => props.reference?.khans.find((k) => k.code === props.answers.khan) ?? null)
const record = computed(() => (props.result?.status === 'matched' ? props.result.record : null))
const steps = computed(() => (record.value ? resultSteps(record.value, t, lang.value) : []))
const officeName = computed(() => (khan.value ? t('guided.office.name', { khan: khan.value[lang.value] }) : ''))

type State = 'error' | 'matched' | 'outside' | 'unresolved' | 'multi' | 'unsure' | 'checking' | 'check' | 'left' | 'empty'
const state = computed<State>(() => {
  if (props.error) return 'error'
  const status = props.result?.status
  if (status === 'matched') return 'matched'
  if (status === 'outside_scope') return 'outside'
  if (status === 'unresolved') return 'unresolved'
  if (props.facts.one_building === false) return 'multi'
  if (open.value.length === 6) return 'empty'
  if (open.value.length > 0) return 'left'
  if (status === 'needs_clarification') return 'unsure'
  // Nothing to confirm while an answer is "not sure yet": the questions follow by themselves.
  return props.checking || hasUnsure(props.answers) ? 'checking' : 'check'
})
const titles: Record<State, string> = {
  error: 'brief.questionsHeading',
  matched: 'guided.resultTitle',
  outside: 'brief.questionsHeading',
  unresolved: 'brief.questionsHeading',
  multi: 'guided.multiTitle',
  unsure: 'guided.unsureTitle',
  checking: 'guided.checking',
  check: 'guided.checkTitle',
  left: 'guided.leftTitle',
  empty: 'guided.emptyTitle',
}
const title = computed(() => t(titles[state.value], { n: open.value.length }))
const isFinal = computed(() => ['error', 'matched', 'outside', 'unresolved', 'unsure'].includes(state.value))

// After "Yes, show my steps" the button is gone: take the citizen to the outcome.
const heading = ref<HTMLElement | null>(null)
let confirmedHere = false
function confirm() {
  confirmedHere = true
  emit('confirm')
}
watch(state, async (now) => {
  if (now === 'checking') return
  if (!confirmedHere) return
  confirmedHere = false
  await nextTick()
  heading.value?.focus({ preventScroll: true })
  heading.value?.scrollIntoView?.({ block: 'start' })
})
</script>

<template>
  <div class="flex min-w-0 flex-col gap-5" :data-state="state">
    <p role="status" class="sr-only">{{ title }}</p>

    <div v-if="isFinal" class="flex flex-wrap items-center justify-between gap-3">
      <h2 ref="heading" tabindex="-1" class="scroll-mt-4 text-[27px] leading-normal font-bold outline-none sm:text-[30px]">{{ title }}</h2>
      <div class="flex flex-wrap gap-2.5 print:hidden">
        <BaseButton variant="go" @click="emit('print')">{{ t(state === 'matched' ? 'controls.print' : 'guided.printQuestions') }}</BaseButton>
        <BaseButton variant="outline" @click="emit('copy')">{{ t('controls.copy') }}</BaseButton>
      </div>
      <p v-if="copyState !== 'idle'" role="status" class="w-full text-[15px] print:hidden">
        {{ copyState === 'copied' ? t('controls.copied') : t('controls.copyFailed') }}
      </p>
      <textarea v-if="copyState === 'failed'" readonly rows="8" class="w-full rounded-md border border-slate-500 p-3 text-sm print:hidden" :aria-label="t('controls.copy')" :value="summary"></textarea>
    </div>

    <template v-if="state === 'matched' && record">
      <OfficeCard v-if="khan" :khan="khan" :directory-url="reference?.owso_contact" />
      <p class="text-[15px] text-slate-600 print:hidden">{{ t('guided.confirmed') }}</p>
      <AlertMessage tone="notice">{{ digits(record.notice[lang]) }}</AlertMessage>
    </template>

    <section v-else-if="state === 'check'" class="flex flex-col gap-3.5 rounded-xl border-2 border-go-600 px-4 py-4 sm:px-5" data-testid="check">
      <h2 class="text-xl leading-normal font-bold">{{ title }}</h2>
      <dl class="flex flex-col">
        <div v-for="f in localFacts" :key="f.key" class="flex justify-between gap-4 border-b border-slate-300 py-2">
          <dt class="text-slate-600">{{ f.label }}</dt>
          <dd class="text-right font-semibold">{{ f.value }}</dd>
        </div>
      </dl>
      <p>{{ t('guided.check') }}</p>
      <BaseButton variant="go" class="w-full" @click="confirm">{{ t('guided.confirm') }}</BaseButton>
    </section>

    <section v-else-if="!isFinal" class="flex flex-col gap-2.5 rounded-xl border border-dashed border-slate-400 bg-mist-50 px-4 py-5 sm:px-5">
      <h2 class="text-xl leading-normal font-bold">{{ title }}</h2>
      <template v-if="state === 'left'">
        <ul class="list-disc pl-5.5">
          <li v-for="q in open" :key="q">{{ t(`guided.short.${q}`) }}</li>
        </ul>
        <p>{{ t('guided.left') }}</p>
      </template>
      <p v-else-if="state !== 'checking'">{{ t(`guided.${state}`) }}</p>
    </section>

    <AlertMessage v-else-if="state === 'error'" tone="warning">
      <span>{{ t(`errors.${error}`) }}</span>
      <BaseButton variant="outline" class="print:hidden" @click="emit('retry')">{{ t('controls.retry') }}</BaseButton>
    </AlertMessage>
    <AlertMessage v-else-if="result?.status === 'outside_scope'" tone="info">
      <span>
        <strong>{{ t('brief.outsideTitle') }}</strong>
        <template v-for="r in result.reasons" :key="r"><br />{{ te(`outsideReason.${r}`) ? t(`outsideReason.${r}`) : r }}</template>
        <br />{{ t('brief.outside') }}
      </span>
    </AlertMessage>
    <AlertMessage v-else-if="state === 'unresolved'" tone="warning">{{ t('brief.unresolved') }}</AlertMessage>
    <p v-else>{{ t('guided.unsure') }}</p>

    <KnownFacts v-if="isFinal" class="hidden print:flex" :facts="localFacts" :matched="state === 'matched'" />
    <QuestionGroups v-if="isFinal && !record" :groups="localGroups" />

    <OfficeCard v-if="khan && !record" :khan="khan" :directory-url="reference?.owso_contact" />

    <template v-if="record">
      <p v-if="record.related.length">{{ t('guided.order') }}</p>
      <ol class="flex flex-col gap-4">
        <StepCard
          v-for="(s, i) in steps"
          :key="s.recordId"
          v-model:have="have"
          :number="i + 1"
          :title="s.title"
          :reason="s.reason"
          :matches="s.matches"
          :service-label="s.serviceLabel"
          :office-name="officeName"
          :office="khan?.office ?? null"
          :directory-url="reference?.owso_contact"
          :record-id="s.recordId"
          :year="record.odc_year"
          :documents="s.documents"
          :topics="s.topics"
        />
      </ol>
      <!-- Citizen-facing wording only; raw maintainer notes are never shown. -->
      <template v-for="note in record.source_notes" :key="note.flag">
        <p v-if="te(`sourceNote.${note.flag}`)" class="text-[15px] text-slate-600">{{ t(`sourceNote.${note.flag}`) }}</p>
      </template>
      <section class="flex flex-col gap-2.5">
        <h2 class="text-[19px] leading-snug font-bold">{{ t('brief.questions') }}</h2>
        <ul class="flex list-disc flex-col gap-2 pl-5.5">
          <li>{{ digits(record.office_question[lang]) }}</li>
          <li>{{ digits(record.common_office_question[lang]) }}</li>
        </ul>
      </section>
    </template>

    <section v-if="reference && (record || khan)" class="flex flex-col gap-1">
      <h2 class="text-[17px] leading-snug font-bold">{{ t('guided.sources') }}</h2>
      <p class="text-[15px] text-slate-600">{{ t('guided.sourcesNote', { year: reference.odc_dataset_year }) }}</p>
      <div class="flex flex-wrap gap-x-5 font-semibold text-brand-700 underline print:hidden">
        <a :href="reference.sources.services" target="_blank" rel="noopener" class="inline-flex min-h-11 items-center">{{ t('guided.servicesData') }}</a>
        <a :href="reference.sources.offices" target="_blank" rel="noopener" class="inline-flex min-h-11 items-center">{{ t('guided.officesData') }}</a>
        <a :href="reference.owso_contact" target="_blank" rel="noopener" class="inline-flex min-h-11 items-center">{{ t('brief.directory') }}</a>
      </div>
    </section>
  </div>
</template>
