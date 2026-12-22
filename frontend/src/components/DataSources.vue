<script setup lang="ts">
// Where the data comes from, with its licence credit. On paper it also says who made the page.
import { useGuidedText } from '@/composables/useGuidedText'
import type { Reference } from '@/types/reference'

defineProps<{ reference: Reference }>()
const { t } = useGuidedText()
const link = 'inline-flex min-h-11 items-center'
</script>

<template>
  <section data-testid="sources" class="flex flex-col gap-1">
    <h2 class="text-[17px] leading-snug font-bold print:hidden">{{ t('guided.sources') }}</h2>
    <p class="text-[15px] text-slate-600">{{ t('guided.sourcesNote', { year: reference.odc_dataset_year }) }}</p>
    <div class="flex flex-wrap gap-x-5 font-semibold text-brand-700 underline print:hidden">
      <a :href="reference.sources.services" target="_blank" rel="noopener" :class="link">{{ t('guided.servicesData') }}</a>
      <a :href="reference.sources.offices" target="_blank" rel="noopener" :class="link">{{ t('guided.officesData') }}</a>
      <a :href="reference.owso_contact" target="_blank" rel="noopener" :class="link">{{ t('brief.directory') }}</a>
    </div>
  </section>
</template>
