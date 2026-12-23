import { describe, expect, it } from 'vitest'

// The UI uses line icons from AppIcon.vue, never emoji or pictographic symbols:
// they look different on every phone, some old Android phones show them as empty
// boxes, and screen readers read their names aloud in the middle of a sentence.
const files = import.meta.glob(['/src/**/*.vue', '/src/i18n/locales/*.json', '/index.html'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

// Emoji and pictographs, dingbats (✓ ✗ ✔), misc symbols (⚠ ☎), arrows, the emoji variation selector.
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2190}-\u{21FF}\u{FE0F}]/u

describe('icons, not emoji', () => {
  it('finds files to check', () => {
    expect(Object.keys(files).length).toBeGreaterThan(10)
  })

  it.each(Object.entries(files))('%s has no emoji or symbol characters', (_path, text) => {
    const found = text
      .split('\n')
      .map((line, i) => ({ line: i + 1, char: line.match(EMOJI)?.[0] }))
      .filter((hit) => hit.char)
    expect(found).toEqual([])
  })
})
