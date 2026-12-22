<script setup lang="ts">
// Reusable labelled <select>. `null` is the "not answered" value.
export interface SelectOption {
  value: string
  label: string
}

defineProps<{
  label: string
  options: SelectOption[]
  placeholder: string
  /** Keep the label for screen readers only, when the question is already on screen. */
  hideLabel?: boolean
}>()

const model = defineModel<string | null>({ required: true })

function onChange(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  model.value = value === '' ? null : value
}
</script>

<template>
  <label class="my-4 block">
    <span class="block font-medium" :class="{ 'sr-only': hideLabel }">{{ label }}</span>
    <select
      class="mt-1 block min-h-11 w-full rounded-md border border-gray-400 bg-white px-3 py-2"
      :value="model ?? ''"
      @change="onChange"
    >
      <option value="">{{ placeholder }}</option>
      <option v-for="opt in options" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
    </select>
  </label>
</template>
