<script setup lang="ts">
import WorkStep from '@/components/WorkStep.vue'
import { useCase } from '@/composables/useCase'

const { chooseWork } = useCase()
</script>

<template>
  <WorkStep @choose="chooseWork" />
</template>
