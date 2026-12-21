<script setup lang="ts">
// Reusable labelled number input. An empty box is `null` (unknown), never 0.
// The value is passed on unchanged: validation and rounding rules live on the server.
withDefaults(
  defineProps<{
    label: string
    step?: string
    inputmode?: 'decimal' | 'numeric'
  }>(),
  { step: 'any', inputmode: 'decimal' },
)

const model = defineModel<number | null>({ required: true })

function onInput(event: Event) {
  const raw = (event.target as HTMLInputElement).value
  model.value = raw === '' ? null : Number(raw)
}
</script>

<template>
  <label class="my-4 block">
    <span class="block font-medium">{{ label }}</span>
    <input
      type="number"
      :step="step"
      :inputmode="inputmode"
      class="mt-1 block min-h-11 w-full rounded-md border border-gray-400 px-3 py-2"
      :value="model ?? ''"
      @input="onInput"
    />
  </label>
</template>
