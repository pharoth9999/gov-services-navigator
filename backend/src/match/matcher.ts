import {
  ACTIONS,
  HOME_TYPES,
  REVIEW_FLAG_RECORDS,
  type Action,
  type Bilingual,
  type Dataset,
  type HomeType,
  type OdcRecord,
  type RecordDocument,
  type RecordFee,
} from '../reference/dataset.types.js';

/**
 * Deterministic matcher (brief: "Matching rules" and "POST /match").
 *
 * - No model, no ranking, no rounding, no clamping.
 * - A confirmed record is returned only when every fact is confirmed and
 *   exactly one row satisfies:
 *     row.service == actions[action]
 *     row.home_type == confirmed home type
 *     row.min_exclusive_m2 < total <= row.max_inclusive_m2
 * - Unknown facts stay unknown and produce `needs_clarification`. It may list
 *   `candidates`: the rows the known facts leave possible. They are not matches.
 */

export const MATCH_FIELDS = [
  'one_building',
  'khan_code',
  'action',
  'home_type',
  'residential_only',
  'area_m2',
  'area_basis',
  'area_range',
  'storeys',
  'basement',
  'confirmed',
] as const;
export type MatchField = (typeof MATCH_FIELDS)[number];

/** Location answers besides a khan code. Kept distinct, as the brief asks. */
export const KHAN_OUTSIDE = 'outside_phnom_penh';
export const KHAN_UNSURE = 'unsure';
/** Home type answer for a building the pilot does not cover. */
export const HOME_TYPE_OTHER = 'other';
export const AREA_BASES = ['plot', 'single_floor', 'total', 'unknown'] as const;

/** Raw request. Values are untrusted and may be any JSON type. */
export type MatchInput = Partial<Record<MatchField, unknown>>;

export interface AreaRange {
  min_exclusive_m2: number;
  max_inclusive_m2: number;
}

export type OutsideReason =
  | 'outside_phnom_penh'
  | 'not_residential_only'
  | 'unsupported_home_type'
  | 'basement'
  | 'too_many_storeys'
  | 'area_above_500';

export type UnresolvedReason = 'index_unavailable' | 'no_row' | 'multiple_rows';

/**
 * Another service ODC lists for the same home type and floor area. It is not
 * the citizen's match: the page tags it "may apply" and tells them to ask.
 */
export interface RelatedRecord {
  odc_id: number;
  service: string;
  service_label: Bilingual;
  documents: RecordDocument[] | null;
  /** ODC's 2020 fee; null when withheld. */
  fee: RecordFee | null;
  topics: Array<{ key: string } & Bilingual>;
}

/** Services shown after the matched one, by action. Our guide, not an official order. */
const RELATED_SERVICES: Partial<Record<Action, string[]>> = {
  new_build: ['site_opening', 'site_closing'],
};

export interface MatchedRecord {
  odc_id: number;
  odc_year: number;
  action: Action;
  service: string;
  service_label: Bilingual;
  home_type: HomeType;
  home_type_label: Bilingual;
  min_exclusive_m2: number;
  max_inclusive_m2: number;
  total_m2: number | null;
  area_range?: AreaRange;
  khan: { code: string; en: string; km: string };
  /** ODC's document list for this record; null when there is none. */
  documents: RecordDocument[] | null;
  /** ODC's 2020 fee, labelled as old on the page; null when a review flag withholds it. */
  fee: RecordFee | null;
  related: RelatedRecord[];
  topics: Array<{ key: string } & Bilingual>;
  office_question: Bilingual;
  common_office_question: Bilingual;
  notice: Bilingual;
  source_notes: Array<{ flag: string; note: string }>;
  sources: Record<string, string>;
  dataset_version: string;
}

/**
 * A row the known facts leave possible while others are missing. Never a match:
 * no fee, documents or topics, and the page does not show the ID.
 */
export interface CandidateRecord {
  odc_id: number;
  service: string;
  service_label: Bilingual;
  home_type: string;
  home_type_label: Bilingual;
  min_exclusive_m2: number;
  max_inclusive_m2: number;
}

export type MatchResult =
  | {
      status: 'needs_clarification';
      fields: MatchField[];
      invalid: MatchField[];
      /** Left out when there are none. That does not mean no service exists. */
      candidates?: CandidateRecord[];
    }
  | { status: 'outside_scope'; reasons: OutsideReason[] }
  | { status: 'unresolved'; reason: UnresolvedReason }
  | { status: 'matched'; record: MatchedRecord }
  | { status: 'estimated'; record: MatchedRecord };

/** Sources shown with a match. Other links in the JSON are research context only. */
const HANDOFF_SOURCES = ['odc_metadata', 'odc_km', 'odc_en', 'owso_contact'];

/** The one matching rule: exact group, exact home type, min < total <= max. */
const findRows = (d: Dataset, service: string, homeType: unknown, total: number): OdcRecord[] =>
  d.records.filter(
    (row) =>
      row.service === service &&
      row.home_type === homeType &&
      row.min_exclusive_m2 < total &&
      total <= row.max_inclusive_m2,
  );

