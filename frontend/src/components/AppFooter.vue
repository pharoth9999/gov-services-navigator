<script setup lang="ts">
// The caution about the data, on every screen. A phone has no room for the menu
// in the header, so its two extra pages are linked here.
import { RouterLink } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'
import { useText } from '@/composables/useText'

const { t } = useText()
</script>

<template>
  <footer class="border-t border-line text-muted print:hidden">
    <div class="mx-auto flex min-h-15 w-full max-w-[1220px] flex-wrap items-center justify-between gap-x-6 px-5 py-2 text-[13px] sm:text-sm">
      <p class="flex items-center gap-2"><AppIcon name="info" :size="16" />{{ t('app.footer') }}</p>
      <p class="hidden md:block">{{ t('app.team') }}</p>
      <div class="flex gap-5 md:hidden">
        <RouterLink to="/how-to-use" class="flex min-h-11 items-center underline">{{ t('nav.how') }}</RouterLink>
        <RouterLink to="/data-sources" class="flex min-h-11 items-center underline">{{ t('nav.sources') }}</RouterLink>
      </div>
    </div>
  </footer>
</template>
