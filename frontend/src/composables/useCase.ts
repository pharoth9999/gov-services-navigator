// The citizen's case: every answer, the result, and the steps between screens.
// App.vue creates it once and the views share it with useCase(). It is the only
// place that calls services. Case data lives in memory only: no URL params,
// browser storage or analytics, so a refresh starts again.
import { computed, inject, onMounted, provide, ref, shallowRef, type InjectionKey } from 'vue'
import { useRouter, type RouteLocationNormalized } from 'vue-router'
import type { ReadingState } from '@/components/ChatStep.vue'
import { useText } from '@/composables/useText'
import { toApiError } from '@/services/api'
import { extractService } from '@/services/extractService'
import { matchService } from '@/services/matchService'
import { referenceService } from '@/services/referenceService'
import type { ApiErrorKind } from '@/types/api'
import type { AreaRange, Facts, MatchResult } from '@/types/match'
import type { Reference } from '@/types/reference'
import { factRows, openFields, questionGroups, type FactKey, type OpenField } from '@/utils/brief'
import { candidateLines } from '@/utils/candidates'
import type { ChatStep } from '@/utils/chatSteps'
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

/** The screens of a case, by route name. */
type Screen = 'home' | 'work' | 'questions' | 'project' | 'size' | 'review' | 'result'

const KEY: InjectionKey<ReturnType<typeof createCase>> = Symbol('case')

/** For App.vue only. */
export function provideCase() {
  const shared = createCase()
  provide(KEY, shared)
  return shared
}
export function useCase() {
  const shared = inject(KEY)
  if (!shared) throw new Error('useCase() needs provideCase() in App.vue')
  return shared
}

