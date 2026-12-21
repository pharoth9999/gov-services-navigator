import type { Bilingual } from './common'

/** GET /api/reference — backend/src/reference/reference.controller.ts */
export interface Reference {
  version: string
  odc_dataset_year: number
  khans: Array<{ code: string } & Bilingual>
  home_types: Record<string, Bilingual>
  actions: Record<string, string>
  services: Record<string, Bilingual>
  notice: Bilingual
  owso_contact: string
}
