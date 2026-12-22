<script setup lang="ts">
// The whole citizen flow: three states of one page (describe → review → prepare).
// This view owns the case state and is the only place that calls services.
// Case data lives in memory only: no URL params, browser storage or analytics.
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AlertMessage from '@/components/AlertMessage.vue'
import AppHeader from '@/components/AppHeader.vue'
import DescribeStep from '@/components/DescribeStep.vue'
import PrepareStep from '@/components/PrepareStep.vue'
import ReviewStep from '@/components/ReviewStep.vue'
import { toApiError } from '@/services/api'
import { extractService } from '@/services/extractService'
import { matchService } from '@/services/matchService'
import { referenceService } from '@/services/referenceService'
import type { ApiErrorKind } from '@/types/api'
import type { Lang } from '@/types/common'
import type { Facts, MatchResult, TopicChoice } from '@/types/match'
import type { Reference } from '@/types/reference'
import { knownFacts, questionGroups, type Translate } from '@/utils/brief'

const { t, te, locale } = useI18n()
const tr: Translate = (key, named) => (named ? t(key, named) : t(key))
const lang = computed(() => locale.value as Lang)

const screen = ref<'describe' | 'review' | 'prepare'>('describe')
const reference = ref<Reference | null>(null)
const referenceError = ref<ApiErrorKind | null>(null)

const blankFacts = (): Facts => ({
  one_building: null,
  khan_code: null,
  action: null,
  home_type: null,
  residential_only: null,
  area_m2: null,
  area_basis: 'unknown',
  storeys: null,
  basement: null,
})

const description = ref('')
const extractFailed = ref(false)
const facts = ref<Facts>(blankFacts())
const confirmed = ref(false)
const result = ref<MatchResult | null>(null)
const matchError = ref<ApiErrorKind | null>(null)
const topicChoices = ref<Record<string, TopicChoice>>({})
const copyState = ref<'idle' | 'copied' | 'failed'>('idle')

// Any response older than the latest request is ignored (brief T20).
let requestSeq = 0

onMounted(async () => {
  try {
    reference.value = await referenceService.get()
  } catch (error) {
    referenceError.value = toApiError(error).kind
  }
})

// Editing a fact invalidates the result, its copy/print content and the confirmation.
// Changing the action also clears topic choices.
watch(facts, (now, before) => {
  requestSeq++
  result.value = null
  matchError.value = null
  confirmed.value = false
  copyState.value = 'idle'
  if (now.action !== before.action) topicChoices.value = {}
})

function toggleLanguage() {
  // Labels only: facts, confirmation, choices and the result stay; no new request.
  locale.value = lang.value === 'en' ? 'km' : 'en'
}

async function submitDescription() {
  extractFailed.value = false
  try {
    await extractService.extract(description.value)
    // The backend is a stub. When it returns a validated draft, copy the allowed
    // fields into `facts` here; the citizen still reviews and confirms everything.
  } catch {
    extractFailed.value = true
  }
  screen.value = 'review'
}

async function lookup() {
  const seq = ++requestSeq
  matchError.value = null
  copyState.value = 'idle'
  try {
    const r = await matchService.match({ ...facts.value, confirmed: confirmed.value })
    if (seq !== requestSeq) return
    result.value = r
    if (r.status === 'matched') {
      topicChoices.value = Object.fromEntries(
        r.record.topics.map((tp) => [tp.key, topicChoices.value[tp.key] ?? 'ask']),
      )
    }
  } catch (error) {
    if (seq !== requestSeq) return
    result.value = null
    matchError.value = toApiError(error).kind
  }
  screen.value = 'prepare'
}

function startOver() {
  requestSeq++
  description.value = ''
  extractFailed.value = false
  facts.value = blankFacts()
  confirmed.value = false
  result.value = null
  matchError.value = null
  topicChoices.value = {}
  copyState.value = 'idle'
  screen.value = 'describe'
}

