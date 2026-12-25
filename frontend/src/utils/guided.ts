// The form's answers (the project and its size) and how they become facts.
// Pure: no record or document is chosen here. The server decides a match.
// "Not sure yet" is an answer: it counts as answered and leaves the fact unknown.
import type {
  AreaBasis,
  AreaRange,
  Facts,
} from '@/types/match'

export const UNSURE = 'unsure'
export type Unsure = typeof UNSURE

/** Counts as "5 or more". The server treats it as outside the pilot. */
export const FIVE_OR_MORE = 5

export type YesNo = 'yes' | 'no' | Unsure

/** null = not answered yet. Kept in page memory only. */
export interface GuidedAnswers {
  action: string | null
  /** Khan code, "unsure" or "outside_phnom_penh". */
  khan: string | null
  home: string | null
  storeys: number | Unsure | null
  oneBuilding: YesNo | null
  homeOnly: YesNo | null
  basement: YesNo | null
  areaMode: 'floors' | 'total' | 'range' | Unsure | null
  areaRange?: AreaRange | null
  /** What the citizen typed, unparsed, so a wrong number can be shown back. */
  total: string
  floors: string[]
  /** A land or one-floor size given in the chat. Shown back, but it never counts as the total. */
  otherArea: { m2: number; basis: Exclude<AreaBasis, 'total'> } | null
}

export const blankAnswers = (): GuidedAnswers => ({
  action: null,
  khan: null,
  home: null,
  storeys: null,
  oneBuilding: null,
  homeOnly: null,
  basement: null,
  areaMode: null,
  total: '',
  floors: ['', ''],
  otherArea: null,
})

/** The questions of step 1, in the order they are asked. The work itself is chosen on its own screen. */
export const PROJECT_QUESTIONS = ['khan', 'home', 'storeys', 'oneBuilding', 'homeOnly', 'basement'] as const
export type ProjectQuestion = (typeof PROJECT_QUESTIONS)[number]

/** A plain positive number in Latin or Khmer digits, or null. Never rounds or guesses. */
export function parseArea(text: string): number | null {
  const latin = text.trim().replace(/[០-៩]/g, (d) => String(d.charCodeAt(0) - 0x17e0))
  if (!/^\d+(\.\d+)?$/.test(latin)) return null
  const value = Number(latin)
  return Number.isFinite(value) && value > 0 ? value : null
}

/** Something was typed and it is not a number above 0. */
export const isInvalidArea = (text: string) => text.trim() !== '' && parseArea(text) === null

/** One box per floor: as many as step 1 says, otherwise as many as were added. */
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

export const unansweredProject = (a: GuidedAnswers): ProjectQuestion[] => PROJECT_QUESTIONS.filter((q) => a[q] === null)

export const isSizeAnswered = (a: GuidedAnswers): boolean => a.areaMode === UNSURE || (a.areaMode === 'range' && a.areaRange != null) || totalArea(a) !== null

/**
 * The citizen picked an answer the pilot may not cover, so ask the server now
 * instead of making them finish the form. The server still decides.
 */
export const mayBeOutside = (a: GuidedAnswers): boolean =>
  a.khan === 'outside_phnom_penh' ||
  a.home === 'other' ||
  (typeof a.storeys === 'number' && a.storeys >= FIVE_OR_MORE) ||
  a.homeOnly === 'no' ||
  a.basement === 'yes'

/** Unknown stays null, and only a total counts as the floor area. */
export function toFacts(a: GuidedAnswers): Facts {
  const known = <T>(v: T | Unsure | null): T | null => (v === UNSURE ? null : (v as T | null))
  const yesNo = (v: YesNo | null) => (v === 'yes' ? true : v === 'no' ? false : null)
  const total = totalArea(a)
  const range = a.areaMode === 'range' ? a.areaRange : null
  return {
    khan_code: a.khan,
    action: known(a.action),
    home_type: known(a.home),
    storeys: known<number>(a.storeys),
    area_m2: range ? null : total ?? a.otherArea?.m2 ?? null,
    area_basis: range || total !== null ? 'total' : (a.otherArea?.basis ?? 'unknown'),
    ...(range ? { area_range: range } : {}),
    one_building: yesNo(a.oneBuilding),
    residential_only: yesNo(a.homeOnly),
    basement: yesNo(a.basement),
  }
}

/**
 * The chat's facts as form answers, so its answers can be changed in the form.
 * `asked`: the chat has asked everything, so what is still unknown is "not sure yet".
 */
export function answersFromFacts(f: Facts, asked: boolean): GuidedAnswers {
  const open = asked ? UNSURE : null
  const yesNo = (v: boolean | null): YesNo | null => (v === null ? open : v ? 'yes' : 'no')
  const hasTotal = f.area_m2 !== null && f.area_basis === 'total'
  return {
    ...blankAnswers(),
    khan: f.khan_code ?? open,
    action: f.action ?? open,
    home: f.home_type ?? open,
    storeys: f.storeys ?? open,
    oneBuilding: yesNo(f.one_building),
    homeOnly: yesNo(f.residential_only),
    basement: yesNo(f.basement),
    areaMode: f.area_range ? 'range' : hasTotal ? 'total' : open,
    areaRange: f.area_range ?? null,
    total: hasTotal ? String(f.area_m2) : '',
    otherArea: f.area_m2 !== null && f.area_basis !== 'total' ? { m2: f.area_m2, basis: f.area_basis } : null,
  }
}
