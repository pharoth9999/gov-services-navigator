<script setup lang="ts">
// The papers ODC lists for one record, to tick. A tick is the citizen's own note, nothing more.
// ODC's copy count stands beside each paper ("×5"), with a note that it is from 2020.
// Where ODC states no number, none is shown: never a guess.
import { computed } from 'vue'
import CheckboxField from '@/components/CheckboxField.vue'
import { useText } from '@/composables/useText'
import type { Bilingual } from '@/types/common'
import type { RecordDocument } from '@/types/match'
import { documentKey } from '@/utils/guidedSummary'

const props = defineProps<{
  recordId: number
  documents: RecordDocument[] | null
  topics: Bilingual[]
  /** The note on who prepares the papers already stands above. */
  short?: boolean
}>()
const have = defineModel<string[]>('have', { required: true })
const { t, lang, digits } = useText()
const papers = computed(() =>
  (props.documents ?? props.topics).map((d, i) => ({
    key: documentKey(props.recordId, i),
    name: digits(d[lang.value]),
    copies: 'copies' in d && typeof d.copies === 'number' ? d.copies : null,
  })),
)
const anyCopies = computed(() => papers.value.some((p) => p.copies !== null))
</script>

<template>
  <div>
    <ul class="divide-y divide-line border-b border-line print:columns-2 print:gap-x-6 print:divide-y-0 print:border-0">
      <li v-for="p in papers" :key="p.key" class="flex items-start gap-3 break-inside-avoid">
        <CheckboxField v-model="have" :value="p.key" :label="p.name" class="min-w-0 flex-1 py-3! print:py-0.5!" />
        <span v-if="p.copies !== null" class="mt-3 shrink-0 rounded-full bg-brand-50 px-2.5 py-0.5 text-[15px] font-bold text-brand-600 tabular-nums print:mt-0.5 print:bg-transparent print:p-0" data-testid="copies">
          <span aria-hidden="true">×{{ digits(p.copies) }}</span>
          <span class="sr-only">{{ t('result.copies', { n: p.copies }) }}</span>
        </span>
      </li>
    </ul>
    <p v-if="!short || !documents" class="mt-3 text-[15px] text-muted print:mt-1">{{ t(documents ? 'result.papersWho' : 'result.noPapers') }}</p>
    <p v-if="anyCopies" class="mt-1.5 text-[15px] text-muted" data-testid="copies-note">{{ t('result.copiesNote') }}</p>
  </div>
</template>