const keyedTopics = (d: Dataset, service: string) =>
  d.services[service].topics.map((t, i) => ({ key: `${service}.${i}`, en: t.en, km: t.km }));

const isFiniteNumber = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v);

function isValidAreaRange(v: unknown): v is AreaRange {
  if (!v || typeof v !== 'object' || Array.isArray(v))
    return false;

  const range = v as Record<string, unknown>;
  const min = range.min_exclusive_m2;
  const max = range.max_inclusive_m2;

  return (
    isFiniteNumber(min) &&
    isFiniteNumber(max) &&
    min >= 0 &&
    max > min
  );
}

function overlapsAreaRange(
  row: AreaRange,
  range: AreaRange,
): boolean {
  return (
    Math.max(
      row.min_exclusive_m2,
      range.min_exclusive_m2,
    ) <
    Math.min(
      row.max_inclusive_m2,
      range.max_inclusive_m2,
    )
  );
}

/**
 * Rows of the action's service that no known fact rules out, in dataset order
 * (not ranked). Only a total floor area narrows the bands, by the same limits
 * as the match. Callers pass valid input only.
 */
function findCandidates(d: Dataset, input: MatchInput): CandidateRecord[] {
  if (typeof input.action !== 'string') return [];
  const group = d.actions[input.action];
  const label = d.services[group];
  if (!label) return [];
  const { home_type: homeType, area_m2: area } = input;
  const total = input.area_basis === 'total' && isFiniteNumber(area) ? area : null;

  const range =
    input.area_basis === 'total' &&
    isValidAreaRange(input.area_range)
      ? input.area_range
      : null;

  return d.records
    .filter(
      (row) =>
        row.service === group &&
        (homeType == null || row.home_type === homeType) &&
        d.home_types[row.home_type] !== undefined &&
        (total === null ||
          (row.min_exclusive_m2 < total &&
            total <= row.max_inclusive_m2)) &&
        (range === null || overlapsAreaRange(row, range)),
    )
    .map((row) => ({
      odc_id: row.odc_id,
      service: row.service,
      service_label: { en: label.en, km: label.km },
      home_type: row.home_type,
      home_type_label: d.home_types[row.home_type],
      min_exclusive_m2: row.min_exclusive_m2,
      max_inclusive_m2: row.max_inclusive_m2,
    }));
}

