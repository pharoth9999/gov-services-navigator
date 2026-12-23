<script setup lang="ts">
import DescribeStep from '@/components/DescribeStep.vue'
import { useCase } from '@/composables/useCase'

const { description, submitDescription, openQuestions, openWork } = useCase()
</script>

<template>
  <DescribeStep v-model="description" @submit="submitDescription" @questions="openQuestions('none')" @work="openWork" />
</template>
