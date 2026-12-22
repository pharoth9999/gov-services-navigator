import type { AreaBasis } from './match'

// Mirrors backend/src/extract/extract-draft.ts. Update both in the same change.

/**
 * POST /api/extract answers 200 with this draft once the team's AI reader is
 * wired up (today it answers 503). Tentative fields only: never a record,
 * office, document list or fee. `one_building` is not drafted, so it is always asked.
 */
export interface ExtractDraft {
  khan_code: string | null
  action: string | null
  home_type: string | null
  residential_only: boolean | null
  area_m2: number | null
  area_basis: AreaBasis
  storeys: number | null
  basement: boolean | null
}
