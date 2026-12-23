<script setup lang="ts">
// Reusable button. Touch target is at least 44px.
import AppIcon from '@/components/AppIcon.vue'

withDefaults(
  defineProps<{
    /** `primary`: the one next step, with an arrow. `secondary`: outlined. `link`: text that acts. */
    variant?: 'primary' | 'secondary' | 'link'
    type?: 'button' | 'submit'
    disabled?: boolean
  }>(),
  { variant: 'primary', type: 'button', disabled: false },
)
const classes = {
  primary: 'min-h-[52px] justify-between gap-8 rounded-lg bg-brand-600 px-4 py-2 text-white enabled:hover:bg-brand-700 disabled:opacity-50',
  secondary: 'min-h-[52px] justify-center rounded-lg border border-brand-600 bg-white px-4 py-2 text-brand-600 hover:bg-brand-50 disabled:opacity-50',
  link: 'min-h-11 text-left text-brand-600 hover:underline',
}
</script>

<template>
  <button :type="type" :disabled="disabled" class="inline-flex items-center font-bold" :class="classes[variant]">
    <slot />
    <AppIcon v-if="variant === 'primary'" name="arrow" :size="20" />
  </button>
</template>
