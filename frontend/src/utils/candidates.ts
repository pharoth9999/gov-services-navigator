// The records /api/match says are still possible while answers are missing, as
// text for the result screen, paper and the copied summary. Never a match: no
// record ID, documents or fee, and the order says nothing about likelihood.
import type { Lang } from '@/types/common'
import type { MatchResult } from '@/types/match'
import type { Translate } from '@/utils/brief'

export function candidateLines(result: MatchResult | null, t: Translate, lang: Lang): string[] {
  if (result?.status !== 'needs_clarification') return []
  const groups = new Map<string, { label: string; ranges: Set<string> }>()
  for (const c of result.candidates ?? []) {
    const key = `${c.service}:${c.home_type}`
    if (!groups.has(key)) groups.set(key, { label: `${c.service_label[lang]} — ${c.home_type_label[lang]}`, ranges: new Set() })
    groups.get(key)!.ranges.add(t('result.rangeOption', { min: c.min_exclusive_m2, max: c.max_inclusive_m2 }))
  }
  return [...groups.values()].map(g => `${g.label}: ${[...g.ranges].join('; ')}`)
}
