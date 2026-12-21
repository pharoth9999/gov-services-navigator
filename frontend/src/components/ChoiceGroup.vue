<script setup lang="ts" generic="T extends string | number | boolean | null">
// Reusable radio group (yes / no / don't know, area basis, ...).
// Nothing is preselected unless the parent's value already matches an option.
export interface Choice<V> {
  value: V
  label: string
}

defineProps<{
  legend: string
  name: string
  options: Choice<T>[]
}>()

const model = defineModel<T>({ required: true })
</script>

<template>
  <fieldset class="my-4 rounded-md border border-gray-300 px-3 pb-2">
    <legend class="px-1 font-medium">{{ legend }}</legend>
    <div class="flex flex-wrap gap-x-4">
      <label
        v-for="opt in options"
        :key="String(opt.value)"
        class="inline-flex min-h-11 items-center gap-2"
      >
        <input
          type="radio"
          class="size-5"
          :name="name"
          :checked="model === opt.value"
          @change="model = opt.value"
        />
        <span>{{ opt.label }}</span>
      </label>
    </div>
  </fieldset>
</template>
