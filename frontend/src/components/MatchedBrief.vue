<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AlertMessage from '@/components/AlertMessage.vue'
import KnownFacts from '@/components/KnownFacts.vue'
import TopicChecklist from '@/components/TopicChecklist.vue'
import type { Lang } from '@/types/common'
import type { MatchedRecord, TopicChoice } from '@/types/match'
import type { FactLine } from '@/utils/brief'

// Section order follows the design (step 3, one match). A match needs every
// fact confirmed, so the facts shown here are the confirmed ones.
defineProps<{ record: MatchedRecord; facts: FactLine[]; directoryUrl: string | undefined }>()
const choices = defineModel<Record<string, TopicChoice>>('choices', { required: true })

const { t, te, locale } = useI18n()
const lang = computed(() => locale.value as Lang)
const h2 = 'text-[19px] leading-snug font-bold'
</script>

<template>
  <article class="flex flex-col gap-5">
    <AlertMessage tone="notice">{{ record.notice[lang] }}</AlertMessage>
    <p class="text-xl font-semibold">{{ record.service_label[lang] }} · {{ record.khan[lang] }}</p>

    <section class="flex flex-col gap-2.5">
      <h2 :class="h2">{{ t('brief.topics') }}</h2>
      <TopicChecklist v-model="choices" :topics="record.topics" />
    </section>

    <section class="flex flex-col gap-1">
      <h2 :class="h2">{{ t('brief.whereToGo') }}</h2>
      <p>{{ t('brief.firstContact') }}</p>
      <a v-if="directoryUrl" :href="directoryUrl" target="_blank" rel="noopener" class="inline-flex min-h-11 items-center font-semibold text-brand-700 underline">{{ t('brief.directory') }}</a>
    </section>

    <section class="flex flex-col gap-2.5">
      <h2 :class="h2">{{ t('brief.questions') }}</h2>
      <ul class="flex list-disc flex-col gap-2 pl-5.5">
        <li>{{ record.office_question[lang] }}</li>
        <li>{{ record.common_office_question[lang] }}</li>
      </ul>
    </section>

    <section class="flex flex-col gap-2.5">
      <h2 :class="h2">{{ t('brief.whyRecord') }}</h2>
      <p>
        {{ t('brief.reason', {
          service: record.service_label[lang],
          home: record.home_type_label[lang],
          min: record.min_exclusive_m2,
          max: record.max_inclusive_m2,
          total: record.total_m2,
        }) }}
      </p>
    </section>

    <KnownFacts :facts="facts" :matched="true" />

    <section class="flex flex-col gap-1">
      <h2 :class="h2">{{ t('brief.reference') }}</h2>
      <p>{{ t('brief.citation', { year: record.odc_year, id: record.odc_id }) }}</p>
      <a
        v-if="record.sources.odc_en"
        :href="lang === 'km' ? record.sources.odc_km : record.sources.odc_en"
        target="_blank"
        rel="noopener"
        class="inline-flex min-h-11 items-center font-semibold text-brand-700 underline"
      >{{ t('brief.sourceLink') }}</a>
      <!-- Citizen-facing wording only; raw maintainer notes are never shown. -->
      <template v-for="note in record.source_notes" :key="note.flag">
        <p v-if="te(`sourceNote.${note.flag}`)" class="text-sm text-slate-600">{{ t(`sourceNote.${note.flag}`) }}</p>
      </template>
    </section>
  </article>
</template>
