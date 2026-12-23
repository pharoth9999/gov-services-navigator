<script setup lang="ts">
// Reusable message box with an icon, so meaning never rests on colour alone.
// `info`: neutral (e.g. outside the pilot). `warning`: a problem (announced as an alert).
// `notice`: the caution about the old record; looks like a warning but is not announced.
import AppIcon from '@/components/AppIcon.vue'

withDefaults(defineProps<{ tone?: 'info' | 'warning' | 'notice' }>(), { tone: 'info' })
</script>

<template>
  <div
    :role="tone === 'warning' ? 'alert' : undefined"
    class="flex gap-4 rounded-lg px-5 py-4 print:border print:px-3 print:py-1.5"
    :class="tone === 'info' ? 'bg-brand-50' : 'bg-warn-50 text-warn-700'"
  >
    <AppIcon name="info" :size="21" class="mt-[0.25em]" :class="tone === 'info' ? 'text-brand-600' : 'text-warn-600'" />
    <div class="flex min-w-0 flex-col items-start gap-2" :class="{ 'font-bold': tone === 'notice' }"><slot /></div>
  </div>
</template>
