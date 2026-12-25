import { describe, expect, it } from 'vitest'
import {
  answersFromFacts,
  blankAnswers,
  isInvalidArea,
  isSizeAnswered,
  mayBeOutside,
  parseArea,
  toFacts,
  totalArea,
  unansweredProject,
  type GuidedAnswers,
} from './guided'

const complete: GuidedAnswers = {
  ...blankAnswers(),
  khan: '1204',
  action: 'new_build',
  home: 'flat',
  storeys: 2,
  areaMode: 'total',
  total: '150',
  oneBuilding: 'yes',
  homeOnly: 'yes',
  basement: 'no',
}

describe('area numbers', () => {
  it('reads Latin and Khmer digits', () => {
    expect(parseArea('150')).toBe(150)
    expect(parseArea(' ១៥០.៥ ')).toBe(150.5)
  })
  it.each(['0', '-5', 'abc', '1,500', '1e3', '12 m'])('rejects %s and says so', (text) => {
    expect(parseArea(text)).toBeNull()
    expect(isInvalidArea(text)).toBe(true)
  })
  it('an empty box is not an error', () => expect(isInvalidArea('  ')).toBe(false))
})

describe('adding up floors', () => {
  const floors = (f: string[], storeys: GuidedAnswers['storeys'] = 2) =>
    totalArea({ ...complete, areaMode: 'floors', storeys, floors: f })
  it('75 + 75 = 150', () => expect(floors(['75', '75'])).toBe(150))
  it('never guesses a missing floor (P04)', () => expect(floors(['75', ''])).toBeNull())
  it('needs as many floors as step 1 says', () => expect(floors(['75', '75'], 3)).toBeNull())
  it('ignores boxes beyond step 1', () => expect(floors(['75', '75', '75'], 2)).toBe(150))
  it('adds decimals without binary noise', () => expect(floors(['75.1', '75.2'])).toBe(150.3))
})

describe('answers to facts', () => {
  it('nothing is answered or known at the start', () => {
    expect(unansweredProject(blankAnswers())).toHaveLength(6)
    expect(isSizeAnswered(blankAnswers())).toBe(false)
    expect(Object.values(toFacts(blankAnswers())).every((v) => v === null || v === 'unknown')).toBe(true)
  })
  it('the baseline', () => {
    expect(unansweredProject(complete)).toEqual([])
    expect(isSizeAnswered(complete)).toBe(true)
    expect(mayBeOutside(complete)).toBe(false)
    expect(toFacts(complete)).toEqual({
      khan_code: '1204',
      action: 'new_build',
      home_type: 'flat',
      storeys: 2,
      area_m2: 150,
      area_basis: 'total',
      one_building: true,
      residential_only: true,
      basement: false,
    })
  })
  it('"Not sure yet" is answered but stays unknown', () => {
    const a: GuidedAnswers = { ...complete, home: 'unsure', storeys: 'unsure', areaMode: 'unsure', oneBuilding: 'unsure', basement: 'unsure' }
    expect(unansweredProject(a)).toEqual([])
    expect(isSizeAnswered(a)).toBe(true)
    expect(toFacts(a)).toMatchObject({ home_type: null, storeys: null, area_m2: null, one_building: null, basement: null })
  })
})

describe('facts from the questions to the form and back', () => {
  const facts = toFacts(complete)
  it.each([
    ['a total', facts],
    ['a plot size, which never becomes the total', { ...facts, area_m2: 90, area_basis: 'plot' as const }],
    ['a number whose meaning is not known', { ...facts, area_m2: 90, area_basis: 'unknown' as const }],
    ['more than five floors', { ...facts, storeys: 7 }],
    ['no', { ...facts, one_building: false, basement: true }],
  ])('keeps %s', (_, f) => expect(toFacts(answersFromFacts(f, true))).toEqual(f))

  it('what was not asked yet is not taken as "not sure"', () => {
    const blank = toFacts(blankAnswers())
    expect(unansweredProject(answersFromFacts(blank, false))).toHaveLength(6)
    expect(unansweredProject(answersFromFacts(blank, true))).toHaveLength(0)
  })

  it('a total typed later replaces a plot size', () => {
    const a = answersFromFacts({ ...facts, area_m2: 90, area_basis: 'plot' }, true)
    expect(toFacts({ ...a, areaMode: 'total', total: '150' })).toMatchObject({ area_m2: 150, area_basis: 'total' })
  })
})

it('preserves an estimated range without inventing an exact area', () => {
  const range = { min_exclusive_m2: 100, max_inclusive_m2: 200 }
  const a = { ...complete, areaMode: 'range' as const, areaRange: range }
  const facts = toFacts(a)
  expect(isSizeAnswered(a)).toBe(true)
  expect(facts).toMatchObject({ area_m2: null, area_basis: 'total', area_range: range })
  expect(toFacts(answersFromFacts(facts, true))).toEqual(facts)
  expect(toFacts({ ...a, areaMode: 'total', total: '150' })).not.toHaveProperty('area_range')
})
