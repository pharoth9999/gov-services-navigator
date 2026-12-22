<script setup lang="ts">
// One numbered step of the result: which service, where to apply, and the
// papers ODC lists. Fee and time always say "ask the office": the data's
// figures are withheld because they are old and partly contradictory.
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Bilingual, Lang } from '@/types/common'
import type { RecordDocument } from '@/types/match'
import { copiesLabel, documentKey } from '@/utils/guidedSummary'

const props = defineProps<{
  number: number
  title: string
  reason: string
  /** true: the record that matches. false: a related service that may apply. */
  matches: boolean
  serviceLabel: string
  officeName: string
  recordId: number
  year: number
  documents: RecordDocument[] | null
  topics: Bilingual[]
}>()
/** Keys of the papers the citizen ticked. A tick is their own note, nothing more. */
const have = defineModel<string[]>('have', { required: true })
const { t, locale } = useI18n()
const lang = computed(() => locale.value as Lang)

const rows = computed(() => [
  { key: 'service', value: props.serviceLabel },
  { key: 'apply', value: props.officeName },
  { key: 'fee', value: t('guided.askOffice'), strong: true },
  { key: 'time', value: t('guided.askOffice'), strong: true },
  { key: 'source', value: t('guided.record', { year: props.year, id: props.recordId }) },
])
const papers = computed(() =>
  (props.documents ?? props.topics).map((d, i) => ({
    key: documentKey(props.recordId, i),
    name: d[lang.value],
    copies: props.documents ? copiesLabel(props.documents[i].copies, t) : null,
  })),
)
</script>

<template>
  <li class="flex gap-3 rounded-lg border p-4 sm:gap-4 sm:p-5" :class="matches ? 'border-slate-500' : 'border-slate-300'" data-testid="step">
    <span aria-hidden="true" class="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-800 text-[15px] leading-none font-bold text-white print:border print:bg-white print:text-black">{{ number }}</span>
    <div class="flex min-w-0 flex-1 flex-col gap-2.5">
      <span class="self-start rounded px-2 py-0.5 text-sm font-semibold" :class="matches ? 'bg-brand-50 text-brand-700' : 'bg-warn-50 text-warn-700'">
        {{ t(matches ? 'guided.matches' : 'guided.mayApply') }}
      </span>
      <h3 class="text-[19px] leading-normal font-bold">{{ title }}</h3>
      <p>{{ reason }}</p>
      <dl class="flex flex-col gap-1.5">
        <div v-for="r in rows" :key="r.key" class="flex gap-3">
          <dt class="w-28 shrink-0 text-slate-600">{{ t(`guided.${r.key}`) }}</dt>
          <dd class="min-w-0" :class="{ 'font-semibold': r.strong }">{{ r.value }}</dd>
        </div>
      </dl>
      <details class="border-t border-slate-300" :open="matches">
        <summary class="flex min-h-11 items-center gap-2 py-2.5 font-semibold text-brand-700">
          <svg aria-hidden="true" class="chevron shrink-0 print:hidden" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7" /></svg>
          {{ t(documents ? 'guided.documents' : 'guided.noDocuments', { n: papers.length }) }}
        </summary>
        <div class="flex flex-col gap-2.5 pb-1">
          <p class="text-[15px] text-slate-600">{{ documents ? t('guided.documentsAge', { year }) : t('guided.noDocumentsNote') }}</p>
          <ul class="divide-y divide-slate-300 border-y border-slate-300">
            <li v-for="p in papers" :key="p.key">
              <label class="flex min-h-11 items-start gap-3 py-2.5">
                <input v-model="have" type="checkbox" :value="p.key" class="mt-1 size-5 shrink-0 accent-brand-600" />
                <span class="min-w-0 flex-1">{{ p.name }}</span>
                <span v-if="p.copies" class="max-w-28 shrink-0 text-right text-sm leading-7 text-slate-600">{{ p.copies }}</span>
              </label>
            </li>
          </ul>
          <p v-if="documents" class="text-[15px]">{{ t('guided.documentsWho') }}</p>
        </div>
      </details>
    </div>
  </li>
</template>

<style scoped>
summary {
  list-style: none;
}
summary::-webkit-details-marker {
  display: none;
}
details[open] > summary .chevron {
  transform: rotate(90deg);
}
</style>
