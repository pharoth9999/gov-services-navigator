<script setup lang="ts">
// "Your project": the answers so far, beside the form (under it on a phone).
import { computed } from 'vue'
import { useText } from '@/composables/useText'
import type { Facts } from '@/types/match'
import type { Reference } from '@/types/reference'
import { homeLabel, khanLabel, storeysLabel } from '@/utils/brief'

const props = defineProps<{ facts: Facts; reference: Reference | null }>()
const { t, lang } = useText()
const rows = computed(() => [
  { key: 'khan', value: khanLabel(props.facts, props.reference, t, lang.value) },
  { key: 'action', value: props.facts.action && t(`action.${props.facts.action}`) },
  { key: 'home', value: homeLabel(props.facts, props.reference, t, lang.value) },
  { key: 'storeys', value: props.facts.storeys === null ? null : storeysLabel(props.facts.storeys, t) },
])
</script>

<template>
  <aside class="h-fit rounded-xl bg-brand-50 px-5 pt-5 pb-4" data-testid="project-card">
    <h2 class="text-lg font-bold sm:text-xl">{{ t('summary.heading') }}</h2>
    <dl class="mt-1.5 divide-y divide-line">
      <div v-for="r in rows" :key="r.key" class="flex items-baseline justify-between gap-4 py-3">
        <dt class="shrink-0 text-[15px] text-muted">{{ t(`summary.${r.key}`) }}</dt>
        <dd class="text-right" :class="r.value ? 'font-bold' : 'text-muted'">{{ r.value ?? t('summary.open') }}</dd>
      </div>
    </dl>
  </aside>
</template>
