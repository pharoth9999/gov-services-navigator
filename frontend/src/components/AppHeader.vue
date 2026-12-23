<script setup lang="ts">
import AppIcon from '@/components/AppIcon.vue'
import { useText } from '@/composables/useText'

export type Page = 'services' | 'how' | 'sources'

defineProps<{ page: Page }>()
const emit = defineEmits<{ home: []; open: [page: Page]; toggleLanguage: [] }>()
const { t } = useText()
const pages: Page[] = ['services', 'how', 'sources']
</script>

<template>
  <header class="border-b border-line print:hidden">
    <div class="mx-auto flex min-h-17 w-full max-w-[1220px] items-center justify-between gap-3 px-5 sm:min-h-[87px]">
      <button type="button" class="flex min-h-11 items-center gap-2 text-left sm:gap-3" @click="emit('home')">
        <AppIcon name="logo" class="-ml-1 size-8 text-brand-600 sm:-ml-1.5 sm:size-10" />
        <strong class="text-[15px] leading-tight sm:text-[21px]">{{ t('app.title') }}</strong>
      </button>
      <div class="flex items-center">
        <nav :aria-label="t('nav.label')" class="hidden items-center gap-6 md:flex lg:gap-13">
          <button
            v-for="p in pages"
            :key="p"
            type="button"
            class="min-h-11 px-1"
            :class="page === p ? 'font-bold text-brand-600' : 'hover:text-brand-600'"
            :aria-current="page === p ? 'page' : undefined"
            @click="emit('open', p)"
          >
            {{ t(`nav.${p}`) }}
          </button>
        </nav>
        <button
          type="button"
          :aria-label="t('app.switchLanguage')"
          class="flex min-h-11 items-center gap-2.5 text-[13px] whitespace-nowrap hover:text-brand-600 sm:gap-4 sm:text-[15px] md:ml-6 md:border-l md:border-line md:pl-6 lg:ml-16 lg:pl-10"
          @click="emit('toggleLanguage')"
        >
          <AppIcon name="globe" :size="17" />
          {{ t('app.otherLanguage') }}
        </button>
      </div>
    </div>
  </header>
</template>
