import { describe, expect, it } from 'vitest'
import { blankAnswers, hasUnsure, isInvalidArea, mayBeOutside, parseArea, toFacts, totalArea, unanswered, type GuidedAnswers } from './guided'

const complete: GuidedAnswers = {
  ...blankAnswers(),
  khan: '1204',
  action: 'new_build',
  home: 'flat',
  storeys: 2,
  areaMode: 'total',
  total: '150',
  whole: 'yes',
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
  it('needs as many floors as question 4 says', () => expect(floors(['75', '75'], 3)).toBeNull())
  it('ignores boxes beyond question 4', () => expect(floors(['75', '75', '75'], 2)).toBe(150))
  it('adds decimals without binary noise', () => expect(floors(['75.1', '75.2'])).toBe(150.3))
})

describe('answers to facts', () => {
  it('nothing is answered or known at the start', () => {
    expect(unanswered(blankAnswers())).toHaveLength(6)
    expect(Object.values(toFacts(blankAnswers())).every((v) => v === null || v === 'unknown')).toBe(true)
  })
  it('the baseline', () => {
    expect(unanswered(complete)).toEqual([])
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
    const a: GuidedAnswers = { ...complete, home: 'unsure', storeys: 'unsure', areaMode: 'unsure', whole: 'unsure' }
    expect(unanswered(a)).toEqual([])
    expect(hasUnsure(a)).toBe(true)
    expect(toFacts(a)).toMatchObject({ home_type: null, storeys: null, area_m2: null, one_building: null, basement: null })
  })
  it('"something is different" counts only once it says what', () => {
    const a: GuidedAnswers = { ...complete, whole: 'no' }
    expect(unanswered(a)).toEqual(['whole'])
    expect(toFacts(a).basement).toBeNull()
    expect(mayBeOutside(a)).toBe(false)
    expect(toFacts({ ...a, differences: ['basement'] })).toMatchObject({ basement: true, one_building: true, residential_only: true })
  })
})
