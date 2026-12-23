<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useText } from '@/composables/useText'

defineProps<{ current: string }>()
const { t } = useText()
</script>

<template>
  <nav :aria-label="t('nav.breadcrumb')" class="text-[15px] text-muted print:hidden">
    <ol class="flex flex-wrap items-center gap-x-1.5">
      <li><RouterLink to="/" class="flex min-h-11 items-center hover:text-brand-600 hover:underline">{{ t('nav.home') }}</RouterLink></li>
      <li aria-hidden="true">/</li>
      <li aria-current="page">{{ current }}</li>
    </ol>
  </nav>
</template>
