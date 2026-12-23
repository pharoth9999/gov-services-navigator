<script setup lang="ts" generic="T extends string | number">
// Reusable radio list with large tap areas. `null` = nothing chosen, so no
// option starts selected. The question itself is the group around it.
defineProps<{
  name: string
  options: Array<{ value: T; label: string }>
  /** Short options (numbers, yes / no) sit next to each other. */
  inline?: boolean
  /** Plain lines without boxes, one under the other (the guided question list). */
  plain?: boolean
}>()
const model = defineModel<T | null>({ required: true })
</script>

<template>
  <div v-if="plain" class="flex flex-col">
    <label
      v-for="opt in options"
      :key="opt.value"
      class="-mx-2 flex min-h-12 items-center gap-3.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-brand-50 has-checked:font-bold"
    >
      <input
        type="radio"
        class="size-5 shrink-0 accent-brand-600"
        :name="name"
        :value="opt.value"
        :checked="model === opt.value"
        @change="model = opt.value"
      />
      <span>{{ opt.label }}</span>
    </label>
  </div>
  <div v-else class="flex gap-2 sm:gap-2.5" :class="inline ? 'flex-wrap' : 'flex-col'">
    <label
      v-for="opt in options"
      :key="opt.value"
      class="flex min-h-[52px] items-center gap-2.5 rounded-[10px] border border-field bg-white px-3 py-2.5 sm:gap-3 sm:px-4 hover:border-brand-600 has-checked:border-brand-600 has-checked:bg-brand-50 has-checked:font-bold"
    >
      <input
        type="radio"
        class="size-5 shrink-0 accent-brand-600"
        :name="name"
        :value="opt.value"
        :checked="model === opt.value"
        @change="model = opt.value"
      />
      <span>{{ opt.label }}</span>
    </label>
  </div>
</template>
