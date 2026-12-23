<script setup lang="ts">
import ChatStep from '@/components/ChatStep.vue'
import { useCase } from '@/composables/useCase'

const { asked, facts, described, reading, understood, reference, setFactsFromQuestions, finishQuestions, go } = useCase()
</script>

<template>
  <ChatStep
    v-model:asked="asked"
    :facts="facts"
    :description="described"
    :reading="reading"
    :understood="understood"
    :reference="reference"
    @update:facts="setFactsFromQuestions"
    @done="finishQuestions"
    @form="go(facts.action === null ? 'work' : 'project')"
  />
</template>
