// Shape of the versioned F5 construction JSON (data/F5_Construction_Data.json).
// The JSON file is the single source of truth. Postgres holds a seeded copy.

export interface Bilingual {
  en: string;
  km: string;
}

export const ACTIONS = [
  'new_build',
  'site_opening',
  'repair',
  'extension',
  'demolition',
  'site_closing',
] as const;
export type Action = (typeof ACTIONS)[number];

export const HOME_TYPES = ['flat', 'villa', 'masonry_wood'] as const;
export type HomeType = (typeof HOME_TYPES)[number];

export const SERVICE_GROUPS = [
  'new_build',
  'site_opening',
  'existing_work',
  'site_closing',
] as const;
export type ServiceGroup = (typeof SERVICE_GROUPS)[number];

export interface ServiceEntry extends Bilingual {
  topics: Bilingual[];
  ask: Bilingual;
}

export interface Khan extends Bilingual {
  code: string;
}

export interface OdcRecord {
  odc_id: number;
  service: string;
  home_type: string;
  min_exclusive_m2: number;
  max_inclusive_m2: number;
}

export interface Dataset {
  name: string;
  version: string;
  metadata: Record<string, unknown> & {
    reviewed_on: string;
    odc_dataset_year: number;
  };
  sources: Record<string, string>;
  scope: Record<string, unknown>;
  home_types: Record<string, Bilingual>;
  services: Record<string, ServiceEntry>;
  actions: Record<string, string>;
  common_office_question: Bilingual;
  notice: Bilingual;
  khans: Khan[];
  review_flags: Record<string, string>;
  records: OdcRecord[];
}

/**
 * Which ODC records each review flag in the dataset concerns. The flag texts
 * name these IDs; the brief (section "Data issues that must survive
 * implementation") lists 148, 169, 170, 189, 190 and 191.
 */
export const REVIEW_FLAG_RECORDS: Record<string, number[]> = {
  english_intent_differs: [148],
  nonsequential_id: [169, 170],
  different_fees_by_language: [189],
  atypical_tariff: [190, 191],
};
