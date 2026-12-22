<script setup lang="ts">
// Reusable button. Touch target is at least 44px (min-h-11).
withDefaults(
  defineProps<{
    /** `go` and `outline` are the guided form's pair of buttons. */
    variant?: 'primary' | 'secondary' | 'link' | 'go' | 'outline'
    type?: 'button' | 'submit'
    disabled?: boolean
  }>(),
  { variant: 'primary', type: 'button', disabled: false },
)

const classes = {
  primary: 'border-brand-600 bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50',
  secondary: 'border-brand-600 bg-white text-brand-700 hover:bg-brand-50 disabled:opacity-50',
  go: 'border-go-600 bg-go-600 text-white hover:border-go-700 hover:bg-go-700 disabled:opacity-50',
  outline: 'border-slate-300 bg-white text-navy-800 hover:border-navy-800 disabled:opacity-50',
  link: 'border-transparent bg-transparent px-2 text-brand-700 underline',
}
</script>

<template>
  <button
    :type="type"
    :disabled="disabled"
    class="inline-flex min-h-11 items-center justify-center rounded-md border px-4 py-2 font-medium"
    :class="classes[variant]"
  >
    <slot />
  </button>
</template>
