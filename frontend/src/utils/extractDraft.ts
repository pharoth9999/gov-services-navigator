// Checks an /api/extract answer before any of it reaches the citizen's facts.
// The server already validates with parseDraft(); this mirrors it so the browser
// never trusts a response it cannot verify. Anything unexpected → null → ask instead.
import type { ExtractDraft } from '@/types/extract'
import { ACTIONS, AREA_BASES, type Facts } from '@/types/match'

const KEYS: Array<keyof ExtractDraft> = [
  'khan_code',
  'action',
  'home_type',
  'residential_only',
  'area_m2',
  'area_basis',
  'storeys',
  'basement',
]

const nullableBool = (v: unknown) => v === null || typeof v === 'boolean'

export function toDraft(
  value: unknown,
  khanCodes: ReadonlySet<string>,
  homeTypes: ReadonlySet<string>,
): ExtractDraft | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const v = value as Record<string, unknown>
  const keys = Object.keys(v)
  if (keys.length !== KEYS.length || !KEYS.every((k) => k in v)) return null
  if (v.khan_code !== null && !(typeof v.khan_code === 'string' && khanCodes.has(v.khan_code))) return null
  if (v.action !== null && !(ACTIONS as readonly unknown[]).includes(v.action)) return null
  if (v.home_type !== null && !(typeof v.home_type === 'string' && homeTypes.has(v.home_type))) return null
  if (!nullableBool(v.residential_only) || !nullableBool(v.basement)) return null
  if (v.area_m2 !== null && !(typeof v.area_m2 === 'number' && Number.isFinite(v.area_m2) && v.area_m2 > 0)) return null
  if (!(AREA_BASES as readonly unknown[]).includes(v.area_basis)) return null
  if (v.storeys !== null && !(typeof v.storeys === 'number' && Number.isInteger(v.storeys) && v.storeys > 0)) return null
  return v as unknown as ExtractDraft
}

/** The draft's fields on top of blank facts. `one_building` stays unknown. */
export function factsFromDraft(blank: Facts, draft: ExtractDraft): Facts {
  return { ...blank, ...draft }
}

/** True when the draft found at least one fact. */
export function draftHasFacts(draft: ExtractDraft): boolean {
  return KEYS.some((k) => (k === 'area_basis' ? draft.area_basis !== 'unknown' : draft[k] !== null))
}
