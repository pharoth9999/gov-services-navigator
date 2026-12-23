<script setup lang="ts">
// The caution about the data, on every screen. A phone has no room for the menu
// in the header, so its two extra pages are linked here.
import type { Page } from '@/components/AppHeader.vue'
import AppIcon from '@/components/AppIcon.vue'
import { useText } from '@/composables/useText'

const emit = defineEmits<{ open: [page: Page] }>()
const { t } = useText()
const extra: Page[] = ['how', 'sources']
</script>

<template>
  <footer class="border-t border-line text-muted print:hidden">
    <div class="mx-auto flex min-h-15 w-full max-w-[1220px] flex-wrap items-center justify-between gap-x-6 px-5 py-2 text-[13px] sm:text-sm">
      <p class="flex items-center gap-2"><AppIcon name="info" :size="16" />{{ t('app.footer') }}</p>
      <p class="hidden md:block">{{ t('app.team') }}</p>
      <div class="flex gap-5 md:hidden">
        <button v-for="p in extra" :key="p" type="button" class="min-h-11 underline" @click="emit('open', p)">{{ t(`nav.${p}`) }}</button>
      </div>
    </div>
  </footer>
</template>
