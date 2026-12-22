<script setup lang="ts" generic="T extends string | number">
// Reusable radio list with large tap areas. `null` = nothing chosen, so no
// option starts selected. The question itself is the fieldset around it.
defineProps<{
  name: string
  options: Array<{ value: T; label: string }>
  /** Short options (numbers) sit next to each other. */
  inline?: boolean
}>()
const model = defineModel<T | null>({ required: true })
</script>

<template>
  <div class="flex gap-2" :class="inline ? 'flex-wrap' : 'flex-col'">
    <template v-for="opt in options" :key="opt.value">
      <label
        class="flex min-h-12 items-center gap-2.5 rounded-md border border-slate-500 bg-white px-3 py-2 hover:border-brand-600 has-checked:border-brand-600 has-checked:bg-brand-50 has-checked:font-semibold"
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
      <!-- What belongs to the chosen option, straight under it. -->
      <slot v-if="model === opt.value" :name="String(opt.value)" />
    </template>
  </div>
</template>
