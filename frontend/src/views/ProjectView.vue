<script setup lang="ts">
import ProjectStep from '@/components/ProjectStep.vue'
import { useCase } from '@/composables/useCase'

const { answers, crumb, facts, reference, checking, focus, setAnswers, goBack, leaveProject } = useCase()
</script>

<template>
  <ProjectStep
    :answers="answers"
    :crumb="crumb"
    :facts="facts"
    :reference="reference"
    :busy="checking"
    :focus="focus"
    @update:answers="setAnswers"
    @back="goBack('work')"
    @next="leaveProject"
  />
</template>
