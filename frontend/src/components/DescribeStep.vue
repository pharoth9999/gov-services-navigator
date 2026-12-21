<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import BaseButton from '@/components/BaseButton.vue'

const emit = defineEmits<{ submit: []; guided: [] }>()
const description = defineModel<string>({ required: true })
const { t } = useI18n()
</script>

<template>
  <section>
    <h1 class="mb-2 text-2xl font-bold">{{ t('describe.heading') }}</h1>
    <p class="text-gray-700">{{ t('describe.privacy') }}</p>
    <label for="description" class="sr-only">{{ t('describe.heading') }}</label>
    <textarea
      id="description"
      v-model="description"
      rows="5"
      maxlength="1000"
      class="mt-3 block w-full rounded-md border border-gray-400 p-3"
      :placeholder="t('describe.placeholder')"
    />
    <p class="mt-2 text-sm text-gray-700">{{ t('describe.aiNote') }}</p>
    <div class="mt-4 flex flex-wrap gap-2">
      <BaseButton :disabled="!description.trim()" @click="emit('submit')">{{ t('describe.submit') }}</BaseButton>
      <BaseButton variant="secondary" @click="emit('guided')">{{ t('describe.guidedForm') }}</BaseButton>
    </div>
  </section>
</template>
