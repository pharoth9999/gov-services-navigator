<script lang="ts">
// Line icons of the mockup, on a 24 px grid. Decorative: the text next to them says it all.
const paths = {
  logo: 'M12 22.5S3.7 14.8 3.7 9.3a8.3 8.3 0 0 1 16.6 0c0 5.5-8.3 13.2-8.3 13.2ZM8.3 12.2l2.3-4.8 5.1-1.1-2.3 4.8z',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9s1.2-6.4 3.7-9Z',
  search: 'M11 3.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15ZM16.5 16.5 21.5 21.5',
  arrow: 'M4 12h16M13.5 5.5 20 12l-6.5 6.5',
  send: 'M12 19V5M5 12l7-7 7 7',
  chevron: 'm6 9 6 6 6-6',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 11v5.5M12 7.5v.2',
  map: 'M9 4.5 3.5 6.8v12.7L9 17.2l6 2.3 5.5-2.3V4.5L15 6.8zM9 4.5v12.7M15 6.8v12.7',
  pin: 'M12 21.5s-7-6.3-7-11.7a7 7 0 0 1 14 0c0 5.4-7 11.7-7 11.7ZM12 7.3a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
  pencil: 'M4 20l1-4.5L16 4.5a1.8 1.8 0 0 1 2.6 0l.9.9a1.8 1.8 0 0 1 0 2.6L8.5 19zM13 20h7',
  new_build: 'M2.5 11.5 12 3.5l9.5 8M5 9.5V20.5h14V9.5M9.5 20.5v-7h5v7M12 20.5v0',
  repair: 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z',
  extension: 'M14 3H4v18h9M9.5 14.5 20 4M15.5 3.5H20.5V8.5M20.5 11.5v2M18.5 16v6M15.5 19h6',
  demolition: 'M13.5 3 21 10.5l-4.5 4.5L9 7.5zM12 10.5l-8.5 8.5 2 2 8.5-8.5',
  site_opening: 'M2.5 6.5h19v7.5h-19zM6 14v7M18 14v7M6 14l4.5-7.5M11.5 14 16 6.5M17 14l4-6.5',
  site_closing: 'M5 3h14v18H5zM8.5 8h7M8.5 12H11M9 16l2 2 4-4.5',
} as const
export type IconName = keyof typeof paths
</script>

<script setup lang="ts">
withDefaults(defineProps<{ name: IconName; size?: number; stroke?: number }>(), { size: 24, stroke: 1.8 })
</script>

<template>
  <svg
    aria-hidden="true"
    class="shrink-0"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    :stroke-width="stroke"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path :d="paths[name]" />
  </svg>
</template>
