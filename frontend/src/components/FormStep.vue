<script setup lang="ts">
// The frame of steps 1 and 2: breadcrumb, step bar, the form with Back and
// Continue, and "Your project" beside it.
import BaseButton from '@/components/BaseButton.vue'
import BreadcrumbTrail from '@/components/BreadcrumbTrail.vue'
import ProjectCard from '@/components/ProjectCard.vue'
import StepBar from '@/components/StepBar.vue'
import { useText } from '@/composables/useText'
import type { Facts } from '@/types/match'
import type { Reference } from '@/types/reference'

defineProps<{ step: 1 | 2; crumb: string; title: string; facts: Facts; reference: Reference | null; busy?: boolean }>()
const emit = defineEmits<{ home: []; back: []; next: [] }>()
const { t } = useText()
</script>

<template>
  <section class="content-width flex-1 pt-5 pb-10">
    <BreadcrumbTrail :current="crumb" @home="emit('home')" />
    <StepBar :current="step" />
    <div class="grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,628px)_363px] lg:justify-between">
      <form novalidate @submit.prevent="emit('next')">
        <h1 class="page-title sm:mt-3">{{ title }}</h1>
        <slot />
        <div class="mt-3 flex items-center justify-between gap-4 border-t border-line pt-4">
          <BaseButton variant="link" @click="emit('back')">{{ t('nav.back') }}</BaseButton>
          <BaseButton type="submit" class="min-w-[116px]" :disabled="busy">{{ t('nav.continue') }}</BaseButton>
        </div>
      </form>
      <ProjectCard :facts="facts" :reference="reference" />
    </div>
  </section>
</template>
