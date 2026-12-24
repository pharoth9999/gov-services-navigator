import { describe, expect, it } from 'vitest'
import type { CandidateRecord } from '@/types/match'
import type { Translate } from '@/utils/brief'
import { candidateLines } from '@/utils/candidates'

const candidate: CandidateRecord = {
  odc_id: 197,
  service: 'new_build',
  service_label: { en: 'New residential construction', km: 'ការសាងសង់លំនៅឋានថ្មី' },
  home_type: 'villa',
  home_type_label: { en: 'Villa', km: 'ភូមិគ្រឹះ' },
  min_exclusive_m2: 300,
  max_inclusive_m2: 400,
}
const t: Translate = (key, named) => `${key}:${JSON.stringify(named)}`

describe('candidateLines', () => {
  it('describes each possible record once, in the chosen language, without its ID', () => {
    const r = { status: 'needs_clarification' as const, fields: ['residential_only'], invalid: [], candidates: [candidate, candidate] }
    expect(candidateLines(r, t, 'en')).toHaveLength(1)
    expect(candidateLines(r, t, 'en')[0]).toContain('Villa')
    expect(candidateLines(r, t, 'km')[0]).toContain('ភូមិគ្រឹះ')
    expect(candidateLines(r, t, 'en')[0]).not.toContain('197')
  })

  it('is empty for an answer without candidates and for every other outcome', () => {
    expect(candidateLines({ status: 'needs_clarification', fields: [], invalid: [] }, t, 'en')).toEqual([])
    expect(candidateLines({ status: 'outside_scope', reasons: ['basement'] }, t, 'en')).toEqual([])
    expect(candidateLines(null, t, 'en')).toEqual([])
  })
})
