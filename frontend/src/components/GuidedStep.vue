<script setup lang="ts">
// "Use guided form": six numbered questions on the left, the result on the right
// (under the questions on a phone). No AI. The result follows every answer.
import { computed, onBeforeUnmount, onMounted } from 'vue'
import AreaField from '@/components/AreaField.vue'
import BaseButton from '@/components/BaseButton.vue'
import NumberedQuestion from '@/components/NumberedQuestion.vue'
import OptionList from '@/components/OptionList.vue'
import SelectField from '@/components/SelectField.vue'
import { useGuidedText } from '@/composables/useGuidedText'
import { ACTIONS } from '@/types/match'
import type { Reference } from '@/types/reference'
import {
  DIFFERENCES,
  FIVE_OR_MORE,
  UNSURE,
  floorAreas,
  floorCount,
  totalArea,
  type Difference,
  type GuidedAnswers,
  type Unsure,
} from '@/utils/guided'

const props = defineProps<{ reference: Reference | null }>()
const emit = defineEmits<{ describe: []; startOver: [] }>()
const answers = defineModel<GuidedAnswers>('answers', { required: true })

const { t, lang, digits } = useGuidedText()

/** Emits a new object so the parent sees every edit (and drops the old result). */
function field<K extends keyof GuidedAnswers>(key: K) {
  return computed<GuidedAnswers[K]>({
    get: () => answers.value[key],
    set: (value) => (answers.value = { ...answers.value, [key]: value }),
  })
}
const khan = field('khan')
const action = field('action')
const home = field('home')
const storeys = field('storeys')
const areaMode = field('areaMode')
const total = field('total')
const whole = field('whole')

const unsure = computed(() => ({ value: UNSURE as Unsure, label: t('guided.notSure') }))
const khanOptions = computed(() => [
  ...(props.reference?.khans ?? []).map((k) => ({ value: k.code, label: k[lang.value] })),
  unsure.value,
  { value: 'outside_phnom_penh', label: t('review.outsidePP') },
])
const actionOptions = computed(() => [...ACTIONS.map((a) => ({ value: a as string, label: t(`action.${a}`) })), unsure.value])
const homeOptions = computed(() => [
  ...Object.entries(props.reference?.home_types ?? {}).map(([value, label]) => ({ value, label: label[lang.value] })),
  { value: 'other', label: t('review.other') },
  unsure.value,
])
const storeyOptions = computed<Array<{ value: number | Unsure; label: string }>>(() => [
  ...[1, 2, 3, 4].map((n) => ({ value: n, label: digits(n) })),
  { value: FIVE_OR_MORE, label: t('guided.fiveOrMore') },
  unsure.value,
])
const areaOptions = computed(() => [
  { value: 'total' as const, label: t('guided.area.total') },
  { value: 'floors' as const, label: t('guided.area.floors') },
  { value: UNSURE, label: t('guided.notSure') },
])
const wholeOptions = computed(() => [
  { value: 'yes' as const, label: t('guided.whole.yes') },
  { value: 'no' as const, label: t('guided.whole.no') },
  { value: UNSURE, label: t('guided.notSure') },
])
const areaHint = computed(() =>
  t(
    answers.value.action === 'extension'
      ? 'guided.area.hintExtension'
      : answers.value.action === 'demolition'
        ? 'guided.area.hintDemolition'
        : 'guided.area.hint',
  ),
)

const floorBoxes = computed(() => floorCount(answers.value))
/** Question 4 already fixes how many floors there are, unless it is open or "not sure". */
const floorsAreFree = computed(() => typeof answers.value.storeys !== 'number' || answers.value.storeys >= FIVE_OR_MORE)
function setFloor(index: number, text: string) {
  const floors = Array.from({ length: Math.max(answers.value.floors.length, index + 1) }, (_, i) =>
    i === index ? text : (answers.value.floors[i] ?? ''),
  )
  answers.value = { ...answers.value, floors }
}
const addFloor = () => (answers.value = { ...answers.value, floors: [...answers.value.floors, ''] })
const removeFloor = () => (answers.value = { ...answers.value, floors: answers.value.floors.slice(0, -1) })
const sum = computed(() => {
  const areas = floorAreas(answers.value)
  return areas && t('guided.area.sum', { parts: areas.join(' + '), total: totalArea(answers.value)! })
})

function toggleDifference(d: Difference, on: boolean) {
  const differences = DIFFERENCES.filter((x) => (x === d ? on : answers.value.differences.includes(x)))
  answers.value = { ...answers.value, differences }
}

