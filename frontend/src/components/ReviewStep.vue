<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AlertMessage from '@/components/AlertMessage.vue'
import BaseButton from '@/components/BaseButton.vue'
import CheckboxField from '@/components/CheckboxField.vue'
import ChoiceGroup, { type Choice } from '@/components/ChoiceGroup.vue'
import NumberField from '@/components/NumberField.vue'
import SelectField from '@/components/SelectField.vue'
import type { Lang } from '@/types/common'
import { ACTIONS, AREA_BASES, type AreaBasis, type Facts } from '@/types/match'
import type { Reference } from '@/types/reference'

const props = defineProps<{
  reference: Reference | null
  description: string
  extractFailed: boolean
}>()
const emit = defineEmits<{ prepare: []; questionsOnly: [] }>()

const facts = defineModel<Facts>('facts', { required: true })
const confirmed = defineModel<boolean>('confirmed', { required: true })

const { t, locale } = useI18n()
const lang = computed(() => locale.value as Lang)

/** Emits a new object so the parent sees every edit (and invalidates old results). */
function field<K extends keyof Facts>(key: K) {
  return computed<Facts[K]>({
    get: () => facts.value[key],
    set: (value) => (facts.value = { ...facts.value, [key]: value }),
  })
}
const khanCode = field('khan_code')
const action = field('action')
const homeType = field('home_type')
const oneBuilding = field('one_building')
const residentialOnly = field('residential_only')
const area = field('area_m2')
const areaBasis = field('area_basis')
const storeys = field('storeys')
const basement = field('basement')

const khanOptions = computed(() => [
  ...(props.reference?.khans ?? []).map((k) => ({ value: k.code, label: k[lang.value] })),
  { value: 'unsure', label: t('review.unsure') },
  { value: 'outside_phnom_penh', label: t('review.outsidePP') },
])
const actionOptions = computed(() => ACTIONS.map((a) => ({ value: a, label: t(`action.${a}`) })))
const homeOptions = computed(() => [
  ...Object.entries(props.reference?.home_types ?? {}).map(([value, label]) => ({ value, label: label[lang.value] })),
  { value: 'other', label: t('review.other') },
])
const yesNoUnknown = computed<Choice<boolean | null>[]>(() => [
  { value: true, label: t('answer.yes') },
  { value: false, label: t('answer.no') },
  { value: null, label: t('answer.unknown') },
])
const basisOptions = computed<Choice<AreaBasis>[]>(() =>
  AREA_BASES.map((b) => ({ value: b, label: t(`basis.${b}`) })),
)
</script>

<template>
  <section>
    <h1 class="mb-2 text-2xl font-bold">{{ t('review.heading') }}</h1>
    <AlertMessage v-if="extractFailed" tone="warning" class="my-3">{{ t('review.extractUnavailable') }}</AlertMessage>
    <figure v-if="description" class="my-3 text-gray-700">
      <figcaption class="text-sm">{{ t('review.yourWords') }}</figcaption>
      <blockquote class="italic">“{{ description }}”</blockquote>
    </figure>

    <SelectField v-model="khanCode" :label="t('review.location')" :options="khanOptions" :placeholder="t('review.choose')" />
    <SelectField v-model="action" :label="t('review.work')" :options="actionOptions" :placeholder="t('review.choose')" />
    <SelectField v-model="homeType" :label="t('review.home')" :options="homeOptions" :placeholder="t('review.choose')" />

    <ChoiceGroup v-model="oneBuilding" name="one_building" :legend="t('review.oneBuilding')" :options="yesNoUnknown" />
    <ChoiceGroup v-model="residentialOnly" name="residential_only" :legend="t('review.residentialOnly')" :options="yesNoUnknown" />

    <NumberField v-model="area" :label="t('review.area')" />
    <ChoiceGroup v-model="areaBasis" name="area_basis" :legend="t('review.areaBasis')" :options="basisOptions" />

    <NumberField v-model="storeys" :label="t('review.storeys')" step="1" inputmode="numeric" />
    <ChoiceGroup v-model="basement" name="basement" :legend="t('review.basement')" :options="yesNoUnknown" />

    <CheckboxField v-model="confirmed" :label="t('review.confirm')" />

    <div class="mt-4 flex flex-wrap justify-end gap-2">
      <BaseButton :disabled="!confirmed" @click="emit('prepare')">{{ t('review.prepare') }}</BaseButton>
      <BaseButton variant="secondary" @click="emit('questionsOnly')">{{ t('review.questionsOnly') }}</BaseButton>
    </div>
  </section>
</template>
