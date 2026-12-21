<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AlertMessage from '@/components/AlertMessage.vue'
import BaseButton from '@/components/BaseButton.vue'
import MatchedBrief from '@/components/MatchedBrief.vue'
import type { ApiErrorKind } from '@/types/api'
import type { MatchResult, TopicChoice } from '@/types/match'

const props = defineProps<{
  result: MatchResult | null
  error: ApiErrorKind | null
  directoryUrl: string | undefined
  copyState: 'idle' | 'copied' | 'failed'
}>()
const emit = defineEmits<{ edit: []; copy: []; print: []; startOver: []; retry: [] }>()
const choices = defineModel<Record<string, TopicChoice>>('choices', { required: true })

const { t, te } = useI18n()

const openQuestions = computed(() => {
  const r = props.result
  if (r?.status !== 'needs_clarification') return []
  return [...r.invalid, ...r.fields].map((f) => (te(`field.${f}`) ? t(`field.${f}`) : f))
})
</script>

<template>
  <section>
    <h1 class="mb-2 text-2xl font-bold">{{ t('brief.heading') }}</h1>

    <AlertMessage v-if="error" tone="warning">
      {{ t(`errors.${error}`) }}
      <BaseButton variant="link" class="print:hidden" @click="emit('retry')">{{ t('controls.retry') }}</BaseButton>
    </AlertMessage>

    <MatchedBrief
      v-if="result?.status === 'matched'"
      v-model:choices="choices"
      :record="result.record"
      :directory-url="directoryUrl"
    />

    <template v-else-if="result?.status === 'needs_clarification'">
      <h3 class="mt-4 font-semibold">{{ t('brief.stillUnknown') }}</h3>
      <ul class="list-disc pl-6">
        <li v-for="q in openQuestions" :key="q">{{ q }}</li>
      </ul>
      <p class="mt-2">{{ t('brief.noMatchYet') }}</p>
    </template>

    <template v-else-if="result?.status === 'outside_scope'">
      <p>{{ t('brief.outside') }}</p>
      <ul class="list-disc pl-6">
        <li v-for="r in result.reasons" :key="r">{{ te(`outsideReason.${r}`) ? t(`outsideReason.${r}`) : r }}</li>
      </ul>
    </template>

    <p v-else-if="result?.status === 'unresolved'">{{ t('brief.unresolved') }}</p>

    <p v-if="result?.status !== 'matched' && directoryUrl" class="mt-3">
      <a :href="directoryUrl" target="_blank" rel="noopener" class="text-brand-700 underline">{{ t('brief.directory') }}</a>
    </p>

    <p v-if="copyState !== 'idle'" class="mt-3 text-sm" role="status">
      {{ copyState === 'copied' ? t('controls.copied') : t('controls.copyFailed') }}
    </p>

    <div class="mt-6 flex flex-wrap gap-2 print:hidden">
      <BaseButton variant="secondary" @click="emit('edit')">{{ t('controls.edit') }}</BaseButton>
      <BaseButton variant="secondary" @click="emit('copy')">{{ t('controls.copy') }}</BaseButton>
      <BaseButton variant="secondary" @click="emit('print')">{{ t('controls.print') }}</BaseButton>
      <BaseButton variant="secondary" @click="emit('startOver')">{{ t('controls.startOver') }}</BaseButton>
    </div>
  </section>
</template>
