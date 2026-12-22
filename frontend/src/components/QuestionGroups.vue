<script setup lang="ts">
// Open questions by who can answer them. With designer or owner questions:
// "Still to find out" with a sub-heading per group. Office questions alone:
// one "Questions for the office" list.
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { QuestionGroup } from '@/utils/brief'

const props = defineProps<{ groups: QuestionGroup[] }>()
const { t } = useI18n()
const officeOnly = computed(() => props.groups.length === 1 && props.groups[0].who === 'office')
</script>

<template>
  <section v-if="groups.length" data-testid="question-groups" class="flex flex-col" :class="officeOnly ? 'gap-2.5' : 'gap-4'">
    <h2 class="text-[19px] leading-snug font-bold">{{ officeOnly ? t('brief.questions') : t('brief.stillToFind') }}</h2>
    <div v-for="g in groups" :key="g.who" :data-testid="`questions-${g.who}`" class="flex break-inside-avoid flex-col gap-1.5 print:gap-1">
      <h3 v-if="!officeOnly" class="text-[17px] leading-snug font-bold">{{ t(`answerer.${g.who}`) }}</h3>
      <ul class="flex list-disc flex-col gap-1.5 pl-5.5">
        <li v-for="q in g.questions" :key="q">{{ q }}</li>
      </ul>
    </div>
  </section>
</template>
