<script setup lang="ts">
// One numbered question of the guided form.
import { useGuidedText } from '@/composables/useGuidedText'

defineProps<{ number: number; label: string; hint?: string }>()
const { digits } = useGuidedText()
</script>

<template>
  <fieldset class="min-w-0">
    <legend class="flex items-start gap-2.5">
      <span aria-hidden="true" class="flex size-7 shrink-0 items-center justify-center rounded-full bg-navy-800 text-sm leading-none font-bold text-white">{{ digits(number) }}</span>
      <span class="text-[17px] leading-relaxed font-bold">{{ label }}</span>
    </legend>
    <div class="flex flex-col gap-2 pt-3">
      <p v-if="hint" class="text-[15px] text-slate-600">{{ hint }}</p>
      <slot />
    </div>
  </fieldset>
</template>
