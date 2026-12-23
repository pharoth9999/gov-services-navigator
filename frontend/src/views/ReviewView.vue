<script setup lang="ts">
import ReviewStep from '@/components/ReviewStep.vue'
import { useCase } from '@/composables/useCase'

const { confirmed, crumb, rows, facts, checking, goBack, edit, lookup } = useCase()
</script>

<template>
  <ReviewStep
    v-model:confirmed="confirmed"
    :crumb="crumb"
    :rows="rows"
    :facts="facts"
    :busy="checking"
    @back="goBack('size')"
    @edit="edit"
    @submit="lookup"
  />
</template>
