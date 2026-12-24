import { describe, expect, it } from 'vitest'
import type { Facts, MatchResult } from '@/types/match'
import { clarificationFields, factRows, openFields, questionGroups, type Translate } from '@/utils/brief'

// Echo translator: shows which key (and values) a line used.
const t: Translate = (key, named) => (named ? `${key}${JSON.stringify(named)}` : key)
const te = (key: string) => key.startsWith('field.')

const blank: Facts = {
  one_building: null,
  khan_code: null,
  action: null,
  home_type: null,
  residential_only: null,
  area_m2: null,
  area_basis: 'unknown',
  storeys: null,
  basement: null,
}

describe('factRows', () => {
  const row = (facts: Facts, key: string) => factRows(facts, null, t, 'en').find((r) => r.key === key)!

  it('keeps every unknown answer open instead of filling it in', () => {
    const rows = factRows({ ...blank, khan_code: 'unsure' }, null, t, 'en')
    expect(rows).toHaveLength(6)
    expect(rows.every((r) => r.open && r.value === null)).toBe(true)
  })

  it('keeps a false answer', () => {
    expect(row({ ...blank, basement: false }, 'basement')).toMatchObject({ value: 'facts.none', open: false })
  })

  it('a plot size or a number without a meaning is shown but stays open', () => {
    const plot = row({ ...blank, storeys: 2, area_m2: 90, area_basis: 'plot' }, 'size')
    expect(plot).toMatchObject({ open: true, note: 'facts.notUsed' })
    expect(plot.value).toContain('facts.area_plot')
    expect(row({ ...blank, storeys: 2, area_m2: 90 }, 'size')).toMatchObject({ open: true, note: 'facts.basisUnknown' })
    const total = row({ ...blank, storeys: 2, area_m2: 150, area_basis: 'total' }, 'size')
    expect(total.open).toBe(false)
    expect(total.note).toBeUndefined()
  })
})

describe('openFields', () => {
  it('lists every unknown, including a non-total area and a missing confirmation', () => {
    expect(openFields(blank, false)).toEqual([
      'one_building', 'khan_code', 'action', 'home_type', 'residential_only',
      'area_basis', 'area_m2', 'storeys', 'basement', 'confirmed',
    ])
  })

  it('does not treat a known excluding answer as unknown or judge scope', () => {
    const facts: Facts = {
      one_building: true, khan_code: 'outside_phnom_penh', action: 'new_build', home_type: 'other',
      residential_only: false, area_m2: 900, area_basis: 'total', storeys: 9, basement: true,
    }
    expect(openFields(facts, true)).toEqual([])
  })
})

describe('clarificationFields', () => {
  it('asks for a missing total area only once, and never for the confirmation', () => {
    expect(clarificationFields(['area_basis', 'area_m2', 'confirmed', 'area_m2'])).toEqual(['area_m2'])
    expect(clarificationFields(['area_basis', 'storeys'])).toEqual(['area_basis', 'storeys'])
  })
})

describe('questionGroups', () => {
  const base = { error: null, facts: blank, confirmed: false, reference: null, t, te, lang: 'en' as const }

  it('groups clarification questions as designer, owner, office and drops empty groups', () => {
    const groups = questionGroups({
      ...base,
      result: { status: 'needs_clarification', fields: ['area_basis', 'storeys', 'confirmed'], invalid: [] },
    })
    // "confirmed" is a form step, not a question for the owner.
    expect(groups.map((g) => g.who)).toEqual(['designer', 'office'])
    expect(groups[0].questions).toEqual(['field.area_basis', 'field.storeys'])
    expect(groups[1].questions).toEqual(['brief.officeFallback'])
  })

  it('gives only office questions when outside scope or unresolved, none for a match', () => {
    const results: MatchResult[] = [
      { status: 'outside_scope', reasons: ['basement'] },
      { status: 'unresolved', reason: 'no_row' },
    ]
    for (const result of results) {
      expect(questionGroups({ ...base, result }).map((g) => g.who)).toEqual(['office'])
    }
    expect(questionGroups({ ...base, result: null })).toEqual([])
  })
})
