// The service the kind of work alone points to, from the dataset's own map
// (reference.actions). A name to show early, never a match: /api/match still
// decides the record from every confirmed fact.
import type { Bilingual } from '@/types/common'
import type { Facts } from '@/types/match'
import type { Reference } from '@/types/reference'
import { answersFromFacts, mayBeOutside } from '@/utils/guided'

/** Same limit as `area_above_500` in backend/src/match/matcher.ts. */
const MAX_TOTAL_M2 = 500

/** A known fact may put the case outside the pilot. Only hides hints: the server decides. */
export const maybeOutsidePilot = (f: Facts): boolean =>
  mayBeOutside(answersFromFacts(f, false)) || (f.area_basis === 'total' && f.area_m2 !== null && f.area_m2 > MAX_TOTAL_M2)

/** null while the work is unknown, or when a known fact may put the case outside the pilot. */
export function likelyService(f: Facts, reference: Reference | null): Bilingual | null {
  if (!f.action || !reference || maybeOutsidePilot(f)) return null
  return reference.services[reference.actions[f.action] ?? ''] ?? null
}
