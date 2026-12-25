// Builds the parts of a preparation brief that do not come from a matched record:
// the citizen's known facts and the questions to ask, grouped by who can answer.
// Pure functions: no record is ever chosen here, and nothing is guessed.
// The record itself (ID, area band, topic checklist) is shown only for a match.
import type { ApiErrorKind } from '@/types/api'
import type { Lang } from '@/types/common'
import type { Facts, MatchResult } from '@/types/match'
import type { Reference } from '@/types/reference'
import { FIVE_OR_MORE } from '@/utils/guided'

export type Translate = (key: string, named?: Record<string, unknown>) => string

/** The rows of the review screen, in the mockup's order. */
export type FactKey = 'khan_code' | 'action' | 'home_type' | 'size' | 'use' | 'basement'

export interface FactLine {
  key: FactKey
  label: string
  /** null: nothing is known yet. Never filled in. */
  value: string | null
  /** At least one part of this row is still open, so no record can be looked up. */
  open: boolean
  /** Small print under the value, e.g. "not used for the match" for a plot size. */
  note?: string
}

export type Answerer = 'designer' | 'owner' | 'office'

export interface QuestionGroup {
  who: Answerer
  questions: string[]
}

/** Field names the matcher (and openFields below) can report as open. */
export type OpenField = keyof Facts | 'confirmed'

/**
 * Who can answer each open fact. Building measurements come from drawings,
 * so the designer (or builder) answers them; the rest the owner knows.
 */
const ANSWERER: Record<OpenField, Exclude<Answerer, 'office'>> = {
  area_m2: 'designer',
  area_basis: 'designer',
  area_range: 'designer',
  storeys: 'designer',
  basement: 'designer',
  one_building: 'owner',
  khan_code: 'owner',
  action: 'owner',
  home_type: 'owner',
  residential_only: 'owner',
  confirmed: 'owner',
}

/** "2 floors". Five stands for "5 or more", the last choice in the form. */
export function storeysLabel(storeys: number, t: Translate): string {
  if (storeys === 1) return t('facts.storeysOne')
  return storeys === FIVE_OR_MORE ? t('facts.storeysMore') : t('facts.storeysValue', { n: storeys })
}

/** The khan as the citizen chose it, or null when it is not known. */
export function khanLabel(facts: Facts, reference: Reference | null, t: Translate, lang: Lang): string | null {
  if (!facts.khan_code || facts.khan_code === 'unsure') return null
  if (facts.khan_code === 'outside_phnom_penh') return t('review.outsidePP')
  return reference?.khans.find((k) => k.code === facts.khan_code)?.[lang] ?? facts.khan_code
}

export function homeLabel(facts: Facts, reference: Reference | null, t: Translate, lang: Lang): string | null {
  if (!facts.home_type) return null
  return facts.home_type === 'other' ? t('review.other') : (reference?.home_types[facts.home_type]?.[lang] ?? facts.home_type)
}

/** Every fact as one row. What is unknown stays open; only a total floor area counts as the size. */
export function factRows(facts: Facts, reference: Reference | null, t: Translate, lang: Lang): FactLine[] {
  const join = (...parts: Array<string | null>) => parts.filter(Boolean).join(t('facts.join')) || null
  const row = (key: FactKey, value: string | null, open = value === null, note?: string): FactLine => ({
    key,
    label: t(`facts.${key}`),
    value,
    open,
    ...(note ? { note } : {}),
  })
  const khan = khanLabel(facts, reference, t, lang)
  const basis = facts.area_basis
  const area = facts.area_range ? t('facts.areaRange', { min: facts.area_range.min_exclusive_m2, max: facts.area_range.max_inclusive_m2 }) : facts.area_m2 === null ? null : t(`facts.area_${basis}`, { area: facts.area_m2 })
  const areaNote = area === null || basis === 'total' ? undefined : t(basis === 'unknown' ? 'facts.basisUnknown' : 'facts.notUsed')
  const building = facts.one_building === null ? null : t(facts.one_building ? 'facts.oneBuilding' : 'facts.notOneBuilding')

  return [
    row('khan_code', khan && facts.khan_code !== 'outside_phnom_penh' ? t('facts.inPhnomPenh', { khan }) : khan),
    row('action', facts.action && t(`action.${facts.action}`)),
    row('home_type', join(homeLabel(facts, reference, t, lang), building), facts.home_type === null || facts.one_building === null),
    row(
      'size',
      join(facts.storeys === null ? null : storeysLabel(facts.storeys, t), area),
      facts.storeys === null || (facts.area_m2 === null && !facts.area_range) || basis !== 'total',
      areaNote,
    ),
    row('use', facts.residential_only === null ? null : t(facts.residential_only ? 'facts.homeOnly' : 'facts.notHomeOnly')),
    row('basement', facts.basement === null ? null : t(facts.basement ? 'facts.hasBasement' : 'facts.none')),
  ]
}

