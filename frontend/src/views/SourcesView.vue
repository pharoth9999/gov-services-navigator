<script setup lang="ts">
// "Data sources": where the data comes from, with its licence credit, and how old it is.
import AlertMessage from '@/components/AlertMessage.vue'
import BreadcrumbTrail from '@/components/BreadcrumbTrail.vue'
import { useCase } from '@/composables/useCase'
import { useText } from '@/composables/useText'

const { reference } = useCase()
const { t } = useText()
</script>

<template>
  <section class="content-width flex-1 pt-5 pb-12">
    <div class="mx-auto max-w-3xl">
      <BreadcrumbTrail :current="t('nav.sources')" />
      <h1 class="page-title mt-4 sm:mt-7">{{ t('sources.heading') }}</h1>
      <AlertMessage tone="notice" class="mt-5">{{ t('sources.old') }}</AlertMessage>
      <template v-if="reference">
        <p class="mt-6 sm:text-[17px]">{{ t('sources.credit', { year: reference.odc_dataset_year }) }}</p>
        <ul class="mt-4 divide-y divide-line border-y border-line">
          <li><a :href="reference.sources.services" target="_blank" rel="noopener" class="action-link">{{ t('sources.services') }}</a></li>
          <li><a :href="reference.sources.offices" target="_blank" rel="noopener" class="action-link">{{ t('sources.offices') }}</a></li>
          <li><a :href="reference.owso_contact" target="_blank" rel="noopener" class="action-link">{{ t('brief.directory') }}</a></li>
          <li><a :href="reference.owso_home" target="_blank" rel="noopener noreferrer" class="action-link">{{ t('result.officialServices') }}</a></li>
        </ul>
      </template>
    </div>
  </section>
</template>
