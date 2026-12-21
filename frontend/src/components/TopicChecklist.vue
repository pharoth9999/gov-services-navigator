<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Bilingual, Lang } from '@/types/common'
import type { TopicChoice } from '@/types/match'

// A tick records the citizen's own choice only. It never verifies a document.
defineProps<{ topics: Array<{ key: string } & Bilingual> }>()
const choices = defineModel<Record<string, TopicChoice>>({ required: true })

const { t, locale } = useI18n()
const lang = computed(() => locale.value as Lang)
const options: TopicChoice[] = ['ask', 'have', 'need']

function set(key: string, value: TopicChoice) {
  choices.value = { ...choices.value, [key]: value }
}
</script>

<template>
  <ul class="divide-y divide-gray-200">
    <li v-for="topic in topics" :key="topic.key" class="flex flex-wrap items-center justify-between gap-2 py-2">
      <span>{{ topic[lang] }}</span>
      <select
        class="min-h-11 rounded-md border border-gray-400 bg-white px-2"
        :aria-label="topic[lang]"
        :value="choices[topic.key] ?? 'ask'"
        @change="set(topic.key, ($event.target as HTMLSelectElement).value as TopicChoice)"
      >
        <option v-for="o in options" :key="o" :value="o">{{ t(`topic.${o}`) }}</option>
      </select>
    </li>
  </ul>
</template>
