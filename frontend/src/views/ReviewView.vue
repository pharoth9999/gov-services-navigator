<script setup lang="ts">
import ReviewStep from '@/components/ReviewStep.vue'
import { useCase } from '@/composables/useCase'

const { confirmed, crumb, rows, facts, reference, checking, goBack, edit, provide, lookup } = useCase()
</script>

<template>
  <ReviewStep
    v-model:confirmed="confirmed"
    :crumb="crumb"
    :rows="rows"
    :facts="facts"
    :reference="reference"
    :busy="checking"
    @back="goBack('size')"
    @edit="edit"
    @provide="provide"
    @submit="lookup"
  />
</template>