function createCase() {
  const { t, te, lang, digits } = useText()
  const router = useRouter()

  const reference = ref<Reference | null>(null)
  const referenceError = ref<ApiErrorKind | null>(null)

  /** False until the citizen begins, and again after a refresh or Start over. */
  const started = ref(false)
  /** What is in the box on the home screen, and the text that was sent from it. */
  const description = ref('')
  const described = ref('')
  const reading = ref<ReadingState>('none')
  /** What the reader understood, kept apart so the chat can show it as its reply. */
  const draftFacts = ref<Facts | null>(null)
  /** Questions put to the citizen one at a time, so coming back does not repeat them. */
  const asked = ref<ReadonlySet<ChatStep>>(new Set())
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
  /** Every edit goes through here: it invalidates the result. */
  function setFacts(next: Facts) {
    facts.value = next
    dropResult()
  }
  function setAnswers(next: GuidedAnswers) {
    answers.value = next
    setFacts(toFacts(next))
    formIsBehind = false
  }
  /** Set when the one-at-a-time questions changed facts that `answers` does not have yet. */
  let formIsBehind = false
  function setFactsFromQuestions(next: Facts) {
    setFacts(next)
    formIsBehind = true
  }

  // --- Moving between screens ---------------------------------------------------

  const go = (name: Screen) => router.push({ name })
  /** For "Back" and "Edit": uses the browser's own Back when that leads there, so its history stays short. */
  function goBack(name: Screen) {
    if (router.options.history.state.back === router.resolve({ name }).path) router.back()
    else void go(name)
  }

  /** A step without the answers it builds on (after a refresh, or Forward after an edit) has nothing to show. */
  function missingStep(name: unknown): Screen | null {
    if (name !== 'project' && name !== 'size' && name !== 'review' && name !== 'result') return null
    if (!started.value) return 'work'
    if (name !== 'project' && !result.value && !matchError.value && unansweredProject(answers.value).length) return 'project'
    if (name === 'result' && !result.value && !matchError.value) return 'review'
    return null
  }

  /** Runs before every change of screen, also the browser's Back and Forward. */
  function beforeScreen(to: RouteLocationNormalized, from: RouteLocationNormalized) {
    // The khans may have failed to load earlier; every screen after home needs them.
    if (from.matched.length && !reference.value) void loadReference()
    // Leaving a screen gives up what it was waiting for: a late answer must not pull the citizen back.
    if (checking.value) {
      requestSeq++
      checking.value = false
    }
    if (!to.meta.info && to.name !== 'questions') {
      extractSeq++
      if (reading.value === 'pending') reading.value = 'none'
      // What was answered one at a time also counts in the form.
      if (formIsBehind) setAnswers(answersFromFacts(facts.value, to.name === 'review'))
    }
    if (to.name === 'home') editing = false
    const step = missingStep(to.name)
    return step ? { name: step, replace: true } : true
  }
  // App.vue sets this up right after the router is installed, before the first address is checked.
  router.beforeEach(beforeScreen)

  /** The question to put the keyboard on when the citizen comes back to change one. */
  const focus = ref<ProjectQuestion | null>(null)
  /** Set by "Edit": once that change is made, go back to the review. */
  let editing = false

  const crumb = computed(() => (facts.value.action ? t(`action.${facts.value.action}`) : t('home.serviceShort')))

  // --- Guided questions -----------------------------------------------------------

  /**
   * Opens the questions at once, then asks the reader to draft fields from the text.
   * A draft is checked again here (toDraft); anything else, such as a
   * 503, counts as "could not read" and every question is asked.
   * Drafted facts are only suggestions: the citizen confirms everything at the end.
   */
  async function submitDescription() {
    described.value = description.value
    // Like a chat app, the box empties once the words are sent; the chat keeps them in `described`.
    description.value = ''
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
      setFactsFromQuestions({ ...draftFacts.value })
    }
    reading.value = !draft ? 'failed' : draftHasFacts(draft) ? 'understood' : 'nothing'
  }

  function openQuestions(state: 'none' | 'pending'): number {
    if (state === 'none') described.value = ''
    setAnswers(blankAnswers())
    asked.value = new Set()
    draftFacts.value = null
    reading.value = state
    editing = false
    started.value = true
    void go('questions')
    return ++extractSeq
  }

  /** Every question was asked. The review takes this place in the history: there is nothing to go back to. */
  const finishQuestions = () => router.replace({ name: 'review' })

  // --- The form ---------------------------------------------------------------------

  function openWork() {
    described.value = ''
    void go('work')
  }
  function chooseWork(action: string) {
    started.value = true
    setAnswers({ ...answers.value, action })
    afterEdit('project')
  }

  /** Back to the review after an edit, unless that edit opened another question. */
  function afterEdit(next: Screen) {
    const complete = unansweredProject(answers.value).length === 0 && isSizeAnswered(answers.value)
    if (editing && complete) return goBack('review')
    focus.value = null
    void go(next)
  }

  /** Step 2 is complete: on to the review, or back to it after an edit. */
  const leaveSize = () => (editing ? goBack('review') : void go('review'))

  async function leaveProject() {
    // Something the pilot may not cover: tell the citizen now, not after the last step.
    if (mayBeOutside(answers.value)) {
      if (!(await runMatch())) return
      if (result.value?.status === 'outside_scope') return void go('result')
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
    if (key === 'action') return void go('work')
    // The number of floors is asked in step 1, the area in step 2.
    if (key === 'size') {
      if (typeof answers.value.storeys === 'number') return void go('size')
      focus.value = 'storeys'
    } else focus.value = key === 'home_type' && facts.value.home_type ? 'oneBuilding' : EDIT_AT[key]
    void go('project')
  }

  const PROVIDE_AT: Partial<Record<OpenField, ProjectQuestion>> = {
    khan_code: 'khan',
    home_type: 'home',
    storeys: 'storeys',
    one_building: 'oneBuilding',
    residential_only: 'homeOnly',
    basement: 'basement',
  }
  /**
   * From the review straight to one missing answer. Unlike edit('size'), the area opens the
   * size step also when the floors are not known: that answer must not wait for the other.
   */
  function provide(field: OpenField) {
    editing = true
    focus.value = PROVIDE_AT[field] ?? null
    void go(field === 'action' ? 'work' : field === 'area_m2' || field === 'area_basis' || field === 'area_range' ? 'size' : 'project')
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
    if (await runMatch()) void go('result')
  }

  async function selectAreaRange(range: AreaRange) {
    if (checking.value || result.value?.status !== 'needs_clarification') return
    if (!result.value.candidates?.some(c => c.home_type === facts.value.home_type &&
      c.min_exclusive_m2 === range.min_exclusive_m2 && c.max_inclusive_m2 === range.max_inclusive_m2)) return
    setAnswers({ ...answersFromFacts(facts.value, true), areaMode: 'range', areaRange: range, total: '', otherArea: null })
    if (openFields(facts.value, true).length === 0) {
      void go('review')
      return
    }
    await lookup()
  }

  function startOver() {
    description.value = ''
    described.value = ''
    reading.value = 'none'
    draftFacts.value = null
    asked.value = new Set()
    setAnswers(blankAnswers())
    started.value = false
    void go('home')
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
    const record = r?.status === 'matched' || r?.status === 'estimated' ? r.record : null
    const khan = ref?.khans.find((k) => k.code === facts.value.khan_code)
    const status = record
      ? [...(r?.status === 'estimated' ? [t('result.estimatedNotice')] : []), t('result.source', { year: record.odc_year, id: record.odc_id })]
      : r?.status === 'outside_scope'
        ? [t('brief.outsideTitle'), ...r.reasons.map((x) => (te(`outsideReason.${x}`) ? t(`outsideReason.${x}`) : x)), t('brief.outside')]
        : r?.status === 'unresolved'
          ? [t('brief.unresolved')]
          : r
            ? [t(facts.value.one_building === false ? 'project.multi' : 'result.open')]
            : [t(`errors.${matchError.value}`)]
    const possible = matchError.value ? [] : candidateLines(r, t, lang.value)
    return guidedSummary({
      title: record ? record.service_label[lang.value] : t('brief.questionsHeading'),
      description: described.value,
      record,
      status: possible.length
        ? [...status, '', t('result.candidateHeading'), t('result.candidateNote'), ...possible.map((line) => `- ${line}`)]
        : status,
      facts: known.value,
      groups: groups.value,
      office: khan ? officeLines(khan, t, lang.value) : [],
      notes: (record?.source_notes ?? []).filter((n) => te(`sourceNote.${n.flag}`)).map((n) => t(`sourceNote.${n.flag}`)),
      directoryUrl: ref?.owso_contact,
      officialUrl: ref?.owso_home,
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

  return {
    reference, referenceError,
    description, described, reading, asked, facts, answers, confirmed, result, matchError, checking, havePapers,
    copyState, previewing, summaryText, focus, crumb, rows, known, understood, groups,
    go, goBack, submitDescription, openQuestions, setFactsFromQuestions, finishQuestions,
    openWork, chooseWork, setAnswers, leaveProject, leaveSize, edit, provide, lookup, selectAreaRange, openPreview, copySummary, startOver,
  }
}
