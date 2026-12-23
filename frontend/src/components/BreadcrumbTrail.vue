<script setup lang="ts">
import { useText } from '@/composables/useText'

defineProps<{ current: string }>()
const emit = defineEmits<{ home: [] }>()
const { t } = useText()
</script>

<template>
  <nav :aria-label="t('nav.breadcrumb')" class="text-[15px] text-muted print:hidden">
    <ol class="flex flex-wrap items-center gap-x-1.5">
      <li><button type="button" class="min-h-11 hover:text-brand-600 hover:underline" @click="emit('home')">{{ t('nav.home') }}</button></li>
      <li aria-hidden="true">/</li>
      <li aria-current="page">{{ current }}</li>
    </ol>
  </nav>
</template>
