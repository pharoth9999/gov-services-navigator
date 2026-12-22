<script setup lang="ts">
// The citizen's own answers as label / value rows. Unknown answers are simply absent.
// "Your facts" with a match (every fact confirmed), "What I know" otherwise.
import { useI18n } from 'vue-i18n'
import type { FactLine } from '@/utils/brief'

defineProps<{ facts: FactLine[]; matched: boolean }>()
const { t } = useI18n()
</script>

<template>
  <section data-testid="known-facts" class="flex break-inside-avoid flex-col gap-1">
    <h2 class="text-[19px] leading-snug font-bold">{{ matched ? t('brief.confirmedFacts') : t('brief.knownFacts') }}</h2>
    <dl v-if="facts.length" class="flex flex-col print:grid print:grid-cols-2 print:gap-x-8">
      <div v-for="f in facts" :key="f.key" class="flex justify-between gap-4 border-b border-slate-300 py-2 print:py-0.5">
        <dt class="text-slate-600">{{ f.label }}</dt>
        <dd class="text-right font-semibold">
          {{ f.value }}
          <span v-if="f.note" class="block text-sm font-normal text-slate-600">{{ f.note }}</span>
        </dd>
      </div>
    </dl>
    <p v-else class="text-slate-600">{{ t('brief.noFacts') }}</p>
  </section>
</template>
