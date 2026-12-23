<script setup lang="ts">
// Reusable labelled <select>. `null` is the "not answered" value.
import AppIcon, { type IconName } from '@/components/AppIcon.vue'

export interface SelectOption {
  value: string
  label: string
}

defineProps<{
  /** Read by screen readers. The question itself is already on screen. */
  label: string
  options: SelectOption[]
  placeholder: string
  icon?: IconName
}>()

const model = defineModel<string | null>({ required: true })

function onChange(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  model.value = value === '' ? null : value
}
</script>

<template>
  <span class="relative block">
    <AppIcon v-if="icon" :name="icon" :size="20" class="pointer-events-none absolute top-1/2 left-6 -translate-y-1/2 text-brand-600" />
    <select
      :aria-label="label"
      class="block min-h-16 w-full appearance-none rounded-[10px] border border-brand-600 bg-white py-2 pr-14 text-lg"
      :class="[icon ? 'pl-16' : 'pl-5', { 'font-bold': model !== null }]"
      :value="model ?? ''"
      @change="onChange"
    >
      <option value="">{{ placeholder }}</option>
      <option v-for="opt in options" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
    </select>
    <AppIcon name="chevron" :size="20" class="pointer-events-none absolute top-1/2 right-7 -translate-y-1/2 text-brand-600" />
  </span>
</template>
