import type { Bilingual } from './common'

/** GET /api/reference — backend/src/reference/reference.controller.ts */
export interface Reference {
  version: string
  odc_dataset_year: number
  khans: Array<{ code: string } & Bilingual>
  home_types: Record<string, Bilingual>
  actions: Record<string, string>
  /** Service label plus the question the citizen asks the office about that service. */
  services: Record<string, Bilingual & { ask: Bilingual }>
  /** Asked in every brief: does this office handle the case, and what applies today. */
  common_office_question: Bilingual
  notice: Bilingual
  owso_contact: string
}
