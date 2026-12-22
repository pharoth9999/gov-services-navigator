import { describe, expect, it } from 'vitest'
import { localDigits } from './digits'

describe('localDigits', () => {
  it('writes Khmer digits in Khmer only', () => {
    expect(localDigits('150 m², 012 700 666', 'km')).toBe('១៥០ m², ០១២ ៧០០ ៦៦៦')
    expect(localDigits('150 m²', 'en')).toBe('150 m²')
  })
  it('keeps the licence and team names', () => {
    expect(localDigits('ODC 2020, F5, CC BY-SA 4.0', 'km')).toBe('ODC ២០២០, F5, CC BY-SA 4.0')
  })
})
