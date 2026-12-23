import { describe, expect, it } from 'vitest'
import en from './locales/en.json'
import km from './locales/km.json'

type Tree = { [k: string]: string | Tree }

function flatten(tree: Tree, prefix = ''): Record<string, string> {
  return Object.entries(tree).reduce<Record<string, string>>((acc, [k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k
    return typeof v === 'string' ? { ...acc, [key]: v } : { ...acc, ...flatten(v, key) }
  }, {})
}

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()

describe('locales', () => {
  const flatEn = flatten(en)
  const flatKm = flatten(km)

  it('en.json and km.json have the same keys', () => {
    expect(Object.keys(flatKm).sort()).toEqual(Object.keys(flatEn).sort())
  })

  it('each key uses the same {placeholders} in both languages', () => {
    for (const key of Object.keys(flatEn)) {
      expect(placeholders(flatKm[key] ?? ''), key).toEqual(placeholders(flatEn[key]))
    }
  })

  it('no message is empty or uses vue-i18n special characters by accident', () => {
    for (const [key, value] of Object.entries({ ...flatEn, ...flatKm })) {
      // Khmer separates list items with a space, so this one message is only a space.
      if (key !== 'facts.join') expect(value.trim(), key).not.toBe('')
      expect(value, key).not.toMatch(/[@|$]/)
    }
  })
})
