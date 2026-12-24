import type { Bilingual } from './common'

/** One Window Service Office as ODC lists it. Missing values stay empty. */
export interface KhanOffice {
  address: Bilingual
  phones: string[]
  hours: Bilingual | null
  lat: number | null
  lng: number | null
}

/** GET /api/reference — backend/src/reference/reference.controller.ts */
export interface Reference {
  version: string
  odc_dataset_year: number
  /** `office: null` means ODC has no office record for that khan. */
  khans: Array<{ code: string; office: KhanOffice | null } & Bilingual>
  home_types: Record<string, Bilingual>
  actions: Record<string, string>
  /** Service label plus the question the citizen asks the office about that service. */
  services: Record<string, Bilingual & { ask: Bilingual }>
  /** Asked in every brief: does this office handle the case, and what applies today. */
  common_office_question: Bilingual
  notice: Bilingual
  owso_contact: string
  /** Official OWSO site; its online service options need case-specific confirmation. */
  owso_home: string
  /** ODC dataset pages the services and offices were read from. */
  sources: { services: string; offices: string }
}
