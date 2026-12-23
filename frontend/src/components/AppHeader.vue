<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'
import { useText } from '@/composables/useText'

/** Where "Services" leads: from the other two pages, back to the screen the citizen left. */
const props = defineProps<{ services: string }>()
const emit = defineEmits<{ toggleLanguage: [] }>()
const { t } = useText()
const route = useRoute()
const pages = computed(() => [
  { key: 'services', to: props.services, on: !route.meta.info },
  { key: 'how', to: '/how-to-use', on: route.name === 'how' },
  { key: 'sources', to: '/data-sources', on: route.name === 'sources' },
])
</script>

<template>
  <header class="sticky top-0 z-40 border-b border-line bg-white print:hidden">
    <div class="mx-auto flex min-h-17 w-full max-w-[1220px] items-center justify-between gap-3 px-5 sm:min-h-[87px]">
      <RouterLink to="/" class="flex min-h-11 items-center gap-2 text-left sm:gap-3">
        <AppIcon name="logo" class="-ml-1 size-8 text-brand-600 sm:-ml-1.5 sm:size-10" />
        <strong class="text-[15px] leading-tight sm:text-[21px]">{{ t('app.title') }}</strong>
      </RouterLink>
      <div class="flex items-center">
        <nav :aria-label="t('nav.label')" class="hidden items-center gap-6 md:flex lg:gap-13">
          <RouterLink
            v-for="p in pages"
            :key="p.key"
            :to="p.to"
            class="flex min-h-11 items-center px-1"
            :class="p.on ? 'font-bold text-brand-600' : 'hover:text-brand-600'"
            :aria-current="p.on ? 'page' : undefined"
          >
            {{ t(`nav.${p.key}`) }}
          </RouterLink>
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
