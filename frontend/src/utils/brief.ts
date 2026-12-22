// Builds the parts of a preparation brief that do not come from a matched record:
// the citizen's known facts and the questions to ask, grouped by who can answer.
// Pure functions: no record is ever chosen here, and nothing is guessed.
// The record itself (ID, area band, topic checklist) is shown only for a match.
import type { ApiErrorKind } from '@/types/api'
import type { Lang } from '@/types/common'
import type { Facts, MatchResult } from '@/types/match'
import type { Reference } from '@/types/reference'

export type Translate = (key: string, named?: Record<string, unknown>) => string

/** One row of "What I know". `use` combines one building + residential only, as in the design. */
export type FactKey = 'action' | 'khan_code' | 'home_type' | 'use' | 'area_m2' | 'storeys' | 'basement'

export interface FactLine {
  key: FactKey
  label: string
  value: string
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
  storeys: 'designer',
  basement: 'designer',
  one_building: 'owner',
  khan_code: 'owner',
  action: 'owner',
  home_type: 'owner',
  residential_only: 'owner',
  confirmed: 'owner',
}

/**
 * The facts the citizen has given, in the design's order (question, place,
 * home, use, area, floors, basement). Unknown answers are left out, never filled in.
 * The area row is labelled by what the number measures; only a total can match.
 */
export function knownFacts(facts: Facts, reference: Reference | null, t: Translate, lang: Lang): FactLine[] {
  const lines: FactLine[] = []
  const add = (key: FactKey, value: string, label = t(`facts.${key}`), note?: string) =>
    lines.push({ key, label, value, ...(note ? { note } : {}) })

  if (facts.action) add('action', t(`action.${facts.action}`))
  if (facts.khan_code && facts.khan_code !== 'unsure') {
    const khan = reference?.khans.find((k) => k.code === facts.khan_code)
    add(
      'khan_code',
      facts.khan_code === 'outside_phnom_penh' ? t('review.outsidePP') : (khan?.[lang] ?? facts.khan_code),
    )
  }
  if (facts.home_type) {
    add(
      'home_type',
      facts.home_type === 'other' ? t('review.other') : (reference?.home_types[facts.home_type]?.[lang] ?? facts.home_type),
    )
  }
  const building = facts.one_building == null ? null : t(facts.one_building ? 'facts.oneBuilding' : 'facts.notOneBuilding')
  const use = facts.residential_only == null ? null : t(facts.residential_only ? 'facts.homeOnly' : 'facts.notHomeOnly')
  if (facts.one_building === true && facts.residential_only === true) add('use', t('facts.useBoth'))
  else if (building && use) add('use', t('facts.usePair', { a: building, b: use }))
  else if (building || use) add('use', (building ?? use)!)
  if (facts.area_m2 != null) {
    const basis = facts.area_basis
    const note = basis === 'total' ? undefined : basis === 'unknown' ? t('facts.basisUnknown') : t('facts.notUsed')
    add('area_m2', t('facts.areaValue', { area: facts.area_m2 }), t(`facts.area_${basis}`), note)
  }
  if (facts.storeys != null) add('storeys', String(facts.storeys))
  if (facts.basement != null) add('basement', t(facts.basement ? 'answer.yes' : 'facts.none'))
  return lines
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
  if (facts.area_m2 == null) open.push('area_m2')
  if (facts.storeys == null) open.push('storeys')
  if (facts.basement == null) open.push('basement')
  if (!confirmed) open.push('confirmed')
  return open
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
  if (result?.status === 'matched') return []
  if (!result && !error) return []

  const office: QuestionGroup = { who: 'office', questions: officeQuestions(facts, reference, t, lang) }
  if (result?.status === 'outside_scope' || result?.status === 'unresolved') return [office]

  // "Confirm the summary" is a step in this form, not a question for anyone, so it is not listed.
  const fields: string[] = (
    result?.status === 'needs_clarification' ? [...result.invalid, ...result.fields] : openFields(facts, confirmed)
  ).filter((f) => f !== 'confirmed')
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
