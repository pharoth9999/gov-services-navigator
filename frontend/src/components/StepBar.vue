<script setup lang="ts">
// The four steps of the guided form, filled up to the current one.
import { useText } from '@/composables/useText'

const props = defineProps<{ current: 1 | 2 | 3 | 4 }>()
const { t, digits } = useText()
const steps = ['project', 'size', 'review', 'result'] as const
</script>

<template>
  <ol class="mt-1.5 mb-7 grid grid-cols-4 gap-1.5 text-[13px] sm:mt-5 sm:mb-11 sm:gap-3.5 sm:text-base print:hidden">
    <li
      v-for="(step, i) in steps"
      :key="step"
      class="before:mb-3 before:block before:h-1 before:rounded-full"
      :class="i < props.current ? 'font-bold text-brand-600 before:bg-brand-600' : 'text-muted before:bg-line'"
      :aria-current="i + 1 === props.current ? 'step' : undefined"
    >
      {{ digits(i + 1) }}. {{ t(`steps.${step}`) }}
    </li>
  </ol>
</template>