// The brief's facts and questions, rebuilt from the current state (so a language
// switch relabels them and an edit, which clears the result, empties them).
const factLines = computed(() => knownFacts(facts.value, reference.value, tr, lang.value))
const groups = computed(() =>
  questionGroups({
    result: result.value,
    error: matchError.value,
    facts: facts.value,
    confirmed: confirmed.value,
    reference: reference.value,
    t: tr,
    te,
    lang: lang.value,
  }),
)

/** Plain-text summary built from the current state only, for every outcome. */
const summaryText = computed(() => {
  const r = result.value
  if (!r && !matchError.value) return ''
  const l = lang.value
  const factText = [
    r?.status === 'matched' ? t('brief.confirmedFacts') : t('brief.knownFacts'),
    ...factLines.value.map((f) => `- ${f.label}: ${f.value}${f.note ? ` (${f.note})` : ''}`),
  ]
  if (r?.status !== 'matched') {
    const status =
      r?.status === 'outside_scope'
        ? [
            t('brief.outsideTitle'),
            ...r.reasons.map((x) => (te(`outsideReason.${x}`) ? t(`outsideReason.${x}`) : x)),
            t('brief.outside'),
          ]
        : r?.status === 'unresolved'
          ? [t('brief.unresolved')]
          : r
            ? []
            : [t(`errors.${matchError.value}`)]
    const officeOnly = groups.value.length === 1 && groups.value[0].who === 'office'
    return [
      t('brief.questionsHeading'),
      ...status,
      ...(description.value ? [description.value] : []),
      ...factText,
      ...(groups.value.length ? [officeOnly ? t('brief.questions') : t('brief.stillToFind')] : []),
      ...groups.value.flatMap((g) => [
        ...(officeOnly ? [] : [`${t(`answerer.${g.who}`)}:`]),
        ...g.questions.map((q) => `- ${q}`),
      ]),
      t('brief.whereToGo'),
      t('brief.firstContact'),
      ...(reference.value?.owso_contact ? [`${t('brief.directory')}: ${reference.value.owso_contact}`] : []),
    ].join('\n')
  }
  const m = r.record
  return [
    `${m.service_label[l]} · ${m.khan[l]}`,
    ...factText,
    t('brief.reason', {
      service: m.service_label[l],
      home: m.home_type_label[l],
      min: m.min_exclusive_m2,
      max: m.max_inclusive_m2,
      total: m.total_m2,
    }),
    ...m.topics.map((tp) => `- ${tp[l]}: ${t(`topic.${topicChoices.value[tp.key] ?? 'ask'}`)}`),
    m.office_question[l],
    m.common_office_question[l],
    t('brief.citation', { year: m.odc_year, id: m.odc_id }),
    m.notice[l],
  ].join('\n')
})

async function copySummary() {
  try {
    await navigator.clipboard.writeText(summaryText.value || document.querySelector('main')?.innerText || '')
    copyState.value = 'copied'
  } catch {
    copyState.value = 'failed'
  }
}

const printPage = () => window.print()
</script>

<template>
  <AppHeader @toggle-language="toggleLanguage" />
  <main :lang="lang" class="mx-auto max-w-2xl p-4">
    <p class="mb-4 text-gray-700">{{ t('app.scope') }}</p>
    <AlertMessage v-if="referenceError" tone="warning" class="mb-4">{{ t(`errors.${referenceError}`) }}</AlertMessage>

    <DescribeStep
      v-if="screen === 'describe'"
      v-model="description"
      @submit="submitDescription"
      @guided="screen = 'review'"
    />

    <ReviewStep
      v-else-if="screen === 'review'"
      v-model:facts="facts"
      v-model:confirmed="confirmed"
      :reference="reference"
      :description="description"
      :extract-failed="extractFailed"
      @prepare="lookup"
      @questions-only="lookup"
    />

    <PrepareStep
      v-else
      v-model:choices="topicChoices"
      :result="result"
      :error="matchError"
      :facts="factLines"
      :area-basis="facts.area_basis"
      :question-groups="groups"
      :description="description"
      :data-year="reference?.odc_dataset_year"
      :directory-url="reference?.owso_contact"
      :copy-state="copyState"
      @edit="screen = 'review'"
      @copy="copySummary"
      @print="printPage"
      @start-over="startOver"
      @retry="lookup"
    />
  </main>
</template>