/**
 * Open facts when /api/match could not be reached, so the citizen still leaves
 * with questions. Lists unknowns only; it never decides scope or a record.
 */
export function openFields(facts: Facts, confirmed: boolean): OpenField[] {
  const open: OpenField[] = []
  if (facts.one_building !== true) open.push('one_building')
  if (facts.khan_code == null || facts.khan_code === 'unsure') open.push('khan_code')
  if (facts.action == null) open.push('action')
  if (facts.home_type == null) open.push('home_type')
  if (facts.residential_only == null) open.push('residential_only')
  if (facts.area_basis !== 'total') open.push('area_basis')
  if (facts.area_m2 == null && !facts.area_range) open.push('area_m2')
  if (facts.storeys == null) open.push('storeys')
  if (facts.basement == null) open.push('basement')
  if (!confirmed) open.push('confirmed')
  return open
}

/**
 * The open fields worth a question of their own. Confirming is a step in this
 * form, not a question, and with no area at all both area fields ask for the same total.
 */
export function clarificationFields<T extends string>(fields: readonly T[]): Array<Exclude<T, 'confirmed'>> {
  const unique = [...new Set(fields)].filter((f): f is Exclude<T, 'confirmed'> => f !== 'confirmed')
  return unique.filter((f) => f !== 'area_basis' || !(unique as string[]).includes('area_m2'))
}

/**
 * Questions for the office. The text comes from the reference data (the
 * service's question when the action is known, then the common question).
 * Only when the reference data is unavailable is the UI fallback used.
 */
export function officeQuestions(facts: Facts, reference: Reference | null, t: Translate, lang: Lang): string[] {
  const questions: string[] = []
  const service = facts.action ? reference?.actions[facts.action] : undefined
  const ask = service ? reference?.services[service]?.ask : undefined
  if (ask) questions.push(ask[lang])
  if (reference?.common_office_question) questions.push(reference.common_office_question[lang])
  return questions.length > 0 ? questions : [t('brief.officeFallback')]
}

export interface GroupInput {
  result: MatchResult | null
  error: ApiErrorKind | null
  facts: Facts
  confirmed: boolean
  reference: Reference | null
  t: Translate
  te: (key: string) => boolean
  lang: Lang
}

/**
 * Questions for a brief without a match, grouped by who can answer.
 * - needs_clarification, or a failed request: designer, owner, then office.
 * - outside_scope and unresolved: the facts are known, so only the office.
 * - matched: none here; the matched brief shows the record's own questions.
 */
export function questionGroups(input: GroupInput): QuestionGroup[] {
  const { result, error, facts, confirmed, reference, t, te, lang } = input
  if (result?.status === 'matched' || result?.status === 'estimated') return []
  if (!result && !error) return []

  const office: QuestionGroup = { who: 'office', questions: officeQuestions(facts, reference, t, lang) }
  if (result?.status === 'outside_scope' || result?.status === 'unresolved') return [office]

  const fields = clarificationFields<string>(
    result?.status === 'needs_clarification' ? [...result.invalid, ...result.fields] : openFields(facts, confirmed),
  )
  const groups: QuestionGroup[] = (['designer', 'owner'] as const).map((who) => ({
    who,
    questions: [
      ...new Set(
        fields
          // A field the UI does not know goes to the owner rather than being hidden.
          .filter((f) => (ANSWERER[f as OpenField] ?? 'owner') === who)
          .map((f) => (te(`field.${f}`) ? t(`field.${f}`) : f)),
      ),
    ],
  }))
  return [...groups, office].filter((g) => g.questions.length > 0)
}
