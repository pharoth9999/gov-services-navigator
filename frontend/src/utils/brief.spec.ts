import { describe, expect, it } from 'vitest'
import type { Facts, MatchResult } from '@/types/match'
import { knownFacts, openFields, questionGroups, type Translate } from '@/utils/brief'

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

describe('knownFacts', () => {
  it('leaves unknown answers out instead of filling them in', () => {
    expect(knownFacts(blank, null, t, 'en')).toEqual([])
    expect(knownFacts({ ...blank, khan_code: 'unsure' }, null, t, 'en')).toEqual([])
  })

  it('keeps a false answer and says when the area basis is unknown', () => {
    const lines = knownFacts({ ...blank, basement: false, area_m2: 90 }, null, t, 'en')
    expect(lines.map((l) => l.key)).toEqual(['area_m2', 'basement'])
    expect(lines[0]).toMatchObject({ label: 'facts.area_unknown', note: 'facts.basisUnknown' })
    expect(lines[1].value).toBe('facts.none')
  })

  it('labels a plot size as such and notes it is not used for the match', () => {
    const [area] = knownFacts({ ...blank, area_m2: 90, area_basis: 'plot' }, null, t, 'en')
    expect(area).toMatchObject({ label: 'facts.area_plot', note: 'facts.notUsed' })
  })

  it('combines one building and home use into one row', () => {
    const lines = knownFacts({ ...blank, one_building: true, residential_only: true }, null, t, 'en')
    expect(lines).toEqual([{ key: 'use', label: 'facts.use', value: 'facts.useBoth' }])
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
