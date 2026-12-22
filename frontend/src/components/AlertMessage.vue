<script setup lang="ts">
// Reusable message box with an icon, so meaning never rests on colour alone.
// `info`: neutral (e.g. outside the pilot). `warning`: a problem (announced as an alert).
// `notice`: the historical-record caution; looks like a warning but is not announced.
withDefaults(defineProps<{ tone?: 'info' | 'warning' | 'notice' }>(), { tone: 'info' })

const classes = {
  info: 'border-brand-100 bg-brand-50',
  warning: 'border-warn-600 bg-warn-50',
  notice: 'border-warn-600 bg-warn-50',
}
</script>

<template>
  <div :role="tone === 'warning' ? 'alert' : undefined" class="flex gap-2.5 rounded-md border px-3.5 py-3" :class="classes[tone]">
    <span class="flex pt-1">
      <svg
        v-if="tone === 'info'"
        aria-hidden="true"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="shrink-0 text-brand-700"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 7.6v.2" />
      </svg>
      <svg
        v-else
        aria-hidden="true"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="shrink-0 text-warn-700"
      >
        <path d="M12 4 2.8 19.5h18.4z" />
        <path d="M12 10v4.5M12 16.9v.2" />
      </svg>
    </span>
    <div class="flex flex-col items-start gap-2">
      <slot />
    </div>
  </div>
</template>
