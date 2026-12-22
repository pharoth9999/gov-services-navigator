<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import AlertMessage from '@/components/AlertMessage.vue'
import BaseButton from '@/components/BaseButton.vue'
import KnownFacts from '@/components/KnownFacts.vue'
import MatchedBrief from '@/components/MatchedBrief.vue'
import QuestionGroups from '@/components/QuestionGroups.vue'
import type { ApiErrorKind } from '@/types/api'
import type { AreaBasis, MatchResult, TopicChoice } from '@/types/match'
import type { FactLine, QuestionGroup } from '@/utils/brief'

// Step 3, following the design's screens: one match, questions only, outside
// the pilot, no single reliable record, and service not reachable.
// Every outcome shows the citizen's facts; every outcome without a match shows
// who to ask what. A record ID, area band or topic checklist appears only inside MatchedBrief.
defineProps<{
  result: MatchResult | null
  error: ApiErrorKind | null
  facts: FactLine[]
  areaBasis: AreaBasis
  questionGroups: QuestionGroup[]
  description: string
  dataYear: number | undefined
  directoryUrl: string | undefined
  copyState: 'idle' | 'copied' | 'failed'
}>()
const emit = defineEmits<{ edit: []; copy: []; print: []; startOver: []; retry: [] }>()
const choices = defineModel<Record<string, TopicChoice>>('choices', { required: true })

const { t, te } = useI18n()
const h2 = 'text-[19px] leading-snug font-bold'
const steps = ['stepAskMissing', 'stepComeBack', 'stepNoPlans'] as const
</script>

<template>
  <section class="flex flex-col gap-5">
    <h1 class="text-[28px] leading-snug font-bold text-balance">
      {{ result?.status === 'matched' ? t('brief.heading') : t('brief.questionsHeading') }}
    </h1>

    <AlertMessage v-if="error" tone="warning">
      <span>{{ t(`errors.${error}`) }}</span>
      <BaseButton variant="secondary" class="print:hidden" @click="emit('retry')">{{ t('controls.retry') }}</BaseButton>
    </AlertMessage>
    <AlertMessage v-else-if="result?.status === 'outside_scope'" tone="info">
      <span>
        <strong>{{ t('brief.outsideTitle') }}</strong>
        <template v-for="r in result.reasons" :key="r"><br />{{ te(`outsideReason.${r}`) ? t(`outsideReason.${r}`) : r }}</template>
        <br />{{ t('brief.outside') }}
      </span>
    </AlertMessage>
    <AlertMessage v-else-if="result?.status === 'unresolved'" tone="warning">
      <span>{{ t('brief.unresolved') }}</span>
    </AlertMessage>

    <!-- The citizen's own words, never translated. -->
    <p v-if="description && (result || error)" class="text-xl font-semibold text-pretty">{{ description }}</p>

    <MatchedBrief
      v-if="result?.status === 'matched'"
      v-model:choices="choices"
      :record="result.record"
      :facts="facts"
      :directory-url="directoryUrl"
    />

    <template v-else-if="result || error">
      <template v-if="result?.status === 'needs_clarification'">
        <section v-if="areaBasis === 'plot'" class="flex flex-col gap-2.5" data-testid="why-no-match">
          <h2 :class="h2">{{ t('brief.whyNoMatch') }}</h2>
          <p>{{ t('brief.plotNotFloor') }}</p>
        </section>
        <section class="flex flex-col gap-2.5">
          <h2 :class="h2">{{ t('brief.stepsHeading') }}</h2>
          <ol class="flex flex-col gap-3">
            <li v-for="(step, i) in steps" :key="step" class="flex items-start gap-3">
              <span
                aria-hidden="true"
                class="flex size-7.5 shrink-0 items-center justify-center rounded-full border-2 border-brand-600 text-sm leading-none font-bold text-brand-700"
              >{{ i + 1 }}</span>
              <span class="pt-0.5">{{ t(`brief.${step}`) }}</span>
            </li>
          </ol>
        </section>
      </template>

      <KnownFacts :facts="facts" :matched="false" />
      <QuestionGroups :groups="questionGroups" />

      <section class="flex flex-col gap-1">
        <h2 :class="h2">{{ t('brief.whereToGo') }}</h2>
        <p>{{ t('brief.firstContact') }}</p>
        <a v-if="directoryUrl" :href="directoryUrl" target="_blank" rel="noopener" class="inline-flex min-h-11 items-center font-semibold text-brand-700 underline">{{ t('brief.directory') }}</a>
      </section>
    </template>

    <p v-if="dataYear && (result || error)" class="text-sm text-slate-600">{{ t('brief.dataCredit', { year: dataYear }) }}</p>

    <p v-if="copyState !== 'idle'" class="text-sm" role="status">
      {{ copyState === 'copied' ? t('controls.copied') : t('controls.copyFailed') }}
    </p>

    <div class="flex flex-col gap-2.5 print:hidden">
      <BaseButton class="w-full" @click="emit('print')">{{ t('controls.print') }}</BaseButton>
      <BaseButton variant="secondary" class="w-full" @click="emit('copy')">{{ t('controls.copy') }}</BaseButton>
      <BaseButton variant="secondary" class="w-full" @click="emit('edit')">{{ t('controls.edit') }}</BaseButton>
      <BaseButton variant="link" class="w-full" @click="emit('startOver')">{{ t('controls.startOver') }}</BaseButton>
    </div>
  </section>
</template>
