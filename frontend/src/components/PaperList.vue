<script setup lang="ts">
// The papers ODC lists for one record, to tick. A tick is the citizen's own note, nothing more.
// ODC's old copy counts are not shown.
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
  (props.documents ?? props.topics).map((d, i) => ({ key: documentKey(props.recordId, i), name: digits(d[lang.value]) })),
)
</script>

<template>
  <div>
    <ul class="divide-y divide-line border-b border-line print:columns-2 print:gap-x-6 print:divide-y-0 print:border-0">
      <li v-for="p in papers" :key="p.key" class="break-inside-avoid">
        <CheckboxField v-model="have" :value="p.key" :label="p.name" class="py-3! print:py-0.5!" />
      </li>
    </ul>
    <p v-if="!short || !documents" class="mt-3 text-[15px] text-muted print:mt-1">{{ t(documents ? 'result.papersWho' : 'result.noPapers') }}</p>
  </div>
</template>
