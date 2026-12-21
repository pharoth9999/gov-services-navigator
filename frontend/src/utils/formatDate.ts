import type { Lang } from '@/types/common'

const LOCALES: Record<Lang, string> = { en: 'en-GB', km: 'km-KH' }

/** Always use this for dates: shows Asia/Phnom_Penh time whatever the device's time zone. */
export function formatDate(value: Date | string | number, lang: Lang = 'en', withTime = false): string {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(LOCALES[lang], {
    timeZone: 'Asia/Phnom_Penh',
    dateStyle: 'long',
    ...(withTime ? { timeStyle: 'short' } : {}),
  }).format(date)
}
