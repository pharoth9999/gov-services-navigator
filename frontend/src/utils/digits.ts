// Khmer digits for the guided form and the brief in Khmer. Display only: never use it on a value that is sent or parsed.
import type { Lang } from '@/types/common'

/** "150 m²" becomes "១៥០ m²" in Khmer. The licence and our team name keep theirs. */
export function localDigits(text: string, lang: Lang): string {
  if (lang !== 'km') return text
  return text.replace(/CC BY-SA [\d.]+|F5|\d/g, (m) => (m.length > 1 ? m : String.fromCharCode(0x17e0 + Number(m))))
}
