<script setup lang="ts">
// The whole citizen flow: three states of one page (describe → review → prepare).
// This view owns the case state and is the only place that calls services.
// Case data lives in memory only: no URL params, browser storage or analytics.
import { computed, onMounted, ref, watch, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import AlertMessage from '@/components/AlertMessage.vue'
import AppHeader from '@/components/AppHeader.vue'
import ChatStep, { type ReadingState } from '@/components/ChatStep.vue'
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
import { draftHasFacts, factsFromDraft, toDraft } from '@/utils/extractDraft'

const { t, te, locale } = useI18n()
const tr: Translate = (key, named) => (named ? t(key, named) : t(key))
const lang = computed(() => locale.value as Lang)
// Keeps <html lang> in step so screen readers and the Khmer line height follow the switch.
watchEffect(() => {
  document.documentElement.lang = lang.value
})

const screen = ref<'describe' | 'chat' | 'review' | 'prepare'>('describe')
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
const reading = ref<ReadingState>('pending')
/** What the reader understood, kept apart so the chat can show it as its reply. */
const draftFacts = ref<Facts | null>(null)
const facts = ref<Facts>(blankFacts())
const confirmed = ref(false)
const result = ref<MatchResult | null>(null)
const matchError = ref<ApiErrorKind | null>(null)
const topicChoices = ref<Record<string, TopicChoice>>({})
const copyState = ref<'idle' | 'copied' | 'failed'>('idle')

// Any response older than the latest request is ignored (brief T20).
let requestSeq = 0
let extractSeq = 0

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

/**
 * Opens the chat at once, then asks the reader to draft fields from the text.
 * A draft is checked again here (toDraft); anything else, including today's 503
 * stub, counts as "could not read" and the chat asks every question itself.
 * Drafted facts are only suggestions: the citizen confirms everything at the end.
 */
async function submitDescription() {
  const seq = ++extractSeq
  facts.value = blankFacts()
  draftFacts.value = null
  reading.value = 'pending'
  screen.value = 'chat'
  let draft = null
  try {
    const body = await extractService.extract(description.value)
    const ref = reference.value
    if (ref) draft = toDraft(body, new Set(ref.khans.map((k) => k.code)), new Set(Object.keys(ref.home_types)))
  } catch {
    draft = null
  }
  if (seq !== extractSeq) return
  if (draft) {
    draftFacts.value = factsFromDraft(blankFacts(), draft)
    facts.value = factsFromDraft(blankFacts(), draft)
  }
  reading.value = !draft ? 'failed' : draftHasFacts(draft) ? 'understood' : 'nothing'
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
  extractSeq++
  description.value = ''
  reading.value = 'pending'
  draftFacts.value = null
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
  <!-- Full-height column so the Describe screen can centre itself in the space under the header. -->
  <div class="flex min-h-dvh flex-col">
    <AppHeader @toggle-language="toggleLanguage" />
    <main :lang="lang" class="mx-auto flex w-full max-w-2xl flex-1 flex-col p-4">
      <AlertMessage v-if="referenceError" tone="warning" class="mb-4">{{ t(`errors.${referenceError}`) }}</AlertMessage>

      <!-- A short fade and lift between screens (none with "reduce motion"). -->
      <Transition name="screen" mode="out-in">
        <DescribeStep
          v-if="screen === 'describe'"
          v-model="description"
          @submit="submitDescription"
          @guided="screen = 'review'"
        />

        <ChatStep
          v-else-if="screen === 'chat'"
          v-model:facts="facts"
          v-model:confirmed="confirmed"
          :description="description"
          :reading="reading"
          :draft-facts="draftFacts"
          :reference="reference"
          @prepare="lookup"
          @questions-only="lookup"
          @edit="screen = 'review'"
        />

        <ReviewStep
          v-else-if="screen === 'review'"
          v-model:facts="facts"
          v-model:confirmed="confirmed"
          :reference="reference"
          :description="description"
          :extract-failed="reading === 'failed'"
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
      </Transition>
    </main>
  </div>
</template>
