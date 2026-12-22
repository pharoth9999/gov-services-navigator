<script setup lang="ts">
// One numbered step of the result: which service, where to apply, and the
// papers ODC lists. Its old copy counts are not shown. Fee and time always say "ask the office": the data's
// figures are withheld because they are old and partly contradictory.
import { computed } from 'vue'
import { useGuidedText } from '@/composables/useGuidedText'
import type { Bilingual } from '@/types/common'
import type { RecordDocument } from '@/types/match'
import { documentKey, officeMapUrl, type Office } from '@/utils/guidedSummary'

const props = defineProps<{
  number: number
  title: string
  reason: string
  /** true: the record that matches. false: a related service that may apply. */
  matches: boolean
  serviceLabel: string
  officeName: string
  /** null: ODC has no office for this khan, so the step links to the official directory. */
  office: Office
  directoryUrl: string | undefined
  recordId: number
  year: number
  documents: RecordDocument[] | null
  topics: Bilingual[]
}>()
/** Keys of the papers the citizen ticked. A tick is their own note, nothing more. */
const have = defineModel<string[]>('have', { required: true })
const { t, lang, digits } = useGuidedText()

interface Row { key: string; value: string; strong?: boolean; href?: string | null }
const rows = computed<Row[]>(() => [
  { key: 'service', value: props.serviceLabel },
  { key: 'fee', value: t('guided.askOffice'), strong: true },
  { key: 'time', value: t('guided.askOffice'), strong: true },
  props.office
    ? { key: 'apply', value: digits(props.office.address[lang.value]), href: officeMapUrl(props.office) }
    : { key: 'apply', value: t('brief.directory'), href: props.directoryUrl },
  ...(props.office?.phones.length ? [{ key: 'call', value: digits(props.office.phones[0]), href: `tel:${props.office.phones[0].replace(/\s/g, '')}` }] : []),
  { key: 'source', value: t('guided.record', { year: props.year, id: props.recordId }) },
])
const papers = computed(() =>
  (props.documents ?? props.topics).map((d, i) => ({
    key: documentKey(props.recordId, i),
    name: digits(d[lang.value]),
  })),
)
</script>

<template>
  <li class="flex break-inside-avoid gap-3 rounded-xl border border-slate-300 bg-white p-4 sm:gap-4 sm:p-5 print:px-3 print:py-2" data-testid="step">
    <span aria-hidden="true" class="flex size-9 shrink-0 items-center justify-center rounded-full bg-go-600 text-[15px] leading-none font-bold text-white print:size-6 print:border print:bg-white print:text-black">{{ digits(number) }}</span>
    <div class="flex min-w-0 flex-1 flex-col gap-2.5 print:gap-1">
      <div class="flex flex-col gap-1">
        <h3 class="pt-0.5 text-[20px] leading-normal font-bold">{{ title }}</h3>
        <!-- On paper the office block above already says where to go and whom to call. -->
        <p class="text-[15px] text-slate-600 print:hidden">{{ officeName }}</p>
      </div>
      <span class="self-start rounded px-2 py-0.5 text-sm font-semibold" :class="matches ? 'bg-mist-100 text-navy-800' : 'bg-warn-50 text-warn-700'">
        {{ t(matches ? 'guided.matches' : 'guided.mayApply') }}
      </span>
      <p>{{ reason }}</p>
      <dl class="flex flex-col gap-1.5 print:grid print:grid-cols-2 print:gap-x-6 print:gap-y-0">
        <div v-for="r in rows" :key="r.key" class="flex gap-3" :class="{ 'print:hidden': r.key === 'call' }">
          <dt class="w-28 shrink-0 print:w-24 text-slate-600">{{ t(`guided.${r.key}`) }}</dt>
          <dd class="min-w-0" :class="{ 'font-semibold': r.strong }">
            <a v-if="r.href" :href="r.href" :target="r.key === 'call' ? undefined : '_blank'" rel="noopener noreferrer" class="font-semibold text-navy-800 underline">{{ r.value }}</a>
            <template v-else>{{ r.value }}</template>
          </dd>
        </div>
      </dl>
      <details class="border-t border-slate-300" :open="matches">
        <summary class="flex min-h-11 items-center gap-2 py-2.5 font-bold print:py-1 text-navy-800">
          <svg aria-hidden="true" class="marker shrink-0 print:hidden" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M5 2.5v19L21 12z" /></svg>
          {{ t(documents ? 'guided.documents' : 'guided.noDocuments', { n: papers.length }) }}
        </summary>
        <div class="flex flex-col gap-2.5 pb-1 print:gap-1 print:pb-0">
          <p class="text-[15px] text-slate-600">{{ documents ? t('guided.documentsAge', { year }) : t('guided.noDocumentsNote') }}</p>
          <ul class="divide-y divide-slate-300 border-y border-slate-300 print:columns-2 print:gap-x-6 print:divide-y-0 print:border-0">
            <li v-for="p in papers" :key="p.key" class="break-inside-avoid">
              <label class="flex min-h-11 items-start gap-3 py-2.5 print:gap-2 print:py-0.5">
                <input v-model="have" type="checkbox" :value="p.key" class="mt-1 size-5 print:mt-0.5 print:size-3.5 shrink-0 accent-go-600" />
                <span class="min-w-0 flex-1">{{ p.name }}</span>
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
details[open] > summary .marker {
  transform: rotate(90deg);
}
</style>
