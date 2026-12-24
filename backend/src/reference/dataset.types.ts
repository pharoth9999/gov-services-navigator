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

/** One Window Service Office of a khan, as ODC lists it. Missing values stay empty, never filled in. */
export interface KhanOffice {
  address: Bilingual;
  phones: string[];
  hours: Bilingual | null;
  lat: number | null;
  lng: number | null;
}

export interface Khan extends Bilingual {
  code: string;
  /** null: ODC has no office record for this khan (Kamboul). */
  office: KhanOffice | null;
}

/** One paper ODC lists for a record. `copies: null` means ODC states no number. */
export interface RecordDocument extends Bilingual {
  copies: number | null;
}

/**
 * ODC's service fee for a record, from its Khmer file (2020). Either an amount
 * in riel, in town and out of town, or a share of the construction permit fee,
 * whose amount ODC does not give. `null` on a record: withheld because a review
 * flag says not to quote it (189, 190). Never a current or official price.
 */
export type RecordFee =
  | { kind: 'riel'; in_town_khr: number; out_of_town_khr: number }
  | { kind: 'percent_of_permit_fee'; percent: number };

export interface OdcRecord {
  odc_id: number;
  service: string;
  home_type: string;
  min_exclusive_m2: number;
  max_inclusive_m2: number;
  /** ODC's document list. null: not available for this record, so none is shown. */
  documents: RecordDocument[] | null;
  /** ODC's fee (2020); null when withheld. */
  fee: RecordFee | null;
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
 * name these IDs. Record 191 is mentioned only as the comparison used to
 * identify the atypical tariff on 190; its own fee is not withheld.
 */
export const REVIEW_FLAG_RECORDS: Record<string, number[]> = {
  english_intent_differs: [148],
  nonsequential_id: [169, 170],
  different_fees_by_language: [189],
  atypical_tariff: [190],
};
