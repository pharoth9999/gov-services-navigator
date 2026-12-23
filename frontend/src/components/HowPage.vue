<script setup lang="ts">
// "How to use": the four steps in plain words, what happens to the answers, and who made this.
import BreadcrumbTrail from '@/components/BreadcrumbTrail.vue'
import { useText } from '@/composables/useText'

const emit = defineEmits<{ home: [] }>()
const { t, digits } = useText()
const steps = ['choose', 'answer', 'check', 'take'] as const
</script>

<template>
  <section class="content-width flex-1 pt-5 pb-12">
    <BreadcrumbTrail :current="t('nav.how')" @home="emit('home')" />
    <h1 class="page-title mt-4 sm:mt-7">{{ t('how.heading') }}</h1>
    <div class="mt-5 grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_400px]">
      <ol class="divide-y divide-line border-b border-line">
        <li v-for="(s, i) in steps" :key="s" class="flex gap-5 py-5">
          <span aria-hidden="true" class="w-6 text-xl font-bold text-brand-600">{{ digits(i + 1) }}</span>
          <div>
            <h2 class="text-lg font-bold">{{ t(`how.steps.${s}`) }}</h2>
            <p class="mt-1 text-muted">{{ t(`how.steps.${s}Text`) }}</p>
          </div>
        </li>
      </ol>
      <aside class="h-fit rounded-xl bg-brand-50 px-6 py-6">
        <h2 class="text-lg font-bold">{{ t('how.privacyHeading') }}</h2>
        <p class="mt-1">{{ t('how.privacy') }}</p>
        <p class="mt-2">{{ t('how.server') }}</p>
        <h2 class="mt-5 text-lg font-bold">{{ t('how.aboutHeading') }}</h2>
        <p class="mt-1">{{ t('app.scope') }}</p>
      </aside>
    </div>
  </section>
</template>
