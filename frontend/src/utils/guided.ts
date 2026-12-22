// The guided form's six questions and how their answers become facts.
// Pure: no record, step or document is chosen here. The server decides a match.
// "Not sure yet" is an answer: it counts as answered and leaves the fact unknown.
import type { Facts } from '@/types/match'

export const UNSURE = 'unsure'
export type Unsure = typeof UNSURE

/** Counts as "5 or more". The server treats it as outside the pilot. */
export const FIVE_OR_MORE = 5

export type Difference = 'multi' | 'business' | 'basement'
export const DIFFERENCES: readonly Difference[] = ['multi', 'business', 'basement']

/** null = not answered yet. Kept in page memory only. */
export interface GuidedAnswers {
  /** Khan code, "unsure" or "outside_phnom_penh". */
  khan: string | null
  action: string | null
  home: string | null
  storeys: number | Unsure | null
  areaMode: 'total' | 'floors' | Unsure | null
  /** What the citizen typed, unparsed, so a wrong number can be shown back. */
  total: string
  floors: string[]
  whole: 'yes' | 'no' | Unsure | null
  differences: Difference[]
}

export const blankAnswers = (): GuidedAnswers => ({
  khan: null,
  action: null,
  home: null,
  storeys: null,
  areaMode: null,
  total: '',
  floors: ['', ''],
  whole: null,
  differences: [],
})

export const QUESTIONS = ['khan', 'action', 'home', 'storeys', 'area', 'whole'] as const
export type Question = (typeof QUESTIONS)[number]

/** A plain positive number in Latin or Khmer digits, or null. Never rounds or guesses. */
export function parseArea(text: string): number | null {
  const latin = text.trim().replace(/[០-៩]/g, (d) => String(d.charCodeAt(0) - 0x17e0))
  if (!/^\d+(\.\d+)?$/.test(latin)) return null
  const value = Number(latin)
  return Number.isFinite(value) && value > 0 ? value : null
}

/** Something was typed and it is not a number above 0. */
export const isInvalidArea = (text: string) => text.trim() !== '' && parseArea(text) === null

/** One box per floor: as many as question 4 says, otherwise as many as were added. */
export function floorCount(a: GuidedAnswers): number {
  return typeof a.storeys === 'number' && a.storeys < FIVE_OR_MORE ? a.storeys : a.floors.length
}

/** The floors that count, or null while any of them is missing or wrong. */
export function floorAreas(a: GuidedAnswers): number[] | null {
  const areas = Array.from({ length: floorCount(a) }, (_, i) => parseArea(a.floors[i] ?? ''))
  return areas.every((v): v is number => v !== null) ? areas : null
}

/** The total floor area given or added up; null when unknown or incomplete. */
export function totalArea(a: GuidedAnswers): number | null {
  if (a.areaMode === 'total') return parseArea(a.total)
  if (a.areaMode !== 'floors') return null
  const areas = floorAreas(a)
  // Only removes binary noise such as 75.1 + 75.2 = 150.30000000000001.
  return areas && Number(areas.reduce((sum, v) => sum + v, 0).toFixed(6))
}

export function isAnswered(q: Question, a: GuidedAnswers): boolean {
  switch (q) {
    case 'area':
      return a.areaMode === UNSURE || totalArea(a) !== null
    case 'whole':
      // "Something is different" needs to say what.
      return a.whole === 'no' ? a.differences.length > 0 : a.whole !== null
    default:
      return a[q] !== null
  }
}

export const unanswered = (a: GuidedAnswers): Question[] => QUESTIONS.filter((q) => !isAnswered(q, a))

export const hasUnsure = (a: GuidedAnswers): boolean =>
  [a.khan, a.action, a.home, a.storeys, a.areaMode, a.whole].includes(UNSURE)

/**
 * The citizen picked an answer the pilot may not cover, so ask the server now
 * instead of making them finish the form. The server still decides.
 */
export const mayBeOutside = (a: GuidedAnswers): boolean =>
  a.khan === 'outside_phnom_penh' ||
  a.home === 'other' ||
  a.storeys === FIVE_OR_MORE ||
  (a.whole === 'no' && a.differences.length > 0)

/** Unknown stays null. A difference that was not ticked is taken as "the same". */
export function toFacts(a: GuidedAnswers): Facts {
  const known = <T>(v: T | Unsure | null): T | null => (v === UNSURE ? null : (v as T | null))
  const area = totalArea(a)
  const whole = isAnswered('whole', a) && a.whole !== UNSURE
  const differs = (d: Difference) => a.whole === 'no' && a.differences.includes(d)
  return {
    khan_code: a.khan,
    action: known(a.action),
    home_type: known(a.home),
    storeys: known<number>(a.storeys),
    area_m2: area,
    area_basis: area === null ? 'unknown' : 'total',
    one_building: whole ? !differs('multi') : null,
    residential_only: whole ? !differs('business') : null,
    basement: whole ? differs('basement') : null,
  }
}
