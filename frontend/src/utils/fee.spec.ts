import { describe, expect, it } from 'vitest'
import type { Translate } from '@/utils/brief'
import { feeLines, riel } from '@/utils/fee'

// Echoes the key and its values, so the test sees exactly what reaches the text.
const t: Translate = (key, named) => (named ? `${key} ${JSON.stringify(named)}` : key)

describe('fee', () => {
  it('groups riel the way each language writes it', () => {
    expect(riel(500000, 'en')).toBe('500,000')
    expect(riel(1260000, 'km')).toBe('1 260 000')
  })

  it('gives both amounts and never picks one', () => {
    expect(feeLines({ kind: 'riel', in_town_khr: 500000, out_of_town_khr: 350000 }, t, 'en')).toEqual([
      'result.feeInTown {"amount":"500,000"}',
      'result.feeOutOfTown {"amount":"350,000"}',
    ])
  })

  it('a share of the permit fee stays a share: no amount is worked out', () => {
    expect(feeLines({ kind: 'percent_of_permit_fee', percent: 10 }, t, 'en')).toEqual(['result.feePercent {"percent":10}'])
  })

  it('a withheld fee says to ask the office', () => {
    expect(feeLines(null, t, 'en')).toEqual(['result.feeWithheld'])
  })
})
