import { describe, expect, it } from 'vitest'
import { formatDate } from './formatDate'

describe('formatDate', () => {
  it('uses Phnom Penh time (UTC+7) regardless of device zone', () => {
    // 20:00 UTC on 21 Dec is 03:00 on 22 Dec in Phnom Penh.
    expect(formatDate('2026-12-21T20:00:00Z', 'en')).toBe('22 December 2026')
  })
  it('returns an empty string for invalid input', () => {
    expect(formatDate('not a date')).toBe('')
  })
})
