<script setup lang="ts">
// The One Window office of the chosen khan, as ODC lists it. A value ODC does
// not have is said to be missing, never filled in.
import { computed } from 'vue'
import { useGuidedText } from '@/composables/useGuidedText'
import type { Reference } from '@/types/reference'
import { officeMapUrl } from '@/utils/guidedSummary'

const props = defineProps<{
  /** null: the citizen has not chosen one yet. */
  khan: Reference['khans'][number] | null
  directoryUrl: string | undefined
}>()
const { t, lang, digits } = useGuidedText()
const office = computed(() => props.khan?.office ?? null)
const mapUrl = computed(() => officeMapUrl(office.value))
const link = 'inline-flex min-h-11 items-center font-semibold text-navy-800 underline'
</script>

<template>
  <section
    data-testid="office"
    class="flex break-inside-avoid flex-col gap-1.5 rounded-lg border-l-4 border-navy-800 bg-mist-100 px-5 py-4 print:gap-0.5 print:border print:border-l-4 print:py-2"
  >
    <h2 class="text-[15px] text-slate-600">{{ t('guided.office.title') }}</h2>
    <strong v-if="khan" class="text-[22px] leading-normal text-navy-800 sm:text-2xl">{{ t('guided.office.name', { khan: khan[lang] }) }}</strong>
    <template v-if="office">
      <p>{{ digits(office.address[lang]) }}</p>
      <div v-if="office.phones.length" class="flex flex-wrap gap-x-5">
        <a v-for="p in office.phones" :key="p" :href="`tel:${p.replace(/\s/g, '')}`" :class="link" class="whitespace-nowrap">{{ digits(p) }}</a>
      </div>
      <p v-if="office.hours" class="text-[15px]">{{ t('guided.office.hours', { hours: office.hours[lang] }) }}</p>
      <a v-if="mapUrl" :href="mapUrl" target="_blank" rel="noopener noreferrer" :class="link" class="self-start print:hidden">{{ t('guided.office.map') }}</a>
    </template>
    <p class="text-[15px] " :class="{ 'text-slate-600': khan, 'mt-1 border-t border-slate-300 pt-2.5 print:mt-0 print:border-0 print:pt-0': office }">
      {{ t(!khan ? 'guided.office.choose' : !office ? 'guided.office.none' : office.phones.length ? 'guided.office.age' : 'guided.office.ageNoPhone') }}
    </p>
    <a v-if="directoryUrl && !office?.phones.length" :href="directoryUrl" target="_blank" rel="noopener" :class="link" class="self-start">{{ t('brief.directory') }}</a>
  </section>
</template>
