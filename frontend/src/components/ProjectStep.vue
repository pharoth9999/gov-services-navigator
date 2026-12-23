<script setup lang="ts">
// Step 1: the place, the home and its use. Every question can be left "not sure yet".
import { computed, nextTick, onMounted, ref } from 'vue'
import AlertMessage from '@/components/AlertMessage.vue'
import FormStep from '@/components/FormStep.vue'
import OptionList from '@/components/OptionList.vue'
import SelectField from '@/components/SelectField.vue'
import { useText } from '@/composables/useText'
import type { Facts } from '@/types/match'
import type { Reference } from '@/types/reference'
import {
  FIVE_OR_MORE,
  PROJECT_QUESTIONS,
  UNSURE,
  unansweredProject,
  type GuidedAnswers,
  type ProjectQuestion,
  type Unsure,
  type YesNo,
} from '@/utils/guided'

const props = defineProps<{
  crumb: string
  facts: Facts
  reference: Reference | null
  busy: boolean
  /** The question the citizen came back to change. */
  focus: ProjectQuestion | null
}>()
const emit = defineEmits<{ home: []; back: []; next: [] }>()
const answers = defineModel<GuidedAnswers>('answers', { required: true })
const { t, lang, digits } = useText()

/** Emits a new object so the parent sees every edit (and drops the old result). */
const set = <K extends ProjectQuestion>(key: K, value: GuidedAnswers[K]) => (answers.value = { ...answers.value, [key]: value })

const unsure = computed(() => ({ value: UNSURE as Unsure, label: t('project.notSure') }))
const khanOptions = computed(() => [
  ...(props.reference?.khans ?? []).map((k) => ({ value: k.code, label: k[lang.value] })),
  unsure.value,
  { value: 'outside_phnom_penh', label: t('review.outsidePP') },
])
type Option = { value: string | number; label: string }
const options = computed<Record<Exclude<ProjectQuestion, 'khan'>, Option[]>>(() => {
  const yesNo: Array<{ value: YesNo; label: string }> = [
    { value: 'yes', label: t('answer.yes') },
    { value: 'no', label: t('answer.no') },
    unsure.value,
  ]
  return {
    home: [
      ...Object.entries(props.reference?.home_types ?? {}).map(([value, label]) => ({ value, label: label[lang.value] })),
      { value: 'other', label: t('review.other') },
      unsure.value,
    ],
    storeys: [...[1, 2, 3, 4].map((n) => ({ value: n, label: digits(n) })), { value: FIVE_OR_MORE, label: t('project.fiveOrMore') }, unsure.value],
    oneBuilding: yesNo,
    homeOnly: yesNo,
    basement: yesNo,
  }
})
/** A description may say 7 floors; the form shows that as "5 or more". */
const shown = (q: Exclude<ProjectQuestion, 'khan'>) => {
  const value = answers.value[q]
  return typeof value === 'number' ? Math.min(value, FIVE_OR_MORE) : value
}

const root = ref<HTMLElement | null>(null)
const focusOn = (q: ProjectQuestion) => {
  const group = root.value?.querySelector<HTMLElement>(`[data-question="${q}"]`)
  group?.scrollIntoView?.({ block: 'center' })
  group?.querySelector<HTMLElement>('select, input:checked, input')?.focus({ preventScroll: true })
}
onMounted(() => props.focus && focusOn(props.focus))

const tried = ref(false)
const missing = computed(() => (tried.value ? unansweredProject(answers.value) : []))
async function next() {
  tried.value = true
  if (missing.value.length === 0) return emit('next')
  await nextTick()
  focusOn(missing.value[0])
}
</script>

<template>
  <FormStep :step="1" :crumb="crumb" :title="t('project.heading')" :facts="facts" :reference="reference" :busy="busy" @home="emit('home')" @back="emit('back')" @next="next">
    <p class="mt-2 text-muted sm:text-lg">{{ t('project.intro') }}</p>
    <div ref="root" class="mt-6 mb-8 flex flex-col gap-7">
      <fieldset v-for="q in PROJECT_QUESTIONS" :key="q" :data-question="q" class="min-w-0">
        <legend class="mb-2.5 text-[17px] font-bold sm:text-lg">{{ t(`project.ask.${q}`) }}</legend>
        <SelectField
          v-if="q === 'khan'"
          :model-value="answers.khan"
          icon="pin"
          :label="t('project.ask.khan')"
          :options="khanOptions"
          :placeholder="t('review.choose')"
          @update:model-value="set('khan', $event)"
        />
        <OptionList v-else :model-value="shown(q)" :name="q" :options="options[q]" :inline="q !== 'home'" @update:model-value="set(q, $event as never)" />
        <AlertMessage v-if="q === 'oneBuilding' && answers.oneBuilding === 'no'" class="mt-3">{{ t('project.multi') }}</AlertMessage>
        <p v-if="missing.includes(q)" role="alert" class="mt-2 font-bold text-warn-700">{{ t('project.needed') }}</p>
      </fieldset>
    </div>
  </FormStep>
</template>
