<script setup lang="ts">
// "What I know": the citizen's own answers. Unknown ones are simply absent.
import { useText } from '@/composables/useText'
import type { FactLine } from '@/utils/brief'

defineProps<{ facts: FactLine[] }>()
const { t } = useText()
</script>

<template>
  <section data-testid="known-facts" class="break-inside-avoid">
    <h2 class="section-title">{{ t('brief.knownFacts') }}</h2>
    <dl v-if="facts.length" class="mt-1 divide-y divide-line border-b border-line">
      <div v-for="f in facts" :key="f.key" class="flex justify-between gap-4 py-2.5 print:py-0.5">
        <dt class="shrink-0 text-muted">{{ f.label }}</dt>
        <dd class="text-right font-bold">
          {{ f.value }}
          <span v-if="f.note" class="block text-sm font-normal text-muted">{{ f.note }}</span>
        </dd>
      </div>
    </dl>
    <p v-else class="text-muted">{{ t('brief.noFacts') }}</p>
  </section>
</template>
