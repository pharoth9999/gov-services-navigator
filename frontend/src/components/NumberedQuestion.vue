<script setup lang="ts">
// One numbered question of the guided form. The number fills in once answered.
defineProps<{ number: number; label: string; answered: boolean; hint?: string }>()
</script>

<template>
  <fieldset class="min-w-0">
    <legend class="flex items-start gap-2.5">
      <span
        aria-hidden="true"
        class="flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-sm leading-none font-bold"
        :class="answered ? 'border-brand-800 bg-brand-800 text-white' : 'border-slate-500 bg-white text-slate-600'"
      >{{ number }}</span>
      <span class="text-[17px] leading-relaxed font-semibold">{{ label }}</span>
    </legend>
    <div class="flex flex-col gap-2 pt-2.5">
      <p v-if="hint" class="text-[15px] text-slate-600">{{ hint }}</p>
      <slot />
    </div>
  </fieldset>
</template>
