<script setup lang="ts">
// The One Window office of the chosen khan, as ODC lists it: address, phones and
// hours always shown, on screen and on paper. A value ODC does not have is said
// to be missing, never filled in.
import { computed } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { useText } from '@/composables/useText'
import type { Reference } from '@/types/reference'
import { officeMapUrl } from '@/utils/guidedSummary'

const props = defineProps<{
  /** null: the citizen has not chosen one yet. */
  khan: Reference['khans'][number] | null
  directoryUrl: string | undefined
}>()
const { t, lang, digits } = useText()
const office = computed(() => props.khan?.office ?? null)
const mapUrl = computed(() => officeMapUrl(office.value))
</script>

<template>
  <div data-testid="office" class="break-inside-avoid">
    <section v-if="khan" aria-labelledby="office-title">
      <h3 id="office-title" class="flex min-h-11 items-center gap-3 font-bold text-brand-600 sm:text-[17px]">
        <AppIcon name="pin" :size="22" />{{ t('result.office', { khan: khan[lang] }) }}
      </h3>
      <div class="flex flex-col gap-1 pt-1 pb-3 sm:pl-8.5 print:pb-0">
        <strong>{{ t('office.name', { khan: khan[lang] }) }}</strong>
        <template v-if="office">
          <p>{{ digits(office.address[lang]) }}</p>
          <p v-if="office.phones.length" class="flex flex-wrap gap-x-5">
            <a v-for="p in office.phones" :key="p" :href="`tel:${p.replace(/\s/g, '')}`" class="action-link whitespace-nowrap">{{ digits(p) }}</a>
          </p>
          <p v-if="office.hours">{{ t('office.hours', { hours: office.hours[lang] }) }}</p>
          <a v-if="mapUrl" :href="mapUrl" target="_blank" rel="noopener noreferrer" class="action-link self-start print:hidden">
            <AppIcon name="map" :size="20" />
            <span>{{ t('office.map') }}</span>
          </a>
        </template>
        <p class="text-[15px] text-muted">{{ t(!office ? 'office.none' : office.phones.length ? 'office.age' : 'office.ageNoPhone') }}</p>
      </div>
    </section>
    <p v-else>{{ t('office.choose') }}</p>
    <a v-if="directoryUrl && !office?.phones.length" :href="directoryUrl" target="_blank" rel="noopener" class="action-link">{{ t('brief.directory') }}</a>
  </div>
</template>