// Closed document lists would be missing on paper: open them while printing.
let opened: HTMLDetailsElement[] = []
function openLists() {
  opened = [...document.querySelectorAll<HTMLDetailsElement>('main details:not([open])')]
  opened.forEach((d) => (d.open = true))
}
function restoreLists() {
  opened.forEach((d) => (d.open = false))
  opened = []
}
onMounted(() => {
  window.addEventListener('beforeprint', openLists)
  window.addEventListener('afterprint', restoreLists)
})
onBeforeUnmount(() => {
  window.removeEventListener('beforeprint', openLists)
  window.removeEventListener('afterprint', restoreLists)
})
</script>

<template>
  <section class="guided-theme flex flex-col gap-6 py-2 sm:py-4">
    <div class="flex max-w-3xl flex-col gap-2 print:hidden">
      <h1 class="text-[27px] leading-snug font-bold text-balance sm:text-[32px]">{{ t('guided.title') }}</h1>
      <p>{{ t('guided.intro') }}</p>
      <BaseButton variant="link" class="self-start px-0!" @click="emit('describe')">{{ t('guided.instead') }}</BaseButton>
    </div>

    <div class="flex flex-col gap-7 lg:flex-row lg:items-start lg:gap-8">
      <!-- On a computer the questions stay in place and scroll on their own. -->
      <div
        data-testid="questions"
        class="flex flex-col gap-8 rounded-xl border border-slate-200 bg-mist-50 p-4 sm:p-5 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:w-96 lg:shrink-0 lg:overflow-y-auto print:hidden">
        <NumberedQuestion :number="1" :label="t('guided.ask.khan')">
          <SelectField v-model="khan" class="my-0!" :label="t('guided.short.khan')" hide-label :options="khanOptions" :placeholder="t('review.choose')" />
        </NumberedQuestion>

        <NumberedQuestion :number="2" :label="t('guided.ask.action')">
          <OptionList v-model="action" name="action" :options="actionOptions" />
        </NumberedQuestion>

        <NumberedQuestion :number="3" :label="t('guided.ask.home')">
          <OptionList v-model="home" name="home" :options="homeOptions" />
        </NumberedQuestion>

        <NumberedQuestion :number="4" :label="t('guided.ask.storeys')">
          <OptionList v-model="storeys" name="storeys" :options="storeyOptions" inline />
        </NumberedQuestion>

        <NumberedQuestion :number="5" :label="t('guided.ask.area')" :hint="areaHint">
          <OptionList v-model="areaMode" name="area" :options="areaOptions">
            <template #total>
              <AreaField v-model="total" :label="t('guided.area.totalField')" />
            </template>
            <template #floors>
              <div class="flex flex-col gap-2.5" data-testid="floors">
                <AreaField
                  v-for="i in floorBoxes"
                  :key="i"
                  :model-value="answers.floors[i - 1] ?? ''"
                  :label="i === 1 ? t('guided.area.ground') : t('guided.area.upper', { n: i })"
                  @update:model-value="setFloor(i - 1, $event)"
                />
                <div v-if="floorsAreFree" class="flex flex-wrap gap-2">
                  <BaseButton v-if="floorBoxes < 10" variant="secondary" @click="addFloor">{{ t('guided.area.addFloor') }}</BaseButton>
                  <BaseButton v-if="floorBoxes > 1" variant="link" @click="removeFloor">{{ t('guided.area.removeFloor') }}</BaseButton>
                </div>
                <p v-if="sum" class="font-semibold" role="status" data-testid="floor-sum">{{ sum }}</p>
              </div>
            </template>
          </OptionList>
        </NumberedQuestion>

        <NumberedQuestion :number="6" :label="t('guided.ask.whole')">
          <OptionList v-model="whole" name="whole" :options="wholeOptions">
            <template #no>
              <div role="group" :aria-label="t('guided.whole.which')" class="flex flex-col gap-1 pl-3">
                <strong class="font-semibold">{{ t('guided.whole.which') }}</strong>
                <label v-for="d in DIFFERENCES" :key="d" class="flex min-h-11 items-start gap-2.5 py-2">
                  <input
                    type="checkbox"
                    class="mt-1 size-5 shrink-0 accent-go-600"
                    :checked="answers.differences.includes(d)"
                    @change="toggleDifference(d, ($event.target as HTMLInputElement).checked)"
                  />
                  <span>{{ t(`guided.whole.${d}`) }}</span>
                </label>
              </div>
            </template>
          </OptionList>
        </NumberedQuestion>

        <BaseButton variant="link" class="hidden! lg:inline-flex!" @click="emit('startOver')">{{ t('controls.startOver') }}</BaseButton>
      </div>

      <div class="min-w-0 flex-1 rounded-xl bg-white p-4 sm:p-5 lg:p-6 print:p-0">
        <slot name="result" />
      </div>
      <BaseButton variant="link" class="lg:hidden! print:hidden" @click="emit('startOver')">{{ t('controls.startOver') }}</BaseButton>
    </div>
  </section>
</template>
