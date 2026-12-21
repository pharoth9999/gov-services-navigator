<script setup lang="ts">
// Reusable single checkbox with its label.
defineProps<{ label: string }>()
const model = defineModel<boolean>({ required: true })
</script>

<template>
  <label class="my-4 flex min-h-11 items-center gap-3 font-medium">
    <input v-model="model" type="checkbox" class="size-5" />
    <span>{{ label }}</span>
  </label>
</template>
