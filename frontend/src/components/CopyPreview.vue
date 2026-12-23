<script setup lang="ts">
// "Copy summary" first shows exactly what will be copied. Nothing is sent anywhere.
import { onMounted, ref } from 'vue'
import AlertMessage from '@/components/AlertMessage.vue'
import BaseButton from '@/components/BaseButton.vue'
import { useText } from '@/composables/useText'

defineProps<{ text: string; state: 'idle' | 'copied' | 'failed' }>()
const emit = defineEmits<{ copy: []; close: [] }>()
const { t } = useText()
const dialog = ref<HTMLDialogElement | null>(null)
onMounted(() => dialog.value?.showModal())
</script>

<template>
  <!-- A native dialog keeps the keyboard inside it, closes with Escape and leaves the brief where it was. -->
  <dialog
    ref="dialog"
    aria-labelledby="copy-preview-title"
    class="m-0 size-full max-h-none max-w-none bg-white p-4 text-ink backdrop:bg-black/40 sm:m-auto sm:h-fit sm:max-h-[90dvh] sm:max-w-2xl sm:rounded-xl sm:p-6 print:hidden"
    @close="emit('close')"
  >
    <div class="flex h-full flex-col gap-4">
      <h2 id="copy-preview-title" tabindex="-1" autofocus class="text-2xl leading-normal font-bold outline-none">{{ t('copyPreview.title') }}</h2>
      <p>{{ t('copyPreview.intro') }}</p>
      <div
        tabindex="0"
        role="region"
        :aria-label="t('copyPreview.title')"
        data-testid="copy-text"
        class="min-h-0 flex-1 overflow-y-auto rounded-lg border border-line bg-brand-50 p-3.5 text-[15px] wrap-anywhere whitespace-pre-line select-all sm:max-h-[50dvh]"
      >{{ text }}</div>
      <p v-if="state === 'copied'" role="status" class="font-bold text-brand-600">{{ t('controls.copied') }}</p>
      <AlertMessage v-else-if="state === 'failed'" tone="warning">{{ t('controls.copyFailed') }}</AlertMessage>
      <div class="flex flex-col gap-2.5 sm:flex-row">
        <BaseButton @click="emit('copy')">{{ t('copyPreview.copy') }}</BaseButton>
        <BaseButton variant="secondary" @click="dialog?.close()">{{ t('copyPreview.back') }}</BaseButton>
      </div>
    </div>
  </dialog>
</template>
