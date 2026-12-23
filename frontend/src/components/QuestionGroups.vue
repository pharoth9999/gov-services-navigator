<script setup lang="ts">
// "Still to find out": open questions for the designer and the owner. The
// questions for the office have their own panel.
import { useText } from '@/composables/useText'
import type { QuestionGroup } from '@/utils/brief'

defineProps<{ groups: QuestionGroup[] }>()
const { t } = useText()
</script>

<template>
  <section v-if="groups.length" data-testid="question-groups" class="flex flex-col gap-4">
    <h2 class="section-title">{{ t('brief.stillToFind') }}</h2>
    <div v-for="g in groups" :key="g.who" :data-testid="`questions-${g.who}`" class="break-inside-avoid">
      <h3 class="font-bold">{{ t(`answerer.${g.who}`) }}</h3>
      <ul class="divide-y divide-line border-b border-line">
        <li v-for="q in g.questions" :key="q" class="py-2.5 print:py-1">{{ q }}</li>
      </ul>
    </div>
  </section>
</template>
