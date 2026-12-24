<script setup lang="ts">
// Names the service the citizen probably needs, before every question is answered.
// A name only: documents, fee and record come from /api/match after the confirmation.
import { useText } from '@/composables/useText'

defineProps<{ service: string }>()
const { t } = useText()
</script>

<template>
  <div class="rounded-xl bg-brand-50 px-4 py-3" data-testid="likely-service">
    <p>{{ t('chat.likely') }} <strong class="text-ink">{{ service }}</strong></p>
    <p class="mt-1 text-[15px] text-muted">{{ t('chat.likelyNext') }}</p>
  </div>
</template>
