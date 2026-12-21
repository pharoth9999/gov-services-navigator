import { ACTIONS, HOME_TYPES } from '../reference/dataset.types.js';
import { AREA_BASES } from '../match/matcher.js';

/** The tentative fields a model may draft (brief: POST /extract). Never a record. */
export interface ExtractDraft {
  khan_code: string | null;
  action: string | null;
  home_type: string | null;
  residential_only: boolean | null;
  area_m2: number | null;
  area_basis: (typeof AREA_BASES)[number];
  storeys: number | null;
  basement: boolean | null;
}

const KEYS = [
  'khan_code',
  'action',
  'home_type',
  'residential_only',
  'area_m2',
  'area_basis',
  'storeys',
  'basement',
] as const;

const nullableBool = (v: unknown) => v === null || typeof v === 'boolean';

/**
 * Validates a model response against the allowed schema and values. Anything
 * missing, extra or out of range returns null: the caller must then fall back
 * to the guided form, never treat it as a success.
 */
export function parseDraft(value: unknown, khanCodes: ReadonlySet<string>): ExtractDraft | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  const keys = Object.keys(v);
  if (keys.length !== KEYS.length || !KEYS.every((k) => k in v)) return null;
  if (v.khan_code !== null && !(typeof v.khan_code === 'string' && khanCodes.has(v.khan_code))) return null;
  if (v.action !== null && !(ACTIONS as readonly unknown[]).includes(v.action)) return null;
  if (v.home_type !== null && !(HOME_TYPES as readonly unknown[]).includes(v.home_type)) return null;
  if (!nullableBool(v.residential_only) || !nullableBool(v.basement)) return null;
  if (v.area_m2 !== null && !(typeof v.area_m2 === 'number' && Number.isFinite(v.area_m2) && v.area_m2 > 0)) return null;
  if (!(AREA_BASES as readonly unknown[]).includes(v.area_basis)) return null;
  if (v.storeys !== null && !(typeof v.storeys === 'number' && Number.isInteger(v.storeys) && v.storeys > 0)) return null;
  return v as unknown as ExtractDraft;
}
