<script setup lang="ts">
// Reusable message box. `notice` is the historical-record caution; `warning` for problems.
withDefaults(defineProps<{ tone?: 'info' | 'warning' | 'notice' }>(), { tone: 'info' })

const classes = {
  info: 'border-l-4 border-brand-600 bg-brand-50 pl-3',
  warning: 'border-l-4 border-warn-600 bg-warn-50 pl-3',
  notice: 'border-2 border-warn-600 px-3 font-semibold',
}
</script>

<template>
  <div :role="tone === 'warning' ? 'alert' : undefined" class="my-3 rounded-sm py-2 pr-3" :class="classes[tone]">
    <slot />
  </div>
</template>
