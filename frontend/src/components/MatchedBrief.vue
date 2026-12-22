<script setup lang="ts">
// The brief after the chat for one match: office, steps with papers, questions, facts.
import AlertMessage from '@/components/AlertMessage.vue'
import KnownFacts from '@/components/KnownFacts.vue'
import OfficeCard from '@/components/OfficeCard.vue'
import ResultSteps from '@/components/ResultSteps.vue'
import { useGuidedText } from '@/composables/useGuidedText'
import type { MatchedRecord } from '@/types/match'
import type { Reference } from '@/types/reference'
import type { FactLine } from '@/utils/brief'

// A match needs every fact confirmed, so the facts shown here are the confirmed ones.
defineProps<{
  record: MatchedRecord
  khan: Reference['khans'][number] | null
  facts: FactLine[]
  directoryUrl: string | undefined
}>()
const have = defineModel<string[]>('have', { required: true })

const { t, lang, digits } = useGuidedText()
</script>

<template>
  <article class="flex flex-col gap-5 print:gap-2.5">
    <AlertMessage tone="notice">{{ digits(record.notice[lang]) }}</AlertMessage>
    <OfficeCard v-if="khan" :khan="khan" :directory-url="directoryUrl" />
    <KnownFacts :facts="facts" :matched="true" />
    <ResultSteps v-model:have="have" :record="record" :khan="khan" :directory-url="directoryUrl" />

    <section class="flex break-inside-avoid flex-col gap-2.5 print:gap-1">
      <h2 class="text-[19px] leading-snug font-bold">{{ t('brief.questions') }}</h2>
      <ul class="flex list-disc flex-col gap-2 pl-5.5 print:gap-0.5">
        <li>{{ digits(record.office_question[lang]) }}</li>
        <li>{{ digits(record.common_office_question[lang]) }}</li>
      </ul>
    </section>
  </article>
</template>
