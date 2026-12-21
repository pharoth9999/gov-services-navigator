<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import BaseButton from '@/components/BaseButton.vue'

const emit = defineEmits<{ toggleLanguage: [] }>()
const { t } = useI18n()
</script>

<template>
  <header class="flex items-center justify-between border-b border-gray-300 px-4 py-2 print:hidden">
    <strong>{{ t('app.title') }}</strong>
    <BaseButton variant="link" :aria-label="t('app.switchLanguage')" @click="emit('toggleLanguage')">
      {{ t('app.otherLanguage') }}
    </BaseButton>
  </header>
</template>
