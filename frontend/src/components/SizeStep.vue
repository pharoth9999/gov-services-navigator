<script setup lang="ts">
// Step 2: the total floor area, added up from the floors or typed as one number.
// It never multiplies one floor and never uses the land size.
import { computed, ref } from 'vue'
import AreaField from '@/components/AreaField.vue'
import BaseButton from '@/components/BaseButton.vue'
import CheckboxField from '@/components/CheckboxField.vue'
import FormStep from '@/components/FormStep.vue'
import { useText } from '@/composables/useText'
import type { Facts } from '@/types/match'
import type { Reference } from '@/types/reference'
import { FIVE_OR_MORE, UNSURE, floorCount, isSizeAnswered, totalArea, type GuidedAnswers } from '@/utils/guided'

defineProps<{ crumb: string; facts: Facts; reference: Reference | null }>()
const emit = defineEmits<{ back: []; next: [] }>()
const answers = defineModel<GuidedAnswers>('answers', { required: true })
const { t } = useText()

const modes = ['floors', 'total'] as const
type Mode = (typeof modes)[number]
/** The open tab. "I don't know" keeps it, so unticking brings the numbers back. */
const mode = ref<Mode>(answers.value.areaMode === 'total' || answers.value.areaMode === 'range' ? 'total' : 'floors')
const change = (part: Partial<GuidedAnswers>) => {
  const next = { ...answers.value, ...part }
  if (next.areaMode !== 'range') next.areaRange = null
  answers.value = next
}
function open(next: Mode) {
  mode.value = next
  change({ areaMode: next })
}
/** Left and right arrows move between the two tabs, as in any tab list. */
function onArrow(event: KeyboardEvent) {
  open(mode.value === 'floors' ? 'total' : 'floors')
  document.getElementById(`tab-${mode.value}`)?.focus()
  event.preventDefault()
}

const unknown = computed({
  get: () => answers.value.areaMode === UNSURE,
  set: (on) => change({ areaMode: on ? UNSURE : mode.value }),
})
const boxes = computed(() => floorCount(answers.value))
/** Step 1 already fixes how many floors there are, unless it is "not sure" or 5 or more. */
const floorsAreFree = computed(() => typeof answers.value.storeys !== 'number' || answers.value.storeys >= FIVE_OR_MORE)
function setFloor(index: number, text: string) {
  const length = Math.max(answers.value.floors.length, index + 1)
  change({ areaMode: 'floors', floors: Array.from({ length }, (_, i) => (i === index ? text : (answers.value.floors[i] ?? ''))) })
}
const total = computed(() => totalArea(answers.value))
const hint = computed(() => {
  const a = answers.value.action
  return t(a === 'extension' ? 'size.hintExtension' : a === 'demolition' ? 'size.hintDemolition' : 'size.hint')
})

const tried = ref(false)
function next() {
  tried.value = true
  if (isSizeAnswered(answers.value)) emit('next')
}
</script>

<template>
  <FormStep :step="2" :crumb="crumb" :title="t('size.heading')" :facts="facts" :reference="reference" @back="emit('back')" @next="next">
    <p class="mt-3 text-[15px] leading-relaxed text-muted sm:mt-3 sm:text-lg">{{ hint }}<br />{{ t('size.notLand') }}</p>

    <p v-if="answers.areaMode === 'range' && answers.areaRange" class="mt-4 rounded-xl bg-brand-50 p-4">
      {{ t('facts.areaRange', { min: answers.areaRange.min_exclusive_m2, max: answers.areaRange.max_inclusive_m2 }) }}
    </p>
    <div role="tablist" :aria-label="t('size.mode')" class="mt-5 flex border-b border-line sm:gap-12">
      <button
        v-for="m in modes"
        :id="`tab-${m}`"
        :key="m"
        type="button"
        role="tab"
        :aria-selected="mode === m"
        aria-controls="size-panel"
        :tabindex="mode === m ? 0 : -1"
        class="-mb-px min-h-11 border-b-[3px] py-1.5 pr-6 text-left sm:pr-12 sm:text-[17px]"
        :class="mode === m ? 'border-brand-600 font-bold text-brand-600' : 'border-transparent pl-4 text-muted hover:text-brand-600 sm:pl-1'"
        @click="open(m)"
        @keydown.left="onArrow"
        @keydown.right="onArrow"
      >
        {{ t(`size.${m}`) }}
      </button>
    </div>

    <div id="size-panel" role="tabpanel" :aria-labelledby="`tab-${mode}`" class="mt-5" :class="{ 'opacity-50': unknown }">
      <template v-if="mode === 'floors'">
        <div class="grid grid-cols-2 gap-4.5" data-testid="floors">
          <AreaField
            v-for="i in boxes"
            :key="i"
            :model-value="answers.floors[i - 1] ?? ''"
            :label="i === 1 ? t('size.ground') : t('size.upper', { n: i - 1 })"
            @update:model-value="setFloor(i - 1, $event)"
          />
        </div>
        <div v-if="floorsAreFree" class="flex flex-wrap gap-x-6">
          <BaseButton v-if="boxes < 10" variant="link" @click="change({ areaMode: 'floors', floors: [...answers.floors, ''] })">{{ t('size.addFloor') }}</BaseButton>
          <BaseButton v-if="boxes > 1" variant="link" @click="change({ areaMode: 'floors', floors: answers.floors.slice(0, -1) })">{{ t('size.removeFloor') }}</BaseButton>
        </div>
      </template>
      <AreaField v-else :model-value="answers.total" :label="t('size.sum')" @update:model-value="change({ areaMode: 'total', total: $event })" />
      <!-- The same digits as in the boxes, so the sum is easy to check. -->
      <p role="status" class="mt-3 flex items-baseline justify-between gap-4 font-bold text-brand-600">
        <span class="text-[17px]">{{ t('size.sum') }}</span>
        <span class="text-xl" data-testid="floor-sum">{{ total === null ? '–' : `${total} m²` }}</span>
      </p>
    </div>
    <CheckboxField v-model="unknown" :label="t('size.unknown')" class="mt-1 text-muted" />
    <p v-if="tried && !isSizeAnswered(answers)" role="alert" class="font-bold text-warn-700">{{ t('size.needed') }}</p>
  </FormStep>
</template>
