import { describe, expect, it } from 'vitest'
import type { Facts } from '@/types/match'
import { listSteps, type ChatStep } from '@/utils/chatSteps'
import { draftHasFacts, toDraft } from '@/utils/extractDraft'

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
const none = new Set<ChatStep>()
describe('listSteps', () => {
  it('starts with the khan, and treats "unsure" as still unknown', () => {
    expect(listSteps(blank, none)[0]).toBe('khan_code')
    expect(listSteps({ ...blank, khan_code: 'unsure' }, none)[0]).toBe('khan_code')
  })

  it('leaves out known facts, and keeps a question answered before', () => {
    const f = { ...blank, khan_code: '1204', action: 'new_build' }
    expect(listSteps(f, none)).toEqual(['home_type', 'one_building', 'residential_only', 'area_m2', 'storeys', 'basement'])
    // Khan answered on an earlier visit: still listed, in its place.
    expect(listSteps(f, new Set<ChatStep>(['khan_code']))[0]).toBe('khan_code')
  })

  it('asks what a bare number measures, and asks for a total after a plot size', () => {
    const known = { ...blank, khan_code: '1204', action: 'new_build', home_type: 'flat', one_building: true, residential_only: true }
    expect(listSteps({ ...known, area_m2: 90 }, none)).toEqual(['area_basis', 'storeys', 'basement'])
    expect(listSteps({ ...known, area_m2: 90, area_basis: 'plot' }, none)).toEqual(['area_total', 'storeys', 'basement'])
    expect(listSteps({ ...known, area_m2: 150, area_basis: 'total' }, none)).toEqual(['storeys', 'basement'])
  })

  it('is empty when every fact is known', () => {
    const all: Facts = {
      one_building: true, khan_code: '1204', action: 'new_build', home_type: 'flat',
      residential_only: true, area_m2: 150, area_basis: 'total', storeys: 2, basement: false,
    }
    expect(listSteps(all, none)).toEqual([])
  })
})


describe('toDraft', () => {
  const khans = new Set(['1204'])
  const homes = new Set(['flat', 'villa', 'masonry_wood'])
  const good = {
    khan_code: '1204', action: 'new_build', home_type: 'flat', residential_only: null,
    area_m2: 90, area_basis: 'plot', storeys: null, basement: null,
  }

  it('accepts a valid draft and notices when it found nothing', () => {
    expect(toDraft(good, khans, homes)).toEqual(good)
    const empty = { ...good, khan_code: null, action: null, home_type: null, area_m2: null, area_basis: 'unknown' }
    expect(draftHasFacts(toDraft(empty, khans, homes)!)).toBe(false)
  })

  it('rejects extra keys, missing keys, unknown values and non-objects', () => {
    const { basement: _b, ...missing } = good
    for (const bad of [
      { ...good, odc_id: 191 }, missing, { ...good, khan_code: '9999' }, { ...good, action: 'fence' },
      { ...good, home_type: 'house' }, { ...good, area_m2: 0 }, { ...good, storeys: 1.5 },
      { ...good, area_basis: 'land' }, { ...good, basement: 'no' }, null, 'text', [],
    ]) {
      expect(toDraft(bad, khans, homes)).toBeNull()
    }
  })
})
