<script setup lang="ts">
// The whole citizen flow on one page. Two ways in, guided questions or the
// form, and both end in the same review, confirmation and result.
// This view owns the case state and is the only place that calls services.
// Case data lives in memory only: no URL params, browser storage or analytics.
import { computed, onMounted, ref, shallowRef, watch, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import AlertMessage from '@/components/AlertMessage.vue'
import AppFooter from '@/components/AppFooter.vue'
import AppHeader, { type Page } from '@/components/AppHeader.vue'
import ChatStep, { type ReadingState } from '@/components/ChatStep.vue'
import CopyPreview from '@/components/CopyPreview.vue'
import DescribeStep from '@/components/DescribeStep.vue'
import HowPage from '@/components/HowPage.vue'
import ProjectStep from '@/components/ProjectStep.vue'
import ResultStep from '@/components/ResultStep.vue'
import ReviewStep from '@/components/ReviewStep.vue'
import SizeStep from '@/components/SizeStep.vue'
import SourcesPage from '@/components/SourcesPage.vue'
import WorkStep from '@/components/WorkStep.vue'
import { useText } from '@/composables/useText'
import { toApiError } from '@/services/api'
import { extractService } from '@/services/extractService'
import { matchService } from '@/services/matchService'
import { referenceService } from '@/services/referenceService'
import type { ApiErrorKind } from '@/types/api'
import type { Facts, MatchResult } from '@/types/match'
import type { Reference } from '@/types/reference'
import { factRows, questionGroups, type FactKey } from '@/utils/brief'
import { draftHasFacts, factsFromDraft, toDraft } from '@/utils/extractDraft'
import {
  answersFromFacts,
  blankAnswers,
  isSizeAnswered,
  mayBeOutside,
  toFacts,
  unansweredProject,
  type GuidedAnswers,
  type ProjectQuestion,
} from '@/utils/guided'
import { guidedSummary, officeLines } from '@/utils/guidedSummary'

const { t, te, lang, digits } = useText()
const { locale } = useI18n()
// Keeps <html lang> in step so screen readers and the Khmer line height follow the switch.
watchEffect(() => {
  document.documentElement.lang = lang.value
})

type Screen = 'describe' | 'work' | 'chat' | 'project' | 'size' | 'review' | 'result'
const screen = ref<Screen>('describe')
/** "How to use" and "Data sources" lie over the services, which keep their place meanwhile. */
const page = ref<Page>('services')
const reference = ref<Reference | null>(null)
const referenceError = ref<ApiErrorKind | null>(null)

/** What is in the box on the home screen, and the text that was sent from it. */
const description = ref('')
const described = ref('')
const reading = ref<ReadingState>('none')
/** What the reader understood, kept apart so the chat can show it as its reply. */
const draftFacts = ref<Facts | null>(null)
const facts = ref<Facts>(toFacts(blankAnswers()))
/** The form's side of the same facts. */
const answers = shallowRef<GuidedAnswers>(blankAnswers())
const confirmed = ref(false)
const result = ref<MatchResult | null>(null)
const matchError = ref<ApiErrorKind | null>(null)
const checking = ref(false)
/** Papers the citizen ticked in a result. Their own note only. */
const havePapers = ref<string[]>([])
const copyState = ref<'idle' | 'copied' | 'failed'>('idle')
const previewing = ref(false)

// Any response older than the latest request is ignored (brief T20).
let requestSeq = 0
let extractSeq = 0

async function loadReference() {
  try {
    reference.value = await referenceService.get()
    referenceError.value = null
  } catch (error) {
    referenceError.value = toApiError(error).kind
  }
}
onMounted(loadReference)

/** Drops the result with its ticks and copied text, and the confirmation. */
function dropResult() {
  requestSeq++
  result.value = null
  matchError.value = null
  checking.value = false
  confirmed.value = false
  copyState.value = 'idle'
  havePapers.value = []
}
// Editing a fact invalidates the result.
watch(facts, dropResult)

function setAnswers(next: GuidedAnswers) {
  answers.value = next
  facts.value = toFacts(next)
}

function toggleLanguage() {
  // Labels only: facts, confirmation, choices and the result stay; no new request.
  locale.value = lang.value === 'en' ? 'km' : 'en'
}

// --- Moving between screens ---------------------------------------------------

function go(next: Screen) {
  // The khans may have failed to load earlier; every screen after home needs them.
  if (!reference.value) void loadReference()
  // Leaving a screen gives up what it was waiting for: a late answer must not pull the citizen back.
  extractSeq++
  if (checking.value) {
    requestSeq++
    checking.value = false
  }
  screen.value = next
}
/** The question to put the keyboard on when the citizen comes back to change one. */
const focus = ref<ProjectQuestion | null>(null)
/** Set by "Edit": once that change is made, go back to the review. */
let editing = false

/** A new screen starts at its top, with the keyboard and screen reader on its heading. */
const scrollToTop = () => window.scrollTo(0, 0)
function focusHeading(el: Element) {
  if (el.contains(document.activeElement)) return
  const heading = el.querySelector<HTMLElement>('h1')
  heading?.setAttribute('tabindex', '-1')
  heading?.focus({ preventScroll: true })
}

function goHome() {
  page.value = 'services'
  editing = false
  // What was answered so far also counts in the form.
  if (screen.value === 'chat') setAnswers(answersFromFacts(facts.value, false))
  go('describe')
}
function openPage(next: Page) {
  // "Services" goes back to where the citizen was, or home when already there.
  if (next === 'services' && page.value === 'services') return goHome()
  page.value = next
  scrollToTop()
}

const crumb = computed(() => (facts.value.action ? t(`action.${facts.value.action}`) : t('home.serviceShort')))

// --- Guided questions -----------------------------------------------------------

/**
 * Opens the questions at once, then asks the reader to draft fields from the text.
 * A draft is checked again here (toDraft); anything else, including today's 503
 * stub, counts as "could not read" and every question is asked.
 * Drafted facts are only suggestions: the citizen confirms everything at the end.
 */
async function submitDescription() {
  described.value = description.value
  const seq = openQuestions('pending')
  let draft = null
  try {
    const body = await extractService.extract(described.value)
    const ref = reference.value
    if (ref) draft = toDraft(body, new Set(ref.khans.map((k) => k.code)), new Set(Object.keys(ref.home_types)))
  } catch {
    draft = null
  }
  if (seq !== extractSeq) return
  if (draft) {
    draftFacts.value = factsFromDraft(toFacts(blankAnswers()), draft)
    facts.value = { ...draftFacts.value }
  }
  reading.value = !draft ? 'failed' : draftHasFacts(draft) ? 'understood' : 'nothing'
}

function openQuestions(state: 'none' | 'pending'): number {
  if (state === 'none') described.value = ''
  setAnswers(blankAnswers())
  draftFacts.value = null
  reading.value = state
  editing = false
  go('chat')
  return ++extractSeq
}

/** From the questions to the form. `asked`: every question was put to the citizen. */
function leaveQuestions(asked: boolean) {
  setAnswers(answersFromFacts(facts.value, asked))
  go(asked ? 'review' : answers.value.action === null ? 'work' : 'project')
}

// --- The form ---------------------------------------------------------------------

function openWork() {
  described.value = ''
  go('work')
}
function chooseWork(action: string) {
  setAnswers({ ...answers.value, action })
  afterEdit('project')
}

/** Back to the review after an edit, unless that edit opened another question. */
function afterEdit(next: Screen) {
  const complete = unansweredProject(answers.value).length === 0 && isSizeAnswered(answers.value)
  if (editing && complete) return go('review')
  focus.value = null
  go(next)
}

async function leaveProject() {
  // Something the pilot may not cover: tell the citizen now, not after the last step.
  if (mayBeOutside(answers.value)) {
    if (!(await runMatch())) return
    if (result.value?.status === 'outside_scope') return go('result')
    dropResult()
  }
  afterEdit('size')
}

const EDIT_AT: Record<Exclude<FactKey, 'action' | 'size'>, ProjectQuestion> = {
  khan_code: 'khan',
  home_type: 'home',
  use: 'homeOnly',
  basement: 'basement',
}
function edit(key: FactKey) {
  editing = true
  focus.value = null
  if (key === 'action') return go('work')
  // The number of floors is asked in step 1, the area in step 2.
  if (key === 'size') {
    if (typeof answers.value.storeys === 'number') return go('size')
    focus.value = 'storeys'
  } else focus.value = key === 'home_type' && facts.value.home_type ? 'oneBuilding' : EDIT_AT[key]
  go('project')
}

// --- Result -------------------------------------------------------------------------

/** Sends the current facts. Returns false when a newer edit or request made the answer stale. */
async function runMatch(): Promise<boolean> {
  const seq = ++requestSeq
  matchError.value = null
  copyState.value = 'idle'
  checking.value = true
  try {
    const r = await matchService.match({ ...facts.value, confirmed: confirmed.value })
    if (seq !== requestSeq) return false
    result.value = r
  } catch (error) {
    if (seq !== requestSeq) return false
    result.value = null
    matchError.value = toApiError(error).kind
  }
  checking.value = false
  return true
}

async function lookup() {
  if (await runMatch()) go('result')
}

function startOver() {
  description.value = ''
  described.value = ''
  reading.value = 'none'
  draftFacts.value = null
  goHome()
  setAnswers(blankAnswers())
  dropResult()
}

// Facts and questions, rebuilt from the current state (so a language switch
// relabels them and an edit, which clears the result, empties them).
const rows = computed(() => factRows(facts.value, reference.value, t, lang.value))
const known = computed(() => rows.value.filter((r) => r.value !== null))
const understood = computed(() =>
  draftFacts.value ? factRows(draftFacts.value, reference.value, t, lang.value).filter((r) => r.value !== null) : [],
)
const groups = computed(() =>
  questionGroups({
    result: result.value,
    error: matchError.value,
    facts: facts.value,
    confirmed: confirmed.value,
    reference: reference.value,
    t,
    te,
    lang: lang.value,
  }).map((g) => ({ ...g, questions: g.questions.map(digits) })),
)

/** Plain-text summary built from the current state only, for every outcome. */
const summaryText = computed(() => {
  const r = result.value
  if (!r && !matchError.value) return ''
  const ref = reference.value
  const record = r?.status === 'matched' ? r.record : null
  const khan = ref?.khans.find((k) => k.code === facts.value.khan_code)
  const status = record
    ? [t('result.source', { year: record.odc_year, id: record.odc_id })]
    : r?.status === 'outside_scope'
      ? [t('brief.outsideTitle'), ...r.reasons.map((x) => (te(`outsideReason.${x}`) ? t(`outsideReason.${x}`) : x)), t('brief.outside')]
      : r?.status === 'unresolved'
        ? [t('brief.unresolved')]
        : r
          ? [t(facts.value.one_building === false ? 'project.multi' : 'result.open')]
          : [t(`errors.${matchError.value}`)]
  return guidedSummary({
    title: record ? record.service_label[lang.value] : t('brief.questionsHeading'),
    description: described.value,
    record,
    status,
    facts: known.value,
    groups: groups.value,
    office: khan ? officeLines(khan, t, lang.value) : [],
    notes: (record?.source_notes ?? []).filter((n) => te(`sourceNote.${n.flag}`)).map((n) => t(`sourceNote.${n.flag}`)),
    directoryUrl: ref?.owso_contact,
    credits: [...(ref ? [t('sources.credit', { year: ref.odc_dataset_year })] : []), t('brief.madeWith')],
    have: havePapers.value,
    t,
    lang: lang.value,
  })
})

function openPreview() {
  copyState.value = 'idle'
  previewing.value = true
}

async function copySummary() {
  try {
    await navigator.clipboard.writeText(summaryText.value)
    copyState.value = 'copied'
  } catch {
    copyState.value = 'failed'
  }
}

const printPage = () => window.print()
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <AppHeader :page="page" @home="goHome" @open="openPage" @toggle-language="toggleLanguage" />
    <main :lang="lang" class="flex flex-1 flex-col print:block">
      <div v-if="referenceError" class="content-width pt-4 print:hidden">
        <AlertMessage tone="warning">{{ t(`errors.${referenceError}`) }}</AlertMessage>
      </div>

      <HowPage v-if="page === 'how'" @home="goHome" />
      <SourcesPage v-else-if="page === 'sources'" :reference="reference" @home="goHome" />

      <!-- Hidden, not removed, under the two pages above: a half-answered screen keeps its place. -->
      <div v-show="page === 'services'" class="flex flex-1 flex-col print:block">
        <!-- A short fade and lift between screens (none with "reduce motion"). -->
        <Transition name="screen" mode="out-in" @before-enter="scrollToTop" @after-enter="focusHeading">
          <DescribeStep v-if="screen === 'describe'" v-model="description" @submit="submitDescription" @questions="openQuestions('none')" @work="openWork" />

          <WorkStep v-else-if="screen === 'work'" @home="goHome" @choose="chooseWork" />

          <ChatStep
            v-else-if="screen === 'chat'"
            v-model:facts="facts"
            :description="described"
            :reading="reading"
            :understood="understood"
            :reference="reference"
            @home="goHome"
            @done="leaveQuestions(true)"
            @form="leaveQuestions(false)"
          />

          <ProjectStep
            v-else-if="screen === 'project'"
            :answers="answers"
            :crumb="crumb"
            :facts="facts"
            :reference="reference"
            :busy="checking"
            :focus="focus"
            @update:answers="setAnswers"
            @home="goHome"
            @back="go('work')"
            @next="leaveProject"
          />

          <SizeStep
            v-else-if="screen === 'size'"
            :answers="answers"
            :crumb="crumb"
            :facts="facts"
            :reference="reference"
            @update:answers="setAnswers"
            @home="goHome"
            @back="go('project')"
            @next="go('review')"
          />

          <ReviewStep
            v-else-if="screen === 'review'"
            v-model:confirmed="confirmed"
            :crumb="crumb"
            :rows="rows"
            :facts="facts"
            :busy="checking"
            @home="goHome"
            @back="go('size')"
            @edit="edit"
            @submit="lookup"
          />

          <ResultStep
            v-else
            v-model:have="havePapers"
            :crumb="crumb"
            :result="result"
            :error="matchError"
            :facts="facts"
            :fact-lines="known"
            :question-groups="groups"
            :reference="reference"
            @home="goHome"
            @edit="go('review')"
            @copy="openPreview"
            @print="printPage"
            @start-over="startOver"
            @retry="lookup"
          />
        </Transition>
      </div>
    </main>
    <AppFooter @open="openPage" />
    <CopyPreview v-if="previewing" :text="summaryText" :state="copyState" @copy="copySummary" @close="previewing = false" />
  </div>
</template>
