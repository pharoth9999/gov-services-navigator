<script setup lang="ts">
// Reusable checkbox with its label. With `value` it adds to a list, without it is on or off.
import AppIcon from '@/components/AppIcon.vue'

defineProps<{ label: string; value?: string }>()
const model = defineModel<boolean | string[]>({ required: true })
</script>

<template>
  <label class="flex min-h-11 items-start gap-3.5 py-2">
    <span class="relative mt-[0.2em] flex size-[21px] shrink-0 print:size-3.5">
      <input
        v-model="model"
        type="checkbox"
        :value="value"
        class="peer size-full appearance-none rounded-[5px] border border-field bg-white checked:border-brand-600 checked:bg-brand-600 print:rounded-[2px] print:checked:bg-white"
      />
      <AppIcon name="check" class="pointer-events-none absolute inset-0 hidden size-full p-0.5 text-white peer-checked:block print:text-black" />
    </span>
    <span class="min-w-0 flex-1">{{ label }}</span>
  </label>
</template>
