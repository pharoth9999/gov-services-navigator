// The records /api/match says are still possible while answers are missing, as
// text for the result screen, paper and the copied summary. Never a match: no
// record ID, documents or fee, and the order says nothing about likelihood.
import type { Lang } from '@/types/common'
import type { MatchResult } from '@/types/match'
import type { Translate } from '@/utils/brief'

export function candidateLines(result: MatchResult | null, t: Translate, lang: Lang): string[] {
  if (result?.status !== 'needs_clarification') return []
  const lines = (result.candidates ?? []).map((c) =>
    t('result.candidateLine', {
      service: c.service_label[lang],
      home: c.home_type_label[lang],
      min: c.min_exclusive_m2,
      max: c.max_inclusive_m2,
    }),
  )
  return [...new Set(lines)]
}
