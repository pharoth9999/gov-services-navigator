// Khmer digits for the guided form in Khmer. Display only: never use it on a value that is sent or parsed.
import type { Lang } from '@/types/common'

/** "150 m²" becomes "១៥០ m²" in Khmer. The licence name keeps its own digits. */
export function localDigits(text: string, lang: Lang): string {
  if (lang !== 'km') return text
  return text.replace(/CC BY-SA [\d.]+|\d/g, (m) => (m.length > 1 ? m : String.fromCharCode(0x17e0 + Number(m))))
}
