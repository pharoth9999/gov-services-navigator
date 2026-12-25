<script setup lang="ts">
import { computed } from 'vue'
import ResultStep from '@/components/ResultStep.vue'
import { useCase } from '@/composables/useCase'
import type { MatchResult } from '@/types/match'

const { havePapers, crumb, result, matchError, facts, known, groups, reference, goBack, openPreview, startOver, lookup, checking, selectAreaRange } = useCase()
/** Start over empties the case while this screen still fades out: keep showing the last result until it is gone. */
const shown = computed<MatchResult | null>((before) => result.value ?? (matchError.value ? null : (before ?? null)))
const printPage = () => window.print()
</script>

<template>
  <ResultStep
    v-model:have="havePapers"
    :crumb="crumb"
    :result="shown"
    :error="matchError"
    :facts="facts"
    :fact-lines="known"
    :question-groups="groups"
    :reference="reference"
    @edit="goBack('review')"
    @copy="openPreview"
    @print="printPage"
    @start-over="startOver"
    :busy="checking"
    @select-range="selectAreaRange"
    @retry="lookup"
  />
</template>
