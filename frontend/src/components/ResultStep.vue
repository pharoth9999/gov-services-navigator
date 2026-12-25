<script setup lang="ts">
// Step 4. With a match: the service, its papers, what to ask the officer and
// where. Without one: why, what is known, and the questions to take along.
// A record ID or a document list appears only for a confirmed server match.
import { computed } from 'vue'
import AlertMessage from '@/components/AlertMessage.vue'
import AppIcon from '@/components/AppIcon.vue'
import BaseButton from '@/components/BaseButton.vue'
import BreadcrumbTrail from '@/components/BreadcrumbTrail.vue'
import KnownFacts from '@/components/KnownFacts.vue'
import OfficeDetails from '@/components/OfficeDetails.vue'
import PaperList from '@/components/PaperList.vue'
import QuestionGroups from '@/components/QuestionGroups.vue'
import StepBar from '@/components/StepBar.vue'
import { useOpenListsForPrint } from '@/composables/useOpenListsForPrint'
import { useText } from '@/composables/useText'
import type { ApiErrorKind } from '@/types/api'
import type { AreaRange, Facts, MatchResult } from '@/types/match'
import type { Reference } from '@/types/reference'
import type { FactLine, QuestionGroup } from '@/utils/brief'
import { candidateLines } from '@/utils/candidates'
import { feeLines } from '@/utils/fee'
import { MATCH_QUESTIONS, resultSubtitle } from '@/utils/guidedSummary'

const props = defineProps<{
  busy?: boolean
  crumb: string
  result: MatchResult | null
  error: ApiErrorKind | null
  facts: Facts
  /** Known facts only. */
  factLines: FactLine[]
  questionGroups: QuestionGroup[]
  reference: Reference | null
}>()
const emit = defineEmits<{ edit: []; copy: []; print: []; startOver: []; retry: []; selectRange: [range: AreaRange] }>()
const have = defineModel<string[]>('have', { required: true })

const { t, te, lang, digits } = useText()
useOpenListsForPrint()

const record = computed(() => (props.result?.status === 'matched' || props.result?.status === 'estimated' ? props.result.record : null))
const state = computed(() => (props.error ? 'error' : (props.result?.status ?? 'error')))
const title = computed(() => record.value?.service_label[lang.value] ?? t('brief.questionsHeading'))
const khan = computed(() => props.reference?.khans.find((k) => k.code === props.facts.khan_code) ?? null)
const directoryUrl = computed(() => props.reference?.owso_contact)
const officialUrl = computed(() => props.reference?.owso_home)
/** Outside Phnom Penh no khan office applies, so only the directory is offered. */
const showOffice = computed(() => props.facts.khan_code !== 'outside_phnom_penh')
const officeQuestions = computed(() =>
  record.value ? MATCH_QUESTIONS.map((q) => t(q)) : (props.questionGroups.find((g) => g.who === 'office')?.questions ?? []),
)
const otherGroups = computed(() => props.questionGroups.filter((g) => g.who !== 'office'))
/** Possible while answers are missing: never shown as the citizen's match. */
const possible = computed(() => (props.error ? [] : candidateLines(props.result, t, lang.value)))
const areaOptions = computed(() => {
  if (props.error || props.result?.status !== 'needs_clarification' ||
      props.facts.area_range || (props.facts.area_m2 !== null && props.facts.area_basis === 'total') ||
      !props.facts.home_type || props.facts.one_building !== true) return []
  const ranges = new Map<string, AreaRange>()
  for (const c of props.result.candidates ?? []) {
    if (c.home_type !== props.facts.home_type) continue
    ranges.set(`${c.min_exclusive_m2}-${c.max_inclusive_m2}`, {
      min_exclusive_m2: c.min_exclusive_m2, max_inclusive_m2: c.max_inclusive_m2,
    })
  }
  return [...ranges.values()].sort((a, b) => a.min_exclusive_m2 - b.min_exclusive_m2)
})
</script>