export function evaluateMatch(input: MatchInput, dataset: Dataset | null): MatchResult {
  const missing: MatchField[] = [];
  const invalid: MatchField[] = [];
  const outside: OutsideReason[] = [];

  // --- One building -------------------------------------------------------
  if (input.one_building !== true) {
    if (input.one_building === false || input.one_building == null) missing.push('one_building');
    else invalid.push('one_building');
  }

  // --- Location -----------------------------------------------------------
  const khanCode = input.khan_code;
  const khanCodes = new Set((dataset?.khans ?? []).map((k) => k.code));
  if (khanCode === KHAN_OUTSIDE) outside.push('outside_phnom_penh');
  else if (khanCode == null || khanCode === KHAN_UNSURE) missing.push('khan_code');
  else if (typeof khanCode !== 'string' || (dataset && !khanCodes.has(khanCode)))
    invalid.push('khan_code');

  // --- Action -------------------------------------------------------------
  const action = input.action;
  if (action == null) missing.push('action');
  else if (typeof action !== 'string' || !(ACTIONS as readonly string[]).includes(action))
    invalid.push('action');

  // --- Home type and use --------------------------------------------------
  const homeType = input.home_type;
  if (homeType === HOME_TYPE_OTHER) outside.push('unsupported_home_type');
  else if (homeType == null) missing.push('home_type');
  else if (typeof homeType !== 'string' || !(HOME_TYPES as readonly string[]).includes(homeType))
    invalid.push('home_type');

  if (input.residential_only === false) outside.push('not_residential_only');
  else if (input.residential_only == null) missing.push('residential_only');
  else if (input.residential_only !== true) invalid.push('residential_only');

  // --- Area: only a confirmed total floor area can drive the lookup -------
  const area = input.area_m2;
  const basis = input.area_basis;

  const range = input.area_range;

  if (range != null) {
    if (
      !isValidAreaRange(range) ||
      area != null ||
      basis !== 'total'
    ) {
      invalid.push('area_range');
    } else if (range.min_exclusive_m2 >= 500) {
      outside.push('area_above_500');
    }
  }

  if (basis != null && !(AREA_BASES as readonly string[]).includes(basis as string))
    invalid.push('area_basis');
  else if (basis !== 'total') missing.push('area_basis');

  if (area == null) missing.push('area_m2');
  else if (!isFiniteNumber(area) || area <= 0) invalid.push('area_m2');
  else if (basis === 'total' && area > 500) outside.push('area_above_500');

  // --- Height and basement ------------------------------------------------
  const storeys = input.storeys;
  if (storeys == null) missing.push('storeys');
  else if (!isFiniteNumber(storeys) || !Number.isInteger(storeys) || storeys < 1)
    invalid.push('storeys');
  else if (storeys > 4) outside.push('too_many_storeys');

  if (input.basement === true) outside.push('basement');
  else if (input.basement == null) missing.push('basement');
  else if (input.basement !== false) invalid.push('basement');

  // A known fact that excludes the case is explained immediately.
  if (outside.length > 0) return { status: 'outside_scope', reasons: outside };

  if (input.confirmed !== true) missing.push('confirmed');
  const estimate = isValidAreaRange(range) && range.max_inclusive_m2 <= 500 &&
    basis === 'total' && area == null && invalid.length === 0 &&
    missing.length === 1 && missing[0] === 'area_m2' ? range : null;
  const estimatedRows = estimate && dataset && Array.isArray(dataset.records)
    ? dataset.records.filter(row => row.service === dataset.actions[action as Action] &&
        row.home_type === homeType && overlapsAreaRange(row, estimate)) : [];
  const estimated = estimate !== null && estimatedRows.length === 1 &&
    estimatedRows[0].min_exclusive_m2 <= estimate.min_exclusive_m2 &&
    estimatedRows[0].max_inclusive_m2 >= estimate.max_inclusive_m2;
  if (!estimated && (missing.length > 0 || invalid.length > 0)) {
    const candidates =
      dataset && Array.isArray(dataset.records) && invalid.length === 0 && input.one_building === true
        ? findCandidates(dataset, input)
        : [];
    return {
      status: 'needs_clarification',
      fields: missing,
      invalid,
      ...(candidates.length > 0 ? { candidates } : {}),
    };
  }

  // --- Lookup -------------------------------------------------------------
  if (!dataset || !Array.isArray(dataset.records)) {
    return { status: 'unresolved', reason: 'index_unavailable' };
  }
  const exactAction = action as Action;
  const group = dataset.actions[exactAction];
  const total = estimated ? null : area as number;
  const rows = estimated ? estimatedRows : findRows(dataset, group, homeType, total!);
  if (rows.length === 0) return { status: 'unresolved', reason: 'no_row' };
  if (rows.length > 1) return { status: 'unresolved', reason: 'multiple_rows' };

  const row = rows[0];
  const service = dataset.services[row.service];
  const khan = dataset.khans.find((k) => k.code === khanCode)!;
  if (!service || !dataset.home_types[row.home_type]) {
    return { status: 'unresolved', reason: 'index_unavailable' };
  }

  const source_notes = Object.entries(REVIEW_FLAG_RECORDS)
    .filter(([flag, ids]) => ids.includes(row.odc_id) && dataset.review_flags?.[flag])
    .map(([flag]) => ({ flag, note: dataset.review_flags[flag] }));

  const sources: Record<string, string> = {};
  for (const key of HANDOFF_SOURCES) {
    if (dataset.sources?.[key]) sources[key] = dataset.sources[key];
  }

  // Same rule for the related services; anything but exactly one row is left out.
  const related = (RELATED_SERVICES[exactAction] ?? []).flatMap((key): RelatedRecord[] => {
    const found = estimated && estimate
      ? dataset.records.filter(row => row.service === key && row.home_type === homeType && overlapsAreaRange(row, estimate))
      : findRows(dataset, key, homeType, total!);
    if (estimated && estimate && (found.length !== 1 || found[0].min_exclusive_m2 > estimate.min_exclusive_m2 || found[0].max_inclusive_m2 < estimate.max_inclusive_m2)) return [];
    const label = dataset.services[key];
    if (found.length !== 1 || !label) return [];
    return [
      {
        odc_id: found[0].odc_id,
        service: key,
        service_label: { en: label.en, km: label.km },
        documents: found[0].documents,
        fee: found[0].fee,
        topics: keyedTopics(dataset, key),
      },
    ];
  });

  return {
    status: estimated ? 'estimated' : 'matched',
    record: {
      odc_id: row.odc_id,
      odc_year: dataset.metadata.odc_dataset_year,
      action: exactAction,
      service: row.service,
      service_label: { en: service.en, km: service.km },
      home_type: row.home_type as HomeType,
      home_type_label: dataset.home_types[row.home_type],
      min_exclusive_m2: row.min_exclusive_m2,
      max_inclusive_m2: row.max_inclusive_m2,
      total_m2: total,
      ...(estimated && estimate ? { area_range: estimate } : {}),
      khan: { code: khan.code, en: khan.en, km: khan.km },
      documents: row.documents,
      fee: row.fee,
      related,
      topics: keyedTopics(dataset, row.service),
      office_question: service.ask,
      common_office_question: dataset.common_office_question,
      notice: dataset.notice,
      source_notes,
      sources,
      dataset_version: dataset.version,
    },
  };
}
