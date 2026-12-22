<script setup lang="ts">
// The One Window office of the chosen khan, as ODC lists it. A value ODC does
// not have is said to be missing, never filled in.
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Lang } from '@/types/common'
import type { Reference } from '@/types/reference'

const props = defineProps<{ khan: Reference['khans'][number]; directoryUrl: string | undefined }>()
const { t, locale } = useI18n()
const lang = computed(() => locale.value as Lang)
const office = computed(() => props.khan.office)
const mapUrl = computed(() => {
  const o = office.value
  return o && o.lat !== null && o.lng !== null
    ? `https://www.google.com/maps/search/?api=1&query=${o.lat},${o.lng}`
    : null
})
const link = 'inline-flex min-h-11 items-center font-semibold underline'
</script>

<template>
  <section
    data-testid="office"
    class="flex flex-col gap-2 rounded-lg bg-brand-800 px-5 py-4 text-white print:border print:border-slate-500 print:bg-white print:text-black"
  >
    <h2 class="text-[15px] font-medium">{{ t('guided.office.title') }}</h2>
    <strong class="text-xl leading-normal">{{ t('guided.office.name', { khan: khan[lang] }) }}</strong>
    <template v-if="office">
      <p>{{ office.address[lang] }}</p>
      <div v-if="office.phones.length" class="flex flex-wrap gap-x-5">
        <a v-for="p in office.phones" :key="p" :href="`tel:${p.replace(/\s/g, '')}`" :class="link" class="whitespace-nowrap">{{ p }}</a>
      </div>
      <p v-if="office.hours" class="text-[15px]">{{ t('guided.office.hours', { hours: office.hours[lang] }) }}</p>
      <a v-if="mapUrl" :href="mapUrl" target="_blank" rel="noopener noreferrer" :class="link" class="self-start print:hidden">{{ t('guided.office.map') }}</a>
    </template>
    <p class="text-[15px]" :class="{ 'border-t border-white/40 pt-2.5': office }">
      {{ t(!office ? 'guided.office.none' : office.phones.length ? 'guided.office.age' : 'guided.office.ageNoPhone') }}
    </p>
    <a v-if="directoryUrl && !office?.phones.length" :href="directoryUrl" target="_blank" rel="noopener" :class="link" class="self-start">{{ t('brief.directory') }}</a>
  </section>
</template>