<template>
  <section class="content-width flex-1 pt-5 pb-10 print:max-w-none print:p-0" :data-state="state">
    <BreadcrumbTrail :current="crumb" />
    <StepBar :current="4" />

    <div class="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
      <div>
        <h1 class="page-title sm:text-[34px]">{{ title }}</h1>
        <p v-if="record" class="mt-2 text-muted sm:text-[17px]">{{ resultSubtitle(record, facts, t, lang) }}</p>
      </div>
      <div class="flex items-center gap-8 print:hidden sm:gap-13">
        <BaseButton variant="link" @click="emit('copy')">{{ t('result.copy') }}</BaseButton>
        <BaseButton @click="emit('print')">{{ t('result.print') }}</BaseButton>
      </div>
    </div>

    <AlertMessage v-if="result?.status === 'estimated'" tone="caution" class="mt-5" data-testid="estimated-notice">{{ t('result.estimatedNotice') }}</AlertMessage>
    <AlertMessage v-if="record" tone="notice" class="mt-5 sm:text-[17px]">{{ t('result.source', { year: record.odc_year, id: record.odc_id }) }}</AlertMessage>
    <AlertMessage v-else-if="error" tone="warning" class="mt-5">
      <span>{{ t(`errors.${error}`) }}</span>
      <BaseButton variant="secondary" class="print:hidden" @click="emit('retry')">{{ t('controls.retry') }}</BaseButton>
    </AlertMessage>
    <AlertMessage v-else-if="result?.status === 'outside_scope'" tone="caution" class="mt-5" data-testid="outside-scope">
      <strong>{{ t('brief.outsideTitle') }}</strong>
      <p v-for="r in result.reasons" :key="r">{{ te(`outsideReason.${r}`) ? t(`outsideReason.${r}`) : r }}</p>
      <p>{{ t('brief.outside') }}</p>
    </AlertMessage>
    <AlertMessage v-else-if="result?.status === 'unresolved'" tone="warning" class="mt-5">{{ t('brief.unresolved') }}</AlertMessage>
    <AlertMessage v-else :tone="facts.one_building === false ? 'caution' : 'info'" class="mt-5" data-testid="why-no-match">
      <p>{{ t(facts.one_building === false ? 'project.multi' : 'result.open') }}</p>
      <p v-if="facts.area_basis === 'plot'">{{ t('brief.plotNotFloor') }}</p>
    </AlertMessage>

    <div class="mt-6 grid items-start gap-x-14 gap-y-8 lg:mt-8 lg:grid-cols-[minmax(0,537px)_minmax(0,481px)] lg:justify-between print:mt-3 print:block" data-testid="brief-body">
      <div class="flex min-w-0 flex-col gap-8 print:gap-3">
        <template v-if="record">
          <section data-testid="papers">
            <h2 class="section-title">{{ t('result.papers') }}</h2>
            <p class="mb-1 text-[15px] text-muted">{{ t('result.papersConfirm') }}</p>
            <PaperList v-model:have="have" :record-id="record.odc_id" :documents="record.documents" :topics="record.topics" />
            <!-- Citizen-facing wording only; raw maintainer notes are never shown. -->
            <template v-for="note in record.source_notes" :key="note.flag">
              <p v-if="te(`sourceNote.${note.flag}`)" class="mt-2 text-[15px] text-muted">{{ t(`sourceNote.${note.flag}`) }}</p>
            </template>
          </section>
          <!-- ODC's 2020 fee, never as today's price: the note says so and the office is asked. -->
          <section data-testid="fee" class="break-inside-avoid">
            <h2 class="section-title">{{ t('result.fee') }}</h2>
            <ul class="mt-2 flex flex-col gap-1 sm:text-[17px]">
              <li v-for="line in feeLines(record.fee, t, lang)" :key="line" class="font-bold" :class="{ 'font-normal': !record.fee }">{{ line }}</li>
            </ul>
            <p class="mt-2 text-[15px] text-muted">{{ t('result.feeNote') }}</p>
          </section>
          <details v-if="record.related.length" data-testid="related" class="group">
            <summary class="flex min-h-11 list-none items-center justify-between gap-4 pr-3 font-bold text-brand-600 [&::-webkit-details-marker]:hidden">
              {{ t('result.related') }}
              <AppIcon name="chevron" :size="20" class="transition-transform group-open:rotate-180 print:hidden" />
            </summary>
            <p class="mt-1 text-[15px] text-muted">{{ t('result.relatedNote') }}</p>
            <section v-for="r in record.related" :key="r.odc_id" class="mt-5 break-inside-avoid print:mt-2">
              <h3 class="text-lg font-bold">{{ r.service_label[lang] }}</h3>
              <p class="text-[15px] text-muted">{{ t('result.record', { year: record.odc_year, id: r.odc_id }) }}</p>
              <p class="mt-1 text-[15px]" data-testid="related-fee"><strong>{{ t('result.fee') }}:</strong> {{ feeLines(r.fee, t, lang).join(' · ') }}</p>
              <PaperList v-model:have="have" :record-id="r.odc_id" :documents="r.documents" :topics="r.topics" short />
            </section>
          </details>
        </template>
        <template v-else>
          <section v-if="possible.length" data-testid="possible-records">
            <h2 class="section-title">{{ t('result.candidateHeading') }}</h2>
            <p class="mt-1 text-[15px] text-muted">{{ t('result.candidateNote') }}</p>
            <ul class="mt-2 list-disc pl-5.5">
              <li v-for="line in possible" :key="line">{{ line }}</li>
            </ul>
          </section>
          <section v-if="areaOptions.length" class="rounded-xl border border-line p-4 print:hidden" data-testid="area-range-options">
            <h2 class="section-title">{{ t('result.rangeHeading') }}</h2>
            <p class="mt-2 text-muted">{{ t('result.rangeHint') }}</p>
            <div class="mt-3 flex flex-col gap-2">
              <button v-for="range in areaOptions" :key="`${range.min_exclusive_m2}-${range.max_inclusive_m2}`" type="button" :disabled="busy" class="rounded-lg border border-line p-3 text-left hover:bg-brand-50 disabled:opacity-50" @click="emit('selectRange', range)">
                {{ t('result.rangeOption', { min: range.min_exclusive_m2, max: range.max_inclusive_m2 }) }}
              </button>
            </div>
            <p class="mt-3 text-sm text-muted">{{ t('result.rangeUnknown') }}</p>
          </section>
          <QuestionGroups :groups="otherGroups" />
          <KnownFacts :facts="factLines" />
        </template>
      </div>

      <aside class="break-inside-avoid rounded-2xl bg-brand-50 px-5 pt-5 pb-7 sm:px-7 print:border print:px-3 print:py-2" data-testid="officer">
        <h2 class="text-xl leading-normal font-bold sm:text-[21px]">{{ t('result.questions') }}</h2>
        <ul class="mt-3 flex flex-col gap-3 sm:text-[17px] print:mt-1 print:gap-0.5">
          <li v-for="q in officeQuestions" :key="q">{{ digits(q) }}</li>
        </ul>
        <div class="mt-5 border-t border-line pt-3 print:mt-1.5 print:pt-1.5">
          <OfficeDetails v-if="showOffice" :khan="khan" :directory-url="directoryUrl" />
          <a v-else-if="directoryUrl" :href="directoryUrl" target="_blank" rel="noopener" class="action-link">{{ t('brief.directory') }}</a>
          <p v-if="officialUrl" class="mt-2 text-[15px]">
            <a :href="officialUrl" target="_blank" rel="noopener noreferrer" class="action-link">{{ t('result.officialServices') }}</a>
            <span class="hidden break-all print:block">{{ officialUrl }}</span>
            <span class="block text-muted">{{ t('result.officialServicesNote') }}</span>
          </p>
          <p class="mt-1.5 text-[15px] text-muted">{{ t('result.contactFirst') }}</p>
        </div>
      </aside>
    </div>

    <div class="mt-8 flex flex-wrap gap-x-10 border-t border-line pt-3 print:hidden">
      <BaseButton variant="link" @click="emit('edit')">{{ t('result.editAnswers') }}</BaseButton>
      <BaseButton variant="link" @click="emit('startOver')">{{ t('controls.startOver') }}</BaseButton>
    </div>
    <div class="hidden print:mt-3 print:block">
      <p v-if="reference">{{ t('sources.credit', { year: reference.odc_dataset_year }) }}</p>
      <p>{{ t('brief.madeWith') }}</p>
    </div>
  </section>
</template>
