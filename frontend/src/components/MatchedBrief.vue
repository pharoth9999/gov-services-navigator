<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AlertMessage from '@/components/AlertMessage.vue'
import TopicChecklist from '@/components/TopicChecklist.vue'
import type { Lang } from '@/types/common'
import type { MatchedRecord, TopicChoice } from '@/types/match'

defineProps<{ record: MatchedRecord; directoryUrl: string | undefined }>()
const choices = defineModel<Record<string, TopicChoice>>('choices', { required: true })

const { t, te, locale } = useI18n()
const lang = computed(() => locale.value as Lang)
</script>

<template>
  <article>
    <AlertMessage tone="notice">{{ record.notice[lang] }}</AlertMessage>
    <h2 class="mt-4 text-xl font-semibold">{{ record.service_label[lang] }} · {{ record.khan[lang] }}</h2>

    <h3 class="mt-4 font-semibold">{{ t('brief.whyRecord') }}</h3>
    <p>
      {{ t('brief.reason', {
        service: record.service_label[lang],
        home: record.home_type_label[lang],
        min: record.min_exclusive_m2,
        max: record.max_inclusive_m2,
        total: record.total_m2,
      }) }}
    </p>

    <h3 class="mt-4 font-semibold">{{ t('brief.topics') }}</h3>
    <TopicChecklist v-model="choices" :topics="record.topics" />

    <h3 class="mt-4 font-semibold">{{ t('brief.questions') }}</h3>
    <ul class="list-disc pl-6">
      <li>{{ record.office_question[lang] }}</li>
      <li>{{ record.common_office_question[lang] }}</li>
    </ul>

    <p class="mt-4">
      {{ t('brief.firstContact') }}
      <a v-if="directoryUrl" :href="directoryUrl" target="_blank" rel="noopener" class="text-brand-700 underline">{{ t('brief.directory') }}</a>
    </p>

    <h3 class="mt-4 font-semibold">{{ t('brief.reference') }}</h3>
    <p>
      {{ t('brief.citation', { year: record.odc_year, id: record.odc_id }) }}
      <a
        v-if="record.sources.odc_en"
        :href="lang === 'km' ? record.sources.odc_km : record.sources.odc_en"
        target="_blank"
        rel="noopener"
        class="text-brand-700 underline"
      >{{ t('brief.sourceLink') }}</a>
    </p>
    <!-- Citizen-facing wording only; raw maintainer notes are never shown. -->
    <template v-for="note in record.source_notes" :key="note.flag">
      <p v-if="te(`sourceNote.${note.flag}`)" class="text-sm text-gray-700">{{ t(`sourceNote.${note.flag}`) }}</p>
    </template>
  </article>
</template>
