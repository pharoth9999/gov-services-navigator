<script setup lang="ts">
import SizeStep from '@/components/SizeStep.vue'
import { useCase } from '@/composables/useCase'

const { answers, crumb, facts, reference, setAnswers, goBack, leaveSize } = useCase()
</script>

<template>
  <SizeStep
    :answers="answers"
    :crumb="crumb"
    :facts="facts"
    :reference="reference"
    @update:answers="setAnswers"
    @back="goBack('project')"
    @next="leaveSize"
  />
</template>
