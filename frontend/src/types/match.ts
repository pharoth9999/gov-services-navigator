import type { Bilingual } from './common'

// Mirrors backend/src/match/matcher.ts. Update both in the same change.

export const ACTIONS = ['new_build', 'site_opening', 'repair', 'extension', 'demolition', 'site_closing'] as const
export const AREA_BASES = ['plot', 'single_floor', 'total', 'unknown'] as const
export type AreaBasis = (typeof AREA_BASES)[number]

/** Facts kept in page memory. null = unknown. Never stored in URLs or browser storage. */
export interface Facts {
  one_building: boolean | null
  khan_code: string | null
  action: string | null
  home_type: string | null
  residential_only: boolean | null
  area_m2: number | null
  area_basis: AreaBasis
  storeys: number | null
  basement: boolean | null
}

/** POST /api/match request body. */
export interface MatchRequest extends Facts {
  confirmed: boolean
}

/** One paper ODC lists. `copies: null` means ODC states no number. */
export interface RecordDocument extends Bilingual {
  copies: number | null
}

/** Another service ODC lists for the same home and size. Shown as "may apply", never as the match. */
export interface RelatedRecord {
  odc_id: number
  service: string
  service_label: Bilingual
  documents: RecordDocument[] | null
  topics: Array<{ key: string } & Bilingual>
}

export interface MatchedRecord {
  odc_id: number
  odc_year: number
  action: string
  service: string
  service_label: Bilingual
  home_type: string
  home_type_label: Bilingual
  min_exclusive_m2: number
  max_inclusive_m2: number
  total_m2: number
  khan: { code: string } & Bilingual
  /** null: no document list for this record. */
  documents: RecordDocument[] | null
  related: RelatedRecord[]
  topics: Array<{ key: string } & Bilingual>
  office_question: Bilingual
  common_office_question: Bilingual
  notice: Bilingual
  source_notes: Array<{ flag: string; note: string }>
  sources: Record<string, string>
  dataset_version: string
}

export type MatchResult =
  | { status: 'needs_clarification'; fields: string[]; invalid: string[] }
  | { status: 'outside_scope'; reasons: string[] }
  | { status: 'unresolved'; reason: string }
  | { status: 'matched'; record: MatchedRecord }

export type TopicChoice = 'ask' | 'have' | 'need'
