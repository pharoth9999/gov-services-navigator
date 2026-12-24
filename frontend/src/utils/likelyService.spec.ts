import { describe, expect, it } from 'vitest'
import { ACTIONS, type Facts } from '@/types/match'
import type { Reference } from '@/types/reference'
import { likelyService } from '@/utils/likelyService'
import data from '../../../data/F5_Construction_Data.json?raw'

// The real map and labels, as /api/reference sends them.
const reference = JSON.parse(data) as Reference

const onlyWork: Facts = {
  one_building: null,
  khan_code: null,
  action: 'new_build',
  home_type: null,
  residential_only: null,
  area_m2: null,
  area_basis: 'unknown',
  storeys: null,
  basement: null,
}
const name = (change: Partial<Facts> = {}, ref: Reference | null = reference) => likelyService({ ...onlyWork, ...change }, ref)?.en ?? null

describe('likelyService', () => {
  it('needs only the kind of work, for all six kinds', () => {
    expect(ACTIONS.map((action) => name({ action }))).toEqual([
      'New residential construction',
      'Construction site opening',
      'Extension, repair or demolition enquiry',
      'Extension, repair or demolition enquiry',
      'Extension, repair or demolition enquiry',
      'Construction site closing enquiry',
    ])
  })

  it('names nothing while the work or the reference data is unknown', () => {
    expect(name({ action: null })).toBeNull()
    expect(name({}, null)).toBeNull()
  })

  it('names nothing once a known fact puts the case outside the pilot', () => {
    const outside: Array<Partial<Facts>> = [
      { khan_code: 'outside_phnom_penh' },
      { home_type: 'other' },
      { residential_only: false },
      { basement: true },
      { storeys: 5 },
      { area_m2: 501, area_basis: 'total' },
    ]
    for (const change of outside) expect(name(change), JSON.stringify(change)).toBeNull()
  })

  it('keeps the name at the limits, and for a big plot', () => {
    expect(name({ storeys: 4, area_m2: 500, area_basis: 'total' })).not.toBeNull()
    expect(name({ area_m2: 900, area_basis: 'plot' })).not.toBeNull()
  })
})
