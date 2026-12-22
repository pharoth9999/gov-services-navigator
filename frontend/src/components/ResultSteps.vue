<script setup lang="ts">
// The numbered steps of a match with their papers and source notes. Shared by
// the guided form's result and the brief after the chat.
import { computed } from 'vue'
import StepCard from '@/components/StepCard.vue'
import { useGuidedText } from '@/composables/useGuidedText'
import { useOpenListsForPrint } from '@/composables/useOpenListsForPrint'
import type { MatchedRecord } from '@/types/match'
import type { Reference } from '@/types/reference'
import { resultSteps } from '@/utils/guidedSummary'

const props = defineProps<{ record: MatchedRecord; khan: Reference['khans'][number] | null; directoryUrl: string | undefined }>()
/** Keys of the papers the citizen ticked. */
const have = defineModel<string[]>('have', { required: true })

const { t, te, lang } = useGuidedText()
useOpenListsForPrint()
const steps = computed(() => resultSteps(props.record, t, lang.value))
const officeName = computed(() => t('guided.office.name', { khan: (props.khan ?? props.record.khan)[lang.value] }))
</script>

<template>
  <p v-if="record.related.length">{{ t('guided.order') }}</p>
  <ol class="flex flex-col gap-4 print:gap-2.5">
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
      :directory-url="directoryUrl"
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
</template>
